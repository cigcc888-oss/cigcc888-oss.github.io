# 🧮 리셀러·셀러 마진 계산기 — PlanRoad Tools

쿠팡·네이버 스마트스토어·오늘의집·크림(KREAM)·번개장터의 수수료와 부가세를 반영한 **실제 순이익·마진율·ROI·손익분기 판매가**를 계산하는 무료 정적 웹 도구와, 해외·디지털 플랫폼(Gumroad·Etsy·eBay·Adobe Stock)의 달러 판매액을 **Payoneer 환전 수수료까지 반영해 원화 실수령액**으로 보여 주는 정산 계산기입니다.

- **순수 정적 사이트**: 빌드 도구·프레임워크·외부 CDN 의존성 없음 (HTML + CSS + Vanilla JS)
- **계산은 100% 브라우저에서 실행**: 입력값은 서버로 전송되지 않고 `localStorage`에만 저장
- **AdSense 준비 완료**: 광고 슬롯 자리, 신뢰 페이지 4종, `robots.txt`, `sitemap.xml`, `ads.txt`, 메타 태그, JSON-LD (WebApplication·FAQPage·Article·BreadcrumbList·Organization)

---

## 0. 배포 현황 (2026-12-18)

- **라이브 URL**: https://cigcc888-oss.github.io/
- **저장소**: https://github.com/cigcc888-oss/cigcc888-oss.github.io (public, `main` 브랜치 루트 → Settings → Pages: Deploy from a branch, `.nojekyll`로 Jekyll 비활성화)
- **반영된 값**: 도메인 `https://cigcc888-oss.github.io` · 문의 이메일 `contact@byulun.com` · AdSense 퍼블리셔 ID `ca-pub-6139395021940745`
  - `index.html`·`guide.html` head의 AdSense 스크립트 + `google-adsense-account` 메타 태그 활성화
  - `ads.txt`: `google.com, pub-6139395021940745, DIRECT, f08c47fec0942fa0`
  - 광고 슬롯(`<ins class="adsbygoogle">`)은 `data-ad-slot` 실제 값(AdSense 광고 단위 ID)이 아직 없어 주석 상태로 둠 (자동 광고로 게재 가능)
- **남은 것**: AdSense → 사이트 → 새 사이트에 `cigcc888-oss.github.io` 추가·검토 요청, 광고 단위 생성 시 슬롯 주석 해제, Search Console에 sitemap 제출
- **재배포**: 이 폴더에서 `git push origin main` → GitHub Pages가 1~2분 내 자동 반영
- **영문 버전 (`/en/`)**: https://cigcc888-oss.github.io/en/ — Gumroad·Etsy(미국/한국)·Amazon KDP·eBay 수수료/로열티 계산기 + Payoneer 환전(USD→KRW, EUR→USD, EUR→KRW) 계산기. `en/index.html` + 영문 신뢰 페이지(`about`·`contact`·`privacy`·`terms`) + `en/assets/en-core.js`·`en-app.js`. 한국어 페이지 상단 헤더에 `KO | EN` 전환 스위치 추가.

---

## 1. 폴더 구조

```
web-tools/reseller-margin-calculator/
├── index.html                 # 메인: 국내 마진 계산기 · 마켓 비교 · 해외 정산 계산기 · 수수료 요약 · FAQ
├── guide.html                 # 상세 수수료 가이드 (마켓별 표·계산 예시·부가세 기초·출처)
├── about.html                 # 서비스 소개 (운영 주체·편집 원칙)
├── privacy.html               # 개인정보처리방침 (AdSense 쿠키 안내 포함)
├── terms.html                 # 이용약관
├── contact.html               # 문의하기
├── en/                        # 영문 버전 (/en/)
│   ├── index.html             # 플랫폼 정산 · Amazon KDP 로열티 · Payoneer FX 계산기 + 비교표·수수료 가이드·FAQ
│   ├── about.html / contact.html / privacy.html / terms.html   # 영문 신뢰 페이지
│   └── assets/en-core.js · en-app.js                          # 영문 계산 엔진·UI
├── robots.txt                 # 크롤링 허용 + Mediapartners-Google 허용 + sitemap
├── sitemap.xml                # 6개 URL
├── ads.txt                    # AdSense 승인 후 pub ID 입력용 템플릿
├── assets/
│   ├── css/styles.css         # 공통 스타일 (모바일 우선 반응형)
│   ├── js/calc-core.js        # 순수 계산 엔진 (국내/해외/손익분기/마켓 비교)
│   ├── js/app.js              # UI 바인딩·포맷·저장·탭·예시
│   └── favicon.svg
└── README.md
```

