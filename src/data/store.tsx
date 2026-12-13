import * as Crypto from 'expo-crypto';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { notice } from '@/lib/dialog';
import { RuleError } from '@/domain/actions';
import { emptySnapshot, type Ctx, type Snapshot } from '@/domain/types';
import { loadDevice, saveDevice, wipeDevice, type DeviceState } from './device';
import { makeCloudRepo } from './cloudRepo';
import { localRepo } from './localRepo';
import { cloudConfigured, supabase } from './supabase';
import type { Repo } from './repo';

type Mutation = (s: Snapshot, ctx: Ctx) => Snapshot;

interface StoreValue {
  ready: boolean;
  snap: Snapshot;
  device: DeviceState;
  repoKind: Repo['kind'];
  setDevice: (patch: Partial<DeviceState>) => void;
  /** 以大人身分執行（審核、改規則…） */
  actAsParent: (fn: Mutation) => boolean;
  /** 以孩子身分執行（打卡、申請願望…） */
  actAsKid: (fn: Mutation) => boolean;
  replaceRepo: (repo: Repo) => Promise<void>;
  /** 登入的雲端帳號（本機模式為 null） */
  userId: string | null;
  switchMode: (mode: 'local' | 'cloud') => void;
  reload: () => Promise<void>;
  /** 把這台裝置的資料整份上傳到雲端（第一次改用雲端同步時） */
  uploadLocal: () => Promise<void>;
  /** 建立匿名帳號、加入或找回家庭後，重新連上雲端並載入資料 */
  connectCloud: () => Promise<void>;
  /** 等待所有尚未寫完的雲端變更 */
  flush: () => Promise<void>;
  /** 大人模式是否已解鎖（只存在記憶體，App 進背景或閒置 5 分鐘後自動上鎖） */
  parentUnlocked: boolean;
  unlockParent: () => void;
  lockParent: () => void;
  resetAll: () => Promise<void>;
}

const StoreCtx = createContext<StoreValue | null>(null);

