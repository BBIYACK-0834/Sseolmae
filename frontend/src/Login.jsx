import { useState } from 'react'
import { request } from './api'
import AuthLayout, { SignupComplete, SignupGuide } from './AuthLayout'

const providers = [['google', '구글', 'G'], ['kakao', '카카오', 'K'], ['naver', '네이버', 'N']]

export default function Login({ session, signup = false }) {
  const [step, setStep] = useState(0)
  const [confirmation, setConfirmation] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      if (signup) {
        if (password !== confirmation) throw new Error('비밀번호 확인이 일치하지 않습니다.')
        await request('/auth/register', { method: 'POST', csrf: session.csrf, body: { email: email.trim(), password } })
        setConfirmation('')
        setPassword('')
        setStep(2)
      } else {
        await request('/auth/login', { method: 'POST', csrf: session.csrf, body: new URLSearchParams({ email: email.trim(), password }) })
        const next = sessionStorage.getItem('payment-return') ? 'result' : location.hash === '#mine' ? 'mine' : 'booking'
        history.replaceState(null, '', '/#' + next)
        location.reload()
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const form = (
    <form className="auth-card" onSubmit={submit} aria-labelledby="auth-form-title">
      <h2 id="auth-form-title" tabIndex={-1}>{signup ? '계정 정보' : '기본 로그인'}</h2>
      <fieldset disabled={busy}>
        <label>
          {signup ? '이메일' : '이메일 또는 개발자 아이디'}
          <input type={signup ? 'email' : 'text'} name="email" autoComplete="username" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label>
          비밀번호
          <input type="password" name="password" autoComplete={signup ? 'new-password' : 'current-password'} aria-describedby={signup ? 'auth-password-hint' : undefined} required minLength={signup ? 10 : undefined} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} />
        </label>
        {signup && (
          <>
            <p className="auth-hint" id="auth-password-hint">비밀번호는 10~128자로 설정해 주세요.</p>
            <label>
              비밀번호 확인
              <input type="password" name="password-confirmation" autoComplete="new-password" required maxLength={128} value={confirmation} onChange={e => setConfirmation(e.target.value)} />
            </label>
          </>
        )}
        {error && <p role="alert" className="notice">{error}</p>}
        {signup ? (
          <div className="auth-actions">
            <button type="button" className="auth-secondary" onClick={() => { setError(''); setStep(0) }}>이전</button>
            <button type="submit" className="auth-primary">{busy ? '처리 중…' : '가입하기'}</button>
          </div>
        ) : (
          <button type="submit" className="auth-primary">{busy ? '처리 중…' : '로그인'}</button>
        )}
      </fieldset>
      {!signup && <a className="auth-switch" href="#signup">이메일 회원가입</a>}
    </form>
  )

  if (signup) return (
    <AuthLayout step={step}>
      {step === 0 ? <SignupGuide onNext={() => setStep(1)} /> : step === 1 ? form : <SignupComplete />}
    </AuthLayout>
  )

  return (
    <AuthLayout>
      <div className="auth-login-grid">
        {form}
        <section className="auth-card" aria-labelledby="social-auth-title">
          <h2 id="social-auth-title">소셜 로그인</h2>
          <div className="auth-providers">
            {providers.map(([id, name, mark]) => {
              const text = <><span aria-hidden="true">{mark}</span>{name}로 계속하기</>
              const className = `auth-provider ${id}`
              return session.oauthProviders?.includes(id) ? (
                <a key={id} className={className} href={'/oauth2/authorization/' + id}>{text}</a>
              ) : (
                <button key={id} className={className} type="button" disabled>{text}<small>준비 중</small></button>
              )
            })}
          </div>
        </section>
      </div>
    </AuthLayout>
  )
}
