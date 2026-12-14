// 電影資料的共用設定：下拉選單和電影介紹頁都從這裡取得

const API_KEY = import.meta.env.VITE_API_KEY

export const MOVIE_TABS = [
  { key: "nowPlaying", label: "熱售中", path: "now_playing" },
  { key: "upcoming", label: "即將上映", path: "upcoming" },
]

// 抓過一次就記住，下拉選單每次打開、換頁時都不用重新呼叫 API
let cache = null

export function fetchMovieLists() {
  if (!cache) {
    cache = Promise.all(MOVIE_TABS.map(tab =>
      fetch(`https://api.themoviedb.org/3/movie/${tab.path}?api_key=${API_KEY}`)
        .then(r => r.json())
    )).then(([nowPlaying, upcoming]) => ({
      nowPlaying: nowPlaying.results,
      upcoming: upcoming.results,
    })).catch(err => {
      cache = null // 失敗時清掉，下次可以重試
      throw err
    })
  }
  return cache
}