import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { confirm, notice } from '@/lib/dialog';
import * as A from '@/domain/actions';
import { can, canAddAdult, canAddKid, entitlement, kidLocked } from '@/domain/logic';
import { ROLE_LABEL, type AgeBand, type Role } from '@/domain/types';
import { useStore, useWho } from '@/data/store';
import { clearPin, isValidPin, setPin } from '@/lib/gate';
import { disableReminders, enableReminders, remindersSupported } from '@/lib/notify';
import { newRecoveryCode } from '@/lib/platform';
import { supabase } from '@/data/supabase';
import { Avatar, AVATARS, type AvatarKey } from '@/ui/art';
import { Badge, BigButton, Body, Card, Chip, Field, H2, Row, Screen } from '@/ui/components';
import { BackToKids, ParentTitle } from '@/ui/ParentBits';
import { colors } from '@/ui/theme';

export default function ParentFamily() {
  const { snap, device, setDevice, actAsParent, repoKind, resetAll } = useStore();
  const { me } = useWho();
  const now = new Date();
  const e = entitlement(snap.family, now);
  const isOwner = can(me?.role ?? null, 'manageMembers', snap.family);
  const mayEdit = can(me?.role ?? null, 'editRules', snap.family);

  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<Exclude<Role, 'owner'>>('coparent');
  const [kidName, setKidName] = useState('');
  const [kidAvatar, setKidAvatar] = useState<AvatarKey>('crab');
  const [kidBand, setKidBand] = useState<AgeBand>('6-8');
  const [newPin, setNewPin] = useState('');

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <ParentTitle title="家庭" family={snap.family} />

      <Card bg="#E3EFF9" edge="#C4D9EB">
        <Text style={{ fontSize: 13, color: '#3D5266' }}>目前方案</Text>
        <H2>{e.inTrial ? `家庭方案試用・剩 ${e.trialDaysLeft} 天` : e.isFamily ? '家庭方案' : '免費版'}</H2>
        <Body>
          {e.inTrial
            ? '大人、孩子不限・不綁卡。到期不扣款，回到免費版（1 位大人、1 位孩子），小島與紀錄都保留。'
            : e.isFamily
              ? '大人與孩子不限人數。'
              : '免費版：1 位大人、1 位孩子。其他家人與孩子的資料都保留，升級後立即恢復。'}
        </Body>
        {snap.family?.plan !== 'family' && isOwner && <BigButton title="升級家庭方案" onPress={() => router.push('/parent/upgrade')} />}
      </Card>

      <Card>
        <H2>大人</H2>
        {snap.members.map((m) => (
          <Row key={m.id}>
            <Text style={{ flex: 1, fontSize: 16, color: colors.ink }}>
              {m.name}
              {m.id === me?.id ? '（你）' : ''}
            </Text>
            <Badge text={m.status === 'invited' ? `邀請中・${ROLE_LABEL[m.role]}` : ROLE_LABEL[m.role]} bg="#E3EFF9" fg="#164F80" />
            {isOwner && m.role !== 'owner' && (
              <BigButton
                title="移除"
                kind="danger"
                small
                onPress={async () => {
                  if (await confirm('移除家人', `確定移除「${m.name}」？`, '移除', true)) actAsParent((s, ctx) => A.removeMember(s, m.id, ctx));
                }}
              />
            )}
          </Row>
        ))}
        {isOwner && snap.family && repoKind === 'cloud' && (
          <View style={{ backgroundColor: '#FFF4DC', borderRadius: 16, padding: 12 }}>
            <Text style={{ fontSize: 14, color: colors.ink }}>家人在自己手機安裝哈比島，選「加入家庭」並輸入邀請碼：</Text>
            <Text selectable style={{ fontSize: 28, fontWeight: '900', letterSpacing: 4, color: colors.ink }}>{snap.family.inviteCode}</Text>
            <BigButton
              title="重新產生家長恢復碼"
              kind="ghost"
              small
              onPress={async () => {
                if (!(await confirm('重新產生恢復碼', '舊的恢復碼會失效。新的恢復碼請截圖保存。', '產生'))) return;
                const code = newRecoveryCode();
                const { error } = await supabase!.rpc('set_recovery_code', { fid: snap.family!.id, code });
                if (error) notice('產生失敗', error.message);
                else notice('新的家長恢復碼', `家庭代碼：${snap.family!.inviteCode}\n恢復碼：${code}\n\n請截圖保存，只給自己。`);
              }}
            />
          </View>
        )}
        {isOwner &&
          (canAddAdult(snap, now) ? (
            <View style={{ gap: 8 }}>
              <Field label="新增家人的稱呼" value={memberName} onChangeText={setMemberName} placeholder="例如：爸爸、阿嬤" />
              <Row>
                <Chip label="共同家長" active={memberRole === 'coparent'} onPress={() => setMemberRole('coparent')} />
                <Chip label="照顧者" active={memberRole === 'caregiver'} onPress={() => setMemberRole('caregiver')} />
              </Row>
              <BigButton
                title="邀請家人"
                kind="plain"
                small
                disabled={!memberName.trim()}
                onPress={() => actAsParent((s, ctx) => A.addMember(s, { name: memberName, role: memberRole }, ctx)) && setMemberName('')}
              />
            </View>
          ) : (
            <Body soft>免費版只能有 1 位大人，升級家庭方案即可邀請更多家人。</Body>
          ))}
        {isOwner && (
          <Row style={{ justifyContent: 'space-between' }}>
            <Body style={{ flex: 1 }}>照顧者可以審核打卡</Body>
            <Switch
              accessibilityLabel="照顧者可以審核打卡"
              value={!!snap.family?.caregiverCanApprove}
              onValueChange={(v) => {
                actAsParent((s, ctx) => A.setCaregiverCanApprove(s, v, ctx));
              }}
            />
          </Row>
        )}
      </Card>

      <Card>
        <H2>孩子</H2>
        {snap.kids.map((k) => (
          <Row key={k.id}>
            <Avatar kind={k.avatar} size={40} />
            <Text style={{ flex: 1, fontSize: 16, color: colors.ink }}>
              {k.name}・{k.ageBand.replace('-', '–')} 歲
            </Text>
            {kidLocked(snap, k, now) && <Badge text="需升級" bg="#FFF0EA" fg="#8A3A1E" />}
          </Row>
        ))}
        {mayEdit &&
          (canAddKid(snap, now) ? (
            <View style={{ gap: 8 }}>
              <Field label="新增孩子暱稱" value={kidName} onChangeText={setKidName} placeholder="例如：小安" />
              <Row>
                {AVATARS.map((a) => (
                  <Pressable
                    key={a.key}
                    accessibilityRole="button"
                    accessibilityLabel={a.label}
                    accessibilityState={{ selected: kidAvatar === a.key }}
                    onPress={() => setKidAvatar(a.key)}
                    style={{ borderRadius: 30, borderWidth: 3, borderColor: kidAvatar === a.key ? colors.blue : 'transparent' }}
                  >
                    <Avatar kind={a.key} size={52} />
                  </Pressable>
                ))}
              </Row>
              <Row>
                {(['3-5', '6-8', '9-12'] as AgeBand[]).map((b) => (
                  <Chip key={b} label={`${b.replace('-', '–')} 歲`} active={kidBand === b} onPress={() => setKidBand(b)} />
                ))}
              </Row>
              <BigButton
                title="加入孩子"
                kind="plain"
                small
                disabled={!kidName.trim()}
                onPress={() => actAsParent((s, ctx) => A.addKid(s, { name: kidName, avatar: kidAvatar, ageBand: kidBand }, ctx).snap) && setKidName('')}
              />
            </View>
          ) : (
            <Body soft>免費版只能有 1 位孩子，升級家庭方案即可加入更多孩子。</Body>
          ))}
      </Card>

      <Card>
        <H2>設定</H2>
        {remindersSupported ? (
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>每日任務提醒</Text>
            <Body soft>早上 7:30、放學 16:30、睡前 20:00，晚上 9 點提醒你審核</Body>
          </View>
          <Switch
            accessibilityLabel="每日任務提醒"
            value={device.remindersOn}
            onValueChange={async (on) => {
              if (on) {
                const ok = await enableReminders();
                if (!ok) notice('無法開啟提醒', '請到手機設定允許哈比島傳送通知。');
                setDevice({ remindersOn: ok });
              } else {
                await disableReminders();
                setDevice({ remindersOn: false });
              }
            }}
          />
        </Row>
        ) : (
          <Body soft>每日提醒目前只有 Android App 提供，iPhone 網頁版會在下一版加入。</Body>
        )}
        <Field label="更換家長 PIN 碼（4 位數字）" value={newPin} onChangeText={(t) => setNewPin(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" secureTextEntry />
        <BigButton
          title="更新 PIN 碼"
          kind="plain"
          small
          disabled={!isValidPin(newPin)}
          onPress={async () => {
            await setPin(newPin);
            setNewPin('');
            notice('已更新', '下次進入大人模式請使用新的 PIN 碼。');
          }}
        />
      </Card>

      <Card bg="#FFF6F3" edge="#F1C3B9">
        <H2>刪除帳號與資料</H2>
        <Body soft>
          {isOwner
            ? '會刪除這個家庭的所有孩子、任務、打卡、星貝與願望紀錄' + (repoKind === 'cloud' ? '，以及你的登入帳號。其他家人也將無法再看到這些資料。' : '。')
            : '你會退出這個家庭' + (repoKind === 'cloud' ? '並刪除你的登入帳號。' : '。')}
          無法復原。
        </Body>
        <BigButton
          title={isOwner ? '刪除帳號與所有資料' : '退出並刪除我的帳號'}
          kind="danger"
          small
          onPress={async () => {
            if (!(await confirm('確定要刪除嗎？', '刪除後無法復原。', '永久刪除', true))) return;
            try {
              await disableReminders();
              await clearPin();
              await resetAll();
              router.replace('/');
            } catch (e) {
              notice('刪除失敗', String((e as Error)?.message ?? e));
            }
          }}
        />
      </Card>

      <BackToKids />
    </Screen>
  );
}
