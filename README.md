# CineBook 電影訂票系統

電影訂票系統：涵蓋登入、選電影、選場次、選位到完成訂單的完整流程，並處理多人同時選位的資料一致性，包括座位不重複售出、未付款自動釋放、畫面即時同步。

- 線上 Demo：https://movie-app-dun-ten.vercel.app
- 測試帳號：
  - demo1@cinebook.test／111111
  - demo2@cinebook.test／222222

> 後端使用免費方案，閒置太久會休眠。第一次打開時如果畫面上方出現「伺服器啟動中」，大約等 1 分鐘就會恢復正常。

## 功能

- 即時搜尋電影（含 debounce 防抖優化），並處理 empty state／error state／loading state
- 會員系統：Firebase Authentication（Email／密碼）註冊、登入、登出
- 完整訂票流程：選片／選場次 → 選付款方式 → 選座位 → 訂單摘要確認
- 訂票逾期釋放：選了不付款的座位，到期自動釋放
- 防止重複訂位：多人同時搶最後一個座位，只有一人能成功
- 座位同步：別人選位後，畫面不用重新整理就能更新
- 多裝置一致：同一帳號在多台裝置操作，不重複訂位，也不延長保留
- 快搜空位：按照地區、影片、日期、人數、時段，找出空位足夠的場次
- 查看座位：不用登入也能查看場次的座位狀態
- 訂單紀錄：只查得到自己的訂單
- 電影介紹：熱售中、即將上映分類，導覽列下拉選單

## 系統架構

```mermaid
flowchart LR
    User[瀏覽器]
    subgraph Vercel
        FE[React 前端]
    end
    subgraph Render
        API[Node.js + Express 後端]
    end
    DB[(TiDB Cloud<br/>MySQL 相容)]
    TMDB[TMDB API]
    Auth[Firebase Authentication]
    Robot[UptimeRobot]

    User --> FE
    FE -- 電影資料 --> TMDB
    FE -- 登入 --> Auth
    FE -- 場次、座位、訂單<br/>帶 Firebase token --> API
    API -- 驗證 token --> Auth
    API -- TLS 加密連線 --> DB
    Robot -- 每 5 分鐘檢查 /api/health --> API
```

- 電影資料由前端直接向 TMDB 取得，後端只處理和訂票有關的資料，後端出問題時，瀏覽電影的功能不受影響。
- 選位、付款、查詢訂單都要登入，後端會驗證 Firebase token，只信任 token 裡的使用者。

## 使用技術

| 分類 | 技術 |
| --- | --- |
| 前端 | React、React Router、Vite、CSS |
| 後端 | Node.js、Express、mysql2 |
| 資料庫 | TiDB Cloud（MySQL 相容） |
| 登入 | Firebase Authentication、Firebase Admin |
| 外部 API | TMDB API |
| 部署 | Vercel（前端）、Render（後端）、UptimeRobot（定時喚醒） |

## 版本演進

**第一版**：前端直接讀寫 Firestore，選位與付款的規則在前端用 Firestore transaction 判斷。

**第二版**：改成自建後端判斷所有規則，前端只負責畫面與送出請求。原因是規則寫在前端，使用者可以繞過網頁直接修改資料，例如把別人保留中的座位改成自己的。

## 主要設計

- **防止重複保留**：選位用一句有條件的 UPDATE 同時完成檢查和寫入，同時搶同一個座位只有一人成功
- **付款鎖定座位**：在 transaction 中以 SELECT ... FOR UPDATE 鎖住座位，確認是自己保留且未到期才建立訂單
- **伺服器時間**：保留到期一律以資料庫的 NOW() 判斷，前端倒數也以伺服器時間校正，不受使用者電腦時間影響
- **身分驗證**：後端驗證 Firebase token，只信任 token 中的使用者
- **座位更新**：前端每 3 秒向後端更新座位狀態（polling）
- **到期自動釋放**：查詢座位時，把保留已過期的座位直接當成可選回傳，不需要另外排程清除

## API

| 方法 | 路徑 | 需要登入 | 說明 |
| --- | --- | --- | --- |
| POST | `/api/showtimes` | | 取得場次，不存在就建立場次和座位 |
| GET | `/api/showtimes/:id/seats` | | 查詢場次的座位狀態 |
| POST | `/api/showtimes/:id/seats/:seatCode/toggle` | ✓ | 選位或取消選位 |
| GET | `/api/showtimes/availability` | | 快搜：查詢多個場次的空位數 |
| POST | `/api/orders` | ✓ | 付款，建立訂單 |
| GET | `/api/orders/mine` | ✓ | 查詢自己的訂單 |
| GET | `/api/health` | | 檢查伺服器和資料庫狀態 |

## 測試

第二版完成後，整理了 17 項測試情境並逐一通過，包括：

- 兩個帳號同時點同一個座位，只有一人成功
- 保留到期後，座位自動變回可選，另一個帳號可以選
- 同一帳號開兩個瀏覽器同時付款，訂單只會多一筆
- 進入付款頁後等保留到期才付款，會提示已到期並回到選位頁
- 不帶 token 直接呼叫選位、付款、訂單 API，都回傳 401

## 部署時遇到的問題

本機 MySQL 測試都正常，部署到雲端後才發現以下問題：

| 問題 | 原因 | 解法 |
| --- | --- | --- |
| 第一次進入新場次，會先跳出「取得場次失敗」 | 兩個請求同時建立同一個場次，TiDB 處理同時寫入的方式跟 MySQL 不同，其中一個會失敗 | 建立場次失敗時重試一次，重試時場次已存在，改用 SELECT 取得 |
| 訂單紀錄回傳 500 | TiDB 啟用 only_full_group_by，GROUP BY 跨資料表時，無法推論非分組欄位只有一個值 | 把 SELECT 中非聚合的欄位都加進 GROUP BY |
| 後端連不上資料庫 | Render 漏設 `DB_SSL`，沒有開啟 TLS，TiDB 拒絕未加密的連線 | 補上環境變數，連線改用 TLS |
| 後端閒置後要等約 1 分鐘 | Render 免費方案 15 分鐘沒有流量會休眠 | UptimeRobot 每 5 分鐘呼叫 `/api/health`；前端打開網站時先叫醒後端，超過 3 秒沒回應就顯示提示 |

部署流程改成先開分支、在 Vercel 預覽網址測試，確認正常才合併到 main。