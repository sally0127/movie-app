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


## 相關連結: https://movie-app-dun-ten.vercel.app

## 帳號測試:

- 帳號:demo1@cinebook.test/密碼:111111
- 帳號:demo2@cinebook.test/密碼:222222


