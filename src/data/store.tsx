import * as Crypto from 'expo-crypto';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { RuleError } from '@/domain/actions';
import { emptySnapshot, type Ctx, type Snapshot } from '@/domain/types';
import { loadDevice, saveDevice, wipeDevice, type DeviceState } from './device';
import { localRepo } from './localRepo';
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
  /** 大人模式是否已解鎖（只存在記憶體，App 進背景或閒置 5 分鐘後自動上鎖） */
  parentUnlocked: boolean;
  unlockParent: () => void;
  lockParent: () => void;
  resetAll: () => Promise<void>;
}

const StoreCtx = createContext<StoreValue | null>(null);

export function StoreProvider({ children, initialRepo = localRepo }: { children: React.ReactNode; initialRepo?: Repo }) {
  const [repo, setRepo] = useState<Repo>(initialRepo);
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
  snapRef.current = snap;

  useEffect(() => {
    let off = () => {};
    let alive = true;
    (async () => {
      const s = await repo.load();
      if (!alive) return;
      setSnap(s);
      setReady(true);
      off = repo.subscribe((remote) => setSnap(remote));
    })();
    return () => {
      alive = false;
      off();
    };
  }, [repo]);

  const setDevice = useCallback((patch: Partial<DeviceState>) => {
    setDeviceState((d) => {
      const next = { ...d, ...patch };
      saveDevice(next);
      return next;
    });
  }, []);

  const run = useCallback(
    (fn: Mutation, memberId: string | null) => {
      const prev = snapRef.current;
      try {
        const next = fn(prev, { now: new Date(), id: () => Crypto.randomUUID(), memberId });
        if (next === prev) return true;
        snapRef.current = next;
        setSnap(next);
        repo.save(prev, next).catch((e) => {
          Alert.alert('同步失敗', '資料已先存在這台裝置，網路恢復後請再試一次。\n' + String(e?.message ?? e));
        });
        return true;
      } catch (e) {
        if (e instanceof RuleError) Alert.alert('提醒', e.message);
        else Alert.alert('發生錯誤', String((e as Error)?.message ?? e));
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
      resetAll: async () => {
        await repo.wipe();
        wipeDevice();
        setDeviceState(loadDevice());
        setSnap(emptySnapshot());
      },
    }),
    [ready, snap, device, repo, setDevice, run, unlockedAt],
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