## 2. 로컬에서 실행

```bash
cd web-tools/reseller-margin-calculator
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000/ 열기
```

정적 파일이므로 `file://`로 `index.html`을 직접 열어도 대부분 동작하지만, 미리보기·검증은 로컬 HTTP 서버를 권장합니다.

## 3. 계산 로직 요약

### 국내 마켓 마진 계산기 (`calc-core.js` → `calcDomestic`)
- 입력: 판매가, 매입가, 구매자/셀러 배송비, 광고비, 기타 비용, 마켓 수수료율(%), 건당 고정 수수료, 수수료 VAT 별도 여부, 수수료 상한(크림 30만원), 사업자 유형(일반/간이), 간이과세 부가가치율
- 마켓 프리셋(2026-12-18 기준): 쿠팡(카테고리 4~10.9% VAT 별도), 쿠팡 로켓그로스, 네이버 스마트스토어(영세 4.98% VAT 포함 등), 오늘의집(카테고리 9~23%), 크림(KREAM, 기본 2,500원 + Level 1 6.0% VAT 별도, 상한 30만원), 번개장터(6%), 직접 입력
- **일반과세자 부가세** = 매출세액(총매출 ÷ 11) − 매입세액(매입가 ÷ 11 + 수수료·광고비 포함 부가세)
- **간이과세자 부가세** = 공급대가 × 부가가치율 × 10% − 매입액 × 0.5% (최소 0)
- 순이익 = 총매출 − 매입가 − 셀러 배송비 − 광고비 − 기타 비용 − 마켓 수수료(VAT 포함) − 부가세
- 마진율 = 순이익 ÷ 판매가 × 100 / ROI = 순이익 ÷ (매입가 + 셀러 배송비 + 기타 + 광고비) × 100
- 손익분기 판매가: 순이익 ≥ 0이 되는 최소 정수 판매가 (이분 탐색, 수수료 상한·간이과세 VAT 하한 포함)
- 마켓 비교: 같은 입력값에 6개 마켓의 대표 카테고리 프리셋을 적용 (로켓그로스는 소형 물류비 1,900원을 ‘기타 비용’에 가산)

### 해외·디지털 정산 계산기 (`calcOverseas`)
- 플랫폼 프리셋: Gumroad 직접(12.9% + $0.80), Gumroad Discover(30%), Etsy 한국 계좌(13% + $0.50), eBay 한국 셀러(15.05% + $0.40, 국제수수료 1.45% 포함), Adobe Stock 이미지·벡터(67% = 로열티 33%), Adobe Stock 영상(65% = 로열티 35%), 직접 입력
- Payoneer: ① 원화 일괄 출금(기본 1.2%, 공식 범위 1.2~4%) 또는 ② USD→KRW 전환 0.5% + $1.50 (약 $214 초과 시 유리)
- 환율 기본값 1,341.80원/$ (2026-12-18 매매기준율), 직접 수정 가능
- 최종 원화 실수령액, 실수령률, 총 수수료율, 원가·기타 비용 반영 순이익 표시

### 수수료 데이터 위치
- 요율·카테고리·힌트 문구: `assets/js/calc-core.js` 상단 (`COUPANG_CATEGORIES`, `DOMESTIC_MARKETS`, `OVERSEAS_PLATFORMS` 등)
- 가이드 본문 표: `guide.html`, `index.html`의 수수료 요약 카드
- 데이터 기준일 표기: 각 페이지 푸터 및 `guide.html` 10장

> 수수료는 플랫폼 공지에 따라 수시로 바뀝니다. 변경 시 위 위치의 숫자와 기준일을 함께 업데이트하세요.

## 4. 배포·AdSense 적용 체크리스트

### ① 플레이스홀더 교체 (배포 전 필수)
이 프로토타입에는 실제 도메인·연락처가 없어 아래 플레이스홀더를 사용합니다.

| 플레이스홀더 | 바꿀 값 | 위치 |
|---|---|---|
| `https://planroad-tools.example` | 실제 도메인 (예: `https://planroadtools.com`) | 모든 HTML의 canonical·OG·JSON-LD, `sitemap.xml`, `robots.txt` |
| `contact@planroad-tools.example` | 실제 문의 이메일 | 모든 페이지 푸터, `contact.html`, `about.html`, `privacy.html`, `terms.html`, JSON-LD |
| `ca-pub-XXXXXXXXXXXXXXXX`, `0000000001~3` | AdSense 퍼블리셔 ID·광고 단위 ID | `index.html` 상단 주석, 각 `.ad-slot` 옆 주석, `ads.txt` |

