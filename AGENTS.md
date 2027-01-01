# AGENTS.md

ORCI-Docs(`Capstone-TheWings/ORCI-Docs`) 저장소의 에이전트용 가이드이자 색인이다.
사람은 이 파일을 직접 고치지 않는다. 에이전트가 저장소 변경과 함께 갱신한다.

## 저장소 위치

- 이 저장소의 루트는 각 파트 저장소(ORCI-Backend, ORCI-Frontend, ORCI-AI)의 `docs/` 경로다. 파트 저장소에서는 `docs/`에 이 저장소를 클론해서 쓴다.
- 이 문서의 경로는 모두 저장소 루트 기준이다. 파트 저장소 루트에서 보면 앞에 `docs/`가 붙는다.

## 읽기 규칙

- `rules/`의 규칙은 파트와 관계없이 모든 작업에 적용한다.
- 공유 문서는 `architecture/`, `rules/`, `adr/`, `planning/`처럼 유형별 폴더에 있다. 아래 색인에서 찾는다.
- `frontend/`, `backend/`, `ai/`는 파트 전용 문서 폴더다. `.gitignore`로 동기화에서 빠지므로 클론마다 내용이 다르고, 내 파트가 아닌 폴더는 비어 있거나 없을 수 있다.

## 쓰기 규칙

- 모든 파트가 볼 문서는 유형에 맞는 폴더에 둔다. 맞는 폴더가 없으면 유형 이름으로 새 폴더를 만든다.
- 한 파트만 볼 문서는 그 파트 폴더(`frontend/`, `backend/`, `ai/`)에 둔다. 다른 파트와 공유할 내용이면 공유 폴더로 옮긴다.
- Markdown은 `npm run format`과 `npm run lint`를 통과해야 한다.
- 상대 링크는 이 저장소 안의 파일만 가리킨다. CI가 `lychee --offline`으로 검사한다. 파트 전용 폴더나 저장소 밖 파일은 링크하지 않는다.
- 제출 서류 원본(Word·PDF)은 Google Drive에 둔다. 설계 도식(HTML·SVG·PNG)과 생성 스크립트는 관련 문서와 같은 폴더에 둔다.
- 비밀 값, 저작권이 있는 악보·음원, 모델 가중치는 커밋하지 않는다(`rules/team-workflow.md`).
- `main`은 PR로만 바꾼다. 브랜치는 `<type>/<짧은-설명>`, PR 제목은 Conventional Commits 형식이다(`rules/team-workflow.md`).

## 색인 갱신 규칙

- 공유 경로에서 파일·폴더를 추가, 삭제, 이동, 이름 변경하면 같은 PR에서 아래 색인을 고친다.
- 문서의 버전이나 범위가 바뀌어 색인 설명이 틀려지면 설명도 고친다.
- 파트 전용 폴더 안의 파일은 색인에 적지 않는다. 클론마다 다르고 공유되지 않는다.
- 생성 산출물(SVG·HTML 도식, 평탄화 사본)은 폴더 단위로 묶어 적는다.

## 색인

### 루트

| 경로                                                          | 내용                                                      |
| ------------------------------------------------------------- | --------------------------------------------------------- |
| `README.md`                                                   | 사람용 저장소 관리 가이드, 주요 문서, 포맷·린트 명령      |
| `AGENTS.md`                                                   | 이 파일. 에이전트용 가이드와 색인                         |
| `package.json`, `package-lock.json`                           | Prettier·markdownlint-cli2 개발 의존성과 npm 스크립트     |
| `.markdownlint-cli2.yaml`, `.prettierignore`, `.editorconfig` | Markdown 린트, 포맷 제외, 편집기 설정                     |
| `.gitignore`, `.gitattributes`                                | 파트 전용 폴더·`node_modules/` 제외, 줄바꿈·바이너리 속성 |
| `.github/workflows/docs-ci.yml`                               | PR CI `docs-lint`: 상대 링크, 포맷, 린트 검사             |
| `.github/workflows/pr-title.yml`                              | PR CI `pr-title`: Conventional Commits 제목 검사          |
| `.github/pull_request_template.md`, `.github/ISSUE_TEMPLATE/` | PR·이슈(버그, 기능, 작업) 템플릿                          |
| `.github/dependabot.yml`                                      | GitHub Actions 의존성 갱신 설정                           |

### `rules/`: 팀 작업 규칙

| 경로                          | 내용                                                            |
| ----------------------------- | --------------------------------------------------------------- |
| `rules/team-workflow.md`      | 브랜치, 커밋·PR 제목, 리뷰, 병합, 보안·저작권 규칙              |
| `rules/coding-style-guide.md` | 파트별 스타일 가이드, 포매터·린터, 필수 CI 검사, 규칙 변경 절차 |

### `adr/`: 의사결정 기록

| 경로                             | 내용                                                |
| -------------------------------- | --------------------------------------------------- |
| `adr/0000-template.md`           | ADR 템플릿. 새 ADR은 다음 번호로 복사해서 쓴다      |
| `adr/0001-coding-style-guide.md` | ADR-0001 파트별 코딩 스타일 가이드와 자동 검사 도입 |

