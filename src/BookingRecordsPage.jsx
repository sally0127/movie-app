import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { db } from './firebase'
import { useAuth } from './AuthContext'

// 訂票紀錄：讀取付款時寫入 orders 的訂單，只顯示目前使用者自己的
export default function BookingRecordsPage() {

  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!currentUser) {
      setLoading(false)
      return
    }

    // 一定要用 userId 篩選：Firestore 規則只允許讀自己的訂單，沒篩選會被整個拒絕
    const q = query(collection(db, "orders"), where("userId", "==", currentUser.uid))

    getDocs(q)
      .then(snap => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        // 在前端依建立時間排序，新的在前面（用 orderBy 的話要另外建立索引）
        list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))
        setOrders(list)
      })
      .catch(err => console.error("讀取訂票紀錄失敗：", err))
      .finally(() => setLoading(false))
  }, [currentUser])

  if (!currentUser) {
    return (
      <div className="booking-records-page">
        <h1>訂票紀錄</h1>
        <p>請先登入才能查看訂票紀錄</p>
        <button className="confirm-button" onClick={() => navigate("/login")}>前往登入</button>
      </div>
    )
  }

  return (
    <div className="booking-records-page">
      <h1>訂票紀錄</h1>
      {loading && <p>載入中⋯</p>}
      {!loading && orders.length === 0 && <p>目前沒有訂票紀錄</p>}
      {!loading && orders.map(order => (
        <div key={order.id} className="booking-record">
          <p>訂單編號：{order.id}</p>
          <p>影城：{order.cinema}</p>
          <p>電影：{order.movie}</p>
          <p>日期：{order.date}</p>
          <p>場次：{order.showings}</p>
          <p>座位：{order.seats?.join(', ')}</p>
          <p>付款方式：{order.paymentMethod === 'counter' ? '現場付款' : '線上付款'}</p>
          <p>訂購時間：{order.createdAt?.toDate().toLocaleString('zh-TW')}</p>
        </div>
      ))}
    </div>
  )
}