import { useEffect, useState } from 'react'
import { request } from './api'

const dateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' })
const noticeId = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

function useNoticeData(path) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    request(path, { signal: controller.signal })
      .then(data => {
        if (!controller.signal.aborted) setResult({ path, data })
      })
      .catch(error => {
        if (!controller.signal.aborted) setResult({ path, error: error.status === 404 ? '공지를 찾을 수 없습니다.' : error.message })
      })
    return () => controller.abort()
  }, [path])

  return result?.path === path ? result : {}
}

function NoticeDate({ value }) {
  return <time dateTime={value}>{dateFormat.format(new Date(value))}</time>
}

function NoticeList({ staff }) {
  const [page, setPage] = useState(0)
  const { data, error } = useNoticeData('/notices?page=' + page)

  return (
    <>
      <div className="notice-board-heading">
        <h1>공지사항</h1>
        {staff && <a className="button" href="#notice-new">글쓰기</a>}
      </div>
      {error ? <p role="alert">{error}</p> : !data ? <p role="status">불러오는 중</p> : data.items.length ? (
        <ul className="notice-board-list">
          {data.items.map(notice => (
            <li key={notice.id}>
              <a href={'#notice-' + notice.id}>
                <span>{notice.title}</span><NoticeDate value={notice.createdAt} />
              </a>
            </li>
          ))}
        </ul>
      ) : <p>등록된 공지사항이 없습니다.</p>}
      {(page > 0 || data?.hasNext) && (
        <nav className="notice-board-pages" aria-label="공지사항 페이지">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>이전</button>
          <span aria-current="page">{page + 1}</span>
          <button type="button" disabled={!data?.hasNext} onClick={() => setPage(page + 1)}>다음</button>
        </nav>
      )}
    </>
  )
}

function NoticeDetail({ id }) {
  const valid = noticeId.test(id)
  const { data, error } = useNoticeData(valid ? '/notices/' + id : null)

  return (
    <>
      <a className="text-link" href="#notices">목록</a>
      {!valid || error ? <p role="alert">{error || '공지를 찾을 수 없습니다.'}</p> : !data ? <p role="status">불러오는 중</p> : (
        <article className="notice-board-post">
          <header><h1>{data.title}</h1><NoticeDate value={data.createdAt} /></header>
          <p>{data.body}</p>
        </article>
      )}
    </>
  )
}

function NoticeDraft({ session }) {
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState('')

  async function publish(event) {
    event.preventDefault()
    if (publishing) return
    const fields = new FormData(event.currentTarget)
    const title = fields.get('title').trim()
    const body = fields.get('body').trim()
    if (!title || !body) {
      setError('제목과 내용을 입력해 주세요.')
      return
    }
    setPublishing(true)
    setError('')
    try {
      const notice = await request('/staff/notices', { method: 'POST', csrf: session.csrf, body: { title, body } })
      if (location.hash === '#notice-new') location.hash = 'notice-' + notice.id
    } catch (err) {
      setError(err.status === 403 ? '관리자 권한을 확인해 주세요.' : err.message)
    } finally {
      setPublishing(false)
    }
  }

  return (
    <>
      <a className="text-link" href="#notices">목록</a>
      <h1>공지 쓰기</h1>
      {!session ? <p role="status">로그인 상태를 확인하는 중</p> : !session.staff ? <p role="alert">관리자만 글을 쓸 수 있습니다.</p> : (
        <form className="notice-board-form" onSubmit={publish}>
          <label>제목<input name="title" required maxLength={120} /></label>
          <label>내용<textarea name="body" required maxLength={5000} rows={10} /></label>
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={publishing}>{publishing ? '게시 중' : '게시'}</button>
        </form>
      )}
    </>
  )
}

export default function NoticeBoard({ route, session }) {
  return (
    <section className="wrap inside notice-board" aria-label="공지사항">
      {route === 'notices' ? <NoticeList staff={session?.staff} /> : route === 'notice-new' ? <NoticeDraft session={session} /> : <NoticeDetail id={route.slice('notice-'.length)} />}
    </section>
  )
}
