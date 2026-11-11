# 電影探索應用

一個使用React開發的電影探索應用，串接TMDB API顯示真實電影資料，主要參考威秀官網設計。

## 功能
- 首頁輪播Banner、顯示四大分類：熱門電影、正在上映、即將上映、高評分
- 即時搜尋電影(含debounce防抖優化)，並處理 empty state / error state / loading state 
- 完整訂票流程：選片/選場次 → 選付款方式 → 選座位 → 訂單摘要確認
- 會員系統 : Firebase Authentication（Email/密碼）註冊、登入、登出
- 多人座位即時同步：以 Firestore onSnapshot 監聽座位狀態，不同使用者的畫面會同步更新
- 座位歸屬 : 自己選的座位顯示綠色，他人選的顯示紅色且不可點選，未登入無法選位
- 資料一致性 : 確認訂票時以runTransaction處理多人同時選位的衝突，並將座位標記為已售出
- 座位釋放 : 離開頁面或登出時，自動釋放尚未確認的座位
- RWD 響應式設計，手機與電腦皆可使用

## 使用技術

- React
- React Router
- Vite
- TMDB API
- CSS
- Firebase(Firestore、Authentication)


## 相關連結: https://movie-app-dun-ten.vercel.app