// 有設定雲端時預設走雲端；使用者明確選「只在這台裝置」才用本機
const repoFor = (mode: DeviceState['mode']): Repo => (mode !== 'local' && cloudConfigured ? makeCloudRepo() : localRepo);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [repo, setRepo] = useState<Repo>(() => repoFor(loadDevice().mode));
  const [userId, setUserId] = useState<string | null>(null);
  const [snap, setSnap] = useState<Snapshot>(emptySnapshot());
  const [device, setDeviceState] = useState<DeviceState>(loadDevice());
  const [ready, setReady] = useState(false);
  const [unlockedAt, setUnlockedAt] = useState<number | null>(null);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') setUnlockedAt(null);
    });
    return () => sub.remove();
  }, []);
  const snapRef = useRef(snap);
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  const staleRemote = useRef(false);
  snapRef.current = snap;

  const setDevice = useCallback((patch: Partial<DeviceState>) => {
    setDeviceState((d) => {
      const next = { ...d, ...patch };
      saveDevice(next);
      return next;
    });
  }, []);

  useEffect(() => {
    let off = () => {};
    let alive = true;
    (async () => {
      let s = emptySnapshot();
      try {
        s = await repo.load();
      } catch (e) {
        notice('讀取雲端資料失敗', String((e as Error)?.message ?? e));
      }
      if (!alive) return;
      let uid: string | null = null;
      if (repo.kind === 'cloud' && supabase) {
        uid = (await supabase.auth.getUser()).data.user?.id ?? null;
        const me = s.members.find((m) => m.userId && m.userId === uid);
        if (me) setDevice({ memberId: me.id });
      }
      setUserId(uid);
      setSnap(s);
      setReady(true);
      // 自己還有變更在寫入時，先不採用雲端推來的版本，等寫完再重新讀一次，避免畫面被半成品蓋掉
      off = repo.subscribe((remote) => {
        if (pending.current > 0) {
          staleRemote.current = true;
          return;
        }
        setSnap(remote);
      });
    })();
    return () => {
      alive = false;
      off();
    };
  }, [repo]);


  const run = useCallback(
    (fn: Mutation, memberId: string | null) => {
      const prev = snapRef.current;
      try {
        const next = fn(prev, { now: new Date(), id: () => Crypto.randomUUID(), memberId });
        if (next === prev) return true;
        snapRef.current = next;
        setSnap(next);
        // 依序寫入，避免雲端版先寫孩子、後寫家庭造成外鍵錯誤
        pending.current += 1;
        saveChain.current = saveChain.current
          .then(() => repo.save(prev, next))
          .catch((e) => {
            staleRemote.current = true;
            notice('同步失敗', '這次的變更沒有存到雲端，請確認網路後再操作一次。\n' + String(e?.message ?? e));
          })
          .finally(() => {
            pending.current -= 1;
            if (pending.current === 0 && staleRemote.current && repo.kind === 'cloud') {
              staleRemote.current = false;
              repo
                .load()
                .then((s) => {
                  if (pending.current === 0) setSnap(s);
                })
                .catch(() => {});
            }
          });
        return true;
      } catch (e) {
        if (e instanceof RuleError) notice('提醒', e.message);
        else notice('發生錯誤', String((e as Error)?.message ?? e));
        return false;
      }
    },
    [repo],
  );

  const value = useMemo<StoreValue>(
    () => ({
      ready,
      snap,
      device,
      repoKind: repo.kind,
      setDevice,
      actAsParent: (fn) => {
        if (unlockedAt !== null) setUnlockedAt(Date.now());
        return run(fn, device.memberId);
      },
      actAsKid: (fn) => run(fn, null),
      parentUnlocked: unlockedAt !== null && Date.now() - unlockedAt < 5 * 60 * 1000,
      unlockParent: () => setUnlockedAt(Date.now()),
      lockParent: () => setUnlockedAt(null),
      replaceRepo: async (r) => {
        setReady(false);
        setRepo(r);
      },
      userId,
      switchMode: (mode) => {
        setDevice({ mode, memberId: null });
        setReady(false);
        setRepo(repoFor(mode));
      },
      reload: async () => {
        const s = await repo.load();
        setSnap(s);
        if (repo.kind === 'cloud') {
          const me = s.members.find((m) => m.userId && m.userId === userId);
          if (me) setDevice({ memberId: me.id });
        }
      },
      connectCloud: async () => {
        const r = makeCloudRepo();
        const s = await r.load();
        const uid = (await supabase?.auth.getUser())?.data.user?.id ?? null;
        const me = s.members.find((m) => m.userId && m.userId === uid);
        setDevice({ mode: 'cloud', memberId: me?.id ?? null, kidId: null });
        setUserId(uid);
        setSnap(s);
        snapRef.current = s;
        setRepo(r);
      },
      flush: () => saveChain.current,
      uploadLocal: async () => {
        const local = await localRepo.load();
        if (!local.family) return;
        const owned = {
          ...local,
          members: local.members.map((m) => (m.role === 'owner' ? { ...m, userId } : m)),
        };
        await repo.save(emptySnapshot(), owned);
        const s = await repo.load();
        setSnap(s);
        const me = s.members.find((m) => m.userId === userId);
        if (me) setDevice({ memberId: me.id });
      },
      resetAll: async () => {
        await repo.wipe();
        if (repo.kind === 'cloud') await localRepo.wipe();
        wipeDevice();
        setRepo(localRepo);
        setDeviceState(loadDevice());
        setSnap(emptySnapshot());
      },
    }),
    [ready, snap, device, repo, setDevice, run, unlockedAt, userId],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const v = useContext(StoreCtx);
  if (!v) throw new Error('useStore 必須在 StoreProvider 內使用');
  return v;
}

/** 目前在這台裝置上的大人（角色）與孩子 */
export function useWho() {
  const { snap, device } = useStore();
  const me = snap.members.find((m) => m.id === device.memberId) ?? null;
  const kid = snap.kids.find((k) => k.id === device.kidId) ?? snap.kids[0] ?? null;
  return { me, kid };
}
