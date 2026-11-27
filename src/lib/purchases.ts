// 付款介面：上架版會接 RevenueCat（需開發版建置，Expo Go 不支援內購）。
// 目前是測試模式：開發時按下訂閱會直接把家庭改成「家庭方案」，方便測完整流程。
export const PRODUCTS = {
  yearly: { id: 'habi_family_yearly', price: 'NT$890／年', note: '約 NT$74／月・省 25%' },
  monthly: { id: 'habi_family_monthly', price: 'NT$99／月', note: '隨時可取消' },
} as const;

export type ProductKey = keyof typeof PRODUCTS;

export const purchasesReady = false; // 接好 RevenueCat 後改為 true

export async function purchase(_key: ProductKey): Promise<{ ok: boolean; testMode: boolean }> {
  if (!purchasesReady) return { ok: __DEV__, testMode: true };
  return { ok: false, testMode: false };
}

export async function restore(): Promise<{ ok: boolean; testMode: boolean }> {
  return { ok: false, testMode: !purchasesReady };
}
