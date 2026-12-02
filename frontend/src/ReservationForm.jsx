import VisitCalendar, { visitDay } from './VisitCalendar'
import Login from './Login'
import { PolicyLink } from './SiteFooter'
import { useEffect, useRef, useState } from 'react'
import { loadTossPayments } from '@tosspayments/tosspayments-sdk'
import { request } from './api'

const labels = {
  MEDIA_ART: '미디어아트 전시',
  SNOW_SLED: '눈썰매장',
  COMBO: '전시 + 눈썰매 통합권',
}
const states = {
  PENDING: '결제 대기',
  PROCESSING: '승인 확인 중',
  CONFIRMED: '예약 확정',
  CANCELLED: '취소',
  EXPIRED: '결제 기한 만료',
}
const won = (value) => new Intl.NumberFormat('ko-KR').format(value) + '원'
const date = (value) =>
  new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))

async function checkout(session, booking) {
  if (!session.clientKey) throw new Error('결제 판매 개시 전입니다.')
  if (booking.status !== 'PENDING' || Date.parse(booking.expiresAt) <= Date.now())
    throw new Error('결제 가능한 시간이 지났거나 처리 중인 예약입니다. 내 예약을 확인해 주세요.')
  const toss = await loadTossPayments(session.clientKey)
  await toss.payment({ customerKey: session.userId }).requestPayment({
    method: 'CARD',
    amount: { currency: 'KRW', value: booking.amount },
    orderId: booking.id,
    orderName: booking.packageName || labels[booking.ticketType],
    successUrl: location.origin + '/payment/success',
    failUrl: location.origin + '/payment/fail',
  })
}

export function MyBookings({ session }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!session.userId) return
    const controller = new AbortController()
    request('/reservations', { signal: controller.signal })
      .then(setRows)
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message)
      })
    return () => controller.abort()
  }, [session.userId, version])
  async function act(row, action) {
    setBusy(true)
    setError('')
    try {
      if (action === 'pay') await checkout(session, row)
      else {
        await request(
          action === 'cancel'
            ? '/reservations/' + row.id
            : '/payments/' + row.id + (action === 'refund' ? '/refund' : '/retry'),
          {
            method: action === 'cancel' ? 'DELETE' : 'POST',
            csrf: session.csrf,
          },
        )
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
      setVersion((v) => v + 1)
    }
  }
  if (!session.userId) return <Login session={session} />
  return (
    <section className="panel">
      <h2>내 예약</h2>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {!rows && !error && <p>예약을 불러오는 중입니다.</p>}
      {rows?.length === 0 && (
        <p>
          아직 예약 내역이 없습니다. <a href="#booking">이용권 예매 →</a>
        </p>
      )}
      {rows?.map((r) => (
        <article className="order" key={r.id}>
          <strong>{r.packageName || labels[r.ticketType]}</strong>
          <b>{r.demoBooking ? '테스트 예약' : r.admittedAt ? '입장 완료' : r.refundRequested ? (r.status==='CANCELLED'?'환불 완료':'환불 확인 중') : states[r.status]}</b>
          <dl className="ticket-details">
            <div><dt>예약 날짜</dt><dd>{date(r.startsAt)}</dd></div>
            <div><dt>예약 인원</dt><dd>총 {r.adults + r.children}명 · 성인 {r.adults}명 · 어린이 {r.children}명</dd></div>
            <div><dt>패키지명</dt><dd>{r.packageName || labels[r.ticketType]}</dd></div>
            <div><dt>티켓번호</dt><dd>{r.id}</dd></div>
          </dl>
          <div className="actions">
            {r.status === 'PENDING' && (
              <>
                <button
                  disabled={busy || !session.clientKey}
                  onClick={() => act(r, 'pay')}
                >
                  결제하기
                </button>
                <button
                  className="quiet"
                  disabled={busy}
                  onClick={() => act(r, 'cancel')}
                >
                  예약 취소
                </button>
              </>
            )}
            {r.status === 'CONFIRMED' && !r.demoBooking && !r.admittedAt && (r.refundRequested || Date.parse(r.startsAt)>Date.now()) && (
              <button disabled={busy} onClick={() => {if(r.refundRequested || window.confirm('예약 전체를 취소하고 전액 환불할까요?')) act(r,'refund')}}>{r.refundRequested?'환불 다시 확인':'전액 환불'}</button>
            )}
            {r.status === 'PROCESSING' && (
              <button disabled={busy} onClick={() => act(r, 'retry')}>
                승인 다시 확인
              </button>
            )}
          </div>
        </article>
      ))}
    </section>
  )
}

