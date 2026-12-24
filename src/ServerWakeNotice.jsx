import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL

// 免費的後端閒置太久會休眠，喚醒大約要 1 分鐘
// 一打開網站就先呼叫後端，超過 3 秒沒回應就顯示提示，回應後自動消失
export default function ServerWakeNotice() {
  const [waking, setWaking] = useState(false)

  useEffect(() => {
    // 3 秒後還沒回應，就顯示提示
    const timer = setTimeout(() => setWaking(true), 3000)

    // 用 /api/health 叫醒後端，不需要登入
    fetch(`${API_URL}/api/health`)
      .catch(() => { })
      .finally(() => {
        // 不管成功或失敗，有回應就取消計時、隱藏提示
        clearTimeout(timer)
        setWaking(false)
      })

    // 元件移除時取消計時，避免已經不在畫面上還去改 state
    return () => clearTimeout(timer)
  }, [])

  if (!waking) return null

  return (
    <div className="server-wake-notice">
      伺服器啟動中，約需 1 分鐘，請稍候…
    </div>
  )
}