치환 예시(도메인·이메일을 정한 뒤):
```bash
cd web-tools/reseller-margin-calculator
grep -rl "planroad-tools.example" . | xargs sed -i 's#https://planroad-tools.example#https://YOUR-DOMAIN.com#g; s#contact@planroad-tools.example#YOUR_EMAIL@example.com#g'
```
> `about.html`·푸터의 사업자 정보(상호 `씨탑`, 대표 최민준, 사업자등록번호 619-05-11117, 주소, 통신판매업 신고번호)는 공개용으로 넣어 둔 값입니다. 운영 주체가 다르거나 표시를 원하지 않으면 배포 전에 수정/삭제하세요.

### ② 무료 호스팅 배포 (도메인은 선택)
- **Cloudflare Pages**: 폴더 통째로 업로드(Direct Upload) 또는 Git 연결 → 무료, HTTPS 자동.
- **Netlify Drop**: `drag & drop`으로 폴더 업로드.
- **GitHub Pages**: 저장소에 폴더를 올리고 Settings → Pages 활성화.
- 커스텀 도메인은 연 1.5만원 안팎의 비용이 추가되며, AdSense 승인에는 커스텀 도메인이 유리합니다. `robots.txt`·`sitemap.xml`의 도메인을 실제 도메인으로 바꾸는 것을 잊지 마세요.

### ③ Google AdSense 적용
1. AdSense 계정에서 사이트를 추가하고 `ca-pub-...` 퍼블리셔 ID를 받습니다.
2. `index.html` 상단 주석의 AdSense 스크립트와 `google-adsense-account` 메타 태그 주석을 해제하고 `ca-pub-XXXXXXXXXXXXXXXX`를 실제 ID로 바꿉니다. (`guide.html`에도 동일 스크립트 주석이 있습니다.)
3. 각 `.ad-slot` 옆 주석의 `<ins class="adsbygoogle">` 코드를 주석 해제하고 `data-ad-client`, `data-ad-slot`을 실제 값으로 바꿉니다. 슬롯은 index 3개(상단·중단·하단), guide 1개로 자리 표시가 들어 있습니다.
4. `ads.txt`의 주석을 해제하고 `pub-XXXXXXXXXXXXXXXX`를 실제 퍼블리셔 ID로 바꿔 사이트 루트에 둡니다.
5. Google Search Console에 사이트를 등록하고 `sitemap.xml`을 제출합니다.
6. 콘텐츠·신뢰 페이지(`about`·`contact`·`privacy`·`terms`)·`robots.txt`가 모두 공개된 뒤 AdSense ‘검토 요청’을 보냅니다.

### ④ AdSense 심사 대비 포함된 요소
- [x] 독자적·실용적 기능 (계산기 2종 + 마켓 비교표 + 예시 불러오기)
- [x] 충분한 설명 콘텐츠 (`guide.html` 마켓별 수수료 표·계산 예시·부가세 기초·자주 하는 실수·출처)
- [x] 신뢰 페이지: `about.html`, `privacy.html`, `terms.html`, `contact.html`
- [x] `robots.txt`, `sitemap.xml`, `ads.txt`, `favicon.svg`
- [x] 페이지별 고유 메타 description·canonical·OG 태그
- [x] JSON-LD 구조화 데이터 (WebSite, Organization, WebApplication, FAQPage, Article, BreadcrumbList, ContactPage, AboutPage)
- [x] 반응형 UI (모바일 360px~데스크톱), 접근성(스킵 링크, label, aria-live, 키보드 탭 전환)
- [x] `prefers-reduced-motion`, 인쇄용 스타일

### ⑤ 운영 시 유지보수
- 분기별 최소 1회(또는 수수료 변경 공지 확인 즉시) `calc-core.js`와 가이드 표 갱신 및 기준일 변경.
- 새 마켓 추가: `calc-core.js`의 `DOMESTIC_MARKETS`/`OVERSEAS_PLATFORMS`에 항목 추가 + `index.html`·`guide.html` 카드/표 추가.
- 오류 제보·수수료 제보는 `contact.html`의 이메일로 받습니다.

## 5. 검증 기록

