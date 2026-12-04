import { HomeHero } from './HomeImages'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'
import VisitGuide, { FacilityMap, OperatingGuide, guideRoutes, homeGuideRoutes } from './VisitGuide'
import Staff from './Staff'
import Login from './Login'
import NoticeBoard from './NoticeBoard'
import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { request } from './api'
import ReservationForm, {
  MyBookings,
  PaymentReturn,
} from './ReservationForm'
import './styles.css'

const section = () => location.hash.slice(1) || 'home'
const bookingTypes = new Map([
  ['booking', null],
  ['booking-media-art', 'MEDIA_ART'],
  ['booking-snow-sled', 'SNOW_SLED'],
])
const bookingReturnKey = 'booking-after-login'

function readPaymentReturn() {
  if (location.pathname.startsWith('/payment/')) {
    const query = new URLSearchParams(location.search)
    const result = {
      failed: location.pathname.endsWith('/fail'),
      approval: {
        orderId: query.get('orderId'),
        paymentKey: query.get('paymentKey'),
        amount: Number(query.get('amount')),
      },
    }
    sessionStorage.setItem('payment-return', JSON.stringify(result))
    history.replaceState(null, '', '/#result')
    return result
  }
  const saved = sessionStorage.getItem('payment-return')
  try { return saved ? JSON.parse(saved) : null }
  catch { sessionStorage.removeItem('payment-return'); return null }
}

function App() {
  const [result, setResult] = useState(readPaymentReturn)
  const [route, setRoute] = useState(section)
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  const content = useRef(null)
  const previousRoute = useRef(null)
  const inpageGuide = homeGuideRoutes.includes(route)
  const home = route === 'home' || inpageGuide
  const guidePage = guideRoutes.includes(route)
  const noticePage = route === 'notices' || route.startsWith('notice-')
  const bookingPage = bookingTypes.has(route)
  const needsBookingLogin = bookingPage && session && !session.userId
  const paymentPage = result && (route === 'result' || route === 'booking')
  const accountPage = ['login', 'signup', 'login-after-signup'].includes(route)
  const loginFailed = new URLSearchParams(location.search).get('login') === 'failed'
  const bookingHero = bookingPage && session?.userId && !paymentPage
  const authHero = session && !session.userId && route === 'signup'
  const loginPage = !session?.userId && (accountPage && route !== 'signup' || needsBookingLogin || paymentPage || route === 'mine')
  const heroId = error || loginFailed ? null : home ? 'home-hero' : bookingHero ? 'booking-hero' : authHero ? 'auth-hero' : null
  useEffect(() => {
    const sync = () => setRoute(section())
    const expire = () => {
      const current = section()
      if (bookingTypes.has(current)) sessionStorage.setItem(bookingReturnKey, current)
      history.replaceState(null, '', '/#login')
      location.reload()
    }
    window.addEventListener('session-expired', expire)
    window.addEventListener('hashchange', sync)
    request('/session')
      .then(setSession)
      .catch((e) => setError(e.message))
    return () => {
      window.removeEventListener('session-expired', expire)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  useLayoutEffect(() => {
    if (needsBookingLogin) {
      sessionStorage.setItem(bookingReturnKey, route)
      history.replaceState(null, '', '/#login')
      setRoute('login')
      return
    }
    if (!session?.userId) return
    const target = sessionStorage.getItem(bookingReturnKey)
    sessionStorage.removeItem(bookingReturnKey)
    if (route === 'booking' && !paymentPage && target !== route && bookingTypes.has(target)) {
      history.replaceState(null, '', '/#' + target)
      setRoute(target)
    }
  }, [needsBookingLogin, paymentPage, route, session?.userId])

  useLayoutEffect(() => {
    const from = previousRoute.current
    previousRoute.current = route
    if (inpageGuide) {
      const guide = document.getElementById(route)
      if (!guide?.contains(document.activeElement)) guide?.querySelector('[data-guide-heading]')?.focus({ preventScroll: true })
      const fromHome = from === 'home' || homeGuideRoutes.includes(from)
      guide?.scrollIntoView({ behavior: fromHome ? 'auto' : 'instant' })
      return
    }
    if (guidePage || noticePage) content.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [route, guidePage, inpageGuide, noticePage])

  useEffect(() => {
    if (!home || !('IntersectionObserver' in window)) return
    const targets = content.current.querySelectorAll('#home-guide [data-reveal]')
    const observer = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue
        target.classList.add('entered')
        observer.unobserve(target)
      }
    })
    targets.forEach(target => observer.observe(target))
    return () => observer.disconnect()
  }, [home])

  useEffect(() => {
    if (home || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const transition = content.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 220,
      easing: 'ease-out',
    })
    return () => transition?.cancel()
  }, [home, route])

  async function logout() {
    try {
      await request('/logout', { method: 'POST', csrf: session.csrf })
      sessionStorage.removeItem('payment-return')
      sessionStorage.removeItem('booking-draft')
      sessionStorage.removeItem(bookingReturnKey)
      location.replace('/#home')
      location.reload()
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        본문 바로가기
      </a>
      <SiteHeader session={session} route={route} logout={logout} heroId={heroId} dark={loginPage} />
      <main id="content" className={heroId ? heroId + '-page' : undefined} tabIndex={-1} ref={content}>
        {(error || loginFailed) && (
          <p className="notice wrap" role="alert">
            {error ||
              '소셜 로그인을 완료하지 못했습니다. 다시 시도해 주세요.'}
          </p>
        )}
        {home ? (
          <>
            <HomeHero />
            <div id="home-guide">
              <FacilityMap />
              <OperatingGuide demo={session?.demoCheckout} />
            </div>
          </>
        ) : guidePage ? (
          <VisitGuide key={route} route={route} />
        ) : noticePage ? (
          <NoticeBoard key={route} route={route} session={session} />
        ) : (
          <div className="wrap inside">
            {!session ? (
              <p role="status">
                {error
                  ? '서버 연결을 확인해 주세요.'
                  : '이용 정보를 불러오는 중입니다.'}
              </p>
            ) : needsBookingLogin ? (
              <Login session={session} />
            ) : paymentPage ? (
              <PaymentReturn
                session={session}
                result={result}
                finish={() => {
                  sessionStorage.removeItem('payment-return')
                  setResult(null)
                  location.hash = 'mine'
                }}
              />
            ) : route === 'staff' ? (
              session.staff ? <Staff session={session}/> : <p>운영자 권한이 필요합니다.</p>
            ) : route === 'mine' ? (
              <MyBookings session={session} />
            ) : accountPage ? (
              session.userId ? (
                <MyBookings session={session} />
              ) : (
                <Login key={route} session={session} signup={route === 'signup'} />
              )
            ) : bookingPage ? (
              <ReservationForm key={route} session={session} initialType={bookingTypes.get(route)} />
            ) : (
              <p>페이지를 찾을 수 없습니다. <a className="text-link" href="#home">홈으로 돌아가기</a></p>
            )}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
