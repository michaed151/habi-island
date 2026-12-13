import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { notice } from '@/lib/dialog';
import { newRecoveryCode } from '@/lib/platform';
import { supabase } from '@/data/supabase';
import * as A from '@/domain/actions';
import { packsFor } from '@/domain/packs';
import type { AgeBand } from '@/domain/types';
import { useStore } from '@/data/store';
import { setPin, isValidPin } from '@/lib/gate';
import { Avatar, AVATARS, type AvatarKey } from '@/ui/art';
import { BigButton, Body, Card, Chip, Field, H1, Row, Screen } from '@/ui/components';
import { colors, toyEdge } from '@/ui/theme';

const BANDS: AgeBand[] = ['3-5', '6-8', '9-12'];

export default function Onboarding() {
  const { snap, actAsParent, setDevice, device, unlockParent, userId, repoKind, flush } = useStore();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(snap.family ? (snap.kids.length ? 3 : 2) : 1);
  const [recovery, setRecovery] = useState<string | null>(null);
  const [familyName, setFamilyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [pin, setPinText] = useState('');
  const [kidName, setKidName] = useState('');
  const [avatar, setAvatar] = useState<AvatarKey>('turtle');
  const [band, setBand] = useState<AgeBand>('3-5');
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const kid = snap.kids.find((k) => k.id === device.kidId) ?? snap.kids[0];

  async function finishStep1() {
    if (!isValidPin(pin)) return notice('提醒', '請設定 4 位數字的家長 PIN 碼');
    setBusy(true);
    await setPin(pin);
    let ownerId = '';
    const ok = actAsParent((s, ctx) => {
      const r = A.createFamily(s, { familyName, ownerName, userId }, ctx);
      ownerId = r.ownerId;
      return r.snap;
    });
    setBusy(false);
    if (ok) {
      setDevice({ memberId: ownerId });
      setStep(2);
    }
  }

  function finishStep2() {
    let kidId = '';
    // createFamily 後 device.memberId 才剛設定，這裡直接帶入擁有者身分
    const ok = actAsParentWith((s, ctx) => {
      const r = A.addKid(s, { name: kidName, avatar, ageBand: band }, ctx);
      kidId = r.kidId;
      return r.snap;
    });
    if (ok) {
      setDevice({ kidId });
      setPicked(packsFor(band).slice(0, 1).map((p) => p.id));
      setStep(3);
    }
  }

  async function finishStep3(skip = false) {
    if (!skip && kid && picked.length) {
      actAsParentWith((s, ctx) => picked.reduce((acc, id) => A.applyPack(acc, kid.id, id, ctx), s));
    }
    if (repoKind === 'cloud' && supabase && snap.family) {
      // 雲端模式：等家庭寫進資料庫後，設定家長恢復碼並請家長保存
      setBusy(true);
      try {
        await flush();
        const code = newRecoveryCode();
        const { error } = await supabase.rpc('set_recovery_code', { fid: snap.family.id, code });
        if (error) throw new Error(error.message);
        setRecovery(code);
        setStep(4);
      } catch (e) {
        notice('恢復碼設定失敗', '可稍後在「大人模式 → 家庭」重新產生。\n' + String((e as Error)?.message ?? e));
        goParent();
      } finally {
        setBusy(false);
      }
      return;
    }
    goParent();
  }

  function goParent() {
    unlockParent();
    router.replace('/parent/today');
  }

  // 第一次建立家庭時 device 狀態可能還沒更新進 actAsParent 的閉包，改用快照中的擁有者
  function actAsParentWith(fn: Parameters<typeof actAsParent>[0]) {
    return actAsParent((s, ctx) => fn(s, { ...ctx, memberId: ctx.memberId ?? s.members.find((m) => m.role === 'owner')?.id ?? null }));
  }

  return (
    <Screen bg={colors.paper} padBottom={40}>
      <Text style={{ color: colors.blue, fontWeight: '800', fontSize: 15 }}>
        {step === 4 ? '最後一步' : `第 ${step} 步，共 3 步`}
      </Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? colors.blue : colors.line }} />
        ))}
      </View>

      {step === 1 && (
        <>
          <H1>歡迎來到哈比島</H1>
          <Body soft>先建立你們家。新家庭自動開通 7 天家庭方案試用，不綁卡，到期不會扣款。</Body>
          <Field label="家庭名稱" placeholder="例如：林家" value={familyName} onChangeText={setFamilyName} />
          <Field label="孩子怎麼稱呼你" placeholder="例如：媽媽" value={ownerName} onChangeText={setOwnerName} />
          <Field
            label="家長 PIN 碼（4 位數字）"
            placeholder="進入大人模式時使用"
            value={pin}
            onChangeText={(t) => setPinText(t.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            secureTextEntry
          />
          <BigButton title="下一步" onPress={finishStep1} disabled={busy || !ownerName.trim()} />
        </>
      )}

      {step === 2 && (
        <>
          <H1>加入第一個孩子</H1>
          <Field label="孩子的暱稱" placeholder="例如：小米" value={kidName} onChangeText={setKidName} />
          <Text style={{ fontWeight: '800', fontSize: 15, color: colors.ink }}>選一個好朋友</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            {AVATARS.map((a) => (
              <Pressable
                key={a.key}
                accessibilityRole="button"
                accessibilityLabel={a.label}
                accessibilityState={{ selected: avatar === a.key }}
                onPress={() => setAvatar(a.key)}
                style={{ borderRadius: 44, borderWidth: 4, borderColor: avatar === a.key ? colors.blue : 'transparent' }}
              >
                <Avatar kind={a.key} size={72} />
              </Pressable>
            ))}
          </Row>
          <Text style={{ fontWeight: '800', fontSize: 15, color: colors.ink }}>年齡</Text>
          <Row>
            {BANDS.map((b) => (
              <Chip key={b} label={`${b.replace('-', '–')} 歲`} active={band === b} onPress={() => setBand(b)} />
            ))}
          </Row>
          <BigButton title="下一步" onPress={finishStep2} disabled={!kidName.trim()} />
        </>
      )}

      {step === 3 && kid && (
        <>
          <H1>幫{kid.name}選任務包</H1>
          <Body soft>先套用，之後隨時可以改任務和星貝數。</Body>
          {packsFor(kid.ageBand).map((p) => {
            const on = picked.includes(p.id);
            return (
              <Pressable
                key={p.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => setPicked(on ? picked.filter((x) => x !== p.id) : [...picked, p.id])}
                style={[
                  { borderRadius: 20, padding: 16, backgroundColor: colors.paper, borderWidth: on ? 3 : 2, borderColor: on ? colors.blue : colors.line },
                ]}
              >
                <Text style={{ fontSize: 18, fontWeight: '900', color: colors.ink }}>{p.name}</Text>
                <Text style={{ fontSize: 15, color: colors.inkSoft }}>{p.tasks.map((t) => t.name).join('、')}</Text>
              </Pressable>
            );
          })}
          <Card bg="#E2F2E8" edge="#BFE3C9">
            <Body>已開通 7 天家庭方案試用：大人、孩子不限，不綁卡。到期會回到免費版，小島與紀錄都保留。</Body>
          </Card>
          <BigButton title={picked.length ? `完成，套用 ${picked.length} 個任務包` : '完成'} onPress={() => finishStep3()} disabled={busy} />
          <BigButton
            title="先跳過，之後再設定"
            kind="ghost"
            onPress={() => finishStep3(true)}
          />
        </>
      )}

      {step === 4 && recovery && snap.family && (
        <>
          <H1>請截圖保存這兩組代碼</H1>
          <Body>換手機、刪掉 App 或清除瀏覽器資料時，要用它們找回你們家的資料。這是唯一的方法。</Body>
          <Card bg="#FFF4DC" edge="#F1DFB6">
            <Body soft>家庭代碼（也是邀請家人用的邀請碼）</Body>
            <Text selectable style={{ fontSize: 32, fontWeight: '900', letterSpacing: 4, color: colors.ink }}>{snap.family.inviteCode}</Text>
            <Body soft>家長恢復碼（只給自己，不要給其他人）</Body>
            <Text selectable style={{ fontSize: 32, fontWeight: '900', letterSpacing: 4, color: colors.ink }}>{recovery}</Text>
          </Card>
          <BigButton title="我已截圖保存" onPress={goParent} />
        </>
      )}
    </Screen>
  );
}
