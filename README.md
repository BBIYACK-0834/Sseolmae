# 별빛터널 · 미디어아트와 사계절 썰매장

React 방문자 사이트와 Java 21·Spring Boot 예약 서버입니다. 백엔드는 Gradle Wrapper로 빌드합니다. 이메일 또는 소셜 로그인 후 방문일·패키지·인원을 정하면 서버가 좌석을 확보하고, 토스페이먼츠 승인 완료 시 예약을 확정합니다.

**[개발 ERD 열기](docs/ERD.md)** · **[테이블 생성 SQL](backend/src/main/resources/schema.sql)** · **[Figma 디자인](https://www.figma.com/design/tXGsN96m8NMhqJzDSGVx4t/?node-id=3-32)**

Figma에서 [로그인](https://www.figma.com/design/tXGsN96m8NMhqJzDSGVx4t/?node-id=20-105), [예매](https://www.figma.com/design/tXGsN96m8NMhqJzDSGVx4t/?node-id=4-907), [결제 결과](https://www.figma.com/design/tXGsN96m8NMhqJzDSGVx4t/?node-id=4-955), [내 예약](https://www.figma.com/design/tXGsN96m8NMhqJzDSGVx4t/?node-id=20-227)을 확인할 수 있습니다. Figma의 회차·금액·결제 결과는 예시 데이터입니다.

## 기능 안내

| 메뉴 | 구현 내용 |
| --- | --- |
| 홈·방문 안내 | 별빛동굴·사계절 썰매장 슬라이드, 고정 상단 메뉴, 시설 안내도와 이용 안내. 주소·주차 문구는 프론트 빌드 환경변수 VITE_VISIT_ADDRESS에 입력 |
| 공지사항 | 비회원 포함 목록·상세 조회. 관리자 계정에서만 제목과 본문을 게시할 수 있으며 공지는 DB에 저장됩니다. |
| 회원 | 이메일 회원가입, 비밀번호 확인, 기본 로그인·로그아웃, 구글·카카오·네이버 로그인, 세션 만료 처리 |
| 이용권 예매 | 로그인 후 한국 시간 월간 달력에서 오늘 이후 날짜 선택, 패키지·성인/어린이 선택, 합계와 결제 확인. 비로그인 상태에서 예약 메뉴나 주소로 들어가면 로그인 화면으로 이동합니다. |
| 결제 | 카드 결제창, 서버 승인, 주문 소유자·금액 검증, 중복 요청 처리, 불확실한 결제 추적 |
| 내 예약 | 주문별 일정·인원·금액·상태·예약번호, 결제 대기 건 재결제·취소, 승인 재확인, 시작 전 전액 환불, 환불 결과와 입장 상태 |
| 운영 관리 | 미래 회차 생성, 성인·어린이 단가·정원 변경, 판매 중지·재개, 예약번호 조회, 당일 일행 전체 입장 |
| 사업자 정보 | 모든 화면 하단에 사업자 정보와 정책 링크 표시. 결제 전 확인 화면에도 취소·환불 안내 표시 |
| 디자인·개발 자료 | 본문 상단 Figma 및 ERD 링크, 실제 테이블 초기화 SQL |

### 운영자 사용 방법

1. 전용 개발자 계정은 `erty0834` 하나입니다. 백엔드 환경변수 `DEVELOPER_PASSWORD`를 설정하고 서버를 재시작한 뒤 기본 로그인 화면에 개발자 아이디와 비밀번호를 입력합니다. 값이 없으면 개발자 로그인이 비활성화됩니다. 일반 회원가입과 소셜 가입은 운영 권한을 발급할 수 없습니다. 기존 STAFF_USER_IDS 목록은 사용하지 않습니다. Codespaces에서는 같은 이름의 secret을 설정하거나 Bash에서 아래 명령으로 현재 터미널에 값을 설정합니다. 운영에서는 별도의 고유 비밀번호를 사용하세요.

   ```bash
   read -rs -p '개발자 비밀번호: ' DEVELOPER_PASSWORD
   echo
   export DEVELOPER_PASSWORD
   npm run dev
   ```

2. 상단 **운영 관리** 메뉴에서 이용권 종류, 한국 시간, 정원, 성인·어린이 요금을 입력합니다. 같은 종류·시각은 중복 등록할 수 없습니다. 무료권은 지원하지 않습니다. 기존 회차의 어린이 단가가 비어 있으면 성인 단가를 적용합니다.
3. 정원은 이미 확보된 좌석 이상으로만 변경할 수 있습니다. 가격 변경은 새 예약부터 적용됩니다. 판매 중지는 새 좌석 확보만 막고 기존 예약의 결제와 입장은 유지합니다. 휴장 시 해당 회차별로 판매를 중지하고 기존 예약 고객을 별도 안내합니다.
4. 현장에서는 고객의 예약번호로 조회 후 방문 당일 **일행 전체 입장 처리**를 누릅니다. 재입장, 환불 요청 중, 미확정 예약은 차단합니다. 처리한 직원 UUID와 시각을 기록합니다.

운영 관리 → 메인 화면 사진에서 JPEG 여러 장을 선택해 순차 등록하거나 개별 삭제합니다. 파일당 8MB·1600만 화소까지 지원합니다. 홈에서는 등록 사진이 순서대로 표시되며, 등록 사진이 없으면 피그마 시안에 사용한 별빛동굴·사계절 썰매장 이미지가 표시됩니다. 두 장 이상이면 6초마다 전환되며 이전·다음 버튼과 일시정지를 사용할 수 있습니다. 기기에서 모션 줄이기를 설정하면 자동 전환이 꺼집니다. 사진은 DB에 저장되어 DB 백업에 포함됩니다. 조회는 GET /api/home-images 및 GET /api/home-images/{id}, 등록·삭제는 개발자 전용 POST /api/staff/home-images 및 DELETE /api/staff/home-images/{id}입니다.

운영 관리의 **패키지·가격 관리**에서 이름, 회차 종류, 성인 및 어린이 1인 가격, 판매 상태를 변경합니다. 예매에 표시되는 금액과 이용 안내 가격표는 패키지 목록에서 읽습니다. 같은 종류의 패키지는 회차 정원을 공유합니다. 예약에는 구매 시점의 패키지명과 총 금액을 저장합니다. 초기 가격은 예시입니다. 판매 전에 패키지 가격을 확정하세요. 기존 예약은 저장된 금액으로 진행하며, 새 예약은 패키지 ID와 확인한 합계가 필요합니다.

관리자 계정으로 로그인한 뒤 **공지사항 → 글쓰기**에서 제목(최대 120자)과 본문(최대 5,000자)을 입력하고 게시합니다. 목록은 최신순으로 페이지당 20건을 표시합니다.

`npm run dev`에서 토스 키를 설정하지 않으면 결제 화면의 **테스트 예약 확정**으로 예약 흐름을 확인할 수 있습니다. 테스트 티켓은 내 예약에 표시되며 결제 승인, 환불 및 현장 입장 처리 대상에서 제외됩니다. 테스트 키 쌍을 설정한 개발 환경에서는 기존 토스 테스트 결제 흐름을 사용합니다.

### 환불 정책 및 한계

내 예약에서 회차 시작 전이고 미입장인 확정 예약의 **전체 인원·전액**을 환불할 수 있습니다. 서버가 요청을 먼저 저장하고 토스에 주문별 고정 멱등 키로 취소를 요청합니다. 주문 번호·결제 키·원화 금액·잔액 0·취소 상태를 확인하고 좌석을 반환합니다. 확인 전에는 입장과 좌석 재판매가 차단됩니다. 서버는 처리 중인 환불도 주기적으로 재시도합니다. 장기 보류 건은 토스 상점과 대조합니다.

통합권은 별도 배정 정원을 사용합니다. 부분 환불, 회차 변경, 개인별 분할 입장, 토스 관리자에서 직접 한 환불의 자동 동기화는 지원하지 않습니다. 이메일 소유 인증·비밀번호 재설정은 미지원이며 외부 백업 저장소와 배포 환경은 별도 구성 대상입니다.

### 실제 판매 시작 전 채울 사업자 정보

- [ ] [프론트 환경변수 예시](frontend/.env.example)를 `frontend/.env.local`로 복사하거나 배포 빌드 환경에 같은 변수를 설정합니다. 사이트에 공개할 상호, 대표자, 영업소 주소, 고객센터 전화번호·이메일, 사업자등록번호와 실제 호스팅서비스 제공자의 상호를 입력합니다. 소비자 불만을 처리하는 주소가 별도로 있으면 함께 입력합니다.
- [ ] 통신판매업 신고 후 발급된 신고번호와 신고기관을 입력하고, 공정거래위원회의 사업자정보 공개 조회 페이지를 연결합니다.
- [ ] 실제 이용약관과 개인정보처리방침을 작성해 연결합니다. 개인정보처리방침에는 개인정보 보호책임자 또는 고충 처리 부서의 연락처 등 필요한 공개 정보를 반영합니다.
- [ ] 취소·환불 정책을 확정해 하단과 결제 전 확인 화면에 연결합니다. 정책에 청약철회 기간, 방법, 비용, 환불 절차를 명시하고, 주문 전 화면에서 거래조건을 확인할 수 있는지 점검합니다. 광고 메시지를 발송하는 경우 광고 표기 및 수신 동의·거부 절차도 준비합니다.

환경변수를 비워두면 `추후 입력`, `신고 후 입력`, `추후 연결`이 표시됩니다. 운영값을 바꾼 뒤 프론트를 다시 빌드하여 실제 링크와 표시 내용을 확인합니다. [사업자정보 표시 참고 글](https://wepeace.co.kr/blog/notes-1/online-seller-required-info-13)

## 로컬과 GitHub Codespaces 실행

### 1. 현재 Codespace 복구 또는 로컬에 처음 내려받기

**기존 Codespace**에서는 다음을 실행합니다. 현재 위치가 `frontend/`여도 됩니다. 브랜치 이름이 맞아도 최신 커밋을 받아야 루트 실행 파일이 생깁니다.

```bash
cd "$(git rev-parse --show-toplevel)" &&
git fetch origin &&
git switch feat/media-art-sledding-scaffold &&
git merge --ff-only origin/feat/media-art-sledding-scaffold &&
ls package.json frontend/package-lock.json scripts/development.mjs .devcontainer/devcontainer.json backend/gradlew
```

Git이 로컬 변경 충돌이나 분기를 보고하면 그 자리에서 멈춥니다. `git status --short --branch`와 `git log --oneline --left-right HEAD...origin/feat/media-art-sledding-scaffold`로 차이를 확인하세요. 원격 파일은 `git ls-tree --name-only origin/feat/media-art-sledding-scaffold`로 확인합니다. 로컬에서 파일만 삭제된 경우 `git status -- package.json`으로 의도한 변경인지 먼저 확인합니다.

**새 로컬 작업 폴더**에서는 아래 두 줄부터 시작합니다. 이후 Bash 예시는 Windows의 Git Bash, macOS 및 Linux 터미널에서 같습니다.

```bash
git clone --branch feat/media-art-sledding-scaffold https://github.com/BBIYACK-0834/Sseolmae.git
cd Sseolmae
```

### 2. Java·Node·Gradle Wrapper 확인

```bash
java -version
javac -version
node -v
npm -v
(cd backend && ./gradlew --version)
```

JDK 21(`javac` 포함)과 Node.js 22.12+가 필요합니다. Gradle은 저장소에 포함된 Wrapper가 8.14.3을 내려받아 실행합니다. `./gradlew --version`의 Launcher JVM이 JDK 21인지 확인합니다. Windows PowerShell에서 백엔드 명령을 직접 실행할 때는 `backend` 폴더에서 `.\gradlew.bat`를 사용합니다. Codespace에 도구가 없거나 버전이 다르면 1단계로 설정을 받은 뒤 GitHub CLI로 재빌드합니다.

```bash
gh codespace rebuild -c "$CODESPACE_NAME"
```

재빌드로 터미널이 끊기면 같은 Codespace에 다시 접속해 저장소 루트에서 2단계 버전 확인부터 이어갑니다. Codespace 내부 토큰의 권한이 부족하면 **내 PC의 터미널**에서 `gh auth login`, `gh codespace list`를 실행한 뒤 `gh codespace rebuild -c laughing-space-couscous-6ppq469wxjxcp9q`를 실행할 수 있습니다.

### 3. 두 서버 설치·테스트·실행

저장소 루트에서 실행합니다. 각 단계가 성공해야 다음 단계가 시작됩니다.

```bash
npm run setup && npm test && npm run dev
```

`setup`은 프론트 잠금 파일을 기준으로 Vite를 포함한 의존성을 설치합니다. `test`는 백엔드 테스트 후 React 빌드를 실행합니다. `dev`는 Spring(8080)과 React(5173)를 함께 실행합니다. 첫 실행에는 Gradle 배포본과 백엔드 의존성을 다운로드합니다. Spring의 시작 로그가 뜬 후에도 이 터미널은 켜 두세요.

### 4. 두 번째 터미널에서 접속 확인

```bash
curl -fsS http://localhost:8080/api/session
curl -fsS http://localhost:5173/api/session
```

두 요청 모두 세션 JSON이 나오면 백엔드와 프론트 프록시가 연결된 상태입니다. 로컬 PC에서는 http://localhost:5173 을 엽니다. Codespaces에서는 다음 명령이 출력한 **5173 HTTPS 주소**를 같은 GitHub 계정으로 로그인한 브라우저에서 엽니다.

```bash
printf 'https://%s-5173.%s\n' "$CODESPACE_NAME" "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
```

편집기 주소와 웹앱 주소는 다릅니다. 8080은 내부용입니다. 서버 종료는 첫 터미널에서 Ctrl+C, 재실행은 루트에서 `npm run dev`입니다. 개발 DB는 각 환경의 `backend/data/development.mv.db`에 저장됩니다. Codespace 삭제 시 데이터도 사라집니다.

| 터미널 오류 | 확인 및 해결 |
| --- | --- |
| 루트 package.json ENOENT | 1단계로 원격 브랜치를 동기화하고 파일 목록 확인 |
| Missing script: setup 또는 test | frontend 폴더에서 실행한 경우. 루트로 올라가 `npm run`으로 setup, test, dev 확인 |
| vite: not found | 루트에서 `npm run setup`이 성공한 뒤 다시 실행 |
| Gradle이 Java 21을 찾지 못함 | JDK 21을 설치하고 `JAVA_HOME`을 JDK 21 경로로 설정한 뒤 2단계 재실행 |
| Gradle 배포본 또는 의존성 다운로드 실패 | 네트워크 연결과 프록시 설정을 확인한 뒤 다시 실행 |
| 5173 또는 8080 포트 사용 중 | 이전 서버 터미널에서 Ctrl+C 후 재실행. Codespace에서는 `ss -ltnp`로 점유 프로세스 확인 |

### 개발 OAuth 및 카드 결제

OAuth를 테스트하려면 아래 표의 localhost 콜백과 Codespaces의 HTTPS 콜백을 제공자 콘솔에 각각 등록합니다. 예를 들어 Codespaces에서 구글 콜백은 `https://<codespace-name>-5173.<forwarding-domain>/login/oauth2/code/google`입니다. 카카오·네이버는 마지막 경로가 각각 `kakao`, `naver`입니다. 실행기가 실제 공개 origin과 Secure 쿠키 사용 여부를 자동 설정합니다. 다른 Codespace를 생성하면 주소도 달라집니다.

Codespaces 비밀 값은 GitHub Codespaces secrets에서 저장소 접근을 허용한 후 Codespace를 재시작합니다. 로컬에서는 실행하는 터미널의 환경변수로 설정합니다. 토스 결제 테스트는 같은 테스트 상점의 키 쌍을 사용합니다. 테스트 키 없이 데모 일정 조회와 기본 회원가입·로그인은 가능합니다. 비공개 포트는 GitHub 로그인 세션이 있는 브라우저로 엽니다. 모바일 결제 앱에서 다른 브라우저로 복귀하는 경로는 별도의 HTTPS 검증 서버에서도 확인하세요.

## 기본 로그인과 OAuth2 로그인

**기본 로그인**은 외부 키 없이 사용할 수 있습니다. 로그인 화면에서 **이메일 회원가입**을 선택하고 이메일과 비밀번호(10~128자)를 입력합니다. 가입 후 같은 이메일과 비밀번호로 로그인하면 예매를 진행할 수 있습니다. 비밀번호는 PBKDF2 해시로 저장합니다.

**소셜 로그인**은 아래에서 사용할 제공자의 앱을 등록하고 해당 키 쌍을 서버 환경변수로 설정한 뒤 재시작합니다. 웹 앱의 승인된 리디렉션 주소는 아래 값과 정확히 일치해야 합니다. 배포 시 localhost 대신 배포 사이트의 HTTPS 주소를 사용합니다.

| 제공자 | 백엔드 환경변수 | 로컬 콜백 |
| --- | --- | --- |
| Google (OpenID Connect) | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | `http://localhost:5173/login/oauth2/code/google` |
| 카카오 | KAKAO_CLIENT_ID (REST API 키), KAKAO_CLIENT_SECRET | `http://localhost:5173/login/oauth2/code/kakao` |
| 네이버 | NAVER_CLIENT_ID, NAVER_CLIENT_SECRET | `http://localhost:5173/login/oauth2/code/naver` |

각 제공자의 앱 콘솔에서 웹 서비스 로그인을 활성화하세요. 키가 설정된 제공자의 버튼만 활성화됩니다. 회원은 제공자와 고유 ID 조합으로 구분하며 다른 로그인 방식에서 같은 이메일을 사용해도 예약 이력이 자동 통합되지 않습니다.

`POST /api/auth/register`는 JSON의 email, password를 받으며 성공 시 201을 반환합니다. `POST /api/auth/login`은 폼 인코딩된 email, password를 받으며 성공 시 204와 로그인 세션을 반환합니다. 두 요청 모두 먼저 `GET /api/session`에서 받은 CSRF 토큰과 동일한 세션 쿠키가 필요합니다.


## 토스페이먼츠 결제

1. 토스페이먼츠 개발자센터에서 결제창용 **API 개별 연동 키**의 클라이언트 키와 시크릿 키를 같은 상점·모드의 쌍으로 준비합니다.
2. 백엔드에 키를 설정합니다. 로컬에서는 테스트 키와 demo 프로필로 회차와 테스트 승인을 확인합니다.
3. 방문일·패키지·인원을 선택하고 **결제 단계로 이동**을 누릅니다. 금액을 확인하고 결제를 진행합니다. 카드 결제창을 거쳐 돌아오면 서버가 주문 소유자, 주문 ID와 금액을 확인하고 결제사 승인 API를 호출합니다. 성공 시 **내 예약**에 확정 상태가 표시됩니다.
4. 결제창을 닫았으면 내 예약에서 유효기간 내 재결제할 수 있습니다. 승인 확인 중에는 **승인 다시 확인**을 선택합니다.

| 백엔드 환경변수 | 설정값 |
| --- | --- |
| APP_ORIGIN | 로컬 기본값 http://localhost:5173. 운영은 방문자가 접속하는 HTTPS origin. 끝에 슬래시를 붙이지 않음 |
| KAKAO_CLIENT_ID / KAKAO_CLIENT_SECRET | 카카오 REST API 키 / 로그인 Client Secret |
| TOSS_CLIENT_KEY / TOSS_SECRET_KEY | 토스페이먼츠 API 개별 연동 키 쌍 |
| COOKIE_SECURE | HTTPS 운영 환경에서 true |
| DB_URL / DB_USER / DB_PASSWORD | 기본값은 파일형 H2, sa, 빈 비밀번호. 운영 시 데이터 볼륨과 접근 자격 설정 |

실거래에는 상점 계약과 라이브 키가 필요합니다. 시크릿은 서버 환경변수 또는 배포 서비스의 비밀 저장소에만 설정하세요. 운영 웹 서버는 `/api/`, `/oauth2/`, `/login/oauth2/`를 Spring으로 전달하고, `/payment/success`와 `/payment/fail`을 포함한 프론트 경로는 React의 index.html로 전달합니다.

[토스페이먼츠 결제창 가이드](https://docs.tosspayments.com/guides/v2/payment-window/integration)

## 회차 및 저장

운영 관리 화면에서 판매 날짜와 좌석을 등록합니다. 고객이 방문일과 패키지를 선택하면 전체 인원을 수용하는 해당 날짜의 가장 이른 운영 회차에 배정합니다. 달력은 운영 일정이 없는 달도 볼 수 있으며, 잔여석이 있는 패키지가 없으면 선택한 날짜의 예매 불가 안내가 표시됩니다.

일반 프로필은 운영 회차가 없는 상태로 시작합니다. demo 프로필은 오늘부터 90일 뒤까지 14시 회차, 종류별 30석, 시연용 1인 가격을 생성합니다. 운영 DB와 demo DB를 분리하고 운영에서는 demo 프로필을 사용하지 마세요. 통합권은 별도의 정원을 가진 상품입니다. 판매 시 단품·통합권 정원을 실제 시설 수용 인원에 맞게 배정하세요.

기본 DB는 백엔드 작업 디렉터리의 `data/`에 저장되며 서버 재시작 후에도 예약 내역이 유지됩니다. 운영 날짜, 가격, 주소는 서비스 운영자가 정합니다.

## API

| 메서드 | 경로 | 역할 |
| --- | --- | --- |
| GET | /api/session | 로그인 상태, CSRF 토큰, 공개 결제 설정 |
| GET | /api/notices, /api/notices/{id} | 공개 공지 목록·상세. 목록의 page는 0부터 시작 |
| POST | /api/staff/notices | 관리자 공지 등록. title, body와 세션 CSRF 토큰 필요 |
| GET | /api/experiences, /api/packages | 체험, 판매 패키지 및 가격 공개 조회 |
| GET | /api/slots | 로그인 후 판매 회차·잔여석 조회 |
| GET / POST / PUT | /api/staff/packages, /api/staff/packages/{id} | 운영자 패키지 조회·등록·수정 |
| POST | /api/reservations | 로그인 회원의 좌석 확보. slotId, requestId(UUID), adults, children |
| GET | /api/reservations, /api/reservations/{id} | 내 예약 목록·상세 |
| DELETE | /api/reservations/{id} | 결제 대기 예약 취소 |
| POST | /api/payments/confirm | 결제 인증 후 서버 승인. orderId, paymentKey, amount |
| POST | /api/payments/{id}/retry | 결과가 불명확한 승인 재확인 |
| POST | /api/auth/register, /api/auth/login | 이메일 가입, 폼 로그인 |
| POST | /api/payments/{id}/refund | 본인 예약 전액 환불·재확인 |
| GET, POST | /api/staff/slots | 운영 회차 목록·생성 |
| PUT | /api/staff/slots/{id} | 정원·두 단가·판매 상태 변경 |
| GET | /api/staff/reservations/{id} | 운영자 예약 조회 |
| POST | /api/staff/reservations/{id}/admit | 당일 입장 처리 |
| POST | /api/logout | 세션 종료 |

쓰기 요청은 세션 쿠키와 `X-CSRF-TOKEN` 헤더를 사용합니다. 결제사 승인 전에는 예약이 확정되지 않습니다. 내 예약에서는 회차 시작 전 미입장 예약의 전액 환불을 요청할 수 있습니다. 토스 상점에서 직접 처리한 환불은 별도 대사 대상입니다.

## 결제 장애 시 확인 절차

| 상황 | 예약 및 좌석 처리 |
| --- | --- |
| 결제창 이탈 또는 카드 인증 실패 | 내 예약에서 결제 대기 상태와 기한을 확인합니다. 보유 시간이 끝나면 좌석이 풀립니다. |
| 승인 응답 지연, 연결 종료, 429 또는 5xx | 주문 ID로 결제사 상태를 조회합니다. 결과가 불분명하면 PROCESSING 상태와 좌석을 유지합니다. |
| 브라우저 종료 또는 승인 후 DB 기록 실패 | 서버가 PROCESSING 주문을 매분 최대 20건 조회합니다. 같은 주문의 자동 조회는 최소 5분 간격이며 별도의 승인 요청을 보내지 않습니다. |
| 주문·금액·결제 키 불일치 또는 필수 값 누락 | 확정을 보류합니다. 주문 ID로 원거래를 대조합니다. |
| 장기 미해결 또는 외부 환불 | 서버 로그의 `Payment reconciliation pending for order` 주문 번호로 상점의 거래 상태, 승인 금액, 예약 상태를 대조합니다. 부분 취소·관리자 환불은 별도 대사가 필요합니다. |

테스트 상점 배포 후 카드 인증 성공·실패·사용자 이탈과 리디렉션 후 로그인 세션 유지 여부를 확인하세요. 결제사 장애 중에는 좌석 보유가 길어질 수 있습니다.

## 빌드 및 검증

- 프론트엔드: `cd frontend` 후 `npm ci && npm run build`
- 백엔드 테스트는 `backend` 폴더에서 `./gradlew test`를 실행합니다. 결과는 `backend/build/reports/tests/test/index.html`에서 확인할 수 있습니다.
- 배포 JAR는 `backend` 폴더에서 `./gradlew clean build`로 생성합니다. 생성 파일은 `backend/build/libs/sseolmae-api-0.1.0-SNAPSHOT.jar`이며, 같은 폴더에서 `java -jar build/libs/sseolmae-api-0.1.0-SNAPSHOT.jar`로 실행합니다.
- 통합 테스트는 임시 DB와 결제사 모의 응답을 사용합니다. 실제 소셜 로그인·토스 테스트 상점 E2E 검증에는 해당 앱 키가 필요합니다.

## 회원가입과 운영 보안 설정

로그인 화면의 **이메일 회원가입**을 누르면 이용 안내 → 계정 정보 → 가입 완료 순서로 진행합니다. 이용 안내에 표시되는 약관과 개인정보처리방침은 푸터와 같은 환경변수를 사용합니다. 이미 등록된 이메일에도 같은 응답을 반환하며 기존 비밀번호는 유지합니다. 가입만으로 이메일 주소 소유 여부가 인증되지는 않습니다.

운영 서버는 HTTPS에서 `SPRING_PROFILES_ACTIVE=prod`와 HTTPS `APP_ORIGIN`을 설정합니다. prod 프로필은 세션 쿠키에 Secure를 적용합니다. 기본 로그인과 가입 요청 제한은 서버 인스턴스 단위입니다. 여러 인스턴스에서는 공통 게이트웨이의 요청 제한과 신뢰할 프록시 설정이 필요합니다.

### 운영 서버 시작 조건

현재 배포 구성은 서버 한 대와 영구 볼륨의 H2 파일 DB를 기준으로 합니다. prod 프로필은 시작 전에 다음 값을 검사합니다.

| 설정 | 운영 값 |
| --- | --- |
| SPRING_PROFILES_ACTIVE | prod. demo와 동시 실행 불가 |
| APP_ORIGIN | 경로와 끝 슬래시 없는 HTTPS 서비스 주소 |
| DB_URL / DB_PASSWORD | 예: jdbc:h2:file:/var/lib/sseolmae/bookings 및 DB 비밀번호. 기존 DB 사용 시 실제 자격 증명과 일치해야 함 |
| TOSS_CLIENT_KEY / TOSS_SECRET_KEY | 판매 시 API 개별 연동 라이브 키 한 쌍. 판매 전에는 둘 다 비워 조회만 허용 |
| OAuth 키 | 활성화할 제공자마다 ID와 Secret을 함께 등록 |

DB 디렉터리를 영구 볼륨에 연결하고 백업 복구를 검증해야 합니다. 설정 검사는 볼륨의 내구성이나 외부 키의 유효성을 보장하지 않습니다. 토스 테스트 키를 사용하는 검증 서버는 별도 DB와 HTTPS 주소를 사용하고 실서비스와 분리합니다.

### 자동 백업과 복원

`BACKUP_ENABLED=true`와 `BACKUP_DIR`(서버 밖 저장소를 마운트한 절대 경로)를 설정하면 15분마다 H2의 온라인 BACKUP TO를 실행합니다. 디렉터리는 운영자가 미리 생성하고 쓰기 및 원자적 파일 이동을 지원하도록 구성합니다. 완료한 ZIP만 최종 이름으로 공개하며 스케줄 오류는 서버 로그에 기록됩니다. 저장소의 암호화, 접근 제한, 보존 주기와 마지막 백업 시각 알림은 인프라에서 설정합니다.

복구 연습 시 ZIP을 **비어 있는 임시 디렉터리**에 풀고 같은 버전의 H2와 기존 DB 자격 증명으로 엽니다. 예약·회원·결제 건수와 최근 주문을 대조합니다. 실제 장애 복구 시 백업 이후 주문은 토스 승인·취소 내역과 대조한 뒤 판매를 재개합니다. 별도 인스턴스에서 복원본을 확인할 때는 라이브 결제 키를 연결하지 마세요.
