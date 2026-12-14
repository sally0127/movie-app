import { useLocation, useNavigate } from 'react-router-dom'
import { useState , useEffect} from 'react'
import { doc, collection, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { useAuth } from './AuthContext'
import { isHoldActive } from './seatUtils'	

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
		holdExpiresAt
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

	const secondsLeft = holdExpiresAt ? Math.max(0, Math.floor((holdExpiresAt - now) / 1000)) : 0
	const isExpired = !isBooked && secondsLeft === 0
	const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`

	const paymentMethodText = paymentMethod === 'counter' ? '現場付款' : '線上付款'
	
	const handlePay = async () => {
		if (isPaying) return
		setIsPaying(true)
		const showtimeRef = doc(db, "showtimes", showtimeId)
		const orderRef = doc(collection(db, "orders"))
		try {
			await runTransaction(db, async (tx) => {
				const snap = await tx.get(showtimeRef)
				const current = snap.data().seats
				const now = Date.now()

				// 付款前再確認一次：每個座位都還是自己保留、未到期、未售出
				for (const id of seats) {
					const seat = current[id]
					if (!isHoldActive(seat, now) || seat.selectedBy !== currentUser.uid) {
						throw new Error(`座位 ${id} 的保留已到期或已被他人選走，請重新選位`)
					}
				}

				const updates = {}
				seats.forEach(id => {
					updates[`seats.${id}.status`] = "sold"
					updates[`seats.${id}.holdExpiresAt`] = null
				})
				tx.update(showtimeRef, updates)

				// 同一個 transaction 裡建立訂單：座位改成已售出和訂單成立，要嘛一起成功，要嘛一起失敗
				tx.set(orderRef, {
					userId: currentUser.uid,
					showtimeId, cinema, movie, date, showings, paymentMethod, seats,
					createdAt: serverTimestamp(),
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
