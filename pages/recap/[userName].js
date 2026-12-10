import { useEffect, useMemo, useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { fetchUserRecap, mockFromQuery, RecapNotFound } from '../../api/recap'
import { buildUserSlides, hasTokenCookie } from '../../utils/recapCopy'
import { UserStory, Loading, ErrorScreen, FullScreenMessage, withMock } from '../../components/recap/RecapScreens'

// Trang PUBLIC: không getServerSideProps, không cần token. Dữ liệu tải 1 request phía client.
export default function UserRecapPage() {
  const router = useRouter()
  const userName = typeof router.query.userName === 'string' ? router.query.userName : ''
  const mock = mockFromQuery(router.query)
  const [state, setState] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  // chỉ người đã đăng nhập mới thấy link replay (trang replay cần token)
  const [loggedIn, setLoggedIn] = useState(false)
  useEffect(() => { setLoggedIn(hasTokenCookie(document.cookie)) }, [])

  useEffect(() => {
    if (!router.isReady || !userName) return
    let alive = true
    setState({ status: 'loading' })
    fetchUserRecap(userName, { mock })
      .then((data) => alive && setState({ status: 'ok', data }))
      .catch((err) => alive && setState({ status: err instanceof RecapNotFound ? 'notfound' : 'error' }))
    return () => { alive = false }
  }, [router.isReady, userName, mock, attempt])

  const tableHref = withMock('/recap', mock)
  const hrefFor = (name) => withMock(`/recap/${encodeURIComponent(name)}`, mock)
  const slides = useMemo(() => (state.status === 'ok'
    ? buildUserSlides(state.data, { replayHref: loggedIn ? (id) => `/report/game/${id}?returnTo=${encodeURIComponent(`/recap/${userName}`)}` : null })
    : []), [state, userName, loggedIn])

  return (
    <>
      <Head>
        <title>{userName ? `Recap 2026 của ${userName} · V-Poker` : 'Recap 2026 · V-Poker'}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#000000" />
        <meta property="og:title" content="V-Poker Recap 2026" />
        <meta property="og:description" content="Một năm poker nhìn lại: ai gánh, ai bị gánh? 🃏" />
      </Head>
      {state.status === 'loading' && <Loading />}
      {state.status === 'error' && <ErrorScreen onRetry={() => setAttempt((n) => n + 1)} tableHref={tableHref} />}
      {state.status === 'notfound' && (
        <FullScreenMessage emoji="👻" title={`Không thấy recap của ${userName}`}>
          <p className="text-white/70">Năm nay chưa ngồi bàn ván nào à? Hay gõ nhầm tên rồi 😏</p>
          <Link href={tableHref} className="mt-2 rounded-full bg-white px-5 py-3 text-sm font-black text-slate-900">Xem recap cả bàn</Link>
        </FullScreenMessage>
      )}
      {state.status === 'ok' && <UserStory slides={slides} data={state.data} tableHref={tableHref} hrefFor={hrefFor} />}
    </>
  )
}
