# se-bolan-amortering 專案知識庫

> 最後壓縮日期：2026-12-27
> 本檔為 `se-bolan-amortering` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓準備在瑞典購屋或持有瑞典房貸（*bolån*）的借款人，在單一極簡離線頁面上，即時試算 Finansinspektionen 強制還本比率（0%–3%）、Skatteverket 利息抵稅（30%/21%）與降級至 70%/50% LTV 的里程碑年份。

### 🏛️ 不可動憲法原則
- **(A) 類硬法規地區限定（`SE`）**：僅適用瑞典法規（`data-region="SE"`），Beta 期 UI 僅維護 `sv` + `en`（其餘回退 `en`），`tools/directory-names.json` 維持 18 語系。
- **100% 本機零上傳**：房價、貸款、收入與模擬參數僅存於 `localStorage` 與隱私 `#fragment`，絕不寫入網址查詢參數、統計或發送任何外部請求。
- **精算零尾差與誠實免責**：採整數 *öre* 與交叉相乘判定臨界點，時間里程碑採 `Date.UTC()`；結果區與「？」均完整標示免責三要素與 `LAW_META`。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「Sweden Finansinspektionen mortgage amortization rules: 1% (>50% LTV), 2% (>70% LTV), +1% extra if loan > 4.5x gross annual income, plus 30% interest deduction」（國家特化 App 發想員第三期全自動產線派工 `v001 · Beta`）

## 💡 第二層：給人看的技術真相與決策依據

- **2026-12-27｜瑞典 *Ränteavdrag*（2025–2026）區分有擔保房貸與無擔保信貸**：2025–2026 年瑞典逐步取消無擔保信貸（*blancolån*）利息抵稅，但具備不動產抵押的 *bolån* 仍維持完整 **30%**（每人每年淨利息 100,000 kr 以內）與 **21%**（超過 100,000 kr 部分）抵稅，故預設與說明明確限定為房貸（*bolån*），並提供 `1 låntagare (100k)` / `2 låntagare (200k)` 切換。
- **2026-12-27｜*Amorteringsgrundande värde* 五年鎖定期與降級規則**：依 FFFS 2016:16，房屋鑑價（*omvärdering*）每 5 年方能重估一次，但借款人透過持續還本將貸款餘額降至原鑑價 70% 或 50% 以下時即可調降還本級距；新成屋（*nyproduktion*）依 11 § 可申請前 5 年免強制還本（以收折開關處理）。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-27`｜`calc.js` 全面以整數 *öre*（1 kr = 100 öre）與整數交叉相乘（`loanOre * 100 > propertyOre * 70`、`loanOre * 10 > grossIncomeOre * 45`）判定 50%/70%/85% 與 4.5× 邊界，消除浮點精度誤判；並確保 `monthlyNetOre + monthlyTaxRefundOre === monthlyGrossOre` 零尾差守恆。
- `2026-12-27`｜手機 `390×844` 採兩語意分頁＋頂部即時摘要條 `.mobile-kpi-strip`，確保輸入時不需切換分頁即可看見即時還本率與月淨支出。

### 踩坑與解法
- `2026-12-27`｜評審團 2.1 第 1 輪發現：`en-GB` 格式的千分位逗號（`"3,500,000"`、`"500,000"`）在 `parseSekToOre()` 舊版邏輯中會被誤判為小數點導致數值縮水千倍；改為辨識多逗號與 `,\d{3}$` 結尾千分位並補入 `verify.mjs` 7 組跨語系解析單元測試。
- `2026-12-27`｜R105 `[hidden] { display: none !important; }` 若限縮於 `@media screen` 且 `@media print` 未重申，會使隱藏的 `.fatal-banner`（`display: flex`）在列印時露出；改回全域 `[hidden] { display: none !important; }` 且 `@media print` 不覆蓋 `[hidden]`，同時通過 `stability-lint --strict` 0 warn 與安全列印。

### 🚫 故意不做／已否決方案
- `2026-12-27`｜不將語言切換 `#language` 放入 `<header>`，維持手機頂列 44px 單行不擠壓。
- `2026-12-27`｜Beta 期先不硬翻 18 語系 UI，依 `(A)` 類豁免維持 `sv` + `en`，轉正時再補齊全 18 語。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）

- 2026-12-28 · v002 · 瑞典 2026-04 新購和增貸分別使用 90% 與 80%，移除新貸收入加碼，保留舊約說明。按逐月餘額限制本金與利息，統一零值欄位。重測 50%／70%、BRF 80% 與 88.6%、本金 0／500／1000／1001。依據 https://data.riksdagen.se/dokument/sfs-2026-226.html 月份限 2018-03 至 2100-12，空白、無效草稿與零房價停止顯示及分享，套用情境可復原。
