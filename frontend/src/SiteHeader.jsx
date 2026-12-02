import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { facilityPages } from './VisitGuide'

function Dropdown({ id, label, openMenu, setOpenMenu, children }) {
  const open = openMenu === id
  const panelId = useId()
  const trigger = useRef(null)

  return (
    <div
      className="nav-dropdown"
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') setOpenMenu(id)
      }}
      onPointerLeave={event => {
        if (event.pointerType === 'mouse' && !event.currentTarget.querySelector('.nav-panel')?.contains(document.activeElement)) {
          setOpenMenu(current => current === id ? null : current)
        }
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpenMenu(current => current === id ? null : current)
        }
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation()
          setOpenMenu(null)
          trigger.current.focus()
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={id === 'account' ? 'account' : 'nav-trigger'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpenMenu(current => current === id ? null : id)}
      >
        {label}
      </button>
      <div id={panelId} className="nav-panel" hidden={!open} onClick={() => setOpenMenu(null)}>
        {children}
      </div>
    </div>
  )
}

export default function SiteHeader({ session, route, logout, home }) {
  const [openMenu, setOpenMenu] = useState(null)
  const header = useRef(null)
  const [atPageTop, setAtPageTop] = useState(() => window.scrollY < 16)
  useLayoutEffect(() => {
    const element = header.current
    const rootStyle = document.documentElement.style
    const measure = () => rootStyle.setProperty('--site-header-height', element.getBoundingClientRect().height + 'px')
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element, { box: 'border-box' })
    return () => {
      observer.disconnect()
      rootStyle.removeProperty('--site-header-height')
    }
  }, [])
  useEffect(() => {
    if (!home) return
    const sync = () => setAtPageTop(window.scrollY < 16)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [home])
  useEffect(() => setOpenMenu(null), [route])
  useEffect(() => {
    if (!openMenu) return
    const dismiss = event => {
      if (!header.current?.contains(event.target)) setOpenMenu(null)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [openMenu])

  const dropdown = { openMenu, setOpenMenu }
  return (
    <header ref={header} className={'site-header' + (home && atPageTop && !openMenu ? ' over-hero' : '')}>
      <div className="wrap navbar">
        <a className="wordmark" href="#home">
          <span className="mark" aria-hidden="true">✳</span> 설매 <small>SEOLMAE</small>
        </a>
        <nav aria-label="주 메뉴">
          <Dropdown id="facilities" label="시설 안내" {...dropdown}>
            <a href="#experiences">시설 안내도</a>
            {facilityPages.map(({ id, name }) => <a key={id} href={'#' + id}>{name}</a>)}
          </Dropdown>
          <Dropdown id="visit" label="이용 안내" {...dropdown}>
            <a href="#visit">종합 이용 안내</a>
            <a href="#directions">오시는 길</a>
          </Dropdown>
          <a className="nav-booking" href="#booking" aria-current={route.startsWith('booking') ? 'page' : undefined}>시설 예약</a>
          {session?.staff && <a href="#staff">운영 관리</a>}
        </nav>
        {session?.userId ? (
          <Dropdown id="account" label="마이페이지" {...dropdown}>
            <a href="#mine">예약 확인</a>
            <button type="button" onClick={logout}>로그아웃</button>
          </Dropdown>
        ) : (
          <a className="account guest-account" href="#login">로그인</a>
        )}
      </div>
    </header>
  )
}
