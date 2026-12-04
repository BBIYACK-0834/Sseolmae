import { useState } from 'react'
import { request } from './api'
import AuthLayout, { SignupComplete, SignupGuide, SocialLogin } from './AuthLayout'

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
    <form className={signup ? 'auth-card' : 'auth-card auth-login-card'} onSubmit={submit} aria-labelledby={signup ? 'auth-form-title' : 'auth-title'}>
      {signup ? <h2 id="auth-form-title" tabIndex={-1}>계정 정보</h2> : <h1 id="auth-title">로그인</h1>}
      <fieldset disabled={busy}>
        <label>
          {signup ? '이메일' : '이메일 또는 개발자 아이디'}
          <input type={signup ? 'email' : 'text'} name="email" autoComplete="username" placeholder={signup ? undefined : '이메일 또는 아이디 입력'} required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label>
          비밀번호
          <input type="password" name="password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? undefined : '비밀번호 입력'} aria-describedby={signup ? 'auth-password-hint' : undefined} required minLength={signup ? 10 : undefined} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} />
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
          <>
            <a className="auth-switch" href="#signup">이메일 회원가입</a>
            <button type="submit" className="auth-login-submit">{busy ? '처리 중…' : '로그인'}</button>
          </>
        )}
      </fieldset>
    </form>
  )

  if (signup) return (
    <AuthLayout step={step}>
      {step === 0 ? <SignupGuide onNext={() => setStep(1)} /> : step === 1 ? form : <SignupComplete />}
    </AuthLayout>
  )

  return (
    <AuthLayout>
      {form}
      <SocialLogin enabled={session.oauthProviders ?? []} />
    </AuthLayout>
  )
}
