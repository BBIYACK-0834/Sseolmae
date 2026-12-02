import { useEffect, useRef } from 'react'
import { PolicyLink } from './SiteFooter'

const signupSteps = ['이용 안내', '계정 정보', '가입 완료']

export default function AuthLayout({ step, children }) {
  const isSignup = step !== undefined
  const content = useRef(null)
  const previousStep = useRef(step)

  useEffect(() => {
    if (step !== previousStep.current) content.current?.querySelector('h2')?.focus()
    previousStep.current = step
  }, [step])

  return (
    <section className="auth-layout" aria-labelledby="auth-title">
      <header id="auth-hero" className="auth-banner">
        <h1 id="auth-title">{isSignup ? '회원가입' : '로그인'}</h1>
      </header>
      <div ref={content} className={isSignup ? 'auth-body auth-body-signup' : 'auth-body'}>
        {isSignup && (
          <ol className="auth-progress" aria-label="회원가입 진행 단계">
            {signupSteps.map((label, index) => (
              <li key={label} aria-current={step === index ? 'step' : undefined} data-complete={step > index || undefined}>
                <span aria-hidden="true">{index + 1}</span>{label}
              </li>
            ))}
          </ol>
        )}
        {children}
      </div>
    </section>
  )
}

export function SignupGuide({ onNext }) {
  return (
    <div className="auth-card">
      <h2 tabIndex={-1}>이용 안내</h2>
      <ul className="auth-policy-list">
        <li><PolicyLink policy="terms" /></li>
        <li><PolicyLink policy="privacy" /></li>
      </ul>
      <div className="auth-actions">
        <a className="auth-secondary" href="#login">로그인으로 돌아가기</a>
        <button type="button" className="auth-primary" onClick={onNext}>다음</button>
      </div>
    </div>
  )
}

export function SignupComplete({ preview = false }) {
  return (
    <div className="auth-card auth-complete">
      <h2 tabIndex={-1}>{preview ? '가입 완료 화면' : '가입 요청을 처리했어요'}</h2>
      <p>{preview ? '시연에서는 계정이 생성되지 않아요.' : '가입할 때 입력한 이메일과 비밀번호로 로그인해 주세요.'}</p>
      <a className="button auth-primary" href="#login">로그인으로 이동</a>
    </div>
  )
}