- 검증 스크립트: `work/verify_margin_site.py` (로컬 `python3 -m http.server` 방식으로 서빙 + Playwright Chromium)
- 결과: **123/123 통과** — 6개 페이지 HTTP 200·콘솔 오류 없음·JSON-LD 파싱·중복 ID 없음·내부 링크/리소스 정상, 국내/해외 계산 실시간 동작, 마켓 프리셋·카테고리·간이과세·크림 고정수수료·로켓그로스 물류비·비교표 적용·localStorage 복원·해시 딥링크, 모바일 390px 가로 스크롤 없음
- 스크린샷: `downloads/web-tool-calculator-preview.png` (데스크톱 계산기 전체), `downloads/web-tool-calculator-overseas.png`, `downloads/web-tool-calculator-compare.png`, `downloads/web-tool-calculator-mobile.png`, `downloads/web-tool-calculator-mobile-calc.png`
- 확인된 예시 ①: 쿠팡 생활용품 판매가 33,000원 · 매입 20,000원 · 배송 3,000원 · 7.8% VAT 별도 · 일반과세 → 수수료 2,831원, 부가세 924원, 순이익 6,244원, 마진율 18.9%, ROI 27.1%, 손익분기 25,487원 (손익분기−1원에서는 손실, 손익분기에서 +0.2원)
- 확인된 예시 ②: Gumroad $4.99 직접 판매 · 환율 1,341.80원/$ · Payoneer 1.2% → 최종 $3.50, 원화 4,701원, 실수령률 70.2%
- 확인된 예시 ③: Etsy $100 → 플랫폼 수수료 $13.50 → Payoneer 후 $85.46 → 114,673원
- 엣지 케이스: 판매가 0(수수료 0, NaN 없음), 수수료율 200%(손익분기 ‘계산 불가’), 크림 수수료 상한 300,000원 적용, 2단계 Payoneer 출금($1.93 at $86.50) — 모두 정상
- **영문 버전 검증**: `work/verify_margin_en.py` (Playwright Chromium) → **279/279 통과**. 5개 영문 페이지 HTTP 200·콘솔 오류 없음·JSON-LD 파싱·내부 링크/리소스·한국어 미혼입, `KO | EN` 전환(데스크톱·모바일), sitemap `/en/` 포함, 플랫폼 정산(Gumroad $4.99 → $3.50/₩4,701, Etsy KR $24.99 → ₩28,160, eBay KR $49.99 → ₩55,767, Custom·2단계·none·FX 수정·판매가 0 엣지), KDP 로열티(eBook 70% $5.99·2MB → $3.98/₩5,276, 35% 폴백, paperback 60%/50%·인쇄비 공식, Expanded 40%, premium/standard color), Payoneer FX(USD→KRW 1.2%·0.5%+$1.50·convert, EUR→USD $1.0737, EUR→KRW ₩1,440.70), localStorage 복원, 해시 딥링크, 모바일 390px 가로 스크롤 없음 — 전부 통과. 스크린샷: `downloads/margin-calc-en-*.png`

### ⑥ 자체 상품 추천 밴드 (2026-12-18 추가)
- 계산기 결과 영역 바로 아래 `#recommended` 섹션(`.rec-band`)에 자체 유료 상품 추천 카드 2개를 넣었습니다. 광고가 아닌 운영자 자체 상품이며, 계산기 기능·본문은 그대로 무료입니다.
  - KO `/`: `2027 온라인 셀러 AI 업무 자동화 실전 플레이북`(크몽 #946392 심사 승인 후 `https://kmong.com/gig/946392` 링크 활성화 예정, 현재는 `.rec-card.is-soon` 안내 카드) + `2027 Seller Profit OS ($19)` → https://cigcc.gumroad.com/l/seller-profit-os-2027
  - EN `/en/`: `Freelancer Invoice & Client CRM Kit ($19 · Etsy)` → https://www.etsy.com/listing/4643205600 + `2027 Seller Profit OS ($19 · Gumroad)` → https://cigcc.gumroad.com/l/seller-profit-os-2027
- 스타일: `assets/css/styles.css`의 `.rec-band` / `.rec-cards` / `.rec-card` (인쇄 시 숨김). Playwright 검증(2026-12-18): 데스크톱 1280·모바일 390 모두 카드 2개·링크 정상·가로 오버플로 0·콘솔 오류 0. 스크린샷: `downloads/margin-calc-banner-live-2026-12-18.png`
