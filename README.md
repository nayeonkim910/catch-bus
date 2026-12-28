# 🚌 Catch Bus

[![CI](https://github.com/nayeonkim910/catch-bus/actions/workflows/ci.yml/badge.svg)](https://github.com/nayeonkim910/catch-bus/actions/workflows/ci.yml)

> 자주 타는 버스 노선과 승차 정류장 조합의 실시간 도착 상황을, 집을 나서기 전에 한눈에 확인하는 웹 서비스

경기도 공공 버스 API를 기반으로 주변 정류장의 도착 정보와 노선의 실시간 차량 위치를 지도에서 확인할 수 있습니다.

🔗 **Live Demo:** [내버스.com](https://www.xn--220b17to0e.com/)

**개발 기간:** 2026.07 ~ 진행 중 (1인 개발)

![정류장을 선택해 노선별 도착 정보를 확인하는 화면](docs/readmeImg.png)

## 주요 기능

- 주변 정류장 지도: 현재 위치와 지도 이동에 따라 주변 정류장을 Kakao 지도 위 마커로 표시
- 검색과 도착 정보: 정류장이나 노선을 검색하고, 정류장을 선택하면 노선별 도착 예정 시간, 남은 정거장 수, 저상버스·혼잡도·잔여 좌석 정보를 표시
- 노선 실시간 추적: 노선을 선택하면 지도에 노선 형상(폴리라인)과 실시간 차량 위치를 20초 주기로 갱신
- 즐겨찾기: 노선과 정류장 조합 단위로 저장하고, 각 즐겨찾기의 도착 정보를 독립적으로 확인

## 기술 스택

| 영역 | 사용 기술 |
| --- | --- |
| Core | React 19, TypeScript, Vite, React Router |
| 서버 상태 | TanStack Query |
| 클라이언트 상태 | Zustand + persist (즐겨찾기 localStorage 영속화) |
| 스타일링 | Tailwind CSS v4, CVA(class-variance-authority) |
| UI 프리미티브 | Radix UI (Dialog, Tabs, Tooltip), lucide-react |
| 지도 | Kakao Maps SDK |
| 백엔드 | Supabase Edge Functions (Deno), 공공 API 프록시 |
| 테스트 | Vitest, React Testing Library (프론트) / Deno test (엣지 함수) |
| 품질 | ESLint, Prettier, GitHub Actions CI |

## 아키텍처

공공 API를 클라이언트에서 직접 호출하지 않고, Supabase 엣지 함수를 프록시로 두는 구조입니다.

```mermaid
flowchart LR
    A["Browser (React)<br/>TanStack Query, Kakao Map"]
    B["Supabase Edge Function<br/>/functions/v1/bus-api<br/>입력 검증, 정규화, 에러 격리"]
    C["경기도 버스 API<br/>(공공 데이터포털)"]
    A -- fetch --> B
    B -- JSON --> A
    B -- fetch --> C
    C -- raw --> B
```

공공 API 인증키를 브라우저에 노출하지 않고, 형식이 제각각인 원본 응답을 엣지 함수에서 검증·정규화해 `{ data, meta }` 형태로 돌려줍니다.

## 이용 안내

- **지원 범위:** 현재 경기도 버스 데이터만 지원합니다. 앱은 기본적으로 경기 지역 지도로 열리며, 서울 등 타 지역의 정류장은 검색/조회되지 않습니다.
- **위치:** 위치 권한을 거부해도 기본 지역(경기) 지도로 정상 동작하며, "현재 위치" 기반 주변 정류장 조회만 비활성화됩니다.

## 로컬 실행

요구 사항: Node.js 24 (`.nvmrc`), [Kakao Developers](https://developers.kakao.com/) JavaScript 키, Supabase 프로젝트

```bash
# 1. 의존성 설치
npm install

# 2. 환경 변수 설정
cp .env.example .env.local   # 아래 값 채우기

# 3. 개발 서버 실행
npm run dev
```

`.env.local`:

```env
VITE_SUPABASE_URL=<Supabase 프로젝트 URL>
VITE_SUPABASE_PUBLISHABLE_KEY=<Supabase publishable key>
VITE_KAKAO_MAP_JAVASCRIPT_KEY=<Kakao Maps JavaScript 키>
```

주요 스크립트:

```bash
npm run dev            # 개발 서버
npm run build          # 타입 체크(tsc -b) + 프로덕션 빌드
npm run lint           # ESLint
npm run format         # Prettier
npm run test           # Vitest (watch 모드)
npm run test:run       # Vitest 1회 실행
npm run test:edge      # Deno 엣지 함수 테스트
npm run test:all       # 프론트 + 엣지 전체 테스트
```

## 폴더 구조

```
src/
├─ features/          # 도메인별 기능 (map, details, favorites, search, routes, selection 등)
├─ shared/            # 공용 컴포넌트, 훅, 유틸, 타입
├─ lib/               # API 클라이언트(busApi), Query 옵션(busQueries)
├─ app/               # 앱 전역 provider (QueryProvider)
└─ test/              # 테스트 설정, 픽스처, 통합 테스트 (Vitest)

supabase/functions/bus-api/   # 공공 API 프록시 엣지 함수 (Deno)
└─ gyeonggi/                   # 경기도 버스 API 연동, 정규화, 테스트
```
