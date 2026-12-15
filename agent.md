## Moive App - Agent Guidelines

## 專案描述

使用 React 開發的電影訂票網站，串接 TMDB API 顯示真實電影資料。涵蓋會員登入、選片、選場次、選位到模擬付款的完整流程，重點處理多人同時選位的資料一致性：座位不重複售出、未付款自動釋放、多裝置畫面即時同步。

## 使用技術

- React

- React Router

- Vite

- TMDB API

- CSS

- Firebase(Firestore、Authentication)

## 檔案結構

```
movie-app/
├── public/
├── src/
│   ├── main.jsx               # AuthProvider 包住整個 App
│   ├── App.jsx                # 路由、依頁面切換 Navbar / BookingNavbar
│   ├── App.css
│   ├── index.css
│   ├── firebase.js            # Firebase 初始化
│   ├── AuthContext.jsx        # 全站登入狀態
│   ├── seatUtils.js           # 座位共用設定與判斷
│   ├── scheduleData.js        # 影城、日期、場次等固定資料
│   ├── movieApi.js            # 電影介紹用的 TMDB 資料（含快取）
│   ├── Navbar.jsx
│   ├── BookingNavbar.jsx
│   ├── MoviesDropdown.jsx     # 導覽列「電影介紹」下拉選單
│   ├── MovieCard.jsx          # 共用電影卡片
│   ├── HomePage.jsx
│   ├── MovieDetailPage.jsx
│   ├── MoviesPage.jsx
│   ├── TheaterPage.jsx
│   ├── BookingPage.jsx
│   ├── BookingSeatPage.jsx
│   ├── OrderSummaryPage.jsx
│   ├── BookingRecordsPage.jsx
│   ├── SeatPage.jsx
│   ├── SearchSeatsPage.jsx
│   ├── RegisterPage.jsx
│   └── LoginPage.jsx
├── .env                       # 不進版控
├── .gitignore
├── agent.md
├── README.md
├── index.html
├── package.json
└── vite.config.js
```

## 開發規則

- 使用 fetch 串接 API，不使用 axios
- TMDB 請求使用 .then() 搭配 .catch() 錯誤處理；Firebase 操作使用 async/await 搭配 try...catch
- TMDB API Key 存在環境變數 VITE_API_KEY，.env 不進版控
- 使用原生 CSS，不使用 CSS framework
- 元件命名使用 PascalCase
- 座位規則、影城與場次資料只寫在 seatUtils.js、scheduleData.js，各頁面 import 使用，不重複定義
- 座位狀態的讀取、判斷、寫入必須在同一個 runTransaction 裡完成，不用 setDoc 覆蓋整份座位資料
- 註解只寫「為什麼這樣做」，不寫程式本身已經看得出來的事

## 資料結構(Firestore)

### showtimes/{showtimeId}

- showtimeId：影城_電影_日期_場次，"/" 換成 "-"
- 每個場次一份文件，不同場次互不影響
- seats：以座位編號為 key 的物件
```
seats: {
  A1: { status: "available" | "selected" | "sold", selectedBy: uid | null, holdExpiresAt: Timestamp | null },
  ...
}

```
- 文件不存在代表還沒人選過位，用 createDefaultSeats() 的預設座位顯示；登入者進入選位頁時才建立文件

### orders/{orderId}

- userId、showtimeId、cinema、movie、date、showings、paymentMethod、seats、createdAt（serverTimestamp）
- 付款成功時，在同一個 transaction 裡和座位改成已售出一起寫入

### Security Rules

- showtimes：所有人可讀，登入者可寫
- orders：只能建立 userId 是自己的訂單，只能讀取自己的訂單
- 規則不是篩選器，查詢訂單時一定要加 where("userId", "==", uid)

## 功能說明

### 首頁

- 輪播Banner : 用setInterval每3秒切換熱門電影

- 四大分類 : 用Promise.all同時呼叫四個TMDB API

- 及時搜尋 : 含debounce 500ms防抖優化

- empty state /error state/loading state處理

- 快速訂票：影城、日期、場次選項讀取 scheduleData.js

- 快搜空位：地區 → 影片 → 日期連動選單，上層改變時清空下層；從影城介紹頁帶入地區時，直接打開快搜空位

