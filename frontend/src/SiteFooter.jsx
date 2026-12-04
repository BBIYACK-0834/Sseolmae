const businessAddress = import.meta.env.VITE_BUSINESS_ADDRESS

const businessFields = [
  ['상호', import.meta.env.VITE_BUSINESS_NAME],
  ['대표자명', import.meta.env.VITE_BUSINESS_REPRESENTATIVE],
  ['영업소 주소', businessAddress],
  ['소비자 불만 처리 주소', import.meta.env.VITE_BUSINESS_COMPLAINT_ADDRESS?.trim() || businessAddress],
  ['고객센터 전화번호', import.meta.env.VITE_BUSINESS_PHONE],
  ['전자우편', import.meta.env.VITE_BUSINESS_EMAIL],
  ['사업자등록번호', import.meta.env.VITE_BUSINESS_REGISTRATION_NUMBER],
  ['통신판매업 신고번호', import.meta.env.VITE_ONLINE_SALES_REPORT_NUMBER, '신고 후 입력'],
  ['통신판매업 신고기관', import.meta.env.VITE_ONLINE_SALES_REPORT_AGENCY, '신고 후 입력'],
  ['호스팅서비스 제공자', import.meta.env.VITE_HOSTING_PROVIDER_NAME],
]

const policies = {
  terms: ['이용약관', import.meta.env.VITE_TERMS_URL],
  privacy: ['개인정보처리방침', import.meta.env.VITE_PRIVACY_POLICY_URL],
  refund: ['취소·환불 안내', import.meta.env.VITE_REFUND_POLICY_URL],
  verification: ['공정위 사업자정보 확인', import.meta.env.VITE_BUSINESS_VERIFICATION_URL],
}

export function PolicyLink({ policy }) {
  const [label, url] = policies[policy]
  const href = url?.trim()
  return href && /^(?:https:\/\/[^/\s\\]+|\/(?!\/))[^\s\\]*$/.test(href) ? (
    <a href={href}>{label}</a>
  ) : (
    <span className="footer-placeholder">{label} <small>· 추후 연결</small></span>
  )
}

export default function SiteFooter({ children }) {
  return (
    <footer>
      <div className="wrap footer-inner">
        <div>
          <strong>별빛터널 <span lang="en">STARLIGHT TUNNEL</span></strong>
          <p>미디어아트 전시 · 눈썰매장</p>
          {children}
        </div>
        <nav aria-label="푸터 메뉴">
          <a href="#experiences">시설 소개</a>
          <a href="#visit">이용 안내</a>
          <a href="#booking">이용권 예매</a>
        </nav>
      </div>
      <section className="wrap footer-business" aria-labelledby="business-heading">
        <h2 id="business-heading">사업자 정보</h2>
        <dl>
          {businessFields.map(([label, value, fallback = '추후 입력']) => (
            <div key={label}><dt>{label}</dt><dd>{value?.trim() || fallback}</dd></div>
          ))}
        </dl>
        <nav className="footer-policies" aria-label="이용 정책">
          {Object.keys(policies).map(policy => <PolicyLink key={policy} policy={policy} />)}
        </nav>
      </section>
    </footer>
  )
}
