// 場次的固定資料：首頁訂票、快搜空位都從這裡讀
// 第二版改成資料庫時，只要換掉這個檔案

export const CINEMAS = [
  { name: "台北信義CineBook影城", city: "台北" },
  { name: "台中大遠百CineBook影城", city: "台中" },
  { name: "高雄大遠百CineBook影城", city: "高雄" },
]

export const CITIES = [...new Set(CINEMAS.map(c => c.city))]

export const DATES = ["2026-05-23", "2026-05-24", "2026-05-25"]

export const SHOWINGS = ["10:00", "12:00", "14:00", "16:00", "18:00", "20:00", "22:00"]

// 快搜的時段選項
export const TIME_SLOTS = ["10:00", "12:00", "14:00", "16:00", "18:00", "20:00", "22:00"]

export const PEOPLE_OPTIONS = [1, 2, 3, 4, 5, 6]

export function cinemasInCity(city) {
  return CINEMAS.filter(c => c.city === city).map(c => c.name)
}