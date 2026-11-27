# 哈比島 App（MVP v1.0.0）

親子習慣養成 App：孩子完成任務讓自己的小島長大，家長 30 秒審完。
一套 React Native（Expo SDK 58）程式碼同時產出 **Android** 與 **iOS**，資料透過 Supabase 雲端即時同步，兩個版本天生連動。

## 一、在電腦上跑起來（Windows）

1. 安裝 [Node.js LTS](https://nodejs.org/)。
2. 把這個資料夾放到 `C:\Users\E\Desktop\下班後專案\habi-island`，在該資料夾開啟「命令提示字元」。
3. 安裝套件：`npm install`
4. 啟動：`npx expo start`
5. 手機安裝 **Expo Go**（Google Play／App Store），掃描終端機出現的 QR Code 即可試用。
   - 手機與電腦需在同一個 Wi-Fi；連不上時改用 `npx expo start --tunnel`。

沒有設定雲端時，App 會以「這台裝置」模式運作，資料只存在手機上。

## 二、開啟雲端同步（Supabase）

1. 到 [supabase.com](https://supabase.com) 建立專案（免費方案即可）。
2. 後台 **SQL Editor** → 貼上 `supabase/schema.sql` 全部內容 → **Run**。
3. 後台 **Authentication → Sign In / Providers → Email**：確認 Email 登入已開啟。
   - 驗證信預設是連結，請到 **Authentication → Emails → Magic Link** 範本加入 `{{ .Token }}`，App 才收得到 6 位數驗證碼。
4. 後台 **Project Settings → API**：複製 Project URL 與 publishable key。
5. 專案根目錄複製 `.env.example` 為 `.env.local`，填入上面兩個值，重新執行 `npx expo start`。
6. 開啟 App 選「登入並同步」，建立家庭；家人在自己的手機登入後選「加入家庭」，輸入「家庭」頁顯示的邀請碼。

> `.env.local` 裡只放 publishable key（本來就是公開的）。資料庫密碼與 secret／service_role key 絕對不要放進 App。

## 三、打包安裝檔

需要 Expo 帳號：`npx eas-cli@latest login`

| 目標 | 指令 | 備註 |
| --- | --- | --- |
| Android 測試 APK | `npx eas-cli@latest build -p android --profile preview` | 下載 APK 直接安裝 |
| Android 上架 AAB | `npx eas-cli@latest build -p android --profile production` | 上傳 Google Play Console |
| iOS 上架 | `npx eas-cli@latest build -p ios --profile production` | 需 Apple 開發者帳號（US$99／年） |
| 送審 | `npx eas-cli@latest submit -p android` 或 `-p ios` | |

Android 套件名稱與 iOS Bundle ID 皆為 `com.habiisland.app`（可在 `app.json` 修改，上架後不可再改）。

## 四、版本紀錄（每個功能一個版本）

用 `git log --oneline` 或 `git tag` 查看；`git checkout v0.7.0` 可回到任一版本。

| 版本 | 內容 |
| --- | --- |
| v0.1.0 | 專案骨架、孩子端視覺系統、底部分頁 |
| v0.2.0 | 資料模型與規則、本機儲存、單元測試 |
| v0.3.0 | 新手引導（家庭、PIN、孩子、任務包、7 天試用） |
| v0.4.0 | 孩子端選人、今日任務、打卡、語音朗讀 |
| v0.5.0 | 大人端今日審核、全部通過、退回附註、手動加減星貝 |
| v0.6.0 | 任務管理與編輯 |
| v0.7.0 | 願望清單（申請兌換、提出新願望、家長核准） |
| v0.8.0 | 成長島 |
| v0.9.0 | 家長閘門（PIN、Face ID／指紋、自動上鎖） |
| v0.10.0 | 每日提醒通知 |
| v0.11.0 | 家庭成員角色、方案權益、升級頁 |
| v0.12.0 | Supabase 雲端同步、Email 登入、邀請碼加入 |
| v0.13.0 | 刪除帳號與資料 |
| v0.14.0 | Android 版設定 |
| v0.15.0 | iOS 版設定 |
| v1.0.0 | 整合版 |

## 五、尚未完成、上架前要做的事

- **內購**：目前升級頁是測試模式（開發時按訂閱直接改為家庭方案，不扣款）。上架前接 RevenueCat，並設定 webhook 更新 `families.plan`；內購需用 EAS 開發版建置測試，Expo Go 不支援。
- **v1.1 功能**（白皮書規劃）：照片佐證、連續天數與休息卡、徽章、輪值表、留言板、每週報告、主畫面小工具、照顧者簡易首頁。
- **Apple／Google 登入**：目前只有 Email 驗證碼登入；若之後加 Google 登入，iOS 必須同時提供「使用 Apple 登入」。
- **島上美術**：目前為向量示意圖，正式美術風格待定稿後替換 `src/ui/art.tsx`。
- 商店素材：截圖、隱私權政策網址、年齡分級問卷、隱私標籤／資料安全表單。

## 六、專案結構

```
src/app/        畫面（Expo Router）：(kid) 孩子端、parent 大人端、onboarding、gate、auth、join
src/domain/     資料型別、規則與異動（純函式，有單元測試）
src/data/       本機儲存、Supabase 雲端同步、全域狀態
src/lib/        PIN／生物辨識、語音、提醒、付款介面
src/ui/         主題、元件、插圖（頭像、任務圖示、成長島）
supabase/       資料庫結構與權限 SQL
```

常用檢查：`npm run typecheck`、`npm test`。
