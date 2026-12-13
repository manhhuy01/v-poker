import { useEffect, useState } from 'react'
import { getTurnRemaining, getTurnTimerColor, WARNING_RATIO } from '../../../utils/turnTimer'

const SIZE = 96
const STROKE = 6
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

// Vòng tròn đếm ngược bao quanh avatar người đang tới lượt. % còn lại luôn tính lại từ
// deadline của server mỗi frame, nên state mới tới (người khác action, reconnect...) là khớp ngay.
export default function TurnTimerRing({ turnTimer, clockOffset = 0 }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!turnTimer?.deadline) return undefined
    let raf
    const tick = () => {
      setNow(Date.now())
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [turnTimer?.seq, turnTimer?.deadline])

  const remaining = getTurnRemaining({ turnTimer, clockOffset, now })
  if (!remaining) return null
  const color = getTurnTimerColor(remaining.ratio)
  const isWarning = remaining.ratio < WARNING_RATIO

  return (
    <div
      className="absolute pointer-events-none z-20"
      style={{ width: SIZE, height: SIZE, top: -40, left: -SIZE / 2 }}
      data-testid="turn-timer-ring"
    >
      <svg width={SIZE} height={SIZE} className="-rotate-90">
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={STROKE} />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - remaining.ratio)}
          style={{ filter: isWarning ? `drop-shadow(0 0 4px ${color})` : undefined }}
        />
      </svg>
      <div
        className={`absolute z-30 min-w-[24px] h-[22px] px-1 rounded-full text-[11px] font-black flex items-center justify-center border-2 border-gray-900 ${isWarning ? 'animate-pulse' : ''}`}
        // bên trái avatar để không bị bài của người chơi che
        style={{ background: color, color: '#111827', left: -18, top: 34 }}
      >
        {remaining.seconds}
      </div>
    </div>
  )
}
