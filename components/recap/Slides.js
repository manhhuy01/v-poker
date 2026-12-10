import { useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import s from '../../styles/Recap.module.css'
import { fmt, signed, pct, compact } from '../../utils/recapCopy'

// recharts chỉ tải khi tới slide biểu đồ
const BalanceChart = dynamic(() => import('./BalanceChart'), {
  ssr: false,
  loading: () => <div className="h-56 w-full animate-pulse rounded-2xl bg-white/10" />,
})

export function PlayingCard({ card, className = '' }) {
  return (
    <div className={`flex h-36 w-24 flex-col justify-between rounded-xl bg-white p-2 shadow-2xl shadow-black/40 ${card.red ? 'text-red-600' : 'text-slate-900'} ${className}`}>
      <div className="text-2xl font-black leading-none">{card.rank}<div className="text-xl">{card.suit}</div></div>
      <div className="self-end rotate-180 text-2xl font-black leading-none">{card.rank}<div className="text-xl">{card.suit}</div></div>
    </div>
  )
}

export function MiniCard({ card }) {
  return (
    <span className={`inline-flex h-7 min-w-7 px-1 items-center justify-center rounded bg-white text-[11px] font-black ${card.red ? 'text-red-600' : 'text-slate-900'}`}>
      {card.rank}{card.suit}
    </span>
  )
}

export function CopyLinkButton({ className = '' }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    const url = window.location.href.replace(/[?&]mock=[^&]*/, '')
    try {
      await navigator.clipboard.writeText(url)
    } catch (e) {
      // http / trình duyệt cũ: fallback execCommand
      const ta = document.createElement('textarea')
      ta.value = url
      document.body.appendChild(ta)
      ta.select()
      try { document.execCommand('copy') } catch (_) { /* bó tay */ }
      document.body.removeChild(ta)
    }
    setDone(true)
    setTimeout(() => setDone(false), 1800)
  }
  return (
    <button type="button" onClick={copy} className={`rounded-full bg-white px-5 py-3 text-sm font-black text-slate-900 shadow-lg active:scale-95 ${className}`}>
      {done ? 'Đã copy link ✓' : '🔗 Copy link'}
    </button>
  )
}

// Slide chuẩn: emoji + kicker + số to + tiêu đề + dòng phụ
export function StatSlide({ slide, children }) {
  const toneClass = slide.tone === 'pos' ? 'text-emerald-200' : slide.tone === 'neg' ? 'text-rose-200' : 'text-white'
  const bigLen = String(slide.big || '').length
  const bigSize = bigLen > 14 ? 'text-4xl' : bigLen > 9 ? 'text-5xl' : 'text-7xl'
  return (
    <div className="flex flex-1 flex-col justify-center">
      {slide.emoji && <div className={`mb-4 text-6xl ${s.pop}`}><span className={s.wobble}>{slide.emoji}</span></div>}
      {slide.kicker && <div className={`mb-2 text-sm font-bold uppercase tracking-[0.2em] text-white/70 ${s.rise}`}>{slide.kicker}</div>}
      {slide.big !== undefined && slide.big !== null && (
        <div className={`mb-4 break-words font-black leading-none tracking-tight ${bigSize} ${toneClass} ${s.rise} ${s.d1}`}>{slide.big}</div>
      )}
      {slide.title && <div className={`mb-3 text-2xl font-extrabold leading-tight ${s.rise} ${s.d2}`}>{slide.title}</div>}
      {children}
      {(slide.lines || []).map((line, i) => (
        <p key={i} className={`mb-2 text-lg leading-snug text-white/85 ${s.rise} ${i ? s.d4 : s.d3}`}>{line}</p>
      ))}
      {slide.link && (
        <Link href={slide.link.href} className={`mt-6 self-start rounded-full bg-white/95 px-5 py-3 text-sm font-black text-slate-900 shadow-lg active:scale-95 ${s.rise} ${s.d4}`}>
          {slide.link.label}
        </Link>
      )}
    </div>
  )
}

export function ChartSlide({ slide }) {
  return (
    <StatSlide slide={{ ...slide, lines: [] }}>
      <div className={`my-4 ${s.rise} ${s.d3}`} data-nonav>
        <BalanceChart series={slide.extra.series} />
      </div>
      {slide.lines.map((l, i) => <p key={i} className={`text-lg leading-snug text-white/85 ${s.rise} ${s.d4}`}>{l}</p>)}
    </StatSlide>
  )
}

export function CardsSlide({ slide }) {
  return (
    <StatSlide slide={slide}>
      <div className="my-5 flex gap-3">
        {slide.extra.cards.map((c, i) => <PlayingCard key={i} card={c} className={i ? `${s.flip2} rotate-6` : `${s.flip} -rotate-6`} />)}
      </div>
    </StatSlide>
  )
}

