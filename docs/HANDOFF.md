# se-bolan-amortering 接手紀錄

## 施工前查核與適用條件

- **查核日期**：2026-12-27（第三期國家特化 App 產線首建 `v001 · Beta`）
- **地區分類**：**(A) 類硬法規／硬格式地區限定** · ISO 3166-1 alpha-2：**`data-region="SE"`**（Sweden）
- **適用範圍與豁免**：依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，Beta 期產品內文 UI 採 **瑞典文（`sv`）與英文（`en`）**，其餘首選語系自動回退 `en`（`sv-*` 回退 `sv`）；`#language` 依 `R127` 收折於「？」彈窗頂端；`tools/directory-names.json` 已填齊全部 18 語系簡短在地名稱。
- **法規常數與免責（`R130`）**：`calc.js` 導出 `LAW_META`（`region: 'SE'`, `taxYear: '2025-2026'`, `effectiveFrom: '2018-03-01'`, `reviewDue: '2027-01-01'`），系統日期超過 `reviewDue` 時顯示低調黃色警示條 `#lawReviewBanner` 並保持開放試算；結果區與「？」均具備免責三要素。
- **R053 分享歸類**：含結果對比與試算參數分享動機，依 R053 將 `#shareBtn` 放於結果區高動機處（手機 Tab 1 底部亦設 `#mobileShareBtn`），使用僅留本機端之 `#fragment` URL 與摘要文字；`#moreApps` 依 `R110` 只放「？」彈窗底部。

## 預覽編號與歷史版本

- **版本標記**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，頁首顯示 `v001 · Beta by TaiOne`）。
- **歷史版本**：首發 `v001 · Beta`，`history/index.json` 為 `[]`，`tools/blocked-versions.json` 為 `[]`。

## 獨立評審團 2.1 驗收結果（雙端實機截圖閉環）

- **最終體質分數**：**`93 / 100`**（第 2 輪複驗達標 `≥ 90` 精品線，**零 P0 / 零 P1**）
- **合規底線燈號**：R105 / R110 / R099 / R053 / R127 / R130 / R203 **全 Pass**。
- **實機雙端數據**（無頭 Edge CDP 隔離 Context）：
  - 桌機 `1280×800`（`sv`）：`shRatio = 1.07`、`headerHeight = 44px`、`overflowX = false`（左輸右算一屏收盡）
  - 手機 `390×844` Tab 1（`en`）：`shRatio = 1.03`、`headerHeight = 44px`、`overflowX = false`
  - 手機 `390×844` Tab 2（`en`）：`shRatio = 1.36`、`headerHeight = 44px`、`overflowX = false`
- **第 1 → 第 2 輪閉環修繕摘要**：修復英文模式千分位逗號在 `parseSekToOre()` 誤判小數點的 P0 Bug、簡化手機 Tab 2 LTV 進度條刻度防字元重疊（P1）、還原全域 `[hidden] { display: none !important; }` 防 `@media print` 印出隱藏橫幅（P1）、在地化收入單位 `kr/år` / `kr/yr` 並收緊桌機密度。

## 自動化測試結果

- `node tools/prepare-preview.mjs`：PASS（`Preview v001`，同步建置 `offline.html`）
- `node --test tools/verify.mjs`：20/20 PASS（含 `sv`/`en` 回退、18 語公開名稱、`LAW_META` 與跨年度比對、`Date.UTC` 里程碑、7 組千分位／小數格式解析、LTV/DTI 臨界值、30%/21% *Ränteavdrag* 零尾差守恆、離線單檔、`sw.js`、GoatCounter、無孤兒控件）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs se-bolan-amortering --strict`：PASS（**0 error / 0 warn**）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs se-bolan-amortering`：PASS（**8/8 gates**）

## 公開清單 18 語系簡介草稿（R040）