### `planning/`: 서비스 기획

| 경로                                       | 내용                                                         |
| ------------------------------------------ | ------------------------------------------------------------ |
| `planning/orci_functional_requirements.md` | 합주온 기능별 요구사항 명세서 v0.1 (2026-10-06)              |
| `planning/orci_related_research_report.md` | 관련 연구 조사 보고서 v0.1 (2026-10-06)                      |
| `planning/orci-points.md`                  | 차별화 후보와 유사 서비스 비교 (2026-10-12). 위 두 문서 기준 |

### `architecture/`: 프로젝트 설계

#### `architecture/orci-service-design/`: 서비스 설계 원본 (경로는 이 폴더 기준)

| 경로                     | 내용                                                                                                                                     |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`             | 서비스 기획과 설계 제안. 14개 기능 사용자 흐름, AWS 아키텍처, ERD·클래스·시퀀스 도식                                                     |
| `api-spec.md`            | API 명세서 v1.7. 공통 규칙, 권한 술어, enum, 엔드포인트 77개                                                                             |
| `openapi.yaml`           | `api-spec.md`의 OpenAPI 3.1 변환본. 둘 중 하나를 고치면 다른 하나도 고친다                                                               |
| `entities.md`            | Entity 정리 v0.21 (ERD 개정 22). 도식들의 공통 어휘                                                                                      |
| `erd.mmd`                | Mermaid ERD 개정 22. `scripts/gen-erd.js`의 입력                                                                                         |
| `diagrams/architecture/` | 아키텍처 개요(15장)·분석(16장) 도식                                                                                                      |
| `diagrams/ai-pipeline/`  | AI 파이프라인 도식 01–03, Figma 원본 덤프(`figma-raw.md`), 도식 스킨(`figma-theme.md`)                                                   |
| `diagrams/erd/`          | ERD 시트 00–05와 전체 필드 시트 (개정 18 기준)                                                                                           |
| `diagrams/class/`        | 클래스 다이어그램 시트 00–05와 전체 필드 시트                                                                                            |
| `diagrams/flowchart/`    | 기능별 사용자 흐름 01–14                                                                                                                 |
| `diagrams/sequence/`     | 실시간 연습 루프, 세션 저장 시퀀스                                                                                                       |
| `diagrams/flatten/`      | 브라우저 밖(Inkscape 등)에서 열 수 있게 평탄화한 SVG 사본                                                                                |
| `scripts/`               | 도식 생성(`gen-erd.js`, `gen-class.js`, `*-spec(s).js`)·검사(`*-check.js`)·`index.html` 동기화(`sync-index.js`)·SVG 평탄화(`flatten.py`) |

#### 아키텍처 설명서

| 경로                                                | 내용                                                                 |
| --------------------------------------------------- | -------------------------------------------------------------------- |
| `architecture/orci-architecture-explainer.html`     | 백엔드·AI 아키텍처 설명서. 빌드 결과물이므로 직접 고치지 않는다      |
| `architecture/orci-architecture-explainer.src.html` | 설명서 원본                                                          |
| `architecture/explainer-diagrams/`                  | 설명서 도식 fig02–fig11과 빌드 스크립트 `assemble.py`(원본 → 결과물) |

#### `architecture/orci-be2ai/`: 백엔드 ↔ AI 워커 연동 (경로는 이 폴더 기준)

| 경로                                                           | 내용                                                                                                                     |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `ai-backend-spec.md`                                           | AI 서버 연동 명세 초안(계약 2). 큐 메시지, 결과 파일 형식, 재시도 규칙, 파이프라인 인터페이스                            |
| `onset-v3.md`, `onset-v3.example.json`, `onset-v3.schema.json` | AI 시점 보정 연동안, 백엔드 검증용 예시와 JSON Schema. 운영 DIRECT v2 변경 없음                                          |
| `ai-backend-mvp.md`                                            | MVP 구성. 복원 없이 인식 워커와 큐 2개만 쓰는 범위                                                                       |
| `index.html`                                                   | 명세 설명 가이드. 아키텍처, 처리 흐름, 작업 상태, 데이터 타입 클래스 다이어그램. 빌드 결과물이므로 직접 고치지 않는다    |
| `diagrams/`                                                    | 가이드 도식의 SVG 사본. 빌드 결과물                                                                                      |
| `scripts/`                                                     | 가이드 빌드 스크립트. `python3 scripts/build.py`가 두 명세와 `index.template.html`로 `index.html`과 `diagrams/`를 만든다 |

### `datasets/`: 인식 실험 자료

| 경로                    | 내용                                                     |
| ----------------------- | -------------------------------------------------------- |
| `datasets/README.md`    | 자료 목록과 출처. 파일을 더하면 함께 고친다              |
| `datasets/imslp_parts/` | IMSLP에서 받은 저작권 만료 파트보와 총보 스캔. 곡별 폴더 |
