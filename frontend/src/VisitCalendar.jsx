import { useState } from 'react'

const seoul = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' })
export const visitDay = value => seoul.format(new Date(value))
const weekdays = Array.from('일월화수목금토')

export default function VisitCalendar({ days, selected, onSelect }) {
  const today = visitDay(Date.now())
  const currentMonth = today.slice(0, 7)
  const [view, setView] = useState(() => (selected || today).slice(0, 7))
  const month = view < currentMonth ? currentMonth : view
  const [year, monthNumber] = month.split('-').map(Number)
  const offset = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const trailing = (7 - (offset + length) % 7) % 7
  const available = new Set(days)

  function move(delta) {
    setView(new Date(Date.UTC(year, monthNumber - 1 + delta, 1)).toISOString().slice(0, 7))
  }

  return (
    <section className="visit-cal" aria-label="방문일 선택">
      <div className="month-nav">
        <button type="button" aria-label="이전 달" disabled={month === currentMonth} onClick={() => move(-1)}>
          <span aria-hidden="true" className="month-arrow" />
        </button>
        <h2 aria-live="polite">{year}년 {monthNumber}월</h2>
        <button type="button" aria-label="다음 달" onClick={() => move(1)}>
          <span aria-hidden="true" className="month-arrow" />
        </button>
      </div>
      <div className="calendar-weekdays" aria-hidden="true">
        {weekdays.map(weekday => <span key={weekday}>{weekday}</span>)}
      </div>
      <div className="day-grid">
        {Array.from({ length: offset }, (_, i) => <span key={'before-' + i} aria-hidden="true" />)}
        {Array.from({ length }, (_, i) => {
          const day = i + 1
          const key = month + '-' + String(day).padStart(2, '0')
          return (
            <button
              type="button"
              key={key}
              disabled={key < today}
              data-available={available.has(key) || undefined}
              aria-current={key === today ? 'date' : undefined}
              aria-label={`${year}년 ${monthNumber}월 ${day}일 ${weekdays[(offset + i) % 7]}요일${available.has(key) ? ', 예매 가능' : ''}`}
              aria-pressed={selected === key}
              onClick={() => onSelect(key)}
            >
              <span>{day}</span>
            </button>
          )
        })}
        {Array.from({ length: trailing }, (_, i) => <span key={'after-' + i} aria-hidden="true" />)}
      </div>
    </section>
  )
}