export function LeaderboardSlide({ slide, hrefFor }) {
  const rows = slide.extra.rows
  const medal = ['🥇', '🥈', '🥉']
  return (
    <div className="flex flex-1 flex-col justify-center">
      <div className={`mb-1 text-sm font-bold uppercase tracking-[0.2em] text-white/70 ${s.rise}`}>{slide.kicker}</div>
      <div className={`mb-4 text-3xl font-black ${s.rise} ${s.d1}`}>{slide.title}</div>
      <ol className="space-y-1.5">
        {rows.slice(0, 10).map((r, i) => {
          const last = i === rows.length - 1 && rows.length > 3
          return (
            <li key={r.userName} className={`${s.rise}`} style={{ animationDelay: `${0.15 + i * 0.06}s` }}>
              <Link href={hrefFor(r.userName)} className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2 active:bg-white/20">
                <span className="w-7 text-center text-lg font-black">{medal[i] || (last ? '🪦' : i + 1)}</span>
                <span className="flex-1 truncate font-bold">{r.userName}</span>
                <span className={`font-black tabular-nums ${r.net >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>{signed(r.net || 0)}</span>
              </Link>
            </li>
          )
        })}
      </ol>
      {rows.length > 3 && <p className={`mt-3 text-sm text-white/70 ${s.rise} ${s.d4}`}>🪦 = người đã hi sinh để cả bàn được ấm no.</p>}
    </div>
  )
}

export function PlayersSlide({ rows, hrefFor }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className={`mt-4 text-sm font-bold uppercase tracking-[0.2em] text-white/70 ${s.rise}`}>V-Poker Recap 2026</div>
      <div className={`mb-1 text-3xl font-black ${s.rise} ${s.d1}`}>Soi recap từng người 👀</div>
      <p className={`mb-4 text-white/70 ${s.rise} ${s.d1}`}>Chọn tên để xem (và trêu) năm 2026 của họ.</p>
      <div className="-mx-1 grid flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto px-1 pb-2" data-nonav>
        {rows.map((r, i) => (
          <Link key={r.userName} href={hrefFor(r.userName)} className={`truncate rounded-xl bg-white/10 px-3 py-3 font-bold active:bg-white/20 ${s.rise}`} style={{ animationDelay: `${0.1 + i * 0.04}s` }}>
            {r.userName} <span className="text-white/50">→</span>
          </Link>
        ))}
      </div>
      <div className="mt-3 flex justify-center"><CopyLinkButton /></div>
    </div>
  )
}

function Stat({ label, value, tone }) {
  return (
    <div className="rounded-2xl bg-white/10 px-3 py-2.5">
      <div className="text-[10px] font-bold uppercase tracking-widest text-white/60">{label}</div>
      <div className={`truncate text-lg font-black leading-tight ${tone === 'pos' ? 'text-emerald-300' : tone === 'neg' ? 'text-rose-300' : 'text-white'}`}>{value}</div>
    </div>
  )
}

// Thẻ tổng kết — thiết kế để chụp màn hình điện thoại
export function SummarySlide({ data, persona, tableHref, cards }) {
  const stats = []
  if (data.hands && data.hands.played) stats.push(['Số ván', fmt(data.hands.played)])
  if (data.hands && data.hands.winRate !== null && data.hands.winRate !== undefined) stats.push(['Tỉ lệ thắng', pct(data.hands.winRate)])
  if (data.net !== null) stats.push(['Lãi / lỗ', (data.net > 0 ? '+' : '') + compact(data.net), data.net >= 0 ? 'pos' : 'neg'])
  if (data.rank) stats.push(['Hạng', `#${data.rank.byNet}${data.rank.totalPlayers ? `/${data.rank.totalPlayers}` : ''}`])
  if (data.biggestWin) stats.push(['Thắng đậm', '+' + compact(Math.abs(data.biggestWin.amount)), 'pos'])
  if (data.favoriteHour !== null && data.favoriteHour !== undefined) stats.push(['Giờ ruột', `${data.favoriteHour}h`])
  if (data.nemesis) stats.push(['Khắc tinh', data.nemesis.userName])
  if (data.victim) stats.push(['Con mồi', data.victim.userName])

  return (
    <div className="flex flex-1 flex-col justify-center">
      <div className={`relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-fuchsia-600/40 via-violet-700/30 to-indigo-900/40 p-5 shadow-2xl ${s.pop}`}>
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-fuchsia-400/30 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 -left-8 h-40 w-40 rounded-full bg-sky-400/20 blur-2xl" />
        <div className="relative">
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-[0.25em] text-white/70">
            <span>V-Poker</span><span>Recap 2026</span>
          </div>
          <div className="mt-3 truncate text-4xl font-black tracking-tight">{data.userName}</div>
          {persona && (
            <div className="mt-1 text-lg font-extrabold text-fuchsia-200">{persona.emoji} {persona.name}</div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {stats.slice(0, 8).map(([label, value, tone]) => <Stat key={label} label={label} value={value} tone={tone} />)}
          </div>
          {cards && cards.length > 0 && (
            <div className="mt-3 flex items-center gap-2 text-sm font-bold text-white/80">
              <span>Bài hộ mệnh:</span>{cards.map((c, i) => <MiniCard key={i} card={c} />)}
            </div>
          )}
          <div className="mt-4 text-center text-xs font-semibold text-white/50">Chụp màn hình & khoe (hoặc giấu) đi 📸</div>
        </div>
      </div>
      <div className={`mt-5 flex flex-wrap justify-center gap-3 ${s.rise} ${s.d3}`}>
        <Link href={tableHref} className="rounded-full border border-white/40 px-5 py-3 text-sm font-black text-white active:scale-95">
          Xem recap cả bàn
        </Link>
        <CopyLinkButton />
      </div>
    </div>
  )
}
