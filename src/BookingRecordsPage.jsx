import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { apiFetch } from './api'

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
    
    apiFetch('/api/orders/mine')
      .then(data => setOrders(data.orders))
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
          <p>電影：{order.movieTitle}</p>
          <p>日期：{new Date(order.startTime).toLocaleDateString('zh-TW')}</p>
          <p>場次：{new Date(order.startTime).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })}</p>
          <p>座位：{order.seatCodes.join(', ')}</p>
          <p>付款方式：{order.paymentMethod === 'counter' ? '現場付款' : '線上付款'}</p>
          <p>訂購時間：{new Date(order.createdAt).toLocaleString('zh-TW')}</p>
        </div>
      ))}
    </div>
  )
}