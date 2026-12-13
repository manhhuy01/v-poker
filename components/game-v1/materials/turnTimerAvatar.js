import { useEffect, useState } from 'react'
import { getTurnRemaining, getTurnTimerColor, WARNING_RATIO } from '../../../utils/turnTimer'

const BASE = 'rounded-full w-20 h-20 -top-8 absolute border-4 border-gray-700'
const EMPTY_COLOR = '#4b5563' // gray-600, giống nền ô khi không tới lượt

// Ruột tròn (avatar) của ghế. Khi tới lượt và có timer, chính phần ruột này là progress:
// phần màu (conic, bắt đầu từ 12 giờ) rút dần theo chiều kim đồng hồ đúng bằng % thời gian
// còn lại tính từ deadline của server, đổi xanh -> vàng -> đỏ khi sắp hết.
// Không đặt z-index: là phần tử đầu tiên của ghế nên luôn nằm dưới tên, chip, bài, nút.
export default function TurnTimerAvatar({ isThinking, turnTimer, clockOffset = 0 }) {
  const [now, setNow] = useState(() => Date.now())
  const active = isThinking && !!turnTimer?.deadline

  useEffect(() => {
    if (!active) return undefined
    let raf
    const tick = () => {
      setNow(Date.now())
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, turnTimer?.seq, turnTimer?.deadline])

  const remaining = active ? getTurnRemaining({ turnTimer, clockOffset, now }) : null
  if (!remaining) {
    // không có timer: giữ nguyên kiểu cũ (vàng nhấp nháy khi tới lượt)
    return <div className={`${BASE} ${isThinking ? 'animate-pulse bg-yellow-500' : 'bg-gray-600'}`} />
  }

  const color = getTurnTimerColor(remaining.ratio)
  const turn = remaining.ratio.toFixed(4)
  return (
    <div
      className={`${BASE} ${remaining.ratio < WARNING_RATIO ? 'animate-pulse' : ''}`}
      data-testid="turn-timer-avatar"
      style={{ background: `conic-gradient(${color} 0turn ${turn}turn, ${EMPTY_COLOR} ${turn}turn 1turn)` }}
    />
  )
}