export function PaymentReturn({ session, result, finish }) {
  const [message, setMessage] = useState(
    '결제사 승인 결과를 확인하고 있습니다.',
  )
  const [ready, setReady] = useState(false)
  const [retry, setRetry] = useState(0)
  const [canRetry, setCanRetry] = useState(false)
  useEffect(() => {
    if (!session.userId) return
    if (!result.failed && (!result.approval?.paymentKey || !result.approval.orderId || !Number.isSafeInteger(result.approval.amount) || result.approval.amount < 1)) {
      setMessage('결제 복귀 정보가 누락되었습니다. 내 예약에서 상태를 확인해 주세요.')
      return
    }
    if (result.failed) {
      setMessage(
        '결제창에서 돌아왔습니다. 내 예약에서 현재 상태와 결제 가능 시간을 확인해 주세요.',
      )
      return
    }
    let active = true
    setCanRetry(false)
    request('/payments/confirm', {
      method: 'POST',
      csrf: session.csrf,
      body: result.approval,
    })
      .then((r) => {
        if (active) {
          setReady(true)
          setMessage(
            (r.packageName || labels[r.ticketType]) +
              ' · ' +
              date(r.startsAt) +
              ' · ' +
              won(r.amount),
          )
        }
      })
      .catch((e) => {
        if (active) {
          setMessage(e.message)
          setCanRetry(!e.status || e.status >= 500 || e.status === 429)
        }
      })
    return () => {
      active = false
    }
  }, [session, result, retry])
  if (!session.userId) return <Login session={session} />
  return (
    <section className="panel">
      <h2>{ready ? '예약이 확정되었습니다' : '결제 결과'}</h2>
      <p role="status">{message}</p>
      <div className="actions">
        {!ready && canRetry && (
          <button onClick={() => setRetry((v) => v + 1)}>승인 다시 확인</button>
        )}
        <button className="quiet" onClick={finish}>
          내 예약 보기
        </button>
      </div>
    </section>
  )
}

const hour = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
const dayLabel = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', dateStyle: 'full',
})

function readBookingDraft() {
  try { return JSON.parse(sessionStorage.getItem('booking-draft')) || {} }
  catch { return {} }
}

