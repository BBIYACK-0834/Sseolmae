import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { facilityPages } from './VisitGuide'

const facilityGroups = [
  { title: '시설 안내', links: facilityPages.map(({ id }) => id) },
]

const visitGroups = [
  { title: '운영 및 요금', links: [['visit', '이용 안내']] },
  { title: '교통 및 주차', links: [['directions', '오시는 길'], 'parking'] },
]

function MenuColumns({ groups, route, className = '' }) {
  return (
    <div className={`nav-columns ${className}`}>
      {groups.map(({ title, links }) => (
        <div className="nav-column" key={title}>
          <strong>{title}</strong>
          <ul>
            {links.map(link => {
              const [id, name] = typeof link === 'string'
                ? [link, facilityPages.find(page => page.id === link).name]
                : link
              return (
                <li key={id}>
                  <a href={'#' + id} aria-current={route === id ? 'page' : undefined}>{name}</a>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

function Dropdown({ id, label, openMenu, setOpenMenu, wide = false, children }) {
  const open = openMenu?.id === id
  const panelId = useId()
  const trigger = useRef(null)
  const close = () => setOpenMenu(current => current?.id === id ? null : current)

  return (
    <div
      className={'nav-dropdown' + (wide ? ' nav-dropdown-wide' : '')}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse' && window.matchMedia('(min-width: 781px)').matches) {
          setOpenMenu(current => current?.id === id ? current : { id, hover: true })
        }
      }}
      onPointerLeave={event => {
        if (event.pointerType === 'mouse' && !event.currentTarget.querySelector('.nav-panel')?.contains(document.activeElement)) {
          setOpenMenu(current => current?.id === id && current.hover ? null : current)
        }
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation()
          close()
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
        onClick={() => setOpenMenu(current => current?.id === id && !current.hover ? null : { id, hover: false })}
      >
        {label}
      </button>
      <div id={panelId} className={'nav-panel' + (wide ? ' nav-mega' : '')} hidden={!open} onClick={event => {
        if (event.target.closest('a, button')) close()
      }}>
        {children}
      </div>
    </div>
  )
}

export default function SiteHeader({ session, route, logout, heroId, dark }) {
  const [openMenu, setOpenMenu] = useState(null)
  const header = useRef(null)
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
  useLayoutEffect(() => {
    if (!heroId) return
    const hero = document.getElementById(heroId)
    if (!hero) return

    const element = header.current
    let lastProgress
    const sync = () => {
      const { bottom, height } = hero.getBoundingClientRect()
      const distance = Math.max(1, Math.min(280, height * 0.35))
      const remaining = bottom - element.offsetHeight
      const progress = Math.max(0, Math.min(1, 1 - remaining / distance)).toFixed(3)
      if (progress === lastProgress) return
      element.style.setProperty('--header-progress', progress)
      lastProgress = progress
    }
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    const observer = new ResizeObserver(sync)
    observer.observe(hero)
    observer.observe(element)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', sync)
      element.style.removeProperty('--header-progress')
    }
  }, [heroId, route])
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
    <header ref={header} className={dark ? 'site-header site-header-dark' : 'site-header'}>
      <div className="wrap navbar">
        <a className="wordmark" href="#home">
          <span className="mark" aria-hidden="true">✳</span> 별빛터널 <small lang="en">STARLIGHT TUNNEL</small>
        </a>
        <nav aria-label="주 메뉴">
          <div className="nav-primary">
            <Dropdown id="facilities" label="시설 안내" wide {...dropdown}>
              <MenuColumns groups={facilityGroups} route={route} className="facility-menu" />
            </Dropdown>
            <Dropdown id="visit" label="이용 안내" wide {...dropdown}>
              <MenuColumns groups={visitGroups} route={route} />
            </Dropdown>
            <a className="nav-notices" href="#notices" aria-current={route === 'notices' || route.startsWith('notice-') ? 'page' : undefined}>공지사항</a>
          </div>
          {session?.staff && <a className="nav-staff" href="#staff">운영 관리</a>}
          <a className="nav-booking" href="#booking" aria-current={route.startsWith('booking') ? 'page' : undefined}>시설 예약</a>
        </nav>
        {session?.userId ? (
          <Dropdown id="account" label="마이페이지" {...dropdown}>
            <a href="#mine">예약 확인</a>
            <button type="button" onClick={logout}>로그아웃</button>
          </Dropdown>
        ) : (
          <a className="account guest-account" href="#login" aria-current={route === 'login' ? 'page' : undefined}>로그인</a>
        )}
      </div>
    </header>
  )
}