### 會員登入

- AuthContext.jsx：onAuthStateChanged 監聽登入狀態，各頁面透過 useAuth() 取得 currentUser
- RegisterPage(/register)、LoginPage(/login)：Email / 密碼註冊與登入
- Navbar、BookingNavbar：依登入狀態切換登入、註冊或 Email、登出

### 訂票流程

- 流程:HomePage(選影城/電影/日期/場次)→ BookingPage(選付款方式)→ BookingSeatPage(選座位)→ OrderSummaryPage(訂單摘要)→ 訂票完成

- 用useNavigate傳資料到下一頁，用useLocation接收資料

- 付款為模擬付款，不會實際付款

- 選完座位後導向訂單摘要頁，顯示完整訂單明細，確認後才算真正訂票完成


### 選位(BookingSeatPage,booking-seat)

- onSnapshot 監聽場次文件，別人選位後不用重新整理就會更新
- 沒登入也能看座位，點座位時提示先登入並導向 /login
- 點座位時用 runTransaction 讀取、檢查、寫入：
  - 已售出：拒絕，顯示「此座位已售出」
  - 別人保留中且未到期：拒絕，顯示「此座位保留中」
  - 自己保留中且未到期：取消選位，不延長保留時間
  - 其他（可選，或保留已到期）：保留給自己，holdExpiresAt 設為 HOLD_MINUTES（5 分鐘）後
- 到期釋放採 lazy expiry：不另外寫入釋放，由畫面依 isHoldActive() 顯示，下一個人選位時由 transaction 判斷是否過期
-畫面每秒更新時間，計算座位狀態與倒數
- 多裝置：用 mineRef 記錄自己保留的座位，發現這些座位變成自己買的已售出時，自動跳到訂單完成頁 

### 付款(OrderSummaryPage,order-summary)

- 顯示保留倒數，到期後停用付款按鈕並提供重新選位
- 付款時用 runTransaction 確認每個座位都是自己保留且未到期，才一起改成已售出並建立訂單；任一座位不符合就整筆失敗，回到選位頁
- isPaying 防止重複點擊

### 查詢座位(SearchSeatsPage,search-seats)

- 依地區找出影城，再找出時段內的場次
- 用 getDoc 逐一讀取場次文件，計算空位數，只留下空位數不少於人數的場次
- 結果依影城分組，點場次直接進入訂票

### 訂票紀錄(BookingRecordsPage,booking-records)

- 查詢目前使用者的訂單，在前端依 createdAt 排序（用 orderBy 需另外建立索引）

### 電影介紹、影城介紹

- MoviesPage(/movies)：熱售中、即將上映兩個分頁，分頁記在網址（?tab=upcoming）
- MoviesDropdown：電腦滑鼠移上去展開、移開延遲 300ms 收起；手機第一次點展開、再點進入頁面
- movieApi.js：第一次載入後快取結果，失敗時清掉快取以便重試
- TheaterPage(/theater)：列出影城、座位數與場次，可帶入地區跳到首頁快搜空位

### 已知限制

- 到期時間由前端時間計算，使用者電腦時間不準時會影響判斷；第二版改由後端以伺服器時間判斷
- transaction 在瀏覽器執行，Security Rules 只檢查是否登入，無法驗證座位狀態的轉換是否合法；第二版把選位與付款移到後端
- 快搜空位需要逐一讀取每個場次文件，場次變多時請求數會跟著增加；第二版改為後端一次 SQL 查詢

### 注意

- TMDB API 需要 api_key 參數
- 圖片網址格式：https://image.tmdb.org/t/p/w500{poster_path}
- firebaseConfig 寫在 firebase.js（apiKey 本身可公開，資料安全靠 Security Rules）





### 導覽列

- 用useLocation判斷目前頁面

- 用三元運算子切換Navbar/BookingNavbar

- Navbar依登入狀態切換登入/註冊與登出

## 注意

- TMDB API 需要 api_key 參數

- 圖片網址格式：https://image.tmdb.org/t/p/w500{poster_path}

- Firebase 的 firebaseConfig 目前直接寫在 firebase.js（apiKey 本身可公開，資料安全靠 Security Rules），之後可改用環境變數統一管理
