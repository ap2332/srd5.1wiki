# D&D SRD 5.1 MediaWiki

這個網站使用 MediaWiki 1.43 和內建的經典 Vector 外觀，包含十個章節索引、分類、條目、搜尋、編輯與歷史紀錄。SRD 正文保留英文。

## 用 Docker 啟動

1. 安裝並啟動 Docker Desktop 或 Docker Engine 與 Compose。
2. 在 `compose.yaml` 同一個目錄建立 `.env`，寫入 `WIKI_ADMIN_PASSWORD=你的管理員密碼`。請使用至少 12 個字元並將 `.env` 保留在自己的機器上。
3. 在該目錄執行 `docker compose up --build -d`。第一次啟動會建置 SQLite 資料庫並匯入內容。可用 `docker compose logs -f wiki` 查看進度。
4. 開啟 <http://localhost:8080>。用 `Admin` 與設定的密碼登入即可編輯。一般讀者可以搜尋和瀏覽。
5. `docker compose down` 會停止網站，條目修改和帳號會保存在 Docker 的 `wiki-data` 資料卷。再次啟動時會沿用該資料卷。

## 匯入現有 MediaWiki

可在管理員的 `Special:Import` 上傳 `srd.xml`，也可以在 MediaWiki 根目錄執行 `php maintenance/run.php importDump /path/to/srd.xml`。匯入會加入 `MediaWiki:Mainpage` 與 `MediaWiki:Sidebar`，在使用中的站台請先確認是否要採用這兩個頁面。若要沿用經典外觀，安裝並載入 Vector 後設定 `$wgDefaultSkin = 'vector';`。

## 來源

- [oldmanumby/dnd.srd.5.1](https://github.com/oldmanumby/dnd.srd.5.1/tree/cecde944c90b50e630aad031b76af35933805013)
- [Wizards of the Coast SRD](https://dnd.wizards.com/resources/systems-reference-document)
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Dice D20 by Fonticons, Inc.](https://fontawesome.com/icons/dice-d20)，採 CC BY 4.0 授權。

`convert.mjs` 可用 Node.js、Git 和 Pandoc 從原始 checkout 重建 XML。執行 `node convert.mjs <checkout> <pandoc-executable> srd.xml`。
