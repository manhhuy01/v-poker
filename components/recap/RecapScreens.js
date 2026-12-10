import Link from 'next/link'
import Story, { themeOf } from './Story'
import { StatSlide, ChartSlide, CardsSlide, LeaderboardSlide, PlayersSlide, SummarySlide } from './Slides'

// Thêm ?mock=1 vào link nội bộ khi đang preview bằng mock
export const withMock = (href, mock) => (mock === true ? `${href}${href.includes('?') ? '&' : '?'}mock=1` : href)

export function FullScreenMessage({ emoji, title, children }) {
  return (
    <div className="fixed inset-0 flex justify-center bg-black">
      <div className="flex h-dvh w-full max-w-[480px] flex-col items-center justify-center gap-3 bg-gradient-to-br from-violet-700 via-purple-800 to-indigo-950 px-8 text-center text-white">
        <div className="text-6xl">{emoji}</div>
        <div className="text-2xl font-black">{title}</div>
        {children}
      </div>
    </div>
  )
}

export function Loading() {
  return (
    <FullScreenMessage emoji={<span className="inline-block animate-bounce">🃏</span>} title="Đang xào bài…">
      <p className="text-white/70">Đang lục lại cả năm của bạn. Hơi ngại nhưng chờ xíu nhé.</p>
    </FullScreenMessage>
  )
}

export function ErrorScreen({ onRetry, tableHref }) {
  return (
    <FullScreenMessage emoji="🙈" title="Dealer làm rơi bài rồi">
      <p className="text-white/70">Không tải được recap. Mạng chập chờn hoặc server đang ngủ trưa.</p>
      <div className="mt-2 flex gap-3">
        <button type="button" onClick={onRetry} className="rounded-full bg-white px-5 py-3 text-sm font-black text-slate-900">Thử lại</button>
        {tableHref && <Link href={tableHref} className="rounded-full border border-white/40 px-5 py-3 text-sm font-black">Recap cả bàn</Link>}
      </div>
    </FullScreenMessage>
  )
}

export function UserStory({ slides, data, tableHref, hrefFor }) {
  const summaryCards = (slides.find((x) => x.key === 'luckyCards') || {}).extra?.cards
  const render = (slide) => {
    switch (slide.extra?.type) {
      case 'chart': return <ChartSlide slide={slide} />
      case 'cards': return <CardsSlide slide={slide} />
      case 'summary': return <SummarySlide data={data} persona={slide.extra.persona} tableHref={tableHref} cards={summaryCards} />
      case 'leaderboard': return <LeaderboardSlide slide={slide} hrefFor={hrefFor} />
      case 'players': return <PlayersSlide rows={slide.extra.rows} hrefFor={hrefFor} />
      default: return <StatSlide slide={slide} />
    }
  }
  return <Story slides={slides} renderSlide={render} themeOf={themeOf} />
}
