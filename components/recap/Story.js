import { useCallback, useEffect, useRef, useState } from 'react'
import s from '../../styles/Recap.module.css'

// Story kiểu Instagram: chạm phải/trái, vuốt, phím mũi tên. Không tự chạy để dễ chụp màn hình.
export default function Story({ slides, renderSlide, themeOf }) {
  const [index, setIndex] = useState(0)
  const touch = useRef(null)
  const swiped = useRef(false)
  const total = slides.length

  const go = useCallback((delta) => {
    setIndex((i) => Math.min(Math.max(i + delta, 0), total - 1))
  }, [total])

  useEffect(() => { setIndex(0) }, [total])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  const isInteractive = (el) => el && el.closest && el.closest('a,button,[data-nonav]')

  const onClick = (e) => {
    if (swiped.current) { swiped.current = false; return }
    if (isInteractive(e.target)) return
    const rect = e.currentTarget.getBoundingClientRect()
    go(e.clientX - rect.left < rect.width / 3 ? -1 : 1)
  }
  const onTouchStart = (e) => {
    const t = e.touches[0]
    touch.current = { x: t.clientX, y: t.clientY }
    swiped.current = false
  }
  const onTouchEnd = (e) => {
    if (!touch.current) return
    const t = e.changedTouches[0]
    const dx = t.clientX - touch.current.x
    const dy = t.clientY - touch.current.y
    touch.current = null
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true
      go(dx < 0 ? 1 : -1)
    }
  }

  const slide = slides[index]
  if (!slide) return null

  return (
    <div className="fixed inset-0 flex justify-center bg-black">
      <div
        className={`relative h-dvh w-full max-w-[480px] select-none overflow-hidden text-white transition-colors duration-500 ${themeOf(slide)}`}
        onClick={onClick}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-3" aria-hidden="true">
          {slides.map((sl, i) => (
            <div key={sl.key} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
              {i <= index && <div className={`h-full w-full rounded-full bg-white ${i === index ? s.fill : ''}`} />}
            </div>
          ))}
        </div>
        <div key={slide.key} className="relative z-10 flex h-full flex-col px-6 pb-10 pt-12">
          {renderSlide(slide, index)}
        </div>
        <div className="pointer-events-none absolute bottom-3 inset-x-0 z-20 text-center text-[11px] font-semibold text-white/50">
          {index + 1}/{total}
        </div>
      </div>
    </div>
  )
}

// class nền theo theme (viết literal để Tailwind quét được)
export const THEMES = {
  violet: 'bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-950',
  blue: 'bg-gradient-to-br from-sky-500 via-blue-700 to-indigo-950',
  emerald: 'bg-gradient-to-br from-emerald-500 via-teal-700 to-slate-950',
  green: 'bg-gradient-to-br from-green-600 via-emerald-800 to-green-950',
  amber: 'bg-gradient-to-br from-amber-500 via-orange-600 to-rose-900',
  orange: 'bg-gradient-to-br from-orange-500 via-red-600 to-purple-950',
  indigo: 'bg-gradient-to-br from-indigo-700 via-slate-900 to-black',
  rose: 'bg-gradient-to-br from-rose-500 via-pink-700 to-slate-950',
  red: 'bg-gradient-to-br from-red-600 via-rose-900 to-black',
  slate: 'bg-gradient-to-br from-slate-700 via-slate-900 to-black',
  cyan: 'bg-gradient-to-br from-cyan-500 via-sky-800 to-slate-950',
  fuchsia: 'bg-gradient-to-br from-fuchsia-500 via-purple-700 to-indigo-950',
  yellow: 'bg-gradient-to-br from-yellow-400 via-amber-600 to-orange-900',
  sky: 'bg-gradient-to-br from-sky-400 via-cyan-700 to-blue-950',
  lime: 'bg-gradient-to-br from-lime-500 via-green-700 to-emerald-950',
  summary: 'bg-gradient-to-b from-[#1b1036] via-[#2a1252] to-[#0b0618]',
}
export const themeOf = (slide) => THEMES[slide.theme] || THEMES.violet
