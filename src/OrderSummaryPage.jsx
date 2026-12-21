import { useLocation, useNavigate } from 'react-router-dom'
import { useState , useEffect} from 'react'
import { useAuth } from './AuthContext'
import { apiFetch } from './api'

export default function OrderSummaryPage() {
	const { state } = useLocation()
	const {
		cinema,
		movie,
		date,
		showings,
		paymentMethod,
		seats = [],
		showtimeId,
		alreadyPaid,
		holdExpiresAt,
		serverOffset = 0
	} = state || {}
	const {currentUser} = useAuth()
	const navigate = useNavigate()
	const [isBooked, setIsBooked] = useState(alreadyPaid ?? false)
	const [isPaying, setIsPaying] = useState(false)
	const [now, setNow] = useState(Date.now())

	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), 1000)
		return () => clearInterval(timer)
	}, [])

	const secondsLeft = holdExpiresAt ? Math.max(0, Math.floor((holdExpiresAt - now + serverOffset) / 1000)) : 0
	const isExpired = !isBooked && secondsLeft === 0
	const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`

	const paymentMethodText = paymentMethod === 'counter' ? '現場付款' : '線上付款'
	
	const handlePay = async () => {
		if (isPaying) return
		setIsPaying(true)
		try {
			await apiFetch('/api/orders', {
				method: 'POST',
				body: JSON.stringify({
					showtimeId,
					seatCodes: seats,
					paymentMethod,
				})
			})
			setIsBooked(true)
		} catch (err) {
			setIsPaying(false)
			alert(err.message)
			navigate(-1)
		}
	}

	return (
		<div className="order-summary-page">
			<h1>訂單摘要</h1>
			<div className="order-summary-info">
				<p>影城：{cinema}</p>
				<p>電影：{movie}</p>
				<p>日期：{date}</p>
				<p>場次：{showings}</p>
				<p>付款方式：{paymentMethodText}</p>
				<p>座位：{seats.length > 0 ? seats.join(', ') : '尚未選擇'}</p>
			</div>

			<button
				className="confirm-button"
				onClick={handlePay}
				disabled={isBooked || isPaying || isExpired}
			>
				確認付款
			</button>

			{!isBooked && !isExpired && <p>請在 {countdown} 內完成付款</p>}
			{isExpired && (
				<>
					<p>保留時間已到期，請重新選位</p>
					<button className="confirm-button" onClick={() => navigate(-1)}>重新選位</button>
				</>
			)}

			{isBooked && (
				<div className="booking-complete">
					<h2>訂票完成！</h2>
					<p>感謝您的訂購，請依付款方式完成取票。</p>
				</div>
			)}
		</div>
	)
}
