# D&D SRD 5.1 MediaWiki

這個網站採用 MediaWiki 1.43 和內建的經典 Vector 外觀。網站包含十個章節索引、分類和條目，支援搜尋、編輯及查閱歷史紀錄。SRD 正文保留英文。

## 用 Docker 啟動

1. 安裝 Docker Desktop，或安裝 Docker Engine 與 Compose。
2. 啟動 Docker。
3. 在 `compose.yaml` 所在的目錄建立 `.env`。
4. 在 `.env` 寫入 `WIKI_ADMIN_PASSWORD=你的管理員密碼`。密碼須有至少 12 個字元。請將 `.env` 保留於自己的裝置上。
5. 在同一個目錄執行 `docker compose up --build -d`。第一次啟動時，系統會建立 SQLite 資料庫並匯入內容。執行 `docker compose logs -f wiki` 即可查看進度。
6. 開啟 <http://localhost:8080>。使用 `Admin` 與設定的密碼登入，即可編輯。一般讀者無須登入即可搜尋和瀏覽。
7. 如需停止網站，執行 `docker compose down`。系統會將條目修改和帳號保存在 Docker 的 `wiki-data` 資料卷。再次啟動時，系統會沿用該資料卷。

## 匯入現有 MediaWiki

選擇下列其中一種匯入方式：

- 以管理員身分前往 `Special:Import`。上傳 `srd.xml`。
- 在 MediaWiki 根目錄執行 `php maintenance/run.php importDump /path/to/srd.xml`。

匯入時會加入 `MediaWiki:Mainpage` 與 `MediaWiki:Sidebar`。如果站台已在使用中，請先確認是否要採用這兩個頁面。

若要沿用經典外觀，請安裝 Vector 並載入它。接著設定 `$wgDefaultSkin = 'vector';`。

## 來源

- [oldmanumby/dnd.srd.5.1](https://github.com/oldmanumby/dnd.srd.5.1/tree/cecde944c90b50e630aad031b76af35933805013)
- [Wizards of the Coast SRD](https://dnd.wizards.com/resources/systems-reference-document)
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Dice D20 by Fonticons, Inc.](https://fontawesome.com/icons/dice-d20)，採 CC BY 4.0 授權。

## 重建 XML

`convert.mjs` 使用 Node.js、Git 和 Pandoc 從原始簽出目錄（checkout）重建 XML。執行 `node convert.mjs <checkout> <pandoc-executable> srd.xml`。
