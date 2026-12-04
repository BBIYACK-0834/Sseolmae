import { useEffect, useState } from 'react'
import { request } from './api'

const initial = { name: '', ticketType: 'MEDIA_ART', adultPrice: 12000, childPrice: 10000, active: true }
const types = { MEDIA_ART: '별빛동굴', SNOW_SLED: '사계절 썰매장', COMBO: '통합' }

export default function PackageManager({ session }) {
  const [items, setItems] = useState([])
  const [editing, setEditing] = useState('')
  const [terms, setTerms] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const refresh = () => request('/staff/packages').then(setItems)
  useEffect(() => { refresh().catch(e => setStatus(e.message)) }, [])

  function select(id) {
    const found = items.find(item => item.id === id)
    setEditing(id)
    setTerms(found || initial)
    setStatus('')
  }

  async function save(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setStatus('')
    const { name, ticketType, adultPrice, childPrice, active } = terms
    try {
      await request('/staff/packages' + (editing ? '/' + editing : ''), {
        method: editing ? 'PUT' : 'POST',
        csrf: session.csrf,
        body: { name: name.trim(), ticketType, adultPrice: Number(adultPrice), childPrice: Number(childPrice), active },
      })
      await refresh()
      setEditing('')
      setTerms(initial)
      setStatus('패키지를 저장했습니다.')
    } catch (e) {
      setStatus(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="package-manager">
      <h3>패키지·가격 관리</h3>
      <p>같은 시설의 패키지는 해당 시설의 판매 회차와 잔여석을 함께 사용합니다.</p>
      <form onSubmit={save}>
        <fieldset disabled={busy}>
          <label>관리할 패키지
            <select value={editing} onChange={e => select(e.target.value)}>
              <option value="">새 패키지 등록</option>
              {items.map(item => <option key={item.id} value={item.id}>{item.name}{item.active ? '' : ' (판매 중지)'}</option>)}
            </select>
          </label>
          <label>패키지명<input required maxLength={80} value={terms.name} onChange={e => setTerms({ ...terms, name: e.target.value })} /></label>
          <label>연결할 회차 종류<select value={terms.ticketType} onChange={e => setTerms({ ...terms, ticketType: e.target.value })}>
            {Object.entries(types).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select></label>
          {Object.entries({ adultPrice: '성인 가격 (원)', childPrice: '어린이 가격 (원)' }).map(([key, label]) => (
            <label key={key}>{label}<input type="number" required min={1} max={10000000} value={terms[key]} onChange={e => setTerms({ ...terms, [key]: e.target.value })} /></label>
          ))}
          <label>판매 상태<select value={String(terms.active)} onChange={e => setTerms({ ...terms, active: e.target.value === 'true' })}>
            <option value="true">판매 중</option><option value="false">판매 중지</option>
          </select></label>
          <button>패키지 저장</button>
        </fieldset>
      </form>
      <p role="status">{status}</p>
    </section>
  )
}
