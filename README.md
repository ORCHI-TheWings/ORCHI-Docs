# ORCHI 문서 저장소 관리 가이드

ORCHI의 각 파트별 저장소에서, 프로젝트 공통 context에 필요한 문서들을 편리하게 공유하기 위해서 관리하는 문서용 저장소에요.

## 개요

- 프로젝트 전체 파트(FE, BE, AI)가 모두 공유하는 공통 문서는 Docs 저장소에 기록해요.
  - 각 파트별 프로젝트 폴더에서는, docs라는 폴더를 만들고 해당 폴더에 Docs 저장소를 클론해서 공유 문서를 받아보면 돼요.
- 파트별로 내부적으로만 읽고 다른 파트와 공유할 필요 없는 문서는, docs/ 아래에 작성하되 Docs의 .gitignore을 통해 분리해요.

## Docs 저장소 구성

```sh
docs/ (저장소 루트)
    frontend/ (FE만 보는 문서. `.gitignore`로 이 경로를 Docs 저장소에 동기화하지 않도록 방지)
    backend/ (BE만 보는 문서)
    ai/ (AI만 보는 문서)
    architecture/ (전체 파트를 아우르는 프로젝트 설계 관련 문서 모음)
    rules/ (모든 팀원이 지켜야하는 작업 규칙)
    adr/ (중요한 기술 결정과 그 이유를 남기는 의사결정 기록)
    planning/ (서비스 기획, 요구사항, 관련 연구 조사 문서)
    AGENTS.md (이 저장소에서 문서를 읽고 쓰는 방법에 대한 에이전트용 가이드)
```

### docs/AGENTS.md

에이전트가 이 저장소 및 경로에 대해 이해할 수 있도록 돕는 문서에요.
사람이 직접 작성하지 않는, docs 경로에 대한 색인 문서에요.
에이전트를 활용해 docs/ 아래에 파일/폴더 변화가 있을 때 마다 자동으로 갱신해요.

### 파트별 문서

각 파트별로, 자기 파트만 읽는 문서에요.
아래 3개 경로는 Docs 저장소의 `.gitignore` 로 미리 저장소 동기화를 제한해 뒀어요.

- docs/frontend
- docs/backend
- docs/ai

### docs/ 아래의 다른 경로들

문서의 유형에 따라 하위 경로를 만들고 문서를 보관해주세요.
이 모든 문서들은 모든 파트에서 공유해요.

## 주요 문서

| 문서                                                                | 내용                                         |
| ------------------------------------------------------------------- | -------------------------------------------- |
| [팀 협업 규칙](rules/team-workflow.md)                              | 브랜치, 커밋, PR, 리뷰, 병합 규칙            |
| [코딩 스타일 가이드](rules/coding-style-guide.md)                   | 파트별 스타일 가이드, 포매터·린터, 실행 명령 |
| [의사결정 기록(ADR)](adr/0001-coding-style-guide.md)                | 중요한 기술 결정과 그 이유                   |
| [기능별 요구사항 명세서](planning/orchi_functional_requirements.md) | 기능 단위 요구사항과 미결 사항               |
| [API 명세서](architecture/orchi-service-design/api-spec.md)         | 앱 서버 API 공통 규칙과 엔드포인트           |
| [Entity 정리](architecture/orchi-service-design/entities.md)        | ERD·클래스 다이어그램의 공통 어휘            |

전체 문서 색인은 [AGENTS.md](AGENTS.md)에 있어요.

## 저장소 구성

| 저장소         | 내용                   |
| -------------- | ---------------------- |
| ORCHI-Backend  | Spring Boot API 서버   |
| ORCHI-Frontend | Expo + React Native 앱 |
| ORCHI-AI       | AI 서버                |
| ORCHI-Docs     | 이 저장소              |

제출 서류 원본(Word·PDF)은 Google Drive로 공유해요.
설계 도식(HTML·SVG·PNG)과 도식을 만드는 스크립트는 관련 문서와 같은 경로에 함께 둬요.

## 문서 포맷과 린트

Node.js 22에서 다음 명령을 실행해요.

```bash
npm ci
npm run format
npm run format:check
npm run lint
```

PR의 `docs-lint` 검사는 포맷과 린트에 더해 Markdown의 상대 링크도 확인해요.
링크는 이 저장소 안의 파일만 가리켜야 해요.
`frontend/`, `backend/`, `ai/`는 `.gitignore`에 있어서 이 검사들에서 빠져요.
