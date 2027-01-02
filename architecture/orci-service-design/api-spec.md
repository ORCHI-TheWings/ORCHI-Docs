# 합주온 — API 명세서 v1.8 (1~4단계 완료)

> **v1.7 → v1.8 (2027-01-02, 백엔드 구현 반영과 도메인):** 코드에 있고 명세에 빠졌던 것을 적는다. 오류 코드 `401 INVALID_REFRESH_TOKEN`(§5.0), `409 EMAIL_ALREADY_REGISTERED`(§5.1), `400 UPLOAD_LIMIT_EXCEEDED`(§5.9)를 명시하고, 페이지 크기 `size`의 범위 1~100을 적는다(§1). 업로드 초기 제한을 지금 구현인 이미지 1장(JPEG 또는 PNG, 15MB)으로 고치고, PDF와 HEIC, 여러 장 등록은 다음 단계로 적는다(§5.9). 상태가 바뀐 시각과 요청 지문을 ERD에 넣는다(E-28). 문제 유형 주소를 `https://orchi.fun/problems/`로 바꾼다(§1.2). 백엔드 코드의 주소는 아직 `https://orci.app/problems/`다. 엔드포인트는 77개 그대로다.
>
> **v1.6 → v1.7 (2026-12-28, 문서 이슈 #24):** 악보 이미지에서 곡 제목을 읽어 주는 `POST /part-groups/{groupId}/scores/recognize-title`을 추가한다(§5.6). 앱이 악보를 올리는 화면에서 첫 쪽 이미지를 보내면 서버가 AI 서버의 제목 인식에 넘기고 읽은 제목을 돌려준다. 앱은 그 값을 곡명 칸에 채우고 사용자가 고칠 수 있다. 서버는 이미지와 결과를 저장하지 않는다. ERD는 바뀌지 않고 엔드포인트는 77개가 된다.
>
> **v1.5 → v1.6 (2026-12-27, 백엔드 이슈 #55):** 마디에 원본 악보에서의 위치 `sourcePosition`을 넣는다(§5.11, E-27). 앱이 원본 악보 위에 판정 결과와 필기를 겹쳐 그리고 쪽을 넘기려면 마디가 어느 파일 몇 쪽의 어느 영역인지 알아야 한다. 서버는 인식 워커가 준 값을 바꾸지 않고 저장해 내려 준다. 좌표는 원본 쪽의 픽셀이고 앱이 쪽 크기로 나눠 쓴다. 엔드포인트는 76개 그대로다.
>
> **v1.4 → v1.5 (2026-12-26, 백엔드 이슈 #41):** 한 악보의 파트 이름은 서로 다르다(§5.7, E-26). 이미 있는 이름으로 파트를 만들거나 이름을 바꾸면 `409 PART_NAME_DUPLICATED`다. 서버는 `partName`의 앞뒤 공백을 지우고 저장하며, 길이는 최대 100자다. 엔드포인트는 76개 그대로다.
>
> **v1.3 → v1.4 (2026-12-24, 백엔드 이슈 #40·#44):** 연습시간 통계의 `from`은 가입일보다 앞이어도 된다(§5.15). 앱은 가입일을 알 수 없어, 가입한 주에 월요일부터 조회하면 `400`을 받았다. 악보의 `songTitle`을 없애고 악보 이름을 `title` 하나로 정리했다(§5.6, E-25). 앱이 두 필드에 같은 값을 보냈고 둘의 뜻도 나뉘지 않았다. 엔드포인트는 76개 그대로다.
>
> **v1.2 → v1.3 (2026-12-23, 프론트엔드 요청과 편집 저장):** 편집을 저장하면 바로 배포한다. 서버에 편집 초안을 두지 않고 `POST /score-versions/{versionId}/save-edits` 하나로 새 버전을 만들어 배포한다(§5.8, E-23). 초안 편집용 연산 7개와 공유 필기 쓰기를 없앴고, 공유 필기가 새 버전으로 이어진다(E-24). `PartGroup.kind`로 개인 그룹과 악단을 구분한다(§5.2, E-22). 연습 세션 응답에 결과 요약 `resultSummary`와 연습 범위의 표시 번호 `rangeDisplayNumbers`를 넣었다(§5.15). 리포트 payload의 v1 형식을 적고 `problemMeasureCount`를 더했다(§5.18). 엔드포인트 82개 → 76개.
>
> **v1.1 → v1.2 (2026-12-18, 백엔드 구현 반영):** 인식 중인 초안의 배포를 `409 VERSION_NOT_READY`로 거부한다(§5 배포). 배포는 이전 활성 버전의 진행 중 인식 작업을 끝낸다.
>
> **v1.0 → v1.1 (2026-12-18, 백엔드 구현 반영):** 연습 피드백의 `measureId`를 세션 파트의 마디로 제한했다(§1.5, §5.17). 연습시간 통계에 조회 기간 제약을 두고(§5.15), 전체 기간 합계 연산 `GET /users/{userId}/practice-stats/lifetime`을 추가했다. 엔드포인트 81개 → 82개.

## 1. 공통 규칙

| 항목            | 규칙                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 접두사          | 모든 경로는 `/api/v1`로 시작한다. 아래 표의 경로는 접두사를 생략했다.                                                                                                                                                                                                                                                                                                                                             |
| 리소스 이름     | Entity 이름을 복수형 kebab-case로 그대로 쓴다 (`PartGroup` → `part-groups`).                                                                                                                                                                                                                                                                                                                                      |
| 중첩            | 얕은 중첩: 목록·생성은 부모 아래(`/scores/{scoreId}/score-versions`), 단건 조회·수정·삭제는 최상위(`/score-versions/{versionId}`).                                                                                                                                                                                                                                                                                |
| 1:1 하위 리소스 | 부모와 1:1인 Entity는 단수형 하위 리소스로 둔다 (`/practice-sessions/{sessionId}/practice-report`). 없으면 `404`. 현재 해당 Entity는 `PracticeReport` 하나.                                                                                                                                                                                                                                                       |
| ID              | UUIDv7. DB는 PostgreSQL `uuid` 타입, JSON에서는 문자열.                                                                                                                                                                                                                                                                                                                                                           |
| JSON 필드       | camelCase (`version_status` → `versionStatus`).                                                                                                                                                                                                                                                                                                                                                                   |
| enum 값         | 영어 UPPER\_SNAKE. 한국어 ERD 값과의 대응은 §2.                                                                                                                                                                                                                                                                                                                                                                   |
| 시각            | 응답은 ISO 8601 UTC(`2026-11-05T09:00:00Z`). 요청의 시각에는 offset이 반드시 있어야 한다(`2026-11-05T18:00:00+09:00` 또는 `Z`). 서버가 UTC로 바꿔 저장하고 offset이 없으면 `400`. 연습 시각(세션·회차)은 앱 시계 기준이며 순서·미래 시각을 검사한다 (§1.5). 날짜 경계(일일 연습시간)는 서버가 `User.timezone`으로 계산한다 — 세션별 시간대는 저장하지 않는다.                                                     |
| 수정            | `PATCH`만 쓴다. 보낸 필드만 바뀐다.                                                                                                                                                                                                                                                                                                                                                                               |
| 동작            | 상태를 바꾸는 도메인 연산은 `POST /{리소스}/{id}/{동작}`(kebab-case 동사)로 둔다. 예: `POST /score-versions/{versionId}/discard`. `DELETE`는 행을 실제로 지우는 경우에만 쓴다.                                                                                                                                                                                                                                    |
| 성공 응답       | 리소스 본문을 그대로 보낸다. 생성은 `201 Created` + `Location` 헤더, 삭제는 `204 No Content`.                                                                                                                                                                                                                                                                                                                     |
| 에러 응답       | RFC 9457 Problem Details(`application/problem+json`). 도메인 거부 사유는 확장 필드 `code`에 담는다 (§1.2).                                                                                                                                                                                                                                                                                                        |
| 페이지네이션    | offset `?page=0&size=20`. `size`는 1 이상 100 이하이고 벗어나면 `400`이다. 부모 하나에 상한이 있는 목록은 페이지네이션하지 않는다 (§1.1).                                                                                                                                                                                                                                                                         |
| 인증            | `Authorization: Bearer <accessToken>`. access는 짧게 만료되는 JWT, refresh는 DB에 저장하는 불투명 토큰이며 쓸 때마다 교체한다. `POST /users`·`/auth/login`·`/auth/refresh`는 인증이 필요 없다. `/auth`는 Entity가 아니어서 리소스 이름 규칙의 예외다 (§5.0). 만료 시간은 운영 설정값.                                                                                                                             |
| 파일            | S3 presigned URL로 앱이 직접 올리고 받는다. 업로드: URL 일괄 발급(`POST /score-versions/{versionId}/score-files/upload-urls`) → S3 `PUT` → 파일 배열 등록(`POST /score-versions/{versionId}/score-files`). 다운로드: 조회 응답의 `downloadUrl`·`downloadUrlExpiresAt`, 만료되면 다시 조회. 제목 인식만 이미지를 요청 본문으로 받는다. 악보를 만들기 전이라 올릴 버전이 없고 서버가 저장하지 않기 때문이다 (§5.6). |

### 1.1 페이지네이션 적용 기준

- **적용:** 시간이 지나며 계속 늘어나는 목록 — `User`, `Score`, `ScoreVersion`, `Membership`, `Announcement`, `ProcessingJob`, `PracticeSession`.
- **미적용(전체 반환):** 부모 하나에 상한이 있는 목록 — 버전 하위(`ScoreFile`, `Measure`, `MusicElement`, `Annotation`, `AccompanimentPart`), `ScorePart`, `Instrument`, 하위 `PartGroup`, `PracticeRun`, `ComprehensiveFeedback`, `PracticeReport`.

페이지 응답 형태 (Spring Data `PagedModel`의 `VIA_DTO` 직렬화와 같은 구조):

```json
{
  "content": [{ "...": "리소스" }],
  "page": { "number": 0, "size": 20, "totalElements": 134, "totalPages": 7 }
}
```

전체 반환 목록은 배열을 그대로 보낸다.

### 1.2 에러 응답 예시

```json
{
  "type": "https://orchi.fun/problems/draft-already-open",
  "title": "다른 편집자의 초안이 열려 있습니다",
  "status": 409,
  "detail": "이 악보에는 이미 열린 초안이 있습니다.",
  "instance": "/api/v1/scores/0193.../score-versions",
  "code": "DRAFT_ALREADY_OPEN",
  "draftCreatedBy": "0193...",
  "draftCreatedAt": "2026-11-05T09:00:00Z"
}
```

`code` 값 목록은 3단계(서비스 연산)에서 연산별 거부 조건과 함께 정한다.

### 1.3 필드 표의 "변경 경로" 표기

| 표기          | 뜻                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| `입력`        | 생성 본문에 넣고 `PATCH`로도 바꿀 수 있다.                                                             |
| `생성만`      | 생성 본문에만 넣는다. ERD 규칙상 이후 바뀌지 않는다.                                                   |
| `경로`        | URL 경로의 부모 ID로 정해진다. 본문에 넣지 않는다.                                                     |
| `서버`        | 서버가 정한다 (PK, 비정규화, 요청자, 시각, 계산값). 요청 본문에 넣지 않는다.                           |
| `연산:이름()` | 해당 연산으로만 바뀐다. `PATCH` 본문에 넣지 않는다. 3단계에서 동작 엔드포인트(§1 "동작")로 추가한다. ⚠ |

### 1.4 권한 술어 (4단계)

§5 표의 "권한" 열은 아래 술어로 쓴다. `∨`는 또는, `∧`는 그리고. 권한이 없으면 `403`, 대상이 열람 범위 밖이면 존재를 드러내지 않도록 `404`.

**인증 전조건 (모든 보호 요청):** access 토큰이 유효해도 요청자의 `accountStatus`가 `ACTIVE`가 아니면 `401 ACCOUNT_WITHDRAWN` (AUTH-003, 검토 A1).

| 술어                | 뜻                                                                                                                                                                          | 근거                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `ANONYMOUS`         | 로그인하지 않아도 된다                                                                                                                                                      | AUTH-001                                 |
| `AUTHENTICATED`     | 로그인한 사용자 누구나                                                                                                                                                      | AUTH-002                                 |
| `SELF`              | 요청자 본인 — 경로의 `{userId}`, 대상 개인 결과의 `PracticeSession.userId`, 대상 소속의 `Membership.userId`가 요청자다. **LEADER도 남의 개인 결과는 볼 수 없다**            | 개인 결과 열람 규칙 · 검토 A12           |
| `ANY_LEADER`        | 요청자가 활성 LEADER 소속을 하나 이상 가진다                                                                                                                                | 가입 경로 규칙(초대는 관리자만)          |
| `MANAGER(g)`        | `canManage(g)` — 요청자가 LEADER인 소속 그룹의 하위 트리(자기 포함)에 g가 있다                                                                                              | 편집 범위 Z                              |
| `VIEWER(g)`         | g가 요청자 소속 그룹 또는 그 상위 그룹이다 ∨ `MANAGER(g)` — 단원은 자기 그룹·상위 그룹(총보)의 것을, LEADER는 관리 범위 하위 그룹의 것도 본다                               | AUTH-005 · SHARE-001                     |
| `HISTORY(v)`        | 요청자 본인의 세션이 버전 v를 참조한다. 그룹이 폐기되거나 탈퇴했어도 읽기만 허용                                                                                            | 활성 버전 1개·PDF 출력 규칙              |
| `VERSION_VIEWER(v)` | (v가 `ACTIVE` ∧ `VIEWER(소유 그룹)`) ∨ `MANAGER(소유 그룹)` ∨ `HISTORY(v)` — 단원은 활성 버전만, 초안·대체·폐기 버전은 관리자와 이력 경로만                                 | 활성 버전 1개 규칙                       |
| `AUTHOR(x)`         | 요청자가 x의 작성자다 — 버전은 `createdBy`(원본 파일 등록·폐기), 공지·필기는 `authorId`. 편집 저장은 작성자가 아니라 `MANAGER(소유 그룹)`로 판정한다                        | 초안 1개 규칙 · E-23                     |
| `ABOVE_AUTHOR(v)`   | `MANAGER(소유 그룹)` ∧ 요청자가 LEADER인 그룹이, 작성자의 같은 악단 트리(`rootGroupId`) 활성 소속 그룹의 **엄격한 상위** 그룹이다 (파트장은 지휘자의 초안을 폐기할 수 없다) | 초안 1개 규칙의 `discard` 권한 · 검토 A3 |

"소유 그룹"은 악보의 `Score.groupId`다. 버전 하위 리소스(파일·작업·마디·요소·필기·반주)는 그 버전의 소유 그룹으로 판정한다. `ANY_LEADER`·`MANAGER`·`VIEWER`·`ABOVE_AUTHOR`가 보는 소속은 **`membershipStatus = ACTIVE`인 것만**이다 — 탈퇴한 뒤의 접근은 `HISTORY`(읽기)만 남는다 (검토 A2). 폐기된 그룹은 `VIEWER`·`MANAGER` 대상에서 빠진다.

### 1.5 검증·동시성 공통 규칙 (검토 반영)

| 규칙             | 내용                                                                                                                                                                                                                                                                                                                                                                           | 근거                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| 참조 정합성      | 본문의 ID가 같은 버전·악보에 속하는지 쓰기 전에 검증한다 — 세션의 `scorePartId`는 그 버전 악보의 파트, 필기의 `measureId`는 그 버전의 마디, 피드백의 `measureId`는 세션의 버전이면서 세션의 파트(`scorePartId`)인 마디, 피드백의 `elementId`는 그 마디의 요소, 이동의 `targetGroupId`는 같은 악단 트리, 편집 저장의 모든 ID는 경로 버전의 것. 어긋나면 `400 INVALID_REFERENCE` | 검토 A11             |
| 멱등 판정 우선   | 앱이 만든 키(`sessionId`, `(sessionId, runNumber)`)로 들어온 생성 요청은 **상태 검사보다 먼저** 기존 행을 찾는다. 있으면 본문이 같을 때 `200` + 기존 결과, 다르면 `409 SESSION_ID_CONFLICT`·`409 RUN_CONFLICT`                                                                                                                                                                 | 검토 A8              |
| 연습 시각        | 세션 시작 ≤ 회차 시작 &lt; 회차 종료 ≤ 세션 종료. 어기면 `400 TIMESTAMP_ORDER`. 서버 수신 시각보다 허용치(운영 설정값, 초기 5분)를 넘는 미래 시각은 `400 TIMESTAMP_IN_FUTURE`                                                                                                                                                                                                  | E-11                 |
| 버전 쓰기 직렬화 | 같은 악보의 편집 저장(배포)·필기 쓰기·파일 등록·PDF 작업 생성은 악보(버전) 단위로 직렬화한다. 배포가 끝난 뒤 이전 버전에 대한 쓰기는 상태 검사로 거부된다(`409 STALE_BASE_VERSION`·`409 NOT_ACTIVE`·`409 NOT_DRAFT`)                                                                                                                                                           | 검토 A6·A7·A9 · E-23 |
| 편집 저장        | `save-edits`의 편집은 모두 반영되거나 하나도 반영되지 않는다. 앱은 편집 화면을 열 때 본 버전과 그 상태를 함께 보내고, 그 사이 다른 저장이 있었으면 `409 STALE_BASE_VERSION`이다. 같은 요청을 다시 보낸 경우도 여기서 걸린다 (§5.8)                                                                                                                                             | E-23                 |

## 2. enum 대응표

| 필드                                   | ERD 값                                                                              | API 값                                                                                            |
| -------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `User.accountStatus`                   | 활성 · 탈퇴됨                                                                       | `ACTIVE` · `WITHDRAWN`                                                                            |
| `PartGroup.groupStatus`                | 활성 · 폐기됨                                                                       | `ACTIVE` · `DISCARDED`                                                                            |
| `PartGroup.kind`                       | 개인 · 악단                                                                         | `PERSONAL` · `ENSEMBLE`                                                                           |
| `Membership.role`                      | LEADER · MEMBER                                                                     | `LEADER` · `MEMBER`                                                                               |
| `Membership.membershipStatus`          | 활성 · 탈퇴됨                                                                       | `ACTIVE` · `WITHDRAWN`                                                                            |
| `Score.sourceType`                     | 업로드 · 서비스 제공                                                                | `UPLOADED` · `PROVIDED`                                                                           |
| `ScoreVersion.versionStatus`           | 초안 · 활성 · 대체됨 · 폐기됨                                                       | `DRAFT` · `ACTIVE` · `SUPERSEDED` · `DISCARDED`                                                   |
| `ScoreFile.fileType`                   | PDF · 이미지                                                                        | `PDF` · `IMAGE`                                                                                   |
| `MusicElement.elementType`             | 음표 · 쉼 · 레터 · 큐 · 기호 "등"                                                   | `NOTE` · `REST` · `REHEARSAL_LETTER` · `CUE` · `SYMBOL` · (나머지 미정, DEC-18)                   |
| `Annotation.annotationType`            | 획 · 메모 · 표시 기호                                                               | `STROKE` · `MEMO` · `SYMBOL`                                                                      |
| `PracticeSession.sessionStatus`        | 진행 · 종료 · 중단                                                                  | `IN_PROGRESS` · `ENDED` · `ABORTED`                                                               |
| `ComprehensiveFeedback.judgmentStatus` | 기준 내 · 기준 밖 · 연주 누락 · 판정 보류 · 미지원 · 평가 대상 아님 (요구사항 §5.1) | `WITHIN` · `OUT_OF_RANGE` · `MISSED` · `DEFERRED` · `UNSUPPORTED` · `NOT_EVALUATED`               |
| `ProcessingJob.jobType`                | (영어)                                                                              | `RECOGNITION` · `ACCOMPANIMENT` · `PDF_EXPORT`                                                    |
| `ProcessingJob.status`                 | (영어)                                                                              | `QUEUED` · `RUNNING` · `SUCCEEDED` · `FAILED`                                                     |
| `ScoreVersion.readiness`               | 읽기만 가능 · 확인 필요 · 연습 준비 완료 (+ 인식 중)                                | `RECOGNIZING` · `READ_ONLY` · `NEEDS_REVIEW` · `READY`                                            |
| `MusicElement.recognitionStatus`       | (ERD 값 없음)                                                                       | `RECOGNIZED` 인식됨 · `UNCERTAIN` 불확실 · `CORRECTED` 정정됨 · `USER_ADDED` 사용자가 추가한 기호 |
| `AccompanimentPart.availabilityStatus` | (ERD 값 없음)                                                                       | `PENDING` 생성 중 · `AVAILABLE` 재생 가능 · `UNAVAILABLE` 생성 실패·미지원 (ACC-005)              |

**enum이 아닌 필드:** `ComprehensiveFeedback.metricType`은 UPPER_SNAKE 문자열이다. 허용 목록은 분석기 버전(`analyzerVersion`)별 문서로 관리하고 서버는 형식만 검사한다.

## 3. ERD 개정 18~23 (반영됨)

명세 작업 중 나온 ERD 변경. E-1부터 E-21은 2026-11-06 `erd.mmd` 개정 18 · `entities.md` v0.17과 ERD·클래스 다이어그램에 반영했다. E-22부터 E-24는 2026-12-23 `erd.mmd` 개정 19 · `entities.md` v0.18에, E-25는 2026-12-24 `erd.mmd` 개정 20 · `entities.md` v0.19에, E-26은 2026-12-26 `erd.mmd` 개정 21 · `entities.md` v0.20에, E-27은 2026-12-27 `erd.mmd` 개정 22와 `entities.md` v0.21에, E-28은 2027-01-02 `erd.mmd` 개정 23과 `entities.md` v0.22에 반영했다. 다이어그램(SVG·HTML)은 아직 개정 18 기준이다.

| #    | 변경                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 근거                                |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| E-1  | `User.email` 추가 — 로그인 ID이자 앱 내 사용자 검색 키. UK는 null이 아닌 값에만 건다.                                                                                                                                                                                                                                                                                                                                                                                    | AUTH-001·002 · ORG-003              |
| E-2  | `User.password_hash` 추가. API 응답에는 절대 포함하지 않는다.                                                                                                                                                                                                                                                                                                                                                                                                            | AUTH-001·002                        |
| E-3  | `User.handle` 삭제. 사용자 검색은 `email` 완전 일치만 허용한다.                                                                                                                                                                                                                                                                                                                                                                                                          | ORG-003 · DEC-07                    |
| E-4  | 계정 탈퇴 시 `email`·`password_hash`를 null로 비운다. 행과 FK는 보관하고 표시 이름만 "탈퇴한 사용자". 같은 이메일로 재가입하면 새 `User` 행. (개정 17의 "handle 재사용 불가" 규칙을 대체)                                                                                                                                                                                                                                                                                | AUTH-003 · DEC-13·14                |
| E-5  | `Membership`에 관리자의 구성원 제외 연산 `removeMember(membership)` 추가 — `canManage`, 행은 `WITHDRAWN`으로 보관, LEADER 대상이면 후임 지정 선행 규칙 적용                                                                                                                                                                                                                                                                                                              | ORG-003                             |
| E-6  | `MusicElement` 중 `SYMBOL` 요소는 초안 버전에서 사용자가 추가·삭제할 수 있다. 사용자가 추가한 요소의 `stable_key`는 서버가 `usr-{UUIDv7}`로 만든다 — 인식기 키와 이름공간이 나뉘어 충돌하지 않고 지웠다 다시 추가하면 새 키다. 인식이 끝나기 전(`readiness = RECOGNIZING`)에는 요소 추가·정정·삭제를 막는다                                                                                                                                                              | EDIT-002·003                        |
| E-7  | `publish()`가 그 버전의 `ACCOMPANIMENT` 작업을 자동 요청한다 (`requested_by` 없음)                                                                                                                                                                                                                                                                                                                                                                                       | ACC-001                             |
| E-8  | `Announcement`는 직접 삭제(행 삭제)할 수 있다. 수정은 없다                                                                                                                                                                                                                                                                                                                                                                                                               | SHARE-002                           |
| E-9  | 본인이 `PracticeSession`을 직접 하드 삭제할 수 있다 — 하위 `PracticeRun`·`ComprehensiveFeedback`·`PracticeReport` 포함                                                                                                                                                                                                                                                                                                                                                   | HIST-007                            |
| E-10 | `RefreshToken` Entity 추가 — `token_id`·`user_id`·`token_hash`·`expires_at`·`revoked_at`·`created_at`. 갱신하면 이전 토큰을 폐기하고 로그아웃은 그 토큰을, `withdraw`·비밀번호 변경은 그 사용자의 토큰 전부를 폐기한다(비밀번호 변경은 새 토큰 쌍 발급)                                                                                                                                                                                                                  | AUTH-003·004                        |
| E-11 | `PracticeSession.started_at`·`ended_at`, `PracticeRun.started_at`·`ended_at`은 앱이 보낸 시각(UTC로 변환)으로 저장한다. 세션 시작 ≤ 회차 시작 &lt; 회차 종료 ≤ 세션 종료를 검사하고 허용치(초기 5분)를 넘는 미래 시각은 거부한다. 개정 17의 "`begin`이 `started_at`을 기록" 규칙을 대체                                                                                                                                                                                  | HIST-004 · DEC-15                   |
| E-12 | 서버가 세션 시작 후 일정 시간(운영 설정값, 초기 12시간)이 지나도 `IN_PROGRESS`인 세션을 `ABORTED`로 닫는다(인정 시간은 마지막 회차 종료까지). 닫힌 세션에 늦게 온 새 회차는 거부한다. 앱도 다음 실행 때 남은 세션에 `end(ABORTED)`를 보낸다                                                                                                                                                                                                                              | HIST-004 · DEC-15                   |
| E-13 | 업로드 키는 `uploads/{version_id}/{요청자 user_id}/…` 접두사로 발급한다. 파일 등록 때 서버가 접두사·객체 존재·형식·크기를 검증하고 **불변 최종 키로 복사한 뒤 업로드 키를 지운다** — `file_uri`는 최종 키. 파일 배열·`RECOGNITION` job·outbox 의도는 한 트랜잭션, 버전당 한 요청만 성공. `derive`는 기준 버전의 `ScoreFile` 행을 복사한다(같은 `file_uri`). 파생 버전에는 파일을 등록할 수 없다. S3 원본 하드 삭제는 그 `file_uri`를 가리키는 행이 모두 삭제 대상일 때만 | 검토 A5·A6                          |
| E-14 | `PracticeReport.generation_status`·`storage_status` 삭제 — 리포트는 `end` 트랜잭션 안에서 만들어지므로 저장된 리포트는 항상 완료 상태다. 저장 중·실패 표시는 앱의 요청 상태로 (REPORT-005)                                                                                                                                                                                                                                                                               | REPORT-005                          |
| E-15 | `Annotation.visibility`(`PRIVATE`·`SHARED`) 추가. `SHARED`는 초안 작성자만 초안에 쓰고 배포되면 버전을 보는 모두에게 보인다. `PRIVATE`는 활성 버전에 누구나 쓰고 본인만 본다                                                                                                                                                                                                                                                                                             | EDIT-007                            |
| E-16 | `publish()`가 이전 활성 버전의 `PRIVATE` 필기를 **모두** 새 활성 버전으로 복사한다. 한 악보의 모든 버전은 같은 원본 파일을 공유하므로(E-13) `source_position`은 그대로 유효하다. 마디는 `stable_key`로 맞추고, 대응 마디가 없으면 `measure_id = null`, `detached = true`. `Annotation.detached`(boolean, 기본 `false`) 필드 추가                                                                                                                                         | EDIT-001 · EDIT-007                 |
| E-17 | 탈퇴 계정은 유효한 access 토큰이 있어도 모든 보호 요청에서 거부한다. 권한 판정(canManage·열람 범위·상위 LEADER)은 활성 소속만 본다. 초안 폐기의 "상위 그룹 LEADER"는 그 악보에 canManage가 참이고 작성자와 같은 악단 트리의 활성 소속 기준이다                                                                                                                                                                                                                           | 검토 A1·A2·A3                       |
| E-18 | `base_version_id` 없는 `createVersion`은 악보의 첫 버전일 때만. `derive`의 기준 버전은 같은 Score의 활성 버전만                                                                                                                                                                                                                                                                                                                                                          | 검토 A4                             |
| E-19 | PDF 재사용 대상은 같은 버전의 `PDF_EXPORT` job 중 `QUEUED`·`RUNNING`이거나 `result_ref`가 있는 `SUCCEEDED`. `result_ref`가 null이면 새 job. 버전별 job 생성은 직렬화                                                                                                                                                                                                                                                                                                     | 검토 A7                             |
| E-20 | `publish`와 그 악보의 필기 쓰기는 악보 단위로 직렬화한다. 배포 뒤 이전 버전의 `PRIVATE` 필기 쓰기는 거부(활성 버전만)                                                                                                                                                                                                                                                                                                                                                    | 검토 A9·A10                         |
| E-21 | 앱은 회차를 저장하기 전에 온디바이스 분석기의 남은 처리를 기다린다(최대 대기 시간은 앱 설정값). 그 시간 안에 결과가 없는 요소는 `judgment_status = 판정 보류`로 저장한다. 저장된 회차는 바뀌지 않는다(늦은 결과를 덧붙이는 경로 없음)                                                                                                                                                                                                                                    | LIVE-006 · EVAL-010                 |
| E-22 | `PartGroup.kind`(`PERSONAL`·`ENSEMBLE`) 추가. 그룹을 만들 때 앱이 정하고(생략하면 `ENSEMBLE`) 이후 바뀌지 않는다. 하위 그룹은 항상 `ENSEMBLE`이다. `PERSONAL` 그룹은 서버가 1인으로 유지한다 — 구성원 추가와 하위 그룹 생성은 `409 PERSONAL_GROUP`. 이 필드가 생기기 전에 만든 그룹은 모두 `ENSEMBLE`이다                                                                                                                                                                | ORG-001 · 프론트엔드 요청           |
| E-23 | 서버에 편집 초안을 두지 않는다. 편집은 앱에 모으고, 편집 저장(`save-edits`) 하나로 새 버전을 만들어 배포한다. 초안 편집용 연산 7개(버전 수정·배포, 마디 제외·포함, 요소 추가·정정·삭제)를 없애고, 버전 생성은 첫 버전만, 필기 연산은 `PRIVATE`만 남긴다. E-6·E-15·E-18의 "초안에서" 규칙은 "편집 저장으로"로 바뀐다. `DRAFT`는 업로드하고 아직 저장하지 않은 첫 버전만 뜻한다                                                                                            | EDIT-008 · O-12                     |
| E-24 | 편집 저장은 지우지 않은 `SHARED` 필기를 작성자와 내용을 유지해 새 버전의 같은 마디로 옮긴다. 공유 필기가 버전을 넘어 남으므로 작성자가 아닌 관리자도 지울 수 있다(그룹을 떠난 사람의 필기도 지울 수 있어야 한다)                                                                                                                                                                                                                                                         | EDIT-007                            |
| E-25 | `Score.song_title` 삭제. 악보의 이름은 `title` 하나다. 앱의 악보 등록 화면이 제목을 한 칸으로 받아 두 필드에 같은 값이 들어갔고, 둘의 뜻도 나뉘지 않았다                                                                                                                                                                                                                                                                                                                 | SCORE-001 · 백엔드 이슈 #40         |
| E-26 | 한 악보의 파트 이름은 서로 다르다 — `UK(score_id, part_name)`. 서버는 이름의 앞뒤 공백을 지우고 저장한다. 앱은 파트를 이름으로만 보여 주므로 같은 이름이 둘이면 구분할 수 없다. 같은 파트가 두 번 등록되면 인식된 파트 수와 맞지 않아 인식도 실패한다                                                                                                                                                                                                                    | SCORE-006 · 백엔드 이슈 #41         |
| E-27 | `Measure.source_position` 추가. 마디가 원본 악보의 어느 파일, 몇 쪽, 어느 영역인지 담는다(`{ fileOrder, page, bbox }`). 인식 워커가 낸 값을 그대로 저장하고, 편집 저장으로 만든 새 버전의 마디는 원래 버전의 값을 복사한다. 앱이 원본 악보 위에 판정 결과와 필기를 겹쳐 그리고 쪽을 넘기는 데 쓴다. 이 개정 전에 인식한 마디는 값이 없다                                                                                                                                 | READ-004, READ-009, 백엔드 이슈 #55 |
| E-28 | `User`·`PartGroup`·`Membership`·`ScoreVersion`에 `status_changed_at`, `PracticeSession`·`PracticeRun`에 `request_fingerprint` 추가. 백엔드 스키마에 처음부터 있던 컬럼을 ERD에 적는다. `status_changed_at`은 상태가 마지막으로 바뀐 시각이고 14일 보관 기간을 이 시각부터 센다. `request_fingerprint`는 생성 요청 내용의 지문이고 같은 ID로 다시 온 요청이 같은 요청인지 가린다. 둘 다 API 응답에 없다                                                                   | DEC-14, LIVE-006, 백엔드 스키마     |

**다이어그램 갱신(반영됨):** SEQ-02는 회차마다 저장하는 흐름(LOOP)과 같은 요청 재전송(ALT)으로 다시 그렸고, SEQ-01 노트의 "종료 때 한 번에 넘긴다고 가정"을 지웠다.

## 4. 리소스 구조

```text
/users/{userId}
├─ /memberships                     (목록)
└─ /practice-sessions
    └─ /practice-sessions/{sessionId}
        ├─ /practice-runs
        │   └─ /practice-runs/{runId}/comprehensive-feedbacks
        └─ /practice-report          (1:1 · 단수)
/part-groups/{groupId}
├─ /part-groups                     (하위 그룹)
├─ /memberships
├─ /announcements
└─ /scores
    └─ /scores/{scoreId}
        ├─ /score-parts
        └─ /score-versions
            └─ /score-versions/{versionId}
                ├─ /score-files
                ├─ /processing-jobs
                ├─ /measures
                ├─ /music-elements                             (버전 전체 목록)
                ├─ /annotations
                └─ /accompaniment-parts
/instruments
/auth/login · /auth/refresh · /auth/logout   (Entity 아님)
```

## 5. Entity별 엔드포인트와 권한

공통 응답: 목록 `200` · 생성 `201` · 조회 `200` · 수정 `200` · 삭제 `204` · 동작 `200`(바뀐 리소스 반환). 공통 에러: `400` 검증 실패 · `401` 인증 없음 · `403` 권한 없음 · `404` 없음 · `409` 상태·유일성 충돌(`code`로 사유 구분). "권한" 열의 술어는 §1.4. "(동작)" 행은 3단계에서 추가한 엔드포인트다. 2단계에서 지운 엔드포인트와 근거는 §8.

### 5.0 인증 — `/auth` (Entity 아님)

| 연산      | Method | Path            | 권한            | 비고                                                                                                                                                                                                          |
| --------- | ------ | --------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 로그인    | POST   | `/auth/login`   | `ANONYMOUS`     | 본문 `email`·`password`. 응답 `accessToken`·`accessTokenExpiresAt`·`refreshToken`. 실패 시 `401 INVALID_CREDENTIALS` — 이메일 존재 여부를 구분하지 않는다. 탈퇴 계정은 이메일이 비워져 로그인할 수 없다 (E-4) |
| 토큰 갱신 | POST   | `/auth/refresh` | `ANONYMOUS`     | 본문 `refreshToken`. 새 access·refresh를 발급하고 이전 refresh를 폐기한다. 폐기·만료된 토큰이면 `401 INVALID_REFRESH_TOKEN` (E-10)                                                                            |
| 로그아웃  | POST   | `/auth/logout`  | `AUTHENTICATED` | 본문 `refreshToken`(본인 토큰만). 그 토큰을 폐기한다. `204`                                                                                                                                                   |

> `POST /users/{userId}/withdraw`는 그 사용자의 refresh 토큰을 모두 폐기한다. 이미 발급된 access 토큰은 §1.4 인증 전조건(`accountStatus` 검사)으로 즉시 막힌다 (AUTH-003, E-17).

### 5.A 계정·조직

#### 5.1 User — `/users`

| 필드            | 타입    | 필수      | 변경 경로                          | ERD              | 비고                                                            |
| --------------- | ------- | --------- | ---------------------------------- | ---------------- | --------------------------------------------------------------- |
| `userId`        | uuid    | ✓         | 서버                               | `user_id`        |                                                                 |
| `email`         | string? | ✓         | 생성만                             | (개정 18 E-1)    | 로그인 ID · 검색 키. 탈퇴하면 `null` (E-4). 변경은 다음 MVP(§9) |
| `password`      | string  | 생성 시 ✓ | 생성만 / 연산:`changePassword()` ⚠ | (개정 18 E-2)    | 요청 전용(write-only). 응답에 없음                              |
| `displayName`   | string  | ✓         | 입력                               | `display_name`   | 중복 가능                                                       |
| `accountStatus` | enum    | ✓         | 연산:`withdraw()` ⚠                | `account_status` |                                                                 |
| `timezone`      | string  | ✓         | 입력                               | `timezone`       | IANA, 기본 `Asia/Seoul`                                         |

| 연산                 | Method | Path                              | 권한            | 페이지 | 비고                                                                                                                                                                                                          |
| -------------------- | ------ | --------------------------------- | --------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 목록                 | GET    | `/users`                          | `ANY_LEADER`    | ✓      | 쿼리 `email` **필수** — 완전 일치만. 응답은 `userId`·`displayName`만 (U1)                                                                                                                                     |
| 생성                 | POST   | `/users`                          | `ANONYMOUS`     |        | 회원가입. 이미 가입한 이메일이면 `409 EMAIL_ALREADY_REGISTERED`                                                                                                                                               |
| 조회                 | GET    | `/users/{userId}`                 | `AUTHENTICATED` |        | 본인이 아니면 `userId`·`displayName`만                                                                                                                                                                        |
| 수정                 | PATCH  | `/users/{userId}`                 | `SELF`          |        | 본문 `displayName`·`timezone`만 (U4)                                                                                                                                                                          |
| 탈퇴 (동작)          | POST   | `/users/{userId}/withdraw`        | `SELF`          |        | `withdraw()` + E-4. 활성 LEADER 소속이 있으면 `409 LEADER_SUCCESSOR_REQUIRED`, 1인 그룹의 LEADER면 `409 USE_DELETE_GROUP` (후임 지정 선행·1인 그룹 삭제 규칙)                                                 |
| 비밀번호 변경 (동작) | POST   | `/users/{userId}/change-password` | `SELF`          |        | 본문 `currentPassword`·`newPassword`. 틀리면 `401 INVALID_CREDENTIALS`. 성공하면 그 사용자의 refresh 토큰을 **모두** 폐기하고 응답으로 새 토큰 쌍(`accessToken`·`accessTokenExpiresAt`·`refreshToken`)을 준다 |

> 2단계 결과: 행을 지우지 않는다. 탈퇴는 3단계 동작 `withdraw`로 대체 (U5).

#### 5.2 PartGroup — `/part-groups`

| 필드            | 타입   | 필수 | 변경 경로              | ERD               | 비고                                                                                   |
| --------------- | ------ | ---- | ---------------------- | ----------------- | -------------------------------------------------------------------------------------- |
| `groupId`       | uuid   | ✓    | 서버                   | `group_id`        |                                                                                        |
| `parentGroupId` | uuid?  |      | 경로 / 생성만          | `parent_group_id` | 없으면 최상위(악단). 재부모화 금지                                                     |
| `rootGroupId`   | uuid   | ✓    | 서버                   | `root_group_id`   | 비정규화. 최상위는 자기 자신                                                           |
| `name`          | string | ✓    | 입력                   | `name`            |                                                                                        |
| `kind`          | enum   | ✓    | 생성만                 | (개정 19 E-22)    | `PERSONAL` 개인 그룹(항상 1인) · `ENSEMBLE` 악단과 하위 그룹. 보내지 않으면 `ENSEMBLE` |
| `groupStatus`   | enum   | ✓    | 연산:`deleteGroup()` ⚠ | `group_status`    |                                                                                        |

| 연산               | Method | Path                                   | 권한            | 페이지 | 비고                                                                                                                                                                                                                                              |
| ------------------ | ------ | -------------------------------------- | --------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 목록 (하위)        | GET    | `/part-groups/{groupId}/part-groups`   | `VIEWER(g)`     |        | 직속 하위 그룹                                                                                                                                                                                                                                    |
| 생성 (최상위)      | POST   | `/part-groups`                         | `AUTHENTICATED` |        | 악단이나 개인 그룹 생성. 본문 `name`·`kind`(선택, 기본 `ENSEMBLE`). 요청자의 LEADER Membership을 함께 만든다 (G3)                                                                                                                                 |
| 생성 (하위)        | POST   | `/part-groups/{groupId}/part-groups`   | `MANAGER(g)`    |        | `createSubGroup(name, leader)` — 본문 `name`·`leaderUserId`. leader가 같은 트리에 있으면 이동 처리 (G4). 그 사용자가 다른 그룹의 LEADER면 `409 LEADER_SUCCESSOR_REQUIRED`, 개인 그룹 아래면 `409 PERSONAL_GROUP` (E-22). `kind`는 항상 `ENSEMBLE` |
| 조회               | GET    | `/part-groups/{groupId}`               | `VIEWER(g)`     |        |                                                                                                                                                                                                                                                   |
| 수정               | PATCH  | `/part-groups/{groupId}`               | `MANAGER(g)`    |        | 본문 `name`만 (G6). `kind`는 바꿀 수 없고 보내도 무시한다                                                                                                                                                                                         |
| LEADER 지정 (동작) | POST   | `/part-groups/{groupId}/assign-leader` | `MANAGER(g)`    |        | `assignLeader(membership)` — 본문 `membershipId`(그 그룹의 활성 구성원). 전임 LEADER는 `MEMBER`가 된다. 전임이 작성한 열린 초안이 있으면 `409 LEADER_HAS_OPEN_DRAFT` (초안 폐기 선행 규칙). 최상위 그룹은 지휘자 본인만 해당                      |
| 그룹 삭제 (동작)   | POST   | `/part-groups/{groupId}/delete-group`  | `MANAGER(g)`    |        | `deleteGroup()` — 하위 그룹이 있으면 `409 GROUP_HAS_SUBGROUPS`, 구성원이 2명 이상이면 `409 GROUP_HAS_OTHER_MEMBERS`, 다른 사용자의 열린 초안이 있으면 `409 FOREIGN_DRAFT_OPEN` (1인 그룹 삭제 규칙)                                               |

> 2단계 결과: 최상위 그룹 전체 목록은 없다 — 내 그룹은 `GET /users/{userId}/memberships` (G1). 그룹 삭제는 3단계 동작 `deleteGroup`으로 대체 (G7). 앱은 `kind`로 개인 그룹인지 판단한다 — 구성원 수로 짐작하면 막 만든 악단에 혼자 있는 관리자를 개인으로 오인한다 (E-22).

#### 5.3 Membership — `/memberships`

| 필드               | 타입 | 필수 | 변경 경로                                     | ERD                 | 비고                  |
| ------------------ | ---- | ---- | --------------------------------------------- | ------------------- | --------------------- |
| `membershipId`     | uuid | ✓    | 서버                                          | `membership_id`     |                       |
| `userId`           | uuid | ✓    | 생성만                                        | `user_id`           |                       |
| `groupId`          | uuid | ✓    | 경로 / 연산:`moveMember()` ⚠                  | `group_id`          |                       |
| `rootGroupId`      | uuid | ✓    | 서버                                          | `root_group_id`     |                       |
| `role`             | enum | ✓    | 서버 / 연산:`assignLeader()` ⚠                | `role`              | 생성 시 `MEMBER` 고정 |
| `membershipStatus` | enum | ✓    | 연산:`leave()`·`withdraw()`·`deleteGroup()` ⚠ | `membership_status` |                       |

| 연산            | Method | Path                                 | 권한                                        | 페이지 | 비고                                                                                                                                                                                        |
| --------------- | ------ | ------------------------------------ | ------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 목록 (그룹별)   | GET    | `/part-groups/{groupId}/memberships` | `VIEWER(g)`                                 | ✓      |                                                                                                                                                                                             |
| 목록 (사용자별) | GET    | `/users/{userId}/memberships`        | `SELF`                                      | ✓      | 부모가 둘인 Entity라 양쪽에 둠                                                                                                                                                              |
| 생성            | POST   | `/part-groups/{groupId}/memberships` | `MANAGER(g)`                                |        | `addMember(user)` — 본문 `userId`만 (M3). 같은 악단에 이미 활성 소속이 있으면 `409 ALREADY_MEMBER`, 개인 그룹이면 `409 PERSONAL_GROUP` (E-22)                                               |
| 조회            | GET    | `/memberships/{membershipId}`        | `SELF` ∨ `VIEWER(소속 그룹)`                |        |                                                                                                                                                                                             |
| 탈퇴 (동작)     | POST   | `/memberships/{membershipId}/leave`  | `SELF`                                      |        | `leave()`. LEADER면 `409 LEADER_SUCCESSOR_REQUIRED`, 1인 그룹이면 `409 USE_DELETE_GROUP`                                                                                                    |
| 제외 (동작)     | POST   | `/memberships/{membershipId}/remove` | `MANAGER(소속 그룹)`                        |        | `removeMember(membership)` (E-5). 대상이 LEADER면 `409 LEADER_SUCCESSOR_REQUIRED`                                                                                                           |
| 이동 (동작)     | POST   | `/memberships/{membershipId}/move`   | `MANAGER(출발 그룹)` ∧ `MANAGER(도착 그룹)` |        | `moveMember(membership, target)` — 본문 `targetGroupId`(같은 트리). `groupId`만 바뀐다. LEADER면 `409 LEADER_SUCCESSOR_REQUIRED`. 파트 간 이동은 공통 상위 LEADER만 가능 (구성원 이동 규칙) |

> 2단계 결과: 이동·LEADER 지정·본인 탈퇴·관리자 제외는 3단계 동작 `moveMember`·`assignLeader`·`leave`·`removeMember`로 대체 (M5·M6). 탈퇴 행은 `WITHDRAWN`으로 14일 보관.

#### 5.4 Announcement — `/announcements`

| 필드             | 타입     | 필수 | 변경 경로 | ERD               | 비고               |
| ---------------- | -------- | ---- | --------- | ----------------- | ------------------ |
| `announcementId` | uuid     | ✓    | 서버      | `announcement_id` |                    |
| `groupId`        | uuid     | ✓    | 경로      | `group_id`        | 하위 그룹까지 전달 |
| `authorId`       | uuid     | ✓    | 서버      | `author_id`       | 요청자             |
| `body`           | string   | ✓    | 생성만    | `body`            |                    |
| `createdAt`      | datetime | ✓    | 서버      | `created_at`      |                    |

| 연산            | Method | Path                                   | 권한                               | 페이지 | 비고                                                          |
| --------------- | ------ | -------------------------------------- | ---------------------------------- | ------ | ------------------------------------------------------------- |
| 목록            | GET    | `/part-groups/{groupId}/announcements` | `VIEWER(g)`                        | ✓      |                                                               |
| 목록 (사용자별) | GET    | `/users/{userId}/announcements`        | `SELF`                             | ✓      | 내 소속 그룹과 그 상위 그룹들의 공지를 최신순으로 (SHARE-002) |
| 생성            | POST   | `/part-groups/{groupId}/announcements` | `MANAGER(g)`                       |        | `announce(body)` 대응                                         |
| 조회            | GET    | `/announcements/{announcementId}`      | `VIEWER(대상 그룹)`                |        |                                                               |
| 삭제            | DELETE | `/announcements/{announcementId}`      | `AUTHOR(a)` ∨ `MANAGER(대상 그룹)` |        | 행 삭제 (A5)                                                  |

> 2단계 결과: 공지 수정은 없다 (A4). 폐기 여부는 소유 그룹의 `groupStatus`로 유도.

### 5.B 악보·파트·버전

#### 5.5 Instrument — `/instruments`

| 필드           | 타입   | 필수 | 변경 경로  | ERD             | 비고 |
| -------------- | ------ | ---- | ---------- | --------------- | ---- |
| `instrumentId` | uuid   | ✓    | 서버       | `instrument_id` |      |
| `name`         | string | ✓    | 서버(시드) | `name`          |      |

| 연산 | Method | Path                          | 권한            | 페이지 | 비고        |
| ---- | ------ | ----------------------------- | --------------- | ------ | ----------- |
| 목록 | GET    | `/instruments`                | `AUTHENTICATED` |        | 참조 데이터 |
| 조회 | GET    | `/instruments/{instrumentId}` | `AUTHENTICATED` |        |             |

> 2단계 결과: 쓰기 3개를 지웠다 — 참조 데이터는 DB 시드로 관리 (I2·I4·I5).

#### 5.6 Score — `/scores`

| 필드         | 타입   | 필수 | 변경 경로 | ERD           | 비고      |
| ------------ | ------ | ---- | --------- | ------------- | --------- |
| `scoreId`    | uuid   | ✓    | 서버      | `score_id`    |           |
| `groupId`    | uuid   | ✓    | 경로      | `group_id`    | 소유 그룹 |
| `title`      | string | ✓    | 입력      | `title`       |           |
| `sourceType` | enum   | ✓    | 생성만    | `source_type` |           |

| 연산             | Method | Path                                            | 권한                                            | 페이지 | 비고                                                                                                                                |
| ---------------- | ------ | ----------------------------------------------- | ----------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| 목록             | GET    | `/part-groups/{groupId}/scores`                 | `VIEWER(g)`                                     | ✓      |                                                                                                                                     |
| 목록 (사용자별)  | GET    | `/users/{userId}/scores`                        | `SELF`                                          | ✓      | 홈 — `VIEWER`가 참인 모든 그룹의 악보. 항목마다 소유 그룹 `{ groupId, name }` 포함. "최근 읽은 악보"는 앱이 기기에 저장 (SCORE-002) |
| 생성             | POST   | `/part-groups/{groupId}/scores`                 | `MANAGER(g)`                                    |        | 총보(최상위 그룹 소유)는 지휘자만                                                                                                   |
| 조회             | GET    | `/scores/{scoreId}`                             | `VIEWER(소유 그룹)` ∨ `HISTORY(그 악보의 버전)` |        |                                                                                                                                     |
| 수정             | PATCH  | `/scores/{scoreId}`                             | `MANAGER(소유 그룹)`                            |        | 본문 `title` (S4)                                                                                                                   |
| 활성 버전 조회   | GET    | `/scores/{scoreId}/active-version`              | `VIEWER(소유 그룹)`                             |        | `activeVersion()`. 첫 배포 전이거나 소유 그룹이 폐기됐으면 `404`                                                                    |
| 제목 인식 (동작) | POST   | `/part-groups/{groupId}/scores/recognize-title` | `MANAGER(g)`                                    |        | 악보를 만들기 전에 첫 쪽 이미지에서 곡 제목을 읽는다. 본문과 규칙은 아래 "제목 인식" (v1.7)                                         |

> 2단계 결과: 삭제는 없다 — Score 폐기는 `deleteGroup`으로만 일어난다 (S5). 새 PDF는 새 Score.

##### 제목 인식 — `recognize-title`

앱의 악보 올리기 화면이 곡명 칸을 채우는 데 쓴다. 사용자가 고른 첫 쪽 이미지를 보내고, 받은 제목을 곡명 칸에 넣는다. 사용자는 그 값을 고칠 수 있다.

```http
POST /api/v1/part-groups/{groupId}/scores/recognize-title
Content-Type: image/jpeg

(이미지 바이트)
```

```json
{ "title": "봄날의 기억" }
```

- **요청.** 본문은 이미지 한 장의 바이트 그대로다. `Content-Type`은 `image/jpeg` 또는 `image/png`다. 크기 제한은 악보 이미지 업로드와 같다(운영 설정값, 초기값 15MB). PDF와 HEIC는 받지 않는다. 오선과 쪽 위쪽이 함께 보이는 첫 쪽을 보낸다.
- **응답.** `200`과 `{ title }`. 제목을 찾지 못했거나 읽은 결과를 믿기 어려우면 `title`이 `null`이고, 앱은 곡명 칸을 그대로 둔다. 제목이 여러 줄이면 서버가 줄바꿈을 공백 하나로 바꿔 한 줄로 준다.
- **저장하지 않는다.** 서버는 이미지와 읽은 제목을 저장하지 않는다. 악보의 `title`은 앱이 생성 요청에 넣은 값으로만 정해진다.
- **권한.** 악보 생성과 같은 `MANAGER(g)`다. 악보를 만들 수 없는 그룹에서는 제목도 읽지 않는다.
- **오류.** `413` 크기 제한을 넘었다. `415` `Content-Type`이 JPEG도 PNG도 아니다. `400 INVALID_IMAGE` 이미지로 읽을 수 없다. `503 TITLE_RECOGNITION_UNAVAILABLE` 제목 인식을 켜지 않았거나 AI 서버가 제때 답하지 않았다. 앱은 어느 오류든 곡명 칸을 그대로 두고 악보 올리기를 막지 않는다.
- **AI 서버와의 연결.** 서버는 받은 이미지를 AI 서버의 제목 인식 API에 그대로 넘긴다. 형식과 연결 방법은 연동 명세 `ai-backend-spec.md` §3.4와 §5.7에 있다.

#### 5.7 ScorePart — `/score-parts`

| 필드           | 타입   | 필수 | 변경 경로 | ERD             | 비고                                                                       |
| -------------- | ------ | ---- | --------- | --------------- | -------------------------------------------------------------------------- |
| `scorePartId`  | uuid   | ✓    | 서버      | `score_part_id` |                                                                            |
| `scoreId`      | uuid   | ✓    | 경로      | `score_id`      |                                                                            |
| `instrumentId` | uuid?  |      | 입력      | `instrument_id` |                                                                            |
| `partName`     | string | ✓    | 입력      | `part_name`     | 최대 100자. 한 악보 안에서 서로 다르다. 앞뒤 공백은 지우고 저장한다 (E-26) |

| 연산 | Method | Path                            | 권한                                            | 페이지 | 비고                                                                                                                            |
| ---- | ------ | ------------------------------- | ----------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| 목록 | GET    | `/scores/{scoreId}/score-parts` | `VIEWER(소유 그룹)` ∨ `HISTORY(그 악보의 버전)` |        |                                                                                                                                 |
| 생성 | POST   | `/scores/{scoreId}/score-parts` | `MANAGER(소유 그룹)`                            |        | `addPart(part_name, instrument?)` 대응. 같은 이름의 파트가 있으면 `409 PART_NAME_DUPLICATED`                                    |
| 조회 | GET    | `/score-parts/{scorePartId}`    | `VIEWER(소유 그룹)` ∨ `HISTORY(그 악보의 버전)` |        |                                                                                                                                 |
| 수정 | PATCH  | `/score-parts/{scorePartId}`    | `MANAGER(소유 그룹)`                            |        | 본문 `partName`·`instrumentId` (SP4). 다른 파트가 쓰는 이름이면 `409 PART_NAME_DUPLICATED`. 자기 이름을 그대로 보내는 것은 된다 |

> 2단계 결과: 삭제는 없다 — `Measure`·`AccompanimentPart`·`PracticeSession`의 필수 FK를 보호하고 파트는 악보 단위로 보관 (SP5).
>
> `409 PART_NAME_DUPLICATED`는 그 이름의 파트가 이미 있다는 뜻일 뿐, 누가 만들었는지는 알려 주지 않는다. 앱이 새로 만든 악보에 서로 다른 이름의 파트를 차례로 만들다가 응답을 받지 못해 같은 요청을 다시 보낸 경우라면, 먼저 보낸 요청이 만든 파트이므로 다음 파트로 넘어간다. 그 밖의 경우에는 다른 이름을 받는다.

#### 5.8 ScoreVersion — `/score-versions`

| 필드                    | 타입     | 필수 | 변경 경로                      | ERD               | 비고                                                                                                                            |
| ----------------------- | -------- | ---- | ------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `versionId`             | uuid     | ✓    | 서버                           | `version_id`      |                                                                                                                                 |
| `scoreId`               | uuid     | ✓    | 경로                           | `score_id`        |                                                                                                                                 |
| `baseVersionId`         | uuid?    |      | 서버                           | `base_version_id` | 편집 저장으로 만든 버전이면 기준이 된 이전 버전. 첫 버전은 `null`                                                               |
| `createdBy`             | uuid?    |      | 서버                           | `created_by`      | 요청자                                                                                                                          |
| `publishedBy`           | uuid?    |      | 서버                           | `published_by`    | 저장해 배포한 요청자                                                                                                            |
| `versionStatus`         | enum     | ✓    | 편집 저장 / 연산:`discard()` ⚠ | `version_status`  | 첫 버전은 생성 시 `DRAFT`, 저장하면 `ACTIVE`                                                                                    |
| `createdAt`             | datetime | ✓    | 서버                           | `created_at`      |                                                                                                                                 |
| `changeSummary`         | string   |      | 생성만 / 편집 저장             | `change_summary`  |                                                                                                                                 |
| `readiness`             | enum?    |      | 서버                           | (조회 모델)       | 최신 인식 작업 상태 + 불확실 요소 수에서 계산. 파생 버전은 최초 인식 버전의 작업을 따라감. `DRAFT`·`ACTIVE`에만, 그 밖은 `null` |
| `uncertainElementCount` | integer? |      | 서버                           | (조회 모델)       | `readiness`와 같은 조건                                                                                                         |

| 연산             | Method | Path                                     | 권한                            | 페이지 | 비고                                                                                                                                                                                                                                |
| ---------------- | ------ | ---------------------------------------- | ------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 목록             | GET    | `/scores/{scoreId}/score-versions`       | `MANAGER(소유 그룹)`            | ✓      | 배포 이력(SHARE-006). 단원은 `active-version`을 쓴다                                                                                                                                                                                |
| 생성 (첫 버전)   | POST   | `/scores/{scoreId}/score-versions`       | `MANAGER(소유 그룹)`            |        | `createVersion()` — 원본 파일을 올릴 악보의 첫 버전만 만든다. 본문은 선택 필드 `changeSummary`뿐이다. 아직 저장하지 않은 버전이 있으면 `409 DRAFT_ALREADY_OPEN` (V2), 이미 배포한 버전이 있으면 `409 VERSION_ALREADY_EXISTS` (E-23) |
| 조회             | GET    | `/score-versions/{versionId}`            | `VERSION_VIEWER(v)`             |        |                                                                                                                                                                                                                                     |
| 편집 저장 (동작) | POST   | `/score-versions/{versionId}/save-edits` | `MANAGER(소유 그룹)`            |        | 저장하면 바로 배포한다. 본문과 규칙은 아래 "편집 저장". `400 INVALID_REFERENCE`, `409 STALE_BASE_VERSION`·`409 VERSION_NOT_READY`·`409 NOT_SYMBOL` (E-23)                                                                           |
| 폐기 (동작)      | POST   | `/score-versions/{versionId}/discard`    | `AUTHOR(v)` ∨ `ABOVE_AUTHOR(v)` |        | `discard(by)` — 아직 저장하지 않은 버전만(`409 NOT_DRAFT`). 업로드한 첫 버전을 버릴 때 쓴다. 14일 보관 후 하드 삭제                                                                                                                 |

> 결과: 구성원은 활성 버전만 보고, 과거 버전은 연습 이력으로만 읽는다. v1.3부터 서버에 편집 초안이 없다 — `DRAFT`는 업로드하고 아직 저장하지 않은 첫 버전뿐이고, 저장하지 않은 편집은 앱이 들고 있다 (O-12).

##### 편집 저장 — `save-edits`

```json
{
  "baseVersionStatus": "ACTIVE",
  "changeSummary": "12마디 셈여림 변경",
  "measures": [{ "measureId": "<uuid>", "isExcluded": true }],
  "musicElements": {
    "create": [
      {
        "measureId": "<uuid>",
        "beatOffset": 0,
        "duration": 0,
        "valuePayload": {},
        "sourcePosition": {}
      }
    ],
    "update": [
      {
        "elementId": "<uuid>",
        "valuePayload": {},
        "beatOffset": 1.5,
        "duration": 0.5
      }
    ],
    "delete": ["<elementId>"]
  },
  "annotations": {
    "create": [
      {
        "measureId": "<uuid>",
        "sourcePosition": {},
        "annotationType": "MEMO",
        "contentPayload": {}
      }
    ],
    "delete": ["<annotationId>"]
  }
}
```

- **보내는 값.** 앱은 편집 화면을 열 때 본 버전을 경로에, 그 상태를 `baseVersionStatus`(`DRAFT`·`ACTIVE`)에 넣는다. 최상위 필수 값은 `baseVersionStatus`뿐이고, 나머지는 없거나 `null`이면 빈 것이다. 되돌린 편집은 보내지 않는다.
- **항목의 필수 값.** `measures[]`는 두 값 모두, `musicElements.create[]`는 다섯 값 모두, `musicElements.update[]`는 `elementId`와 나머지 셋 가운데 하나 이상, `annotations.create[]`는 `sourcePosition`·`annotationType`·`contentPayload`다. `annotations.create[].measureId`가 없으면 마디에 붙지 않은 필기다.
- **적용 규칙.** ID는 모두 경로 버전의 것이다. 추가하는 요소는 항상 `SYMBOL`·`USER_ADDED`이고(E-6), 정정은 `correct(payload)`를 따르며, 추가하는 필기는 항상 `SHARED`이고 작성자는 요청자다. 공유 필기는 작성자가 아니어도 지울 수 있다(E-24).
- **경로 버전이 `ACTIVE`면** 새 버전을 만든다. 원본 파일 행·마디·요소(E-13)와 지우지 않은 `SHARED` 필기(E-24)를 옮기고, 편집을 적용하고, 배포한다. 새 버전의 `baseVersionId`는 경로 버전, `createdBy`와 `publishedBy`는 요청자다. 편집이 하나도 없으면 새 버전을 만들지 않고 그 버전을 돌려준다(`changeSummary`는 무시한다).
- **경로 버전이 `DRAFT`면**(업로드하고 아직 저장하지 않은 첫 버전) 그 버전에 편집을 적용하고 배포한다. 작성자가 아닌 관리자도 저장할 수 있다. `changeSummary`는 보냈을 때만 바꾼다.
- **배포에 따르는 일.** 이전 활성 버전은 `SUPERSEDED`가 되고 진행 중이던 `RECOGNITION` 작업은 끝난다(`version_superseded`). `ACCOMPANIMENT` 작업을 자동 요청하고(E-7) 구성원의 개인 필기를 새 버전으로 옮긴다(E-16). 준비 상태가 `READ_ONLY`·`NEEDS_REVIEW`여도 저장할 수 있다.
- **응답.** `200`과 활성이 된 `ScoreVersion`. 새 버전의 `measureId`·`elementId`·`annotationId`는 이전 버전과 다르므로 앱은 응답의 `versionId`로 마디·요소·필기를 다시 불러온다.

오류는 다음 순서로 검사한다. 필수 값 누락 같은 형식 오류 `400`은 이보다 먼저다.

1. `404` 버전을 볼 수 없다. `403` 볼 수 있지만 관리자가 아니다.
2. `409 STALE_BASE_VERSION` 경로 버전의 지금 상태가 `baseVersionStatus`와 다르다. 다른 사람이 먼저 저장했거나 같은 요청을 다시 보낸 경우다. 그 악보에 활성 버전이 있으면 그 버전의 `publishedBy`(비어 있으면 뺀다)와 배포 시각 `publishedAt`을 문제 본문에 함께 준다.
3. `409 VERSION_NOT_READY` 인식 중이다(`readiness: RECOGNIZING`).
4. `400 INVALID_REFERENCE` ID가 경로 버전의 것이 아니다, 같은 ID가 두 번 나온다(`update`와 `delete`에 나뉜 경우 포함), 지울 필기가 `SHARED`가 아니다.
5. `409 NOT_SYMBOL` 지울 요소가 `SYMBOL`이 아니다.

#### 5.9 ScoreFile — `/score-files`

| 필드                   | 타입     | 필수 | 변경 경로 | ERD          | 비고                                      |
| ---------------------- | -------- | ---- | --------- | ------------ | ----------------------------------------- |
| `fileId`               | uuid     | ✓    | 서버      | `file_id`    |                                           |
| `versionId`            | uuid     | ✓    | 경로      | `version_id` |                                           |
| `fileUri`              | string   | ✓    | 서버      | `file_uri`   | 등록 때 서버가 복사한 불변 최종 키 (E-13) |
| `fileType`             | enum     | ✓    | 생성만    | `file_type`  |                                           |
| `fileOrder`            | integer  | ✓    | 생성만    | `file_order` | 원본 페이지 순서                          |
| `downloadUrl`          | string   | ✓    | 서버      | (없음)       | presigned GET URL                         |
| `downloadUrlExpiresAt` | datetime | ✓    | 서버      | (없음)       |                                           |

| 연산                   | Method | Path                                                  | 권한                | 페이지 | 비고                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------- | ------ | ----------------------------------------------------- | ------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 목록                   | GET    | `/score-versions/{versionId}/score-files`             | `VERSION_VIEWER(v)` |        |                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 업로드 URL 발급 (동작) | POST   | `/score-versions/{versionId}/score-files/upload-urls` | `AUTHOR(v)`         |        | 본문 파일 배열 `[{ fileType, contentType, byteSize, fileOrder }]`. 응답 파일마다 `{ uploadUrl, objectKey, expiresAt }` — `objectKey`는 `uploads/{versionId}/{요청자}/…`. 제한(운영 설정값, 초기값): 버전당 이미지 1장, JPEG 또는 PNG, 15MB 이하. 넘으면 `400 UPLOAD_LIMIT_EXCEEDED`. PDF(1개, ≤ 50MB, ≤ 30쪽)와 HEIC, 여러 장 등록은 다음 단계에서 연다(백엔드 이슈 #42)                                                                                                 |
| 생성                   | POST   | `/score-versions/{versionId}/score-files`             | `AUTHOR(v)`         |        | 업로드 완료 후 **파일 배열을 한 번에** 등록 — 본문 `[{ objectKey, fileType, fileOrder }]`. 서버는 각 `objectKey`가 이 버전·요청자 접두사인지(`400 UNKNOWN_UPLOAD`), 객체가 있고 형식·크기가 발급 때와 맞는지(`400 UPLOAD_MISMATCH`) 검사하고 불변 최종 키로 복사한 뒤 업로드 키를 지운다. 파일 행·인식 작업 1회·outbox를 한 트랜잭션에 기록하고 버전당 한 요청만 성공 — 이미 등록됐으면 `409 FILES_ALREADY_REGISTERED` (검토 A5·A6). 파생 버전이면 `409 DERIVED_VERSION` |
| 조회                   | GET    | `/score-files/{fileId}`                               | `VERSION_VIEWER(v)` |        |                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

> 2단계 결과: 등록 후 수정·삭제는 없다 — 인식 결과의 `sourcePosition`과 어긋나고 재인식이 금지된다 (F4·F5). S3 원본은 보관 규칙에 따라 시스템이 지운다. 다중 파일과 인식 시점은 O-7.

### 5.D 작업

#### 5.10 ProcessingJob — `/processing-jobs`

| 필드                   | 타입      | 필수 | 변경 경로 | ERD              | 비고                                     |
| ---------------------- | --------- | ---- | --------- | ---------------- | ---------------------------------------- |
| `jobId`                | uuid      | ✓    | 서버      | `job_id`         |                                          |
| `jobType`              | enum      | ✓    | 생성만    | `job_type`       |                                          |
| `versionId`            | uuid      | ✓    | 경로      | `version_id`     |                                          |
| `status`               | enum      | ✓    | 서버      | `status`         | 워커 결과 메시지로 전이                  |
| `attempt`              | integer   | ✓    | 서버      | `attempt`        | 최대 3                                   |
| `requestedBy`          | uuid?     |      | 서버      | `requested_by`   | 요청자. 업로드 자동 인식이면 null        |
| `requestedAt`          | datetime  | ✓    | 서버      | `requested_at`   |                                          |
| `startedAt`            | datetime? |      | 서버      | `started_at`     |                                          |
| `finishedAt`           | datetime? |      | 서버      | `finished_at`    |                                          |
| `resultRef`            | string?   |      | 서버      | `result_ref`     | S3 산출물 키                             |
| `errorCode`            | string?   |      | 서버      | `error_code`     |                                          |
| `workerVersion`        | string    | ✓    | 서버      | `worker_version` |                                          |
| `downloadUrl`          | string?   |      | 서버      | (없음)           | `PDF_EXPORT`이고 `resultRef`가 있을 때만 |
| `downloadUrlExpiresAt` | datetime? |      | 서버      | (없음)           |                                          |

| 연산 | Method | Path                                          | 권한                        | 페이지 | 비고                                                                                                                                                                                                                                                                             |
| ---- | ------ | --------------------------------------------- | --------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 목록 | GET    | `/score-versions/{versionId}/processing-jobs` | `VERSION_VIEWER(v)`         | ✓      |                                                                                                                                                                                                                                                                                  |
| 생성 | POST   | `/score-versions/{versionId}/processing-jobs` | `VERSION_VIEWER(v)`         |        | `jobType`은 `PDF_EXPORT`만. 같은 버전에 `QUEUED`·`RUNNING` job이나 `resultRef`가 있는 `SUCCEEDED` job이 있으면 새로 만들지 않고 그 job을 돌려준다(`200`). `resultRef`가 비었으면(산출물 14일 삭제) 새 job(`201`) (J2, E-19). 권한 = 열람자 전원 + 이력 경로 본인 (PDF 출력 규칙) |
| 조회 | GET    | `/processing-jobs/{jobId}`                    | `VERSION_VIEWER(대상 버전)` |        | 상태 폴링 대상 (아키텍처: 클라이언트 → 앱 폴링)                                                                                                                                                                                                                                  |

> 2단계 결과: `RECOGNITION`은 파일 등록 시, `ACCOMPANIMENT`는 배포 시 서버가 자동 요청한다. 상태는 워커 결과 메시지로만 바뀌고(J4) job 행은 대상 버전과 함께 보관·삭제한다(J5).

### 5.B′ 마디·요소·필기·반주

#### 5.11 Measure — `/measures`

| 필드             | 타입    | 필수 | 변경 경로  | ERD               | 비고                                                |
| ---------------- | ------- | ---- | ---------- | ----------------- | --------------------------------------------------- |
| `measureId`      | uuid    | ✓    | 서버       | `measure_id`      |                                                     |
| `versionId`      | uuid    | ✓    | 경로       | `version_id`      |                                                     |
| `scorePartId`    | uuid    | ✓    | 서버(인식) | `score_part_id`   |                                                     |
| `stableKey`      | string  | ✓    | 서버(인식) | `stable_key`      | 버전 간 대응키                                      |
| `displayNumber`  | string  | ✓    | 서버(인식) | `display_number`  |                                                     |
| `playOrder`      | integer | ✓    | 서버(인식) | `play_order`      |                                                     |
| `isExcluded`     | boolean | ✓    | 편집 저장  | `is_excluded`     |                                                     |
| `sourcePosition` | object? | ✓    | 서버(인식) | `source_position` | 원본 악보에서의 위치. 아래 "마디 위치" (v1.6, E-27) |

##### 마디 위치 — `sourcePosition`

```json
{
  "fileOrder": 0,
  "page": 0,
  "bbox": { "x": 320, "y": 840, "width": 620, "height": 350 }
}
```

| 필드        | 타입    | 필수 | 내용                                                                                                    |
| ----------- | ------- | ---- | ------------------------------------------------------------------------------------------------------- |
| `fileOrder` | integer | ✓    | 마디가 있는 원본 파일. `ScoreFile.fileOrder`와 같은 값이다                                              |
| `page`      | integer | ✓    | 그 파일 안의 쪽 번호. 0부터 센다. 이미지 파일은 항상 0이다                                              |
| `bbox`      | object? | ✓    | 그 쪽에서 마디가 차지하는 사각형. `x`, `y`, `width`, `height`는 정수 픽셀이다. 위치를 모르면 `null`이다 |

- **값의 출처.** 인식 워커가 낸 값을 서버가 바꾸지 않고 저장한다(연동 명세 `ai-backend-spec.md` §5.5). 편집 저장으로 만든 새 버전의 마디는 원래 버전의 같은 마디(`stableKey`)와 같은 값을 가진다. 한 악보의 모든 버전은 같은 원본 파일을 쓴다(E-13).
- **좌표 기준.** 원점은 쪽의 왼쪽 위다. 단위는 원본 이미지의 픽셀이며, 사진에 회전 정보(EXIF)가 있으면 그 방향으로 돌린 뒤의 픽셀이다. 앱은 `bbox`를 자기가 띄운 원본 이미지의 너비와 높이로 나눠 비율로 쓴다.
- **영역의 범위.** 가로는 마디의 왼쪽 세로줄부터 오른쪽 세로줄까지, 세로는 그 파트의 오선이다. 피아노처럼 오선이 여럿인 파트는 맨 위 오선부터 맨 아래 오선까지다. 오선 밖으로 나간 음표와 기호는 들어가지 않을 수 있다.
- **값이 없는 경우.** `sourcePosition` 자체가 `null`이면 이 개정 전에 인식해 위치를 저장하지 않은 마디다. `bbox`만 `null`이면 어느 파일 몇 쪽인지는 알지만 영역을 찾지 못한 마디다. 앱은 두 경우 모두 그 마디를 원본 위에 표시하지 않는다.
- **PDF.** PDF 원본은 아직 받지 않는다(백엔드 이슈 #42). PDF 쪽의 픽셀 기준 크기를 앱에 어떻게 알릴지는 PDF를 지원할 때 정한다.

| 연산 | Method | Path                                   | 권한                | 페이지 | 비고                    |
| ---- | ------ | -------------------------------------- | ------------------- | ------ | ----------------------- |
| 목록 | GET    | `/score-versions/{versionId}/measures` | `VERSION_VIEWER(v)` |        | 쿼리 `scorePartId` 필터 |
| 조회 | GET    | `/measures/{measureId}`                | `VERSION_VIEWER(v)` |        |                         |

> 결과: 마디는 인식 결과가 만들고 사람이 추가·삭제하지 않는다 (ME2·ME5, EDIT-004). 연습에서 빼고 다시 넣는 일은 편집 저장의 `measures`로 한다 (§5.8, E-23).

#### 5.12 MusicElement — `/music-elements`

| 필드                | 타입   | 필수 | 변경 경로 | ERD                  | 비고                                                                                                                                  |
| ------------------- | ------ | ---- | --------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `elementId`         | uuid   | ✓    | 서버      | `element_id`         |                                                                                                                                       |
| `measureId`         | uuid   | ✓    | 생성만    | `measure_id`         |                                                                                                                                       |
| `stableKey`         | string | ✓    | 서버      | `stable_key`         | 인식 요소는 인식기가, 사용자가 추가한 기호는 서버가 `usr-{UUIDv7}`로 생성 (E-6)                                                       |
| `elementType`       | enum   | ✓    | 생성만    | `element_type`       |                                                                                                                                       |
| `beatOffset`        | number | ✓    | 편집 저장 | `beat_offset`        |                                                                                                                                       |
| `duration`          | number | ✓    | 편집 저장 | `duration`           |                                                                                                                                       |
| `valuePayload`      | object | ✓    | 편집 저장 | `value_payload`      | 정정 대상                                                                                                                             |
| `sourcePosition`    | object | ✓    | 생성만    | `source_position`    | 원본 페이지·좌표. 인식한 요소의 값은 마디 위치(§5.11)와 같은 형식이다 (v1.6)                                                          |
| `recognitionStatus` | enum   | ✓    | 서버      | `recognition_status` | §2 값. 정정하면 `CORRECTED`, 사용자가 추가한 기호는 `USER_ADDED`, `UNCERTAIN`은 인식 워커만. `uncertainElementCount` = `UNCERTAIN` 수 |

| 연산 | Method | Path                                         | 권한                | 페이지 | 비고                                                |
| ---- | ------ | -------------------------------------------- | ------------------- | ------ | --------------------------------------------------- |
| 목록 | GET    | `/score-versions/{versionId}/music-elements` | `VERSION_VIEWER(v)` |        | 버전의 모든 요소를 한 번에. 쿼리 `scorePartId` 필터 |
| 조회 | GET    | `/music-elements/{elementId}`                | `VERSION_VIEWER(v)` |        |                                                     |

> 결과: 음표·쉼 같은 구조 요소는 추가·삭제하지 않는다 (EDIT-004). 기호는 평가 기준이 되는 `MusicElement`로 둔다 (EDIT-002·003). 마디별 목록(E1)은 버전 전체 목록으로 바꿨다 — 연습 화면은 마디·요소 두 번의 요청으로 준비된다. 기호 추가·삭제와 요소 정정은 편집 저장의 `musicElements`로 한다 (§5.8, E-23).

#### 5.13 Annotation — `/annotations`

| 필드             | 타입    | 필수 | 변경 경로                | ERD               | 비고                                                                                                                                                                  |
| ---------------- | ------- | ---- | ------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `annotationId`   | uuid    | ✓    | 서버                     | `annotation_id`   |                                                                                                                                                                       |
| `versionId`      | uuid    | ✓    | 경로                     | `version_id`      |                                                                                                                                                                       |
| `authorId`       | uuid?   |      | 서버                     | `author_id`       | 요청자                                                                                                                                                                |
| `measureId`      | uuid?   |      | 입력                     | `measure_id`      | 같은 버전의 마디만 (§1.5)                                                                                                                                             |
| `sourcePosition` | object  | ✓    | 입력                     | `source_position` |                                                                                                                                                                       |
| `annotationType` | enum    | ✓    | 생성만                   | `annotation_type` |                                                                                                                                                                       |
| `contentPayload` | object  | ✓    | 입력                     | `content_payload` |                                                                                                                                                                       |
| `visibility`     | enum    | ✓    | 생성만                   | (개정 18 E-15)    | `PRIVATE` 본인만 · `SHARED` 버전을 보는 모두                                                                                                                          |
| `detached`       | boolean | ✓    | 서버 / 입력(`false`로만) | (개정 18 E-16)    | 배포 이월 때 대응 마디가 없던 필기면 `true`. 앱은 흐리게 표시하고 "이 마디는 새 버전에서 바뀌었어요" 안내 + \[유지\]·\[삭제\]. \[유지\] = `PATCH { detached: false }` |

| 연산 | Method | Path                                      | 권한                                                                         | 페이지 | 비고                                                                                                                                                                                              |
| ---- | ------ | ----------------------------------------- | ---------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 목록 | GET    | `/score-versions/{versionId}/annotations` | `VERSION_VIEWER(v)`                                                          |        | 응답은 `SHARED` 전부 + 요청자 본인의 `PRIVATE`만                                                                                                                                                  |
| 생성 | POST   | `/score-versions/{versionId}/annotations` | `VERSION_VIEWER(v)`                                                          |        | `annotate(…)` — `PRIVATE`만(`SHARED`는 `400`), 활성 버전에만(`409 NOT_ACTIVE`). 공유 필기는 편집 저장의 `annotations`로 만든다 (E-23)                                                             |
| 조회 | GET    | `/annotations/{annotationId}`             | `SHARED`: `VERSION_VIEWER(v)` · `PRIVATE`: `AUTHOR(a)` ∧ `VERSION_VIEWER(v)` |        | 검토 A10                                                                                                                                                                                          |
| 수정 | PATCH  | `/annotations/{annotationId}`             | `AUTHOR(a)`                                                                  |        | 본문 `measureId`·`sourcePosition`·`contentPayload`·`detached`(`false`만 허용) (N4). `PRIVATE`만, 활성 버전일 때만(`409 NOT_ACTIVE`) (검토 A10, E-20). `SHARED`는 볼 수 있는 사람에게 `403` (E-23) |
| 삭제 | DELETE | `/annotations/{annotationId}`             | `AUTHOR(a)`                                                                  |        | 행 삭제 (N5). `PRIVATE`만, 활성 버전일 때만(`409 NOT_ACTIVE`). `SHARED`는 볼 수 있는 사람에게 `403` (E-23)                                                                                        |

> 결과: 모두 유지 (EDIT-001). 공개 범위는 `visibility`로 구분한다 — `SHARED`는 관리자가 편집 저장으로 만들고 지우며 버전을 보는 모두가 보고, `PRIVATE`는 누구나 활성 버전에 쓰고 본인만 본다 (EDIT-007, E-15). 편집을 저장해 새 버전이 되면 지우지 않은 `SHARED` 필기를 그대로 옮기고 (E-24), `PRIVATE` 필기를 모두 새 활성 버전의 같은 자리로 복사하고 마디가 바뀐 곳의 필기는 `detached: true`로 표시해 사용자가 [유지]·[삭제]를 고르게 한다 (E-16). 설계 전제: 단원은 대부분 버전마다 바로 필기를 따라오므로 옮길 필기는 직전 버전에만 있다.

#### 5.14 AccompanimentPart — `/accompaniment-parts`

| 필드                   | 타입      | 필수 | 변경 경로                 | ERD                   | 비고                                                                       |
| ---------------------- | --------- | ---- | ------------------------- | --------------------- | -------------------------------------------------------------------------- |
| `accompanimentId`      | uuid      | ✓    | 서버                      | `accompaniment_id`    |                                                                            |
| `versionId`            | uuid      | ✓    | 경로                      | `version_id`          |                                                                            |
| `scorePartId`          | uuid      | ✓    | 서버                      | `score_part_id`       |                                                                            |
| `playbackDataRef`      | string?   |      | 연산:`attachPlayback()` ⚠ | `playback_data_ref`   | S3 산출물 키. `availabilityStatus = AVAILABLE`일 때만 값이 있다 (검토 A13) |
| `availabilityStatus`   | enum      | ✓    | 서버                      | `availability_status` | §2 값                                                                      |
| `downloadUrl`          | string?   |      | 서버                      | (없음)                | 재생 데이터가 있을 때만                                                    |
| `downloadUrlExpiresAt` | datetime? |      | 서버                      | (없음)                |                                                                            |

| 연산 | Method | Path                                              | 권한                | 페이지 | 비고                        |
| ---- | ------ | ------------------------------------------------- | ------------------- | ------ | --------------------------- |
| 목록 | GET    | `/score-versions/{versionId}/accompaniment-parts` | `VERSION_VIEWER(v)` |        | ACC-005 재생 가능 파트 구분 |
| 조회 | GET    | `/accompaniment-parts/{accompanimentId}`          | `VERSION_VIEWER(v)` |        |                             |

> 2단계 결과: 읽기만 남겼다. 반주는 배포 시 자동 요청되는 `ACCOMPANIMENT` 작업 결과가 만든다 (AP2·AP4·AP5). DEC-03에서 사람이 반주를 올리는 방식이 채택되면 생성을 다시 연다.

### 5.C 연습·분석·결과

#### 5.15 PracticeSession — `/practice-sessions`

| 필드                    | 타입      | 필수 | 변경 경로      | ERD                      | 비고                                                                                                                                                    |
| ----------------------- | --------- | ---- | -------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sessionId`             | uuid      | ✓    | 생성만         | `session_id`             | 앱이 UUIDv7로 만든다 — 멱등 키                                                                                                                          |
| `userId`                | uuid      | ✓    | 경로           | `user_id`                |                                                                                                                                                         |
| `versionId`             | uuid      | ✓    | 생성만         | `version_id`             | 시작 시 고정                                                                                                                                            |
| `scorePartId`           | uuid      | ✓    | 생성만         | `score_part_id`          | 본인 평가 파트 — 그 버전 악보의 파트만 (§1.5)                                                                                                           |
| `rangeSnapshot`         | object    | ✓    | 생성만         | `range_snapshot`         | 앱이 정하는 연습 범위. 서버는 내용을 검사하지 않고 받은 그대로 저장하고 돌려준다. 시작·끝 마디의 `measureId`를 `startMeasureId`·`endMeasureId`에 넣는다 |
| `rangeDisplayNumbers`   | object?   |      | 서버           | (조회 모델)              | 연습 범위의 시작·끝 마디 표시 번호. 아래 "결과 요약과 범위 표시 번호"                                                                                   |
| `bpm`                   | number    | ✓    | 생성만         | `bpm`                    |                                                                                                                                                         |
| `judgmentSnapshot`      | object    | ✓    | 생성만         | `judgment_snapshot`      | 내용은 DEC-12                                                                                                                                           |
| `accompanimentSnapshot` | object    | ✓    | 생성만         | `accompaniment_snapshot` |                                                                                                                                                         |
| `startedAt`             | datetime  | ✓    | 생성만         | `started_at`             | 앱 시각, offset 포함 (E-11)                                                                                                                             |
| `endedAt`               | datetime? |      | 연산:`end()` ⚠ | `ended_at`               | `ENDED`면 앱이 보낸 시각, `ABORTED`면 마지막 회차 종료 시각 (연습 결과 규칙)                                                                            |
| `sessionStatus`         | enum      | ✓    | 연산:`end()` ⚠ | `session_status`         | 생성 시 `IN_PROGRESS`                                                                                                                                   |
| `creditedSeconds`       | integer   | ✓    | 서버           | `credited_seconds`       | `creditSeconds(policy)` 계산값                                                                                                                          |
| `resultSummary`         | object?   |      | 서버           | (조회 모델)              | 리포트에서 읽은 결과 요약. 아래 "결과 요약과 범위 표시 번호"                                                                                            |

| 연산               | Method | Path                                      | 권한                         | 페이지 | 비고                                                                                                                                                                                                                                                                                                                                          |
| ------------------ | ------ | ----------------------------------------- | ---------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 목록               | GET    | `/users/{userId}/practice-sessions`       | `SELF`                       | ✓      | 연습 이력. 항목마다 `resultSummary`와 `rangeDisplayNumbers`가 있어 리포트나 마디를 따로 조회하지 않아도 된다                                                                                                                                                                                                                                  |
| 연습시간 통계      | GET    | `/users/{userId}/practice-stats`          | `SELF`                       |        | 쿼리 `from`·`to`(날짜). 응답 `{ totalSeconds, daily: [{ date, seconds }] }` — 날짜는 `User.timezone` 기준, 자정을 넘긴 세션은 시작한 날에 귀속 (HIST-004). 기간은 최대 365일(양끝 포함), `to`는 오늘 이하(`User.timezone`), `from <= to`. 어기면 `400`. `from`은 가입일보다 앞이어도 되고, 인정 시간이 없는 날은 `daily`에 넣지 않는다 (v1.4) |
| 전체 기간 연습시간 | GET    | `/users/{userId}/practice-stats/lifetime` | `SELF`                       |        | 응답 `{ totalSeconds }` — 계정의 모든 세션 인정 시간 합. 1년을 넘는 합계는 이 연산으로 조회한다 (HIST-004, v1.1)                                                                                                                                                                                                                              |
| 생성               | POST   | `/users/{userId}/practice-sessions`       | `SELF` ∧ `VIEWER(소유 그룹)` |        | `begin(…)` (SEQ-02 2\~4). 먼저 멱등 판정 — 같은 `sessionId`가 있으면 본문이 같을 때 `200` + 기존 세션, 다르면 `409 SESSION_ID_CONFLICT` (§1.5). 새 세션이면 활성 버전만(`409 VERSION_NOT_ACTIVE`), 연습 준비가 안 된 버전이면 `409 VERSION_NOT_READY`                                                                                         |
| 조회               | GET    | `/practice-sessions/{sessionId}`          | `SELF`                       |        |                                                                                                                                                                                                                                                                                                                                               |
| 삭제               | DELETE | `/practice-sessions/{sessionId}`          | `SELF`                       |        | 본인 기록 하드 삭제 — 회차·피드백·리포트 함께, 총·일일 연습시간에서 빠짐 (P5, E-9)                                                                                                                                                                                                                                                            |
| 종료 (동작)        | POST   | `/practice-sessions/{sessionId}/end`      | `SELF`                       |        | `end` — 본문 `status`(`ENDED`·`ABORTED`)·`endedAt`(`ENDED`일 때 필수). 응답 `{ session, report }` — 회차가 0개면 `report: null`. 이미 닫힌 세션에 다시 부르면 처음 결과를 그대로 돌려준다 — 저장 재시도는 같은 요청 재전송 (HIST-006)                                                                                                         |

> 결과: 시작 설정은 스냅샷이라 불변 (§7.2-4). 종료는 동작 `end`로 대체 (P4). 앱이 꺼져 `end`가 오지 않으면 앱이 다음 실행 때 `end(ABORTED)`를 보내거나 서버가 세션 시작 후 일정 시간(운영 설정값, 초기 12시간)이 지나도 진행 중인 세션을 `ABORTED`로 닫는다 (E-12). 개인 결과는 본인만 조회.

##### 결과 요약과 범위 표시 번호 (v1.3)

`PracticeSession`을 돌려주는 네 연산(목록, 조회, 생성, 종료의 `session`)이 모두 두 필드를 준다. 값이 `null`이어도 키는 있다.

```json
{
  "rangeDisplayNumbers": { "start": "12", "end": "20" },
  "resultSummary": {
    "accuracy": 0.2,
    "judgmentCounts": {
      "WITHIN": 1,
      "OUT_OF_RANGE": 2,
      "MISSED": 2,
      "DEFERRED": 1,
      "UNSUPPORTED": 0,
      "NOT_EVALUATED": 0
    },
    "problemMeasureCount": 3,
    "problemRangeCount": 2
  }
}
```

- **`rangeDisplayNumbers`:** `rangeSnapshot.startMeasureId`·`endMeasureId`가 가리키는 마디의 `displayNumber`(문자열). 두 마디가 모두 그 세션의 버전·파트에 속할 때만 값이 있고, 하나라도 아니면 전체가 `null`이다. 두 키가 없거나 틀려도 세션은 만들어진다.
- **`resultSummary`:** 같은 세션의 리포트와 값이 같다. 리포트가 없는 세션(진행 중, 회차 0개로 종료)과 v1.3 전에 만든 리포트의 세션은 전체가 `null`이다.
- **`accuracy`:** `WITHIN / (WITHIN + OUT_OF_RANGE + MISSED)`. 반올림하지 않은 0 이상 1 이하의 수이고, 판정한 항목이 없으면 `null`이다. 판정 보류·미지원·평가 대상 아님은 계산에 넣지 않으므로 앱은 `judgmentCounts`로 함께 보여 준다 (REPORT-003).
- **`judgmentCounts`:** 판정 상태별 피드백 개수. 지표를 구분하지 않고 더하며 여섯 값이 항상 모두 있다.
- **`problemMeasureCount`:** 세션 파트의 마디 가운데 `OUT_OF_RANGE` 또는 `MISSED` 피드백이 하나라도 있는 마디의 수. 마디마다 한 번만 센다.
- **`problemRangeCount`:** 리포트 `problemRanges.ranges`의 개수.

#### 5.16 PracticeRun — `/practice-runs`

| 필드            | 타입     | 필수 | 변경 경로 | ERD              | 비고                                                 |
| --------------- | -------- | ---- | --------- | ---------------- | ---------------------------------------------------- |
| `runId`         | uuid     | ✓    | 서버      | `run_id`         |                                                      |
| `sessionId`     | uuid     | ✓    | 경로      | `session_id`     |                                                      |
| `runNumber`     | integer  | ✓    | 생성만    | `run_number`     |                                                      |
| `rangeSnapshot` | object   | ✓    | 생성만    | `range_snapshot` | 실제 수행 구간                                       |
| `startedAt`     | datetime | ✓    | 생성만    | `started_at`     | 앱 시각, offset 포함                                 |
| `endedAt`       | datetime | ✓    | 생성만    | `ended_at`       | 앱 시각. 회차가 끝난 뒤 저장하므로 생성 시 함께 보냄 |

| 연산 | Method | Path                                           | 권한   | 페이지 | 비고                                                                                                                                                                                                                                                                                                      |
| ---- | ------ | ---------------------------------------------- | ------ | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 목록 | GET    | `/practice-sessions/{sessionId}/practice-runs` | `SELF` |        |                                                                                                                                                                                                                                                                                                           |
| 생성 | POST   | `/practice-sessions/{sessionId}/practice-runs` | `SELF` |        | 회차가 끝날 때마다 호출. 본문에 그 회차의 `comprehensiveFeedbacks` 배열 포함 (R2). 먼저 멱등 판정 — 같은 `runNumber`가 있으면 본문이 같을 때 `200` + 기존 회차, 다르면 `409 RUN_CONFLICT` (§1.5). 새 회차인데 세션이 닫혔으면 `409 SESSION_CLOSED`. 시각 검사 `400 TIMESTAMP_ORDER`·`TIMESTAMP_IN_FUTURE` |
| 조회 | GET    | `/practice-runs/{runId}`                       | `SELF` |        |                                                                                                                                                                                                                                                                                                           |

> 결과: 회차는 끝날 때마다 피드백과 함께 저장한다. 저장 후 불변 (R4·R5, HIST-003). 앱은 저장 전에 분석기의 남은 처리를 기다리고(최대 대기 시간은 앱 설정값) 그때까지 결과가 없는 요소는 `DEFERRED`로 보낸다 — 늦은 결과를 덧붙이는 경로는 없다 (E-21, LIVE-006).

#### 5.17 ComprehensiveFeedback — `/comprehensive-feedbacks`

| 필드                 | 타입   | 필수 | 변경 경로 | ERD                   | 비고                                                |
| -------------------- | ------ | ---- | --------- | --------------------- | --------------------------------------------------- |
| `feedbackId`         | uuid   | ✓    | 서버      | `feedback_id`         |                                                     |
| `runId`              | uuid   | ✓    | 경로      | `run_id`              |                                                     |
| `measureId`          | uuid   | ✓    | 생성만    | `measure_id`          | 세션 버전·세션 파트의 마디만 (§1.5)                 |
| `elementId`          | uuid?  |      | 생성만    | `element_id`          | 그 마디의 요소만 (§1.5)                             |
| `metricType`         | string | ✓    | 생성만    | `metric_type`         | UPPER\_SNAKE 문자열. 허용 목록은 분석기 버전별 문서 |
| `basisSnapshot`      | object | ✓    | 생성만    | `basis_snapshot`      |                                                     |
| `observationPayload` | object | ✓    | 생성만    | `observation_payload` |                                                     |
| `judgmentStatus`     | enum   | ✓    | 생성만    | `judgment_status`     | §2의 6값                                            |
| `confidence`         | number | ✓    | 생성만    | `confidence`          |                                                     |
| `analyzerVersion`    | string | ✓    | 생성만    | `analyzer_version`    | 앱 알고리즘 버전                                    |

| 연산 | Method | Path                                             | 권한   | 페이지 | 비고 |
| ---- | ------ | ------------------------------------------------ | ------ | ------ | ---- |
| 목록 | GET    | `/practice-runs/{runId}/comprehensive-feedbacks` | `SELF` |        |      |
| 조회 | GET    | `/comprehensive-feedbacks/{feedbackId}`          | `SELF` |        |      |

> 2단계 결과: 읽기만 남겼다. 생성은 회차 저장 본문에 포함된다 (C2). 재분석이 없고 과거 결과는 당시 기준 그대로 (C4·C5, §7.2-5).

#### 5.18 PracticeReport — `/practice-sessions/{sessionId}/practice-report` (1:1 · 단수)

| 필드              | 타입   | 필수 | 변경 경로           | ERD                | 비고                                        |
| ----------------- | ------ | ---- | ------------------- | ------------------ | ------------------------------------------- |
| `reportId`        | uuid   | ✓    | 서버                | `report_id`        |                                             |
| `sessionId`       | uuid   | ✓    | 경로                | `session_id`       | UK — 세션당 최대 1건                        |
| `coveragePayload` | object | ✓    | 연산:`generate()` ⚠ | `coverage_payload` | 평가한 마디와 평가하지 않은 마디            |
| `summaryPayload`  | object | ✓    | 연산:`generate()` ⚠ | `summary_payload`  | 지표별 판정 개수, 평균 신뢰도, 문제 마디 수 |
| `problemRanges`   | object | ✓    | 연산:`generate()` ⚠ | `problem_ranges`   | 다시 연습할 구간                            |

| 연산 | Method | Path                                             | 권한   | 페이지 | 비고         |
| ---- | ------ | ------------------------------------------------ | ------ | ------ | ------------ |
| 조회 | GET    | `/practice-sessions/{sessionId}/practice-report` | `SELF` |        | 없으면 `404` |

> 결과: 조회만 남겼다 (PR1). 리포트는 `end`가 서버에서 생성한다 (SEQ-02 11) — 회차가 1개 이상이면 `ENDED`·`ABORTED` 모두 생성, 0개면 만들지 않는다. 저장 재시도는 `end` 재전송. 생성·저장 상태 필드는 없다 (E-14). 문제 구간을 다시 연습할 때는 앱이 활성 버전 마디와 `stableKey`로 대응시키고 대응 마디가 없으면 "현재 버전에서 이 구간이 바뀌었습니다"라고 안내한다 (REPORT-004).

##### 리포트 payload v1 형식

세 payload에 모두 `schemaVersion: 1`이 있다.

```json
{
  "coveragePayload": {
    "schemaVersion": 1,
    "evaluatedMeasureIds": ["<measureId>"],
    "unevaluatedMeasureIds": ["<measureId>"]
  },
  "summaryPayload": {
    "schemaVersion": 1,
    "byMetricType": { "PITCH": { "WITHIN": 1, "OUT_OF_RANGE": 2 } },
    "averageConfidence": 0.9,
    "problemMeasureCount": 3
  },
  "problemRanges": {
    "schemaVersion": 1,
    "ranges": [{ "fromMeasureId": "<measureId>", "toMeasureId": "<measureId>" }]
  }
}
```

- **`evaluatedMeasureIds`:** `WITHIN`·`OUT_OF_RANGE`·`MISSED` 피드백이 하나라도 있는 마디. 나머지 마디는 `unevaluatedMeasureIds`에 있다. 평가하지 않은 제외 마디는 어느 쪽에도 없다.
- **`byMetricType`:** 지표마다 판정 상태별 피드백 개수. 0개인 상태는 키가 없다.
- **`averageConfidence`:** 피드백 신뢰도의 평균. 피드백이 없으면 `null`.
- **`problemMeasureCount`:** §5.15와 같은 값. v1.3부터 만든 리포트에만 있다. 필드를 더한 것이라 `schemaVersion`은 1 그대로다.
- **`ranges`:** 문제 마디(`OUT_OF_RANGE`·`MISSED`)가 연주 순서로 이어진 구간. 평가하지 않은 제외 마디는 건너뛴다.

## 6. 열린 항목 (다음 단계에서 결정)

| #    | 항목                                                                                                    | 단계 | 근거                                                    |
| ---- | ------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------- |
| O-1  | ~~값 목록이 없는 enum 5개~~ → **해결: 상태 2개 확정, 리포트 상태 2개 삭제, `metricType`은 문자열**      | —    | ERD에 값 없음                                           |
| O-2  | ~~회차·피드백 전송 시점~~ → **해결: 회차마다 피드백과 함께 저장**                                       | —    | SEQ-01·02 "확정 전 결정할 사항"                         |
| O-3  | ~~세션 ID 생성 주체~~ → **해결: 앱이 UUIDv7 생성, 같은 ID 재요청은 기존 세션 반환**                     | —    | HIST-006                                                |
| O-4  | ~~회차 시각 기준~~ → **해결: 연습 시각은 모두 앱 시계, offset 포함, 서버가 UTC 저장**                   | —    | 개정 17                                                 |
| O-5  | ~~버전 전체 요소 조회~~ → **해결: `GET /score-versions/{versionId}/music-elements`**                    | —    | SEQ-01 4\~6                                             |
| O-6  | ~~`end` 사유·중단 리포트~~ → **해결: 사유 없이 `ENDED`·`ABORTED`만, 회차 1개 이상이면 리포트 생성**     | —    | 클래스 04 결정 사항                                     |
| O-7  | ~~다중 파일과 인식 시점~~ → **해결: 파일 배열을 한 번에 등록, 등록 후 인식 1회**                        | —    | 작업 상태 규칙                                          |
| O-8  | ~~필기 공개 범위~~ → **해결: `visibility` 필드 (E-15), 배포 시 개인 필기 이월 (E-16)**                  | —    | EDIT-007                                                |
| O-9  | ~~꺼진 앱의 세션 정리~~ → **해결: 앱 보고 + 서버 정리 둘 다 (E-12)**                                    | —    | 연습 결과 규칙                                          |
| O-10 | ~~업로드 제한 값~~ → **해결: 운영 설정값 + 초기값. HEIC 디코딩은 AI 워커와 확인 필요**                  | —    | SCORE-001                                               |
| O-11 | ~~파생 버전의 원본 파일~~ → **해결: `derive`가 `ScoreFile` 행 복사, 파생 버전에는 등록 불가 (E-13)**    | —    | ERD                                                     |
| O-12 | ~~편집 초안과 배포를 나누는 방식~~ → **해결: 서버에 편집 초안을 두지 않고, 저장 한 번으로 배포 (E-23)** | —    | 음악 전공 사용자 피드백과 팀 결정(2026-12-23), EDIT-008 |

O-12는 EDIT-008의 수용 기준 "미완성 수정이 구성원의 기준으로 즉시 적용되지 않는다"를 저장 전까지 앱이 편집을 들고 있는 것으로 지킨다.

## 7. 3단계 연산 처리표

클래스 연산 52개 중 1·2단계 CRUD에 대응하지 않은 연산의 처리. "엔드포인트 없음" 행은 제안이며 동의하지 않으면 행을 지적한다.

| 연산                                                                                                                | 처리            | 엔드포인트 · 이유                                                                 |
| ------------------------------------------------------------------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------- |
| `User.withdraw()`                                                                                                   | 추가            | `POST /users/{userId}/withdraw`                                                   |
| `Membership.leave()`                                                                                                | 추가            | `POST /memberships/{membershipId}/leave`                                          |
| `removeMember(membership)` (E-5)                                                                                    | 추가            | `POST /memberships/{membershipId}/remove`                                         |
| `PartGroup.moveMember(membership, target)`                                                                          | 추가            | `POST /memberships/{membershipId}/move`                                           |
| `PartGroup.assignLeader(membership)`                                                                                | 추가            | `POST /part-groups/{groupId}/assign-leader`                                       |
| `PartGroup.deleteGroup()`                                                                                           | 추가            | `POST /part-groups/{groupId}/delete-group`                                        |
| `Score.activeVersion()`                                                                                             | 추가            | `GET /scores/{scoreId}/active-version`                                            |
| `ScoreVersion.derive(by)` · `publish(by)`                                                                           | 추가 (v1.3)     | `POST /score-versions/{versionId}/save-edits` 안에서 실행 (E-23)                  |
| `ScoreVersion.discard(by)`                                                                                          | 추가            | `POST /score-versions/{versionId}/discard`                                        |
| `Measure.exclude()` · `include()`                                                                                   | 추가 (v1.3)     | `save-edits` 본문의 `measures` (E-23)                                             |
| `PracticeSession.end(status)`                                                                                       | 추가            | `POST /practice-sessions/{sessionId}/end`                                         |
| `PracticeReport.retrySave()`                                                                                        | 엔드포인트 없음 | 회차 저장·`end`를 멱등하게 만들고 앱이 같은 요청을 다시 보낸다                    |
| `Measure.counterpartIn(version)`                                                                                    | 엔드포인트 없음 | 앱이 활성 버전 마디와 `stableKey`로 대응시킨다 (REPORT-004)                       |
| `MusicElement.correct(payload)`                                                                                     | 반영됨 (v1.3)   | `save-edits` 본문의 `musicElements.update` (E-23)                                 |
| `PracticeRun.close()`                                                                                               | 반영됨          | 회차 저장 본문의 `endedAt` (R2)                                                   |
| `PracticeReport.problemRanges()`                                                                                    | 엔드포인트 없음 | 리포트 응답의 `problemRanges` 필드                                                |
| `AccompanimentPart.isPlayable()`                                                                                    | 엔드포인트 없음 | 응답의 `availabilityStatus`로 판단                                                |
| `PracticeSession.creditSeconds(policy)`                                                                             | 엔드포인트 없음 | 서버가 `end`·중단 처리 때 계산                                                    |
| `Membership.canManage(target)` · `PartGroup.subtree()`                                                              | 엔드포인트 없음 | 서버 내부 권한 판정(4단계)·공지 전달 범위. 조직도는 하위 그룹 목록(G2)으로 그린다 |
| `ScoreVersion.playbackOrder(part)` · `Measure.elementsBetween(…)`                                                   | 엔드포인트 없음 | 앱이 버전 전체 마디·요소로 계산한다 (SEQ-01 4\~6)                                 |
| `ComprehensiveFeedback.isJudged()` · `defer(reason)`                                                                | 엔드포인트 없음 | 앱 안의 분석기가 판정을 기록한다 (개정 13). 서버는 받은 값만 저장                 |
| `MusicElement.markUncertain()` · `AccompanimentPart.attachPlayback(ref)`                                            | 엔드포인트 없음 | 워커 결과 핸들러 전용                                                             |
| `ProcessingJob.applyResult`·`fail`·`retry` · `JobService.onResult`·`onFailure` · `JobResultHandler.handles`·`apply` | 엔드포인트 없음 | SQS 결과 메시지 경로. 앱 API가 아니다 (아키텍처)                                  |

**클래스 연산 밖의 3단계 추가분:** 로그인·토큰 갱신·로그아웃(§5.0), 비밀번호 변경, 업로드 URL 발급, 준비 상태(`readiness` 필드), 연습시간 통계, 전체 기간 연습시간(v1.1), 홈 악보 목록, 공지 모아 보기, 버전 전체 요소 조회, 편집 저장(v1.3). 이메일 인증·비밀번호 재설정은 다음 MVP(§9).

## 8. 2단계 판정 기록

1단계 엔드포인트 92개 각각의 판정. 근거는 `erd.mmd` 개정 17 주석·`entities.md` §2.1 규칙 이름, 요구사항 ID, 시퀀스 메시지 번호다. 판정은 §5 표에 반영했다. v1.3에서 없앤 연산(V4·E2·E4·E5)도 이 기록에는 그때의 판정으로 남겨 둔다 — 지금 연산은 §5와 E-23을 따른다.

| 판정 | 뜻                                                                    |
| ---- | --------------------------------------------------------------------- |
| 유지 | 그대로 둔다.                                                          |
| 축소 | 엔드포인트는 두되 본문 필드·허용 값을 줄인다.                         |
| 삭제 | 엔드포인트를 없앤다.                                                  |
| 대체 | CRUD 엔드포인트를 없애고 3단계에서 클래스 연산 엔드포인트로 대신한다. |

**집계:** 유지 50 · 축소 11 · 삭제 24 · 대체 7 = 92 → 2단계 후 남은 엔드포인트 61개

### 8.A 계정·조직

| #   | 엔드포인트                                  | 판정             | 근거                                                                                                                  |
| --- | ------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| U1  | `GET /users`                                | 축소             | `email` 쿼리 필수, 전체 목록 없음. 사용자 검색은 관리자 초대용 완전 일치뿐 (가입 경로 규칙)                           |
| U2  | `POST /users`                               | 유지             | AUTH-001                                                                                                              |
| U3  | `GET /users/{userId}`                       | 유지             | 본인 정보·작성자 표시 이름                                                                                            |
| U4  | `PATCH /users/{userId}`                     | 축소             | 본문 `displayName`·`timezone`만. `accountStatus`는 `withdraw()`로. 이메일·비밀번호 변경은 3단계 후보 (계정 탈퇴 규칙) |
| U5  | `DELETE /users/{userId}`                    | 대체             | 행을 지우지 않음. 탈퇴 = 3단계 동작 `withdraw` + E-4 (계정 탈퇴 규칙)                                                 |
| G1  | `GET /part-groups`                          | 삭제             | 그룹 탐색·가입 요청은 MVP 밖, 초대만 있음. 내 그룹은 M2로 찾음 (가입 경로 규칙, DEC-07)                               |
| G2  | `GET /part-groups/{groupId}/part-groups`    | 유지             | ORG-001                                                                                                               |
| G3  | `POST /part-groups`                         | 유지             | 악단 생성. 서버가 요청자의 LEADER Membership을 함께 만듦 (관리자 1명 규칙)                                            |
| G4  | `POST /part-groups/{groupId}/part-groups`   | 유지 · 본문 변경 | `createSubGroup(name, leader)` — 본문에 `leaderUserId` 추가. leader가 같은 트리에 있으면 이동 처리 (구성원 이동 규칙) |
| G5  | `GET /part-groups/{groupId}`                | 유지             | ORG-001                                                                                                               |
| G6  | `PATCH /part-groups/{groupId}`              | 축소             | 본문 `name`만. `groupStatus`(→ `deleteGroup`)·`parentGroupId`(재부모화 금지) 제외                                     |
| G7  | `DELETE /part-groups/{groupId}`             | 대체             | 3단계 동작 `deleteGroup` — 1인·하위 그룹 없음일 때만, 보관·숨김 (1인 그룹 삭제 규칙)                                  |
| M1  | `GET /part-groups/{groupId}/memberships`    | 유지             | ORG-001                                                                                                               |
| M2  | `GET /users/{userId}/memberships`           | 유지             | 내 소속 그룹 확인 (홈·권한 범위)                                                                                      |
| M3  | `POST /part-groups/{groupId}/memberships`   | 축소             | 본문 `userId`만, 역할은 항상 `MEMBER`. LEADER는 `createSubGroup`·`assignLeader`로만 (관리자 1명 규칙)                 |
| M4  | `GET /memberships/{membershipId}`           | 유지             |                                                                                                                       |
| M5  | `PATCH /memberships/{membershipId}`         | 대체             | 모든 필드가 연산 전용: `groupId` → `moveMember()`, `role` → `assignLeader()`, `membershipStatus` → `leave()`          |
| M6  | `DELETE /memberships/{membershipId}`        | 대체             | 본인 탈퇴 = 3단계 동작 `leave`, 관리자 제외 = 신규 동작 `removeMember` (E-5). 행은 보관 (ORG-003)                     |
| A1  | `GET /part-groups/{groupId}/announcements`  | 유지             | SHARE-002. 상위 그룹 공지까지 모아 보는 조회는 3단계                                                                  |
| A2  | `POST /part-groups/{groupId}/announcements` | 유지             | `announce(body)`                                                                                                      |
| A3  | `GET /announcements/{announcementId}`       | 유지             |                                                                                                                       |
| A4  | `PATCH /announcements/{announcementId}`     | 삭제             | 공지 수정 없음                                                                                                        |
| A5  | `DELETE /announcements/{announcementId}`    | 유지             | 행 삭제 (E-8)                                                                                                         |

### 8.B 악보·파트·버전·작업

| #   | 엔드포인트                                         | 판정 | 근거                                                                                                                                                              |
| --- | -------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I1  | `GET /instruments`                                 | 유지 | `ScorePart` 악기 선택                                                                                                                                             |
| I2  | `POST /instruments`                                | 삭제 | 참조 데이터 — DB 시드로 관리 (`entities.md` §1)                                                                                                                   |
| I3  | `GET /instruments/{instrumentId}`                  | 유지 |                                                                                                                                                                   |
| I4  | `PATCH /instruments/{instrumentId}`                | 삭제 | I2와 같음                                                                                                                                                         |
| I5  | `DELETE /instruments/{instrumentId}`               | 삭제 | I2와 같음 + `ScorePart.instrumentId` 참조                                                                                                                         |
| S1  | `GET /part-groups/{groupId}/scores`                | 유지 | SCORE-002. 내 모든 그룹·총보를 모은 홈 목록은 3단계                                                                                                               |
| S2  | `POST /part-groups/{groupId}/scores`               | 유지 | SCORE-001                                                                                                                                                         |
| S3  | `GET /scores/{scoreId}`                            | 유지 |                                                                                                                                                                   |
| S4  | `PATCH /scores/{scoreId}`                          | 축소 | 본문 `title`. `sourceType` 제외. `songTitle`은 v1.4에서 없앴다 (E-25)                                                                                             |
| S5  | `DELETE /scores/{scoreId}`                         | 삭제 | Score 폐기는 `deleteGroup()`으로만, 폐기 필드 없음 (삭제 상태 표현 규칙)                                                                                          |
| SP1 | `GET /scores/{scoreId}/score-parts`                | 유지 |                                                                                                                                                                   |
| SP2 | `POST /scores/{scoreId}/score-parts`               | 유지 | `addPart(part_name, instrument?)`. 이름이 겹치면 `409` (v1.5, E-26)                                                                                               |
| SP3 | `GET /score-parts/{scorePartId}`                   | 유지 |                                                                                                                                                                   |
| SP4 | `PATCH /score-parts/{scorePartId}`                 | 축소 | 본문 `partName`·`instrumentId`. 이름이 겹치면 `409` (v1.5, E-26)                                                                                                  |
| SP5 | `DELETE /score-parts/{scorePartId}`                | 삭제 | `Measure`·`AccompanimentPart`·`PracticeSession`의 필수 FK. 파트는 악보 단위로 보관 (폐기 초안 보관 규칙)                                                          |
| V1  | `GET /scores/{scoreId}/score-versions`             | 유지 | SHARE-006 배포 이력. 구성원에게는 활성 버전만(4단계 권한). `activeVersion()` 조회는 3단계                                                                         |
| V2  | `POST /scores/{scoreId}/score-versions`            | 유지 | `createVersion()`·`derive()`. 열린 초안이 있으면 `409 DRAFT_ALREADY_OPEN` (초안 1개 규칙)                                                                         |
| V3  | `GET /score-versions/{versionId}`                  | 유지 |                                                                                                                                                                   |
| V4  | `PATCH /score-versions/{versionId}`                | 축소 | 본문 `changeSummary`만, 초안·작성자만. `versionStatus`·`publishedBy`는 `publish()`·`discard()`로 (초안 1개 규칙)                                                  |
| V5  | `DELETE /score-versions/{versionId}`               | 대체 | 3단계 동작 `discard` — 초안 → 폐기됨, 14일 보관 (초안 1개·폐기 초안 보관 규칙)                                                                                    |
| F1  | `GET /score-versions/{versionId}/score-files`      | 유지 | SCORE-004 원본 페이지 표시                                                                                                                                        |
| F2  | `POST /score-versions/{versionId}/score-files`     | 유지 | 업로드 등록 → 인식 자동 요청 (작업 상태 규칙). 다중 파일과 인식 시점은 O-7                                                                                        |
| F3  | `GET /score-files/{fileId}`                        | 유지 |                                                                                                                                                                   |
| F4  | `PATCH /score-files/{fileId}`                      | 삭제 | 등록 후 페이지 순서를 바꾸면 인식 결과의 `sourcePosition`과 어긋남. 재인식 금지, 새 PDF는 새 Score (재인식 금지 규칙)                                             |
| F5  | `DELETE /score-files/{fileId}`                     | 삭제 | F4와 같음. S3 원본은 보관 규칙에 따라 시스템이 삭제                                                                                                               |
| J1  | `GET /score-versions/{versionId}/processing-jobs`  | 유지 | SCORE-007 준비 상태·작업 확인                                                                                                                                     |
| J2  | `POST /score-versions/{versionId}/processing-jobs` | 축소 | `jobType`은 `PDF_EXPORT`만 — 버전당 1회, 기존 job 반환 (PDF 출력 규칙). `RECOGNITION`은 파일 등록 시, `ACCOMPANIMENT`는 배포 시 서버 자동 요청 (재인식 금지, E-7) |
| J3  | `GET /processing-jobs/{jobId}`                     | 유지 | 상태 폴링 (아키텍처)                                                                                                                                              |
| J4  | `PATCH /processing-jobs/{jobId}`                   | 삭제 | 상태 전이는 워커 결과 메시지(`JobResultHandler`)로만 (작업 재시도 규칙)                                                                                           |
| J5  | `DELETE /processing-jobs/{jobId}`                  | 삭제 | job 행은 대상 버전과 함께 보관·삭제 (PDF 출력 규칙)                                                                                                               |

### 8.B′ 마디·요소·필기·반주

| #   | 엔드포인트                                             | 판정 | 근거                                                                                                                                                                         |
| --- | ------------------------------------------------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ME1 | `GET /score-versions/{versionId}/measures`             | 유지 |                                                                                                                                                                              |
| ME2 | `POST /score-versions/{versionId}/measures`            | 삭제 | 인식 결과가 생성. 마디 추가는 제공하지 않음 (EDIT-004)                                                                                                                       |
| ME3 | `GET /measures/{measureId}`                            | 유지 |                                                                                                                                                                              |
| ME4 | `PATCH /measures/{measureId}`                          | 대체 | `isExcluded` → `exclude()`·`include()`. `displayNumber`·`playOrder` 수정 연산 없음                                                                                           |
| ME5 | `DELETE /measures/{measureId}`                         | 삭제 | 마디 삭제 = 연습 진행 제외(`exclude()`) (EDIT-004)                                                                                                                           |
| E1  | `GET /measures/{measureId}/music-elements`             | 유지 | 버전 전체 조회는 O-5                                                                                                                                                         |
| E2  | `POST /measures/{measureId}/music-elements`            | 축소 | `elementType=SYMBOL`만, 초안 버전만. 음표·쉼 추가는 EDIT-004로 금지 (EDIT-002·003, E-6)                                                                                      |
| E3  | `GET /music-elements/{elementId}`                      | 유지 |                                                                                                                                                                              |
| E4  | `PATCH /music-elements/{elementId}`                    | 축소 | 의미를 정정 `correct(payload)`로 고정 — 본문 `valuePayload`·`beatOffset`·`duration`. `recognitionStatus`는 서버가 정정 상태로 (READ-008). `markUncertain()`은 인식 워커 전용 |
| E5  | `DELETE /music-elements/{elementId}`                   | 축소 | `SYMBOL` 요소만, 초안 버전만. 음표·쉼 삭제는 EDIT-004로 금지 (EDIT-002, E-6)                                                                                                 |
| N1  | `GET /score-versions/{versionId}/annotations`          | 유지 | EDIT-001·005                                                                                                                                                                 |
| N2  | `POST /score-versions/{versionId}/annotations`         | 유지 | EDIT-001 · `annotate(…)`                                                                                                                                                     |
| N3  | `GET /annotations/{annotationId}`                      | 유지 |                                                                                                                                                                              |
| N4  | `PATCH /annotations/{annotationId}`                    | 유지 | EDIT-001 "수정". `annotationType`은 생성만                                                                                                                                   |
| N5  | `DELETE /annotations/{annotationId}`                   | 유지 | EDIT-001 "삭제" — 실제 행 삭제                                                                                                                                               |
| AP1 | `GET /score-versions/{versionId}/accompaniment-parts`  | 유지 | ACC-005 재생 가능 파트 구분                                                                                                                                                  |
| AP2 | `POST /score-versions/{versionId}/accompaniment-parts` | 삭제 | 반주 작업 결과(`AccompanimentResultHandler`)가 생성. DEC-03에서 사람이 반주를 올리는 방식이 채택되면 다시 연다                                                               |
| AP3 | `GET /accompaniment-parts/{accompanimentId}`           | 유지 |                                                                                                                                                                              |
| AP4 | `PATCH /accompaniment-parts/{accompanimentId}`         | 삭제 | `attachPlayback()`은 핸들러 전용                                                                                                                                             |
| AP5 | `DELETE /accompaniment-parts/{accompanimentId}`        | 삭제 | 버전과 함께 보관·삭제 (폐기 초안 보관 규칙)                                                                                                                                  |

### 8.C 연습·분석·결과

| #   | 엔드포인트                                              | 판정 | 근거                                                                                                            |
| --- | ------------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------- |
| P1  | `GET /users/{userId}/practice-sessions`                 | 유지 | HIST-001·002                                                                                                    |
| P2  | `POST /users/{userId}/practice-sessions`                | 유지 | `begin(…)` (SEQ-02 2\~4)                                                                                        |
| P3  | `GET /practice-sessions/{sessionId}`                    | 유지 |                                                                                                                 |
| P4  | `PATCH /practice-sessions/{sessionId}`                  | 대체 | 시작 설정은 스냅샷이라 불변(§7.2-4). `endedAt`·`sessionStatus` → `end(status)` (SEQ-02 10)                      |
| P5  | `DELETE /practice-sessions/{sessionId}`                 | 유지 | 본인 기록 하드 삭제 — 하위 행 포함, 연습시간은 파생값이라 정합성 유지 (HIST-007, E-9)                           |
| R1  | `GET /practice-sessions/{sessionId}/practice-runs`      | 유지 | REPORT-002                                                                                                      |
| R2  | `POST /practice-sessions/{sessionId}/practice-runs`     | 유지 | 회차가 끝날 때마다 호출, 본문에 그 회차의 피드백 포함 — 중단 세션 인정 시간 계산에 회차가 필요 (연습 결과 규칙) |
| R3  | `GET /practice-runs/{runId}`                            | 유지 |                                                                                                                 |
| R4  | `PATCH /practice-runs/{runId}`                          | 삭제 | 과거 결과 불변 (HIST-003). `close()` 시각은 생성 본문에 포함                                                    |
| R5  | `DELETE /practice-runs/{runId}`                         | 삭제 | R4와 같음. 삭제는 세션 단위로만                                                                                 |
| C1  | `GET /practice-runs/{runId}/comprehensive-feedbacks`    | 유지 | REPORT-002                                                                                                      |
| C2  | `POST /practice-runs/{runId}/comprehensive-feedbacks`   | 삭제 | 피드백은 R2 본문에 포함                                                                                         |
| C3  | `GET /comprehensive-feedbacks/{feedbackId}`             | 유지 |                                                                                                                 |
| C4  | `PATCH /comprehensive-feedbacks/{feedbackId}`           | 삭제 | 재분석 없음, 당시 기준 보존 (연습 결과 규칙, §7.2-5)                                                            |
| C5  | `DELETE /comprehensive-feedbacks/{feedbackId}`          | 삭제 | C4와 같음                                                                                                       |
| PR1 | `GET /practice-sessions/{sessionId}/practice-report`    | 유지 | REPORT-001 · HIST-001                                                                                           |
| PR2 | `POST /practice-sessions/{sessionId}/practice-report`   | 삭제 | `end()`가 서버에서 `generate(runs)`를 부름 (SEQ-02 11)                                                          |
| PR3 | `PATCH /practice-sessions/{sessionId}/practice-report`  | 삭제 | 생성 결과. 저장 재시도 `retrySave()`는 3단계                                                                    |
| PR4 | `DELETE /practice-sessions/{sessionId}/practice-report` | 삭제 | 세션과 함께만 삭제                                                                                              |

## 9. 다음 MVP로 미룬 설계

도메인과 메일 발송 서버가 필요해 이번 MVP에서는 구현하지 않는다. 설계만 남긴다.

| 연산                 | Method | Path                                | 비고                                                                             |
| -------------------- | ------ | ----------------------------------- | -------------------------------------------------------------------------------- |
| 인증 메일 발송       | POST   | `/auth/email-verifications`         | 로그인한 사용자 본인에게 인증 링크 발송                                          |
| 이메일 인증 확인     | POST   | `/auth/email-verifications/confirm` | 본문 `token`. 성공 시 `emailVerifiedAt` 기록                                     |
| 비밀번호 재설정 요청 | POST   | `/auth/password-resets`             | 본문 `email`. 계정 존재 여부와 상관없이 `202` — 이메일 존재 여부를 드러내지 않음 |
| 비밀번호 재설정 확인 | POST   | `/auth/password-resets/confirm`     | 본문 `token`·`newPassword`. 성공 시 그 사용자의 refresh 토큰 전부 폐기           |

ERD 후보(다음 MVP): `User.email_verified_at`, 일회용 토큰 저장 Entity(용도 `EMAIL_VERIFY`·`PASSWORD_RESET`, `token_hash`, `expires_at`, `used_at`). 도입하면 미인증 계정은 이메일 검색 결과에서 뺀다.

### 9.1 이번 MVP에 남는 위험

| 위험                             | 영향                                                                                                                  | 이번 MVP의 대응                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 이메일 소유를 확인하지 않는다    | 남의 이메일로 먼저 가입하면 관리자가 이메일로 검색해 그 계정을 초대할 수 있다. 실제 주인은 그 이메일로 가입할 수 없다 | 관리자가 검색 결과의 `displayName`을 보고 확인. 시연·폐쇄 베타 범위로 한정 |
| 비밀번호를 잊으면 복구할 수 없다 | 계정과 연습 기록에 다시 접근할 수 없다                                                                                | 운영자 수동 처리. 로그인 상태 비밀번호 변경은 제공                         |
