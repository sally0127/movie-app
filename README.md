# CineBook電影訂票系統

電影訂票系統：涵蓋登入、選電影、選場次、選位到完成訂單的完整流程，並處理多人同時選位的資料一致性，包括座位不重複售出、未付款自動釋放、畫面即時同步。

## 功能

- 即時搜尋電影(含debounce防抖優化)，並處理 empty state / error state / loading state 
- 會員系統:Firebase Authentication（Email/密碼）註冊、登入、登出
- 完整訂票流程:選片/選場次 → 選付款方式 → 選座位 → 訂單摘要確認
- 訂票逾期釋放:選了不付款的座位，要能自動釋放
- 防止重複訂位:多人同時搶最後一個座位，只有一人能成功
- 即時座位同步:別人選位後，畫面不用重新整理就能更新
- 多裝置一致:同一帳號在多台裝置操作，不重複訂位，也不延長保留
- 快搜空位:按照地區、影片、日期、人數、時段，找出空位足夠的場次
- 搜尋空位:不用登入也能查看場次的座位狀態
- 訂票紀錄:只查得到自己的訂單
- 電影介紹:熱售中、即將上映分類，導覽列下拉選單


## 使用技術

- React
- React Router
- Vite
- TMDB API
- CSS
- Firebase(Firestore、Authentication)

## 第二版：自建後端（開發中）

第一版的選位與付款規則在前端以 Firestore transaction 判斷；第二版改由自建後端判斷，前端只負責畫面與送出請求，避免使用者繞過網頁直接修改資料。

> 線上 Demo 目前為第一版，第二版後端部署後更新。

### 使用技術

- Node.js、Express
- MySQL（mysql2）
- Firebase Admin（驗證登入 token）

### 主要設計

- 防止重複保留：選位用一句有條件的 UPDATE 同時完成檢查和寫入，同時搶同一個座位只有一人成功
- 付款鎖定座位：在 transaction 中以 SELECT ... FOR UPDATE 鎖住座位，確認是自己保留且未到期才建立訂單
- 伺服器時間：保留到期一律以 MySQL 的 NOW() 判斷，前端倒數也以伺服器時間校正
- 身分驗證：後端驗證 Firebase token，只信任 token 中的使用者
- 座位更新：前端每 3 秒向後端更新座位狀態（polling）


## 相關連結: https://movie-app-dun-ten.vercel.app

## 帳號測試:

- 帳號:demo1@cinebook.test/密碼:111111
- 帳號:demo2@cinebook.test/密碼:222222