| 語系 | 公開名稱 | 一句話自然簡介 |
| --- | --- | --- |
| `en` | Sweden Mortgage Amortization (SE) | Calculate Swedish Finansinspektionen mortgage amortization (1%/2%/+1%) and 30%/21% interest tax relief offline. |
| `zh-TW` | 瑞典房貸強制還本規則 (SE) | 離線試算瑞典金融監管局房貸強制還本比率（>50%/70% 貸放比與 >4.5 倍所得加碼）及 30%/21% 利息抵稅。 |
| `zh-CN` | 瑞典房贷强制还本规则 (SE) | 离线测算瑞典金融监管局房贷强制还本比例（>50%/70% 贷放比与 >4.5 倍收入附加）及 30%/21% 利息抵税。 |
| `ja` | スウェーデン住宅ローン返済義務 (SE) | スウェーデン金融監督庁の住宅ローン強制元本返済率（LTV・DTI 4.5倍基準）と 30%/21% 利子控除をオフライン試算。 |
| `ko` | 스웨덴 주택담보대출 상환 의무 (SE) | 스웨덴 금융감독청 기준 주택담보대출 의무 원금 상환율(LTV·소득 4.5배 초과)과 30%/21% 이자 세액공제를 오프라인으로 계산합니다. |
| `es` | Amortización hipotecaria Suecia (SE) | Calcula sin conexión la amortización obligatoria en Suecia (1%/2%/+1% según LTV e ingresos) y la deducción fiscal del 30%/21%. |
| `pt` | Amortização imobiliária Suécia (SE) | Calcule offline a amortização obrigatória na Suécia (1%/2%/+1% por LTV e renda) e a dedução fiscal de juros de 30%/21%. |
| `fr` | Amortissement hypothécaire Suède (SE) | Calculez hors ligne l'amortissement obligatoire en Suède (1%/2%/+1% selon LTV et revenu) et la déduction d'intérêts de 30%/21%. |
| `de` | Tilgungsrechner Schweden (SE) | Berechnen Sie offline die schwedische Pflicht-Tilgung (1%/2%/+1% nach Beleihung und Einkommen) samt 30%/21% Steuerabzug. |
| `it` | Ammortamento mutuo Svezia (SE) | Calcola offline l'ammortamento obbligatorio in Svezia (1%/2%/+1% su LTV e reddito) e la detrazione interessi del 30%/21%. |
| `ru` | Амортизация ипотеки Швеции (SE) | Офлайн-расчёт обязательного погашения ипотеки в Швеции (1%/2%/+1% по LTV и доходу) и налогового вычета 30%/21%. |
| `tr` | İsveç Konut Kredisi Amortismanı (SE) | İsveç konut kredisi zorunlu anapara ödeme oranını (%1/%2/+%1) ve %30/%21 faiz vergi indirimini çevrimdışı hesaplayın. |
| `ar` | حاسبة سداد الرهن العقاري السويد (SE) | احسب دون إنترنت نسبة سداد أصل الرهن العقاري الإلزامي في السويد (%1/%2/+%1) والخصم الضريبي للفوائد بنسبة %30/%21. |
| `hi` | स्वीडन होम लोन चुकौती नियम (SE) | स्वीडन के अनिवार्य होम लोन मूलधन भुगतान नियम (1%/2%/+1% LTV व आय सीमा) और 30%/21% ब्याज कर छूट की ऑफ़लाइन गणना करें। |
| `bn` | সুইডেন গৃহঋণ পরিশোধ নিয়ম (SE) | সুইডেনের বাধ্যতামূলক গৃহঋণ মূলধন পরিশোধ হার (১%/২%/+১%) এবং ৩০%/২১% সুদ কর ছাড় অফলাইনে হিসাব করুন। |
| `id` | Aturan Cicilan KPR Swedia (SE) | Hitung offline kewajiban cicilan pokok KPR Swedia (1%/2%/+1% sesuai LTV & rasio utang) serta potongan pajak bunga 30%/21%. |
| `vi` | Quy tắc trả gốc vay nhà Thụy Điển (SE) | Tính ngoại tuyến tỷ lệ trả gốc vay nhà bắt buộc tại Thụy Điển (1%/2%/+1% theo LTV & thu nhập) cùng khấu trừ thuế lãi 30%/21%. |
| `th` | เกณฑ์ผ่อนเงินต้นสินเชื่อบ้านสวีเดน (SE) | คำนวณอัตราผ่อนเงินต้นสินเชื่อบ้านภาคบังคับของสวีเดน (1%/2%/+1% ตาม LTV และรายได้) พร้อมลดหย่อนภาษีดอกเบี้ย 30%/21% แบบออฟไลน์ |

## GitHub 發布狀態與共用清單

- **Local 測試清單**：已透過 `node C:\projects\webApp\webapp-kit\tools\catalog.mjs --add se-bolan-amortering "SE Amorteringskrav Calc"` 登記。
- **遠端 GitHub 狀態**：本機已於 `main` 完成乾淨 commit，尚未建倉與推送 — **待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**。

## 已知限制與下一步

- 實機待測：iPhone Safari / Android Chrome 主畫面安裝、實機 A4 列印 PDF 版面。
- 轉正前須補：依 `PERSONA-QA.md` 執行 5 角色黑盒假人驗貨並補齊全 18 語系 UI（目前為 `v001 · Beta` 雙語 `sv`/`en` 豁免）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T15:25:06.054Z
- **GitHub 儲存庫**：https://github.com/peterkuo/se-bolan-amortering（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/se-bolan-amortering/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs se-bolan-amortering --sync --queue` 投遞至 `webApps` 待合批收錄。

## 2026-12-28 · v002 Beta · 修繕交接

- 瑞典 2026-04 新購和增貸分別使用 90% 與 80%，移除新貸收入加碼，保留舊約說明。按逐月餘額限制本金與利息，統一零值欄位。重測 50%／70%、BRF 80% 與 88.6%、本金 0／500／1000／1001。依據 https://data.riksdagen.se/dokument/sfs-2026-226.html 月份限 2018-03 至 2100-12，空白、無效草稿與零房價停止顯示及分享，套用情境可復原。
- 保留 v001 歷史及 Beta 語系，修復版僅本機提交。待獨立驗收通過後由發布員更新 Pages 與上架。
- verify 與回歸 23 項通過，strict lint 0 error / 0 warn，smoke 8/8。Edge 1280×800、390×844 觸控模擬與單檔截圖，2.1 內評 92 分，零 P0／P1。
- R105、R110、R099、R053、R203 通過。輸入即顯示月額，手機一鍵查看計畫。P2 進階摘要仍提及月份，短暫提示可能覆蓋標題。
