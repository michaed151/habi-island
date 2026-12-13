import { COLLECTIONS, emptySnapshot, type Family, type Snapshot } from '@/domain/types';
import { diffById, fromRow, TABLE, toRow, WRITE_ORDER } from './mapping';
import type { Repo } from './repo';
import { supabase } from './supabase';

async function currentUserId() {
  const { data } = await supabase!.auth.getUser();
  return data.user?.id ?? null;
}

async function fetchSnapshot(): Promise<{ snap: Snapshot; familyId: string | null }> {
  const uid = await currentUserId();
  if (!uid) return { snap: emptySnapshot(), familyId: null };
  const { data: mine, error } = await supabase!.from('members').select('family_id').eq('user_id', uid).limit(1);
  if (error) throw error;
  const familyId = (mine?.[0]?.family_id as string | undefined) ?? null;
  if (!familyId) return { snap: emptySnapshot(), familyId: null };

  const { data: fam, error: fe } = await supabase!.from('families').select('*').eq('id', familyId).single();
  if (fe) throw fe;
  const snap = emptySnapshot();
  const f = fromRow<Family & { createdBy?: string }>(fam);
  delete f.createdBy;
  snap.family = f;
  const results = await Promise.all(
    COLLECTIONS.map((c) => supabase!.from(TABLE[c]).select('*').eq('family_id', familyId).order('created_at')),
  );
  COLLECTIONS.forEach((c, i) => {
    if (results[i].error) throw results[i].error;
    (snap as any)[c] = (results[i].data ?? []).map((r) => fromRow(r));
  });
  return { snap, familyId };
}

export function makeCloudRepo(): Repo & { userId: () => Promise<string | null> } {
  let familyId: string | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  return {
    kind: 'cloud',
    userId: currentUserId,
    async load() {
      const r = await fetchSnapshot();
      familyId = r.familyId;
      return r.snap;
    },
    async save(prev, next) {
      // 家庭本身（方案欄位由伺服器把關，這裡送出也不會被採用）
      if (next.family && JSON.stringify(prev.family) !== JSON.stringify(next.family)) {
        const row = toRow(next.family as unknown as Record<string, unknown>);
        if (!prev.family) {
          row.created_by = await currentUserId();
          const { error } = await supabase!.from('families').insert(row);
          if (error) throw error;
        } else {
          delete row.plan;
          delete row.trial_ends_at;
          const { error } = await supabase!.from('families').update(row).eq('id', next.family.id);
          if (error) throw error;
        }
        familyId = next.family.id;
      }
      for (const c of WRITE_ORDER) {
        const { upserts } = diffById(prev[c] as any[], next[c] as any[]);
        if (!upserts.length) continue;
        // 新資料用 insert、既有資料用 update。
        // 不用 upsert：upsert 會要求新資料先通過「讀取」權限，建立家庭時第一位成員還不算成員，會被擋下
        const existed = new Set((prev[c] as any[]).map((x) => x.id));
        const inserts = upserts.filter((x) => !existed.has(x.id));
        const updates = upserts.filter((x) => existed.has(x.id));
        if (inserts.length) {
          const { error } = await supabase!.from(TABLE[c]).insert(inserts.map((x) => toRow(x)));
          if (error) throw error;
        }
        for (const x of updates) {
          const { error } = await supabase!.from(TABLE[c]).update(toRow(x)).eq('id', x.id);
          if (error) throw error;
        }
      }
      for (const c of [...WRITE_ORDER].reverse()) {
        const { deletes } = diffById(prev[c] as any[], next[c] as any[]);
        if (deletes.length) {
          const { error } = await supabase!.from(TABLE[c]).delete().in('id', deletes);
          if (error) throw error;
        }
      }
    },
    subscribe(onChange) {
      const sb = supabase;
      if (!sb) return () => {};
      const reload = () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(async () => {
          try {
            const r = await fetchSnapshot();
            familyId = r.familyId;
            onChange(r.snap);
          } catch {
            // 網路暫時中斷時略過，下次變動再同步
          }
        }, 400);
      };
      const ch = sb.channel('habi-family');
      for (const t of ['families', ...Object.values(TABLE)]) {
        ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, (payload: any) => {
          const row = (payload.new ?? payload.old ?? {}) as Record<string, unknown>;
          const fid = (t === 'families' ? row.id : row.family_id) as string | undefined;
          if (!familyId || !fid || fid === familyId) reload();
        });
      }
      ch.subscribe();
      return () => {
        sb.removeChannel(ch);
      };
    },
    async wipe() {
      const { error } = await supabase!.rpc('delete_my_account');
      if (error) throw error;
      await supabase!.auth.signOut();
    },
  };
}
