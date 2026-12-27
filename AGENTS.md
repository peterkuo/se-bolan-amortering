# se-bolan-amortering 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes se-bolan-amortering`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。討論定案、出現隱性技術取捨、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄重點並定期壓縮；使用者說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護，不在多個專案重複改寫。
- App 交付內容修改後先核對 origin/main，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs se-bolan-amortering --strict` 與 `node ../webapp-kit/tools/stability-smoke.mjs se-bolan-amortering`，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。

## 本專案特有規格與核准例外

- **(A) 類硬法規／硬格式地區限定（`SE`）**：
  - 地區代碼（ISO 3166-1 alpha-2）：`SE`（`index.html` 標記 `data-region="SE"`，公開清單 `webApps` 須標記 `data-region="SE"`）。
  - 依據瑞典 Finansinspektionen（FFFS 2016:16 / FFFS 2018:3）房貸強制還本規則（LTV >50% 1%、>70% 2%、85% *bolånetak*、DTI >4.5× +1%、新成屋 5 年例外）與 Skatteverket 房貸利息抵稅（*Ränteavdrag* 30% 至 100,000 SEK／人，超過 21%），純邏輯 `calc.js` 導出 `LAW_META` 並具跨 `reviewDue` 黃條提醒，結果區與「？」齊備免責三要素。
- **介面語系豁免（Beta／(A) 類地區限定）**：
  - 依 `webapp-kit/languages.md`「(A) 類硬地區限定 App 免硬翻 18 語系 UI 豁免條款」，Beta 期 UI 僅維護 **瑞典文（`sv`）與英文（`en`）**，其餘首選語系自動回退至 `en`（`sv-*` 回退至 `sv`）；`#language` 依 `R127` 收折於「？」彈窗頂端。
  - `tools/directory-names.json` 完整維護全部 18 語系簡短公開名稱並標示瑞典／SE，供 `webApps` 公開清單收錄。
- **Beta 發表標記**：目前為 `v001 · Beta`（`version.js` 維持 `const RELEASE = 'v001';`，頁首純文字 `v001 · Beta by TaiOne`）。摘 `Beta` 轉正式版前須依 `PERSONA-QA.md` 完成 5 角色黑盒驗貨並補齊全 18 語系 UI。