export default function ReservationForm({ session, initialType }) {
  const [draft] = useState(readBookingDraft)
  const [catalog, setCatalog] = useState(null)
  const [day, setDay] = useState(draft.day ?? '')
  const [calendarOpen, setCalendarOpen] = useState(!draft.day)
  const [packageId, setPackageId] = useState(draft.packageId ?? '')
  const [slotId, setSlotId] = useState(draft.slotId ?? '')
  const [adults, setAdults] = useState(draft.adults ?? 0)
  const [children, setChildren] = useState(draft.children ?? 0)
  const [review, setReview] = useState(!!draft.day)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)
  const dateToggle = useRef(null)
  const reviewHeading = useRef(null)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    Promise.all([request('/slots', options), request('/packages', options)])
      .then(([slots, packages]) => setCatalog({ slots, packages }))
      .catch(e => { if (!controller.signal.aborted) setError(e.message) })
    return () => controller.abort()
  }, [refresh])
  useEffect(() => {
    if (review) reviewHeading.current?.focus()
    else if (!calendarOpen) dateToggle.current?.focus()
  }, [review, calendarOpen, catalog])

  const packages = catalog?.packages ?? []
  const types = new Set(packages.map(item => item.ticketType))
  const upcoming = (catalog?.slots ?? []).filter(slot =>
    slot.remaining > 0 && types.has(slot.ticketType) && Date.parse(slot.startsAt) > Date.now())
  const days = [...new Set(upcoming.map(slot => visitDay(slot.startsAt)))].sort()
  const selected = days.includes(day) ? day : ''
  const daySlots = upcoming.filter(slot => selected === visitDay(slot.startsAt))
  const offers = packages.filter(item => daySlots.some(slot => slot.ticketType === item.ticketType))
  const offer = offers.find(item => item.id === packageId) ??
    (!packageId ? offers.find(item => item.ticketType === initialType) : undefined)
  const times = daySlots.filter(slot => slot.ticketType === offer?.ticketType)
  const slot = times.find(item => item.id === slotId) ?? (!slotId && times.length === 1 ? times[0] : undefined)
  const count = adults + children
  const amount = offer ? offer.adultPrice * adults + offer.childPrice * children : 0
  const canReview = !!slot && count >= 1 && count <= Math.min(20, slot.remaining)

  function selectDay(value) {
    sessionStorage.removeItem('booking-draft')
    setDay(value)
    setReview(false)
    setCalendarOpen(false)
    setPackageId('')
    setSlotId('')
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (!review || !canReview || submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    const storageKey = ['hold-package', session.userId, slot.id, offer.id, adults, children, amount].join(':')
    let held = false
    try {
      const requestId = sessionStorage.getItem(storageKey) || crypto.randomUUID()
      sessionStorage.setItem(storageKey, requestId)
      const booking = await request('/reservations', {
        method: 'POST',
        csrf: session.csrf,
        body: { requestId, slotId: slot.id, packageId: offer.id, adults, children, quotedAmount: amount },
      })
      held = true
      sessionStorage.removeItem('booking-draft')
      if (booking.demoBooking) {
        sessionStorage.removeItem(storageKey)
        location.hash = 'mine'
        return
      }
      if (['EXPIRED', 'CANCELLED', 'CONFIRMED'].includes(booking.status)) sessionStorage.removeItem(storageKey)
      await checkout(session, booking)
    } catch (e) {
      setError(held ? '예약 내역에서 상태를 확인해 주세요. ' + e.message : e.message)
      if (e.status === 409) {
        sessionStorage.removeItem(storageKey)
        setReview(false)
        setRefresh(v => v + 1)
      }
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <section className="booking-layout">
      <form className="panel package-booking" onSubmit={submit}>
        <h2>이용권 예매</h2>
        {error && <p role="alert" className="notice">{error}</p>}
        {review && canReview ? (
          <section className="checkout-review" aria-labelledby="review-heading">
            <h3 id="review-heading" ref={reviewHeading} tabIndex={-1}>결제</h3>
            <dl className="ticket-details">
              <div><dt>방문일</dt><dd>{date(slot.startsAt)}</dd></div>
              <div><dt>패키지</dt><dd>{offer.name}</dd></div>
              <div><dt>인원</dt><dd>성인 {adults}명 · 어린이 {children}명</dd></div>
              <div><dt>총 금액</dt><dd><strong>{won(amount)}</strong></dd></div>
            </dl>
            <p className="checkout-policy"><PolicyLink policy="refund" /></p>
            {session.demoCheckout && <p className="notice">테스트 결제입니다. 실제로 청구되거나 현장 입장권이 발급되지 않습니다.</p>}
            {session.userId && !session.demoCheckout && !session.clientKey && <p className="notice">결제 서비스 준비 중입니다.</p>}
            <div className="actions">
              <button type="button" className="quiet" disabled={busy} onClick={() => setReview(false)}>선택 수정</button>
              {session.userId ? (
                <button disabled={busy || (!session.demoCheckout && !session.clientKey)}>
                  {busy ? '예약 처리 중…' : session.demoCheckout ? '테스트 예약 확정' : '결제하기'}
                </button>
              ) : <a className="button" href="#login" onClick={() => {
                sessionStorage.setItem('booking-draft', JSON.stringify({ day, packageId: offer.id, slotId: slot.id, adults, children }))
              }}>로그인하고 예매하기</a>}
            </div>
          </section>
        ) : (
          <fieldset disabled={busy}>
            {calendarOpen || !selected ? (
              <VisitCalendar days={days} selected={selected} onSelect={selectDay} />
            ) : (
              <div className="selected-visit">
                <strong>{dayLabel.format(new Date(selected + 'T12:00:00+09:00'))}</strong>
                <button type="button" className="quiet" ref={dateToggle} onClick={() => setCalendarOpen(true)}>날짜 변경</button>
              </div>
            )}
            {!catalog && !error && <p role="status">예매 가능한 날짜를 불러오는 중입니다.</p>}
            {catalog && !days.length && <p role="status">현재 예매 가능한 날짜가 없습니다.</p>}
            {selected && !calendarOpen && (
              <div className="booking-details">
                <section aria-labelledby="package-heading">
                  <h3 id="package-heading">패키지 선택</h3>
                  <div className="package-options">
                    {offers.map(item => (
                      <button type="button" key={item.id} aria-pressed={offer?.id === item.id} onClick={() => {
                        setPackageId(item.id)
                        setSlotId('')
                        setError('')
                      }}>
                        <strong>{item.name}</strong>
                        <small>성인 {won(item.adultPrice)} · 어린이 {won(item.childPrice)}</small>
                      </button>
                    ))}
                  </div>
                </section>
                {offer && (
                  <>
                    <section className="rounds" aria-labelledby="round-heading">
                      <h3 id="round-heading">방문 회차</h3>
                      <div className="round-grid">{times.map(item => (
                        <button type="button" key={item.id} aria-pressed={slot?.id === item.id} onClick={() => setSlotId(item.id)}>
                          <strong>{hour.format(new Date(item.startsAt))}</strong>
                          <small>잔여 {item.remaining}석</small>
                        </button>
                      ))}</div>
                    </section>
                    <h3>인원 선택</h3>
                    {[['성인', adults, setAdults], ['어린이', children, setChildren]].map(([name, value, change]) => (
                      <div className="guest-row" key={name}>
                        <strong>{name}</strong>
                        <div className="stepper">
                          <button type="button" aria-label={name + ' 한 명 줄이기'} disabled={!value} onClick={() => change(value - 1)}>−</button>
                          <output aria-label={name + ' 인원'}>{value}</output>
                          <button type="button" aria-label={name + ' 한 명 추가'} disabled={count >= Math.min(20, slot?.remaining ?? 20)} onClick={() => change(value + 1)}>+</button>
                        </div>
                      </div>
                    ))}
                    {slot && count > slot.remaining && <p role="status">선택한 회차의 잔여석에 맞게 인원을 줄여 주세요.</p>}
                    <div className="booking-total"><span>총 {count}명</span><strong>{won(amount)}</strong></div>
                    <button type="button" disabled={!canReview} onClick={() => setReview(true)}>결제 단계로 이동</button>
                  </>
                )}
              </div>
            )}
          </fieldset>
        )}
      </form>
    </section>
  )
}
