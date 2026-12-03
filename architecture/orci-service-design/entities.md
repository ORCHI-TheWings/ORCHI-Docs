# 합주온 — Entity 정리 v0.17 (팀 ERD 개정 18 기준)

> **근거:** `erd.mmd` 개정 18 (2026-11-06) · `api-spec.md` v1.0 §3 (E-1~E-16) · `planning/orci_functional_requirements.md` v0.1 §3.2 / §5.1 / §7 / §8.1.
> **목적:** ERD·클래스 다이어그램·데이터 흐름도·유즈케이스 UML의 공통 어휘. 필드는 논리 모델이며 SQL DDL이 아니다.
> **v0.16 → v0.17 변경 (개정 18):** API 명세 v1.0의 ERD 개정 18 후보 E-1~E-16 반영. `RefreshToken` 신설(패키지 A, `User ||..o{ RefreshToken`) → Entity 18 → 19, 관계 33 → 34. `User.handle` 삭제·`email`(UK, null 허용)·`password_hash` 추가, `PracticeReport.generation_status`·`storage_status` 삭제, `Annotation.visibility`·`detached` 추가 → 필드 120 → 127. 연산 `PartGroup.removeMember`·`Measure.addSymbol`·`MusicElement.removeSymbol`·`RefreshToken.rotate`·`revoke` 추가 → 52 → 57. 세션·회차 시각은 앱 시각 저장, 미완료 세션 서버 정리, 공지·세션 직접 삭제, `derive`의 ScoreFile 복사(S3 공유), `publish`의 반주 자동 요청·PRIVATE 필기 이월. 검토 반영(수치 불변): 탈퇴 계정 요청 거부, 권한 판정은 활성 소속만, 상위 LEADER 폐기 판정 기준, 첫 버전·활성 기준 버전 제약, 업로드 키 검증·최종 키 복사, PDF job 재사용 범위, 앱 시각 순서·미래 시각 검사, 세션 정리 기준을 시작 후 경과 시간으로 변경, publish·필기 쓰기 직렬화, 비밀번호 변경 시 토큰 전부 폐기. 사용자 추가 SYMBOL의 `stable_key` = `usr-{UUIDv7}`·인식 중 요소 편집 금지(E-6 확정), 회차 저장 전 분석 대기·결과 없는 요소는 판정 보류·저장 회차 불변(E-21). 상세는 §2.1.
> **v0.15 → v0.16 변경 (개정 17, 수치 불변):** 일시정지·재개(RUN-006)는 채택하되 클라이언트 전용 — 연습 진행은 서버와 무관하게 앱 안에서, 서버 모델에 상태·연산 없음. 스트릭(HIST-005)은 폐기. 기획서 RUN-006·HIST-005 행에 반영.
> **v0.14 → v0.15 변경 (개정 16):** `User.timezone` 추가 → 필드 119 → 120. 일시정지 기능 제외(`pause()`·`resume()` 삭제, `begin`이 진행 상태로 행을 만들어 `start()`도 삭제, 연산 55 → 52). 스트릭 제외 → 일일 연습시간. `credited_seconds = ended_at − started_at`(쉼 포함, 중단은 마지막 기록 시각까지, 시작일 귀속). 공통 미결 0. 상세는 §2.1.
> **v0.13 → v0.14 변경 (개정 15, 수치 불변):** `ProcessingJob.status`에서 `NEEDS_REVIEW` 제거(4값) — "확인 필요"는 `SUCCEEDED` + 불확실 요소 수로 유도. 인식은 업로드 시 자동 요청. T는 job_type별 운영 설정값(초기값 P95). PDF는 악보 전체 1파일·버전당 1개, MVP는 원본만. 스트릭 자정 = 사용자 timezone(기본 KST). 상세는 §2.1·§5.1.
> **v0.12 → v0.13 변경 (개정 14):** 작업 재시도 설계 확정(최대 3회, FAILED 행이 DLQ 역할, 큐 결과 메시지 + 폴링). `User.handle`(UK) 추가 → 필드 118 → 119, 앱 내 검색 키. 개인 연습 결과는 본인만 조회. PDF 권한 = 악보 열람자 전원, 버전당 1회 생성 후 `result_ref` 재사용. 상세는 §2.1.
> **v0.11 → v0.12 변경 (개정 13):** DEC-14 보관 기간 14일 확정. 탈퇴 Membership은 `탈퇴됨`으로 보관, 재가입은 새 행(`UK … WHERE 활성`). User 행은 영구 보관(FK 유지). 가입 = User 생성 후 관리자 `addMember` 직접 초대(초대 코드 없음). 연주 분석은 앱 내 알고리즘 수치만, AI·재분석 없음. `PracticeSession.accompaniment_snapshot` 추가 → 필드 117 → 118. 상세는 §2.1.
> **v0.10 → v0.11 변경 (개정 12):** `PartGroup.group_status`(활성·폐기됨) 추가 → 필드 116 → 117. `Score`에는 상태 필드를 두지 않고 `deleteGroup` 시 소유 Score의 모든 버전을 `폐기됨`으로 전이(활성·대체됨 → 폐기됨은 그룹 삭제 시에만). 활성 버전 불변식에 "소유 그룹 폐기 시 0개 허용" 예외. 상세는 §2.1.
> **v0.9 → v0.10 변경 (개정 11, entity·필드·관계 불변):** `assignLeader`는 현 LEADER의 열린 초안이 남아 있으면 거부 — 먼저 `discard` 후 후임 지정(후임은 전임 초안을 넘겨받지 않음). 1인 그룹은 탈퇴 대신 신규 연산 `PartGroup.deleteGroup()`으로 그룹과 소유 악보 전체를 폐기. 상세는 §2.1.
> **v0.8 → v0.9 변경 (개정 10, entity·필드·관계·연산 불변):** LEADER의 `leave`·`withdraw`·`moveMember`는 `assignLeader`로 후임 지정이 선행되지 않으면 거부(지휘자·파트장 모두 후임 없이 탈퇴 불가) → LEADER 최소 1건은 연산 전조건으로 보장. 폐기된 초안은 보관·숨김(감사 조회만), 보관 기간은 DEC-14로 이관. 상세는 §2.1·§5.1.
> **v0.7 → v0.8 변경 (개정 9, entity·필드·관계 불변):** 악보당 열린 초안 최대 1개(`UK(score_id) WHERE version_status=초안`) — 초안이 있으면 새 초안 작성을 거부하고 "다른 편집자의 초안이 열려 있음"을 경고. `version_status`에 `폐기됨` 추가, 신규 연산 `discard(by)`(작성자 본인 또는 상위 LEADER만). 조직 관리 연산(`createSubGroup`·`addMember`·`assignLeader`·`moveMember`)은 편집과 같은 `subtree()` 술어로 권한 판정. 상세는 §2.1·§4.
> **v0.6 → v0.7 변경 (개정 8):** 기획 요청으로 편집 범위를 Z로 확장 — 지휘자(최상위 LEADER)는 총보와 **모든 하위 파트 악보**를 편집·배포한다(`canManage = LEADER && target ∈ subtree()`). 배포자 기록 `ScoreVersion.published_by?` 추가(필드 115 → 116, 관계 32 → 33). 편집자가 2명 이상이 되므로 배포 시 기준 버전 검사 필수. 총보 확정: 최상위 소유 Score = 총보, 편집은 지휘자만, 열람은 전 단원. 상세는 §2.1·§4.
> **v0.5 → v0.6 변경 (개정 7, entity·필드·관계 불변):** 편집 범위 Y(LEADER는 자기 그룹 악보만, 지휘자는 총보만). 패키지 D 작업 분리(`ProcessingJob` B→D, `JobService`·`JobResultHandler`로 의존 역전). 구성원 이동 규칙(`moveMember`). `ScoreVersion.requestRecognition·readiness`는 entity 연산에서 제거. 상세는 §2.1·§2.2.
> **v0.4 → v0.5 변경 (개정 6):** 관리자는 `Membership.role ∈ {LEADER, MEMBER}`로 판정(`leader_membership_id` 삭제, 그룹당 LEADER 1건 제약). 파트보 모델 채택(`ScoreVersion.group_id` 삭제, 버전 대상 = `Score.group`). `ProcessingJob` 신설(인식·반주·PDF 비동기 작업, 재인식 금지·정정만). Entity 17 → 18, 필드 105 → 115, 관계 32. 상세는 §2.1·§2.2·§4.
> **v0.3 → v0.4 변경 (개정 4·5):** 개인 악보·개인본 제거(`Score.registered_by`, `ScoreVersion.visibility·private_owner_id` 삭제) → `Score.group_id` 필수, `ScoreVersion.group_id` 필수. `PartGroup.leader_membership_id FK,UK` 추가 → 그룹당 관리자 정확히 1명. 악보당 활성 버전 1개, 과거 버전은 연습 이력에서만 읽기 전용. 필드 106 → 105, 관계 32 유지. 상세는 §2.1·§4.
> **v0.2 → v0.3 변경:** `Orchestra` 삭제, `PartGroup`을 자기참조 트리로 (최상위 그룹 = 악단). Entity 18 → 17, 관계 33 → 32. 상세는 §4 첫 행.
> **v0.1 → v0.2 변경:** 팀 ERD에 맞춰 Entity 19 → 18. `ScoreRelease`·`EvaluationDirective`·`ScoreAssignment`·`PracticeActivity`·`PracticeConfig` 폐기, `Instrument`·`ScorePart`·`ScoreFile`·`Measure`·`PracticeRun`·`ComprehensiveFeedback`·`PracticeReport` 신설. 상세는 §4.

## 1. 패키지와 Entity 목록

| # | Entity | 패키지 | 기획서 개념 (§3.2 / §7.1) | PK · 주요 필드 | 관련 요구사항 |
|---|---|---|---|---|---|
| 1 | `User` | A 계정·조직 | 사용자 (탈퇴해도 행 보관) | user_id · email(UK, 로그인 ID·검색 키, 탈퇴 시 null) · password_hash(응답 제외, 탈퇴 시 null) · display_name · account_status(활성 \| 탈퇴됨) · timezone(IANA, 기본 Asia/Seoul) | AUTH-001~005, DEC-13/15 |
| 2 | `RefreshToken` | A | 리프레시 토큰 (갱신 시 이전 토큰 폐기) | token_id · user_id · token_hash · expires_at · revoked_at · created_at | AUTH-003/004 |
| 3 | `PartGroup` | A | 악단 **및** 파트 그룹 (트리: `parent_group_id` 없음 = 최상위 = 악단) | group_id · parent_group_id? · root_group_id · name · group_status | ORG-001, §3.1, §3.3 |
| 4 | `Membership` | A | 그룹 구성원 역할 (LEADER 1명 + MEMBER; 한 악단 트리에서 사용자는 한 번만) | membership_id · user_id · group_id · root_group_id · role(LEADER \| MEMBER) · membership_status(활성 \| 탈퇴됨) | AUTH-005, ORG-002/003/007, §6 |
| 5 | `Announcement` | A | 공지 (대상 그룹과 그 하위 그룹에 전달, 직접 삭제 가능·수정 없음) | announcement_id · group_id · author_id · body · created_at | SHARE-002 |
| 6 | `Score` | B 악보·파트·버전 | 악보 (그룹 소유, 곡·제목·출처) | score_id · group_id · title · song_title · source_type | SCORE-001/002/006 |
| 7 | `ScorePart` | B | 연주 파트·성부 | score_part_id · score_id · instrument_id? · part_name | SCORE-006, READ-007, §3.2 |
| 8 | `Instrument` | B | 악기 (참조 데이터) | instrument_id · name | READ-007, READ-010 |
| 9 | `ScoreVersion` | B | 구조화된 악보 + 배포 버전 (초안/활성/대체됨, 기준 버전; 대상 = Score.group) | version_id · score_id · base_version_id? · created_by? · published_by? · version_status · created_at · change_summary | SCORE-005, EDIT-007/008, SHARE-001/004/006, §8.1 |
| 10 | `ProcessingJob` | **D 작업** | 비동기 작업 (악보 인식 · 반주 생성 · PDF 내보내기) | job_id · job_type · version_id · status · attempt · requested_by? · requested_at · started_at? · finished_at? · result_ref? · error_code? · worker_version | SCORE-007, READ-008, SHARE-003, ACC-001, NFR-009 |
| 11 | `ScoreFile` | B | 악보 원본 (PDF·사진 페이지, 파생 버전은 기준 버전 행을 복사해 같은 `file_uri` 공유) | file_id · version_id · file_uri · file_type · file_order | SCORE-001/004/005 |
| 12 | `Measure` | B′ 마디·요소·필기·반주 | 마디 (버전별, 안정 대응키, 연주 순서·제외) | measure_id · version_id · score_part_id · stable_key · display_number · play_order · is_excluded | READ-004/009, EDIT-004/009, §7.2-2 |
| 13 | `MusicElement` | B′ | 음표·쉼·레터·큐·기호 (원본 위치·인식 상태; SYMBOL은 초안에서 사용자 추가·삭제) | element_id · measure_id · stable_key · element_type · beat_offset · duration · value_payload · source_position · recognition_status | READ-001~003/005/006/008/009 |
| 14 | `Annotation` | B′ | 시각적 필기 (SHARED = 초안 작성자, PRIVATE = 본인만) | annotation_id · version_id · author_id? · measure_id? · source_position · annotation_type · content_payload · visibility(PRIVATE \| SHARED) · detached | EDIT-001/002/005/007 |
| 15 | `AccompanimentPart` | B′ | 반주 파트 | accompaniment_id · version_id · score_part_id · playback_data_ref · availability_status | ACC-001~006 |
| 16 | `PracticeSession` | C 연습·분석·결과 | 연습 세션 (당시 버전·파트·구간·BPM·판정 설정·반주 설정 스냅샷, 인정 시간) | session_id · user_id · version_id · score_part_id · range_snapshot · bpm · judgment_snapshot · accompaniment_snapshot · started_at · ended_at · session_status · credited_seconds | PRAC-001~009, RUN-006, SHARE-005, HIST-004~006 |
| 17 | `PracticeRun` | C | 반복 수행 회차 | run_id · session_id · run_number · range_snapshot · started_at · ended_at | RUN-007/008, LIVE-006 |
| 18 | `ComprehensiveFeedback` | C | 앱 내 실시간 알고리즘이 기록한 결과 (마디·요소 단위 기준·관측·판정·신뢰도; AI·재분석 없음) | feedback_id · run_id · measure_id · element_id? · metric_type · basis_snapshot · observation_payload · judgment_status · confidence · analyzer_version | EVAL-001~012, REPORT-002, §5.1 |
| 19 | `PracticeReport` | C | 종합 피드백 (세션당 최대 1건, `end` 트랜잭션에서 생성되어 항상 완료) | report_id · session_id(UK) · coverage_payload · summary_payload · problem_ranges | REPORT-001/003/005/006, HIST-001 |

`?` = nullable FK. 총 연습시간·일일 연습시간은 `PracticeSession.credited_seconds`·`started_at`에서 파생한다.

## 2. 관계 34개 요약

| 구분 | 관계 (FK) |
|---|---|
| A 내부 | User→RefreshToken · PartGroup?→PartGroup(parent) · PartGroup→PartGroup(root) · User/PartGroup→Membership(group_id, root_group_id) · PartGroup/User→Announcement |
| B 내부 | Score→ScorePart · Instrument?→ScorePart · Score→ScoreVersion · ScoreVersion?→ScoreVersion(base) · ScoreVersion→ScoreFile |
| D 내부 | (없음) |
| B′ 내부 | Measure→MusicElement · Measure?→Annotation |
| C 내부 | PracticeSession→PracticeRun · PracticeRun→ComprehensiveFeedback · PracticeSession→PracticeReport(0..1) |
| 패키지 간 | PartGroup→Score(group_id) · User?→ScoreVersion(created_by, published_by) · ScoreVersion→ProcessingJob(version_id) · User?→ProcessingJob(requested_by) · ScoreVersion→Measure/Annotation/AccompanimentPart · ScorePart→Measure/AccompanimentPart · User?→Annotation · User/ScoreVersion/ScorePart→PracticeSession · Measure/MusicElement?→ComprehensiveFeedback |

### 2.1 그룹·버전 규칙 (개정 18)

| 규칙 | 내용 | 근거 |
|---|---|---|
| 범위 구분 | 악보 편집·조직 관리·공지·열람 모두 소속 그룹과 그 하위 트리(`subtree()`)가 범위다. 판정식은 `canManage(target)` 하나. `canManage`·열람 범위·상위 LEADER 판정은 `membership_status = 활성` 소속만 본다 — 탈퇴 후 남는 접근은 본인 세션 이력 읽기뿐(개정 18 검토) | 개정 8·9 결정, API 명세 검토 |
| 조직 관리 권한 | `createSubGroup`(target=상위 그룹)·`addMember`·`removeMember`·`assignLeader`(target=그 그룹)·`moveMember`(출발·도착 모두 호출자 subtree 안)는 `canManage(target)`로 판정. 지휘자는 하위 파트장 교체 가능(§6 초안과 일치). 파트 간 이동은 공통 상위 LEADER만. 최상위 LEADER 교체는 지휘자 본인만 | ORG-002/003/007, §6, 팀 결정 |
| 후임 지정 선행 | LEADER Membership에 대한 `leave`·`withdraw`·`moveMember`·`removeMember`는 같은 그룹에서 `assignLeader`로 후임을 먼저 지정하지 않으면 거부. 지휘자·파트장 모두 후임 없이 탈퇴 불가. 그룹당 LEADER 최소 1건이 연산 전조건으로 보장 | ORG-007, DEC-13, 팀 결정 |
| 초안 폐기 선행 | `assignLeader`는 현 LEADER가 작성한 열린 초안이 남아 있으면 거부. 현 LEADER가 먼저 `discard`한 뒤 후임 지정. 후임은 전임 초안을 넘겨받지 않으므로 `discard` 권한 규칙(작성자 본인 또는 상위 그룹 LEADER)에 "같은 그룹 후임" 예외가 필요 없음 | 팀 결정 (안전 규칙 우선) |
| 1인 그룹 삭제 | 구성원이 LEADER 1명뿐인 그룹은 `leave`·`withdraw` 대신 `deleteGroup()`(호출자 = `canManage(그 그룹)` LEADER). 그룹의 Membership·Announcement와 소유 Score 아래 전체를 보관·숨김 방식으로 폐기. 하위 그룹이 있거나 구성원 2명 이상이면 거부. 호출자가 아닌 사용자(상위 LEADER)의 열린 초안이 남아 있으면 거부 — 규칙 7의 폐기 권한을 우회할 수 없음. 보관 기간은 DEC-14. 그 버전을 가리키는 `PracticeSession.version_id`는 이력 읽기 전용 유지 | 팀 결정 |
| 삭제 상태 표현 | `PartGroup.group_status`(활성·폐기됨). `Score`·`Announcement`에는 폐기 필드 없음 — 폐기 여부는 소유 그룹의 `group_status`로 유도. 소속은 `deleteGroup`이 `membership_status=탈퇴됨`으로 직접 기록. `deleteGroup`이 소유 Score의 모든 버전을 `폐기됨`으로 전이(활성·대체됨 → 폐기됨은 그룹 삭제 시에만). 폐기된 그룹은 `subtree()`·공지·열람·`canManage` 대상에서 제외, `activeVersion()`은 없음(null) 반환. 활성 버전 불변식: 최대 1개, 첫 배포 후 정확히 1개, 소유 그룹 폐기 시 0개 | 팀 결정 (필드 추가 최소화) |
| 유일성 | `UK(user_id, root_group_id)` — 한 악단 트리에서 사용자는 Membership 한 건. 지휘자 겸 단원은 없다 | 팀 결정 |
| 사이클·재부모화 금지 | `parent_group_id`로 순환을 만들거나 하위 트리를 다른 악단으로 옮기지 않는다. 옮기면 그 아래 Membership·공용본·공지의 소속이 한꺼번에 바뀐다 | 팀 결정 |
| `root_group_id` | 질의 단순화용 비정규화. 최상위는 자기 자신을 가리킨다. `PartGroup`·`Membership` 양쪽에 둔다 | 팀 결정 |
| 중첩의 용도 | 하위 그룹은 **별도 파트장이 필요한 조직 단위**에만 만든다. 퍼스트·세컨드 같은 악보 차이는 `ScorePart`가 담당 | §3.3 |
| 관리자 1명 | `Membership.role ∈ {LEADER, MEMBER}`. 그룹당 LEADER 정확히 1건: `UK(group_id) WHERE role=LEADER`(최대 1) + 그룹 생성 시 LEADER 동시 생성(최소 1). 최상위 LEADER = 지휘자, 하위 = 파트장. 초안·배포·공지·수정사항 입력은 전부 LEADER — 그 외 역할(수석 등) 없음 | ORG-002, §6, 팀 결정 |
| 악보는 그룹 소유 (파트보 모델) | 파트보 = 파트 그룹 소유 Score. 개인 악보 없음(1인 사용자 = 1인 PartGroup). **총보** = 최상위 그룹 소유 Score(전 파트 ScorePart). 편집은 지휘자만, 열람은 전 단원. 총보 변경의 파트보 자동 반영은 없고 지휘자가 각 파트보에 직접 반영 | SHARE-001, §3.3, 팀 결정 |
| 편집 범위 (Z) | `canManage(target) = role==LEADER && target ∈ 소속 그룹.subtree()`. 소유 그룹 LEADER(파트장)와 모든 상위 LEADER(지휘자)가 초안 작성·배포 가능. 배포는 편집 권한자 모두. 작성자 `created_by`·배포자 `published_by` 분리 기록 | 기획 요청, SHARE-006, §6 |
| 초안 1개 | `UK(score_id) WHERE version_status=초안`. 초안이 있으면 `createVersion`·`derive`는 거부하고 그 초안의 작성자·시각을 돌려줘 경고. 초안은 작성자만 수정. `discard(by)`: 작성자 본인 또는 작성자보다 상위 그룹 LEADER만(파트장은 지휘자 초안 폐기 불가) — 상위 LEADER는 그 악보에 `canManage`가 참이고 작성자와 같은 악단 트리(`root_group_id`)의 활성 소속 기준으로 판정. `base_version_id` 없는 `createVersion`은 악보의 첫 버전일 때만, `derive`의 기준 버전은 같은 Score의 활성 버전만(개정 18 검토). 기준 버전 검사는 동일 사용자의 오래된 요청 방어로 축소 | DEC-09, SHARE-006, EDIT-008, 팀 결정 |
| 폐기 초안 보관 | `폐기됨` 행과 그에 붙은 ScoreFile·Measure·MusicElement·Annotation·AccompanimentPart·ProcessingJob은 즉시 삭제하지 않고 보관, 구성원 화면에서 숨김(감사 조회만). 초안은 PracticeSession을 가질 수 없으므로 연습 이력에는 애초에 나타나지 않음. **보관 기간 14일**(폐기 시각 기준) 후 행과 S3 산출물(ScoreFile·`job.result_ref`)을 함께 하드 삭제 — 단 ScoreFile의 S3 원본은 그 `file_uri`를 가리키는 행이 모두 삭제 대상일 때만 삭제(개정 18, E-13). 탈퇴 행·탈퇴 사용자의 개인 결과도 같은 14일. 삭제 그룹은 두 층: (1) 내용 행(ScoreFile·Annotation·AccompanimentPart·탈퇴 Membership·Announcement·S3 산출물)은 14일 후 삭제(ProcessingJob 행은 버전과 함께 보관), (2) 구조 행(PartGroup·Score·ScorePart·ScoreVersion·Measure·MusicElement)은 PracticeSession이 참조하는 버전을 그 마디·요소 전부, 그 악보의 ScorePart 전부, 조상 행(Score·PartGroup)과 함께 보관(필수 FK 보호, 활성 사용자가 참조하는 동안 기한 없음) — 참조되지 않는 버전은 마디·요소와 함께 14일 후 삭제, 보관 버전의 `base_version_id?`가 삭제된 버전을 가리키면 null. 삭제는 악보 단위 — 보관 버전이 없는 악보는 14일 후 ScorePart·Score, 보관 악보가 없으면 PartGroup | 팀 결정 · DEC-14 |
| 구성원 이동 | `moveMember`: `group_id`만 변경, `root_group_id` 불변 → UK 유지. LEADER는 `assignLeader`로 교체 후 이동. `createSubGroup(name, leader)`는 leader가 이미 트리에 있으면 이동으로 처리. 이동해도 과거 세션은 `version_id` 스냅샷으로 열람 유지 | ORG-003/007, HIST-003 |
| 탈퇴 기록 | `membership_status` 활성·탈퇴됨. `leave`·`withdraw`·`deleteGroup`과 관리자의 구성원 제외 `removeMember(membership)`(개정 18, E-5)는 행을 `탈퇴됨`으로 보관(14일 후 하드 삭제). 재가입은 항상 `addMember` 새 행 — 재활성화 없음(권한은 현재 관리자가 다시 부여). `UK(user_id, root_group_id) WHERE membership_status=활성` | DEC-13/14, 팀 결정 |
| 계정 탈퇴 | `account_status` 활성·탈퇴됨. User 행은 삭제하지 않음 — `created_by`·`published_by`·`author_id` FK 유지, 표시 이름만 "탈퇴한 사용자". `email`·`password_hash`는 null로 비우고 그 사용자의 `RefreshToken`은 전부 폐기. 같은 이메일로 재가입하면 새 User 행(개정 18, E-4·E-10). 탈퇴 계정은 유효한 access 토큰이 있어도 모든 보호 요청에서 거부(AUTH-003). 개인 결과(세션·수행·피드백·리포트)는 14일 후 하드 삭제. 원음은 저장하지 않음(§7.2-8) | DEC-13/14, 팀 결정 |
| 가입 경로 | 사용자가 앱에 가입해 User를 만든 뒤 관리자(`canManage` LEADER)가 `addMember`로 직접 초대. 초대 코드·가입 요청은 MVP 밖. 검색 키: DB 내부는 `user_id`, 로그인 ID이자 앱 검색 키는 `User.email`(UK, null이 아닌 값에만) 완전 일치; `display_name`은 중복 가능. 개정 17의 `handle`·재사용 불가 규칙은 폐기(개정 18, E-1·E-3) | DEC-07/13, ORG-003, API 명세 E-1·E-3 |
| 연습 결과 | 연주 분석은 앱 내 실시간 알고리즘이 기록한 수치만 누적. AI 분석·재분석 없음. `analyzer_version`은 앱 알고리즘 버전, 과거 결과는 당시 버전 그대로. 반주 설정(음소거 AccompanimentPart 목록·객원 악기 재생)은 `accompaniment_snapshot`에 보존, 판정 설정과 별개. 앱은 회차 저장 전에 온디바이스 분석기의 남은 처리를 기다리고(최대 대기 시간은 앱 설정값), 그 안에 결과가 없는 요소는 `judgment_status = 판정 보류`(DEFERRED)로 저장. 저장된 회차는 불변 — 늦은 결과를 덧붙이는 경로 없음(개정 18, E-21) | §8.1-5/6, ACC-002/003, 팀 결정, API 명세 E-21 |
| 개인 결과 열람 | PracticeSession 이하(수행·피드백·리포트)는 본인만 조회. 관리자(LEADER)도 불가. 공유는 MVP 밖. 본인은 세션을 직접 하드 삭제할 수 있고 하위 PracticeRun·ComprehensiveFeedback·PracticeReport도 함께 삭제(개정 18, E-9) | DEC-14, §8.1-8, 팀 결정 |
| 작업 재시도 | 재시도 대상은 전송·실행 실패(워커 미응답·실행 시간 초과·크래시)만; 입력의 결정적 실패는 즉시 `FAILED`. 최대 3회(`attempt ≤ 3`)·지수 백오프, 소진 시 `FAILED`+`error_code`. 별도 DLQ 없음 — `FAILED` 행이 그 역할, 재처리는 `submit` 새 job. `RUNNING`이 job_type별 시간 한도 T 초과면 실패 시도(T는 운영 설정값, 초기값 = 유형별 실측 P95). 워커→앱은 큐 결과 메시지를 `JobResultHandler`로 적용(`job_id` 멱등, 한 트랜잭션), 클라이언트→앱은 `status` 폴링 | 팀 결정 |
| 작업 상태 | `status` = QUEUED·RUNNING·SUCCEEDED·FAILED 4값. "확인 필요"는 `SUCCEEDED` + 불확실 요소 수 > 0으로 유도(별도 상태값 없음). 인식은 ScoreFile 업로드 시, 반주(ACCOMPANIMENT)는 `publish()` 시 자동 요청(`requested_by` 없음, 개정 18 E-7) | READ-002/008, 팀 결정, API 명세 E-7 |
| PDF 출력 | 요청 권한 = 그 악보를 열람할 수 있는 구성원 전원 + 이력 경로에서는 그 버전을 참조하는 세션의 본인. 버전당 1회 생성 — `result_ref`가 있는 `SUCCEEDED` `PDF_EXPORT` job이 있으면 새 job 없이 반환. 버전이 대체됨·폐기됨이면 S3 산출물은 14일 후 삭제(보관 규칙과 동일)하고 `result_ref`를 null로 — "버전당 1회" = `result_ref` 있는 `SUCCEEDED` job 최대 1건. 그 뒤 이력 경로로 대체됨·폐기됨 버전을 요청하면 새 job 생성, 그 파일은 생성 후 14일에 삭제. job 행은 버전 행과 함께 보관·삭제. 캐시 단위 = 악보 전체 1파일·버전당 1개, 1차 MVP는 원본(필기 없음)만, 필기 포함 PDF(SHARE-007)는 후순위·캐시 없는 별도 요청. 재사용 대상 = 같은 버전의 `PDF_EXPORT` job 중 `QUEUED`·`RUNNING`이거나 `result_ref`가 있는 `SUCCEEDED`; `result_ref`가 null인 `SUCCEEDED`는 재사용하지 않고 새 job. 버전별 job 생성은 직렬화(개정 18 검토) | READ, SHARE-007, 팀 결정 |
| 활동 지표 | 스트릭(HIST-005)은 폐기. 지표 = 총 연습시간 + 일일 연습시간(`User.timezone` 날짜별 `credited_seconds` 합, 기본 Asia/Seoul). 일시정지·재개(RUN-006)는 클라이언트 전용 절차(서버 모델에 상태·연산 없음, 연습 진행은 앱 안에서): 서버 세션 상태 진행 → 종료 \| 중단("준비"는 행 생성 전 화면 단계, `begin`이 진행 상태로 행을 만들므로 `start()` 없음). `PracticeSession`·`PracticeRun`의 `started_at`·`ended_at`은 앱이 보낸 시각(UTC 변환)으로 저장(개정 18, E-11 — 개정 17의 "`begin`이 `started_at` 기록" 대체). 세션 시작 ≤ 회차 시작 < 회차 종료 ≤ 세션 종료를 검사하고, 서버 수신 시각보다 허용치(운영 설정값, 초기 5분)를 넘는 미래 시각은 거부. 서버는 세션 시작 후 일정 시간(운영 설정값, 초기 12시간)이 지나도 진행 중인 세션을 중단으로 닫고, 닫힌 세션에 늦게 온 새 회차는 거부. 앱도 다음 실행 때 남은 세션에 `end(ABORTED)`를 보냄(E-12, 검토 반영). `credited_seconds = ended_at − started_at`, 악보 안 쉼 포함. 중단 세션은 마지막 `PracticeRun`의 `ended_at`(닫히지 않았으면 `started_at`)까지 인정, 회차가 없으면 0. 자정 넘김은 `started_at`의 날에 전부 귀속 | HIST-004, DEC-15, 팀 결정 |
| 파생 버전 준비 상태 | 파생 버전(`base_version_id` 있음)은 인식 job이 없으므로 복사된 Measure·MusicElement의 정정 상태와 최초 인식 버전의 RECOGNITION job을 함께 조회해 준비 상태를 유도(조회 모델). 준비 상태는 활성·초안 버전에만 계산, 이력 전용 버전은 표시하지 않음 | READ-008/009, 팀 결정(개정 16) |
| 연습 결과 저장 | `PracticeReport`는 `end` 트랜잭션 안에서 만들어지므로 저장된 리포트는 항상 완료 — `generation_status`·`storage_status` 삭제. 저장 중·실패 표시는 앱의 요청 상태(REPORT-005) | API 명세 E-14 |
| 인증 토큰 | `User.password_hash`는 API 응답에 포함하지 않음. `RefreshToken`(token_id · user_id · token_hash · expires_at · revoked_at · created_at): `rotate()`는 이전 토큰을 폐기하고 새 토큰 발급, 로그아웃은 해당 토큰 `revoke()`, `withdraw`는 그 사용자의 토큰 전부 폐기. 비밀번호 변경은 그 사용자의 refresh 토큰을 모두 폐기하고 새 토큰 쌍 발급(개정 18 검토) | AUTH-003/004, API 명세 E-2·E-10 |
| 공지 삭제 | `Announcement`는 직접 삭제(행 삭제) 가능, 수정 연산 없음 | SHARE-002, API 명세 E-8 |
| 기호 추가·삭제 | `element_type=SYMBOL` 요소는 초안 버전에서 사용자가 `Measure.addSymbol(beat_offset, payload, source_position)`로 추가, `MusicElement.removeSymbol()`로 삭제. 사용자가 추가한 요소의 `stable_key`는 서버가 `usr-{UUIDv7}`로 생성(인식기 키와 이름공간 분리, 지웠다 다시 추가하면 새 키). 인식이 끝나기 전(준비 상태 '인식 중')에는 요소 추가·정정·삭제 불가 | EDIT-002/003, API 명세 E-6 |
| 파생 원본 공유 | `derive`는 기준 버전의 `ScoreFile` 행을 복사(같은 `file_uri`, S3 파일은 복사하지 않음). 파생 버전에는 파일 등록 불가. 한 악보의 모든 버전이 같은 원본 파일을 공유. 업로드 키는 `uploads/{version_id}/{요청자 user_id}/…` 접두사로 발급하고, 등록 때 서버가 객체 존재·형식·크기를 검증한 뒤 불변 최종 키로 복사하고 업로드 키를 삭제 — `file_uri` = 최종 키. 파일 배열 등록·RECOGNITION job·outbox 의도는 한 트랜잭션, 버전당 한 요청만 성공(개정 18 검토) | API 명세 E-13 |
| 필기 공개 범위 | `Annotation.visibility` PRIVATE·SHARED. SHARED는 초안 작성자만 초안에 쓰고 배포 후 버전 열람자 모두에게 보임. PRIVATE는 활성 버전에 누구나 쓰고 본인만 봄. `publish()`는 이전 활성 버전의 PRIVATE 필기를 **모두** 새 활성 버전으로 복사 — `source_position` 유지, 마디는 `stable_key`로 맞추고 대응 마디가 없으면 `measure_id = null`·`detached = true`(기본 `false`). `publish`와 그 악보의 필기 쓰기는 악보 단위로 직렬화하고, 배포 뒤 이전 버전의 PRIVATE 필기 쓰기는 거부(활성 버전만, 개정 18 검토) | EDIT-007, API 명세 E-15·E-16 |
| 활성 버전 1개 | `version_status` 초안 → 활성 → 대체됨, 초안 → 폐기됨, 활성·대체됨 → 폐기됨(그룹 삭제 시). 악보당 활성 최대 1개, 첫 배포 후 정확히 1개(소유 그룹 폐기 시 0개)·초안 최대 1개, 배포 = 활성화. 구성원은 활성 버전만 보고 과거 버전은 `PracticeSession.version_id`로 이력에서만 읽기 전용 | SHARE-001/004/005, HIST-003 |

### 2.2 비동기 처리 규칙 (개정 7)

| 규칙 | 내용 | 근거 |
|---|---|---|
| 작업 = 데이터 | `ProcessingJob`과 outbox 발행 의도를 같은 DB 트랜잭션에 기록하고, 릴레이가 커밋 후 큐로 발행한다. DB 기록과 SQS 전송 자체가 하나의 트랜잭션인 것은 아니다. outbox의 물리 저장 구조는 아직 ERD에 없다 | NFR-009, 아키텍처 15장 |
| D 모듈 분리 | 작업 요청과 상태는 `JobService`가 관리한다. `JobResultHandler` 계약은 D에 두고 B′(인식·반주)·B(PDF)가 구현한다. `version_id` FK는 데이터 참조이며 D가 ScoreVersion 구현 클래스를 import해야 한다는 뜻은 아니다. 애플리케이션 조립부가 핸들러를 등록한다. 별도 배포 마이크로서비스를 확정한 것은 아니다 | 개정 7 Q 결정 |
| 멱등 적재 | stable_key는 버전·파트/마디 범위 안의 식별에 사용한다. upsert만으로 완료 중복 처리나 정정 덮어쓰기를 막을 수는 없다. job_id에 따른 결과 적용 1회 보장과 상태 검사, 결과 반영·작업 종료의 원자적 기록이 필요하다 | READ-009, NFR-009 |
| 재인식 금지 | 인식 오류는 정정(READ-008)으로만 고친다. 새 PDF는 새 Score. `stable_key` 매칭 문제가 생기지 않는다 | 팀 결정 |
| 준비 상태 유도 | 준비 상태(읽기만 가능 / 확인 필요 / 연습 준비 완료) = 최신 RECOGNITION job 상태 + 불확실 요소 수. entity 필드·연산이 아닌 **조회 모델**. `version_status`와 직교 | SCORE-007 |

## 3. 일관성 규칙과의 대응 (§7.2)

| 규칙 | ERD에서의 표현 |
|---|---|
| 1 조직≠악보 | `Membership`은 조직 소속, `Score.group_id`는 악보 소유 그룹이다. 버전은 Score를 통해 그룹을 찾는다. 삭제된 `ScoreVersion.group_id`를 사용하지 않는다 |
| 2 마디 정체성≠표시 번호 | `Measure.stable_key` / `MusicElement.stable_key` vs `display_number` |
| 3 표시≠평가 | `Annotation`은 표시 전용. 평가 기준은 `MusicElement.value_payload`(기호 적용 범위)와 세션의 `judgment_snapshot` |
| 4 한 세션 한 기준 | `PracticeSession.version_id · range_snapshot · bpm · judgment_snapshot` 스냅샷 |
| 5 과거 결과는 당시 기준 | `ComprehensiveFeedback.basis_snapshot · analyzer_version` |
| 6 음소거≠평가 제외 | `PracticeSession.score_part_id`(평가 파트)와 반주 선택은 분리 (반주 선택 상태는 ERD에 없음 — §5) |
| 7 판정 불가≠오답 | `ComprehensiveFeedback.judgment_status` (§5.1 6상태) |
| 8 원음 미저장 | 원음 Entity 없음 |

## 4. 이전 버전 대비 변경 사유

| 이전 | 현재 | 이유 |
|---|---|---|
| `PartGroup.leader_membership_id` (v0.4) | `Membership.role` 기준 + 제약 (v0.5) | 같은 사실을 두 곳에 두지 않음. 순환 FK 제거 |
| `ScoreVersion.group_id` (v0.4) | 삭제, 대상 = `Score.group` (v0.5) | 파트보 모델 채택. 총보 1개 + 파트별 파생 모델은 "악보당 활성 1개"를 깨뜨려 기각 |
| — | `ProcessingJob` (v0.5) | 큐 기반 비동기 인식을 데이터로 추적 |
| `ProcessingJob` ∈ B, `ScoreVersion.requestRecognition` (v0.5) | 패키지 D + `JobService` (v0.6) | B↔B′ 쓰기 의존 제거, 새 job_type 추가 시 D 불변 |
| 동시 초안 허용 + 기준 버전 검사 (v0.7) | 초안 1개 제약 + `discard` (v0.8) | 타인 충돌을 DB 제약으로 원천 차단. 기준 버전 검사는 보조 방어로 유지 |
| 조직 관리 권한 미정 (v0.7) | 편집과 같은 subtree 술어 (v0.8) | 판정식 1개로 편집·조직 관리 비대칭 제거. §6의 "파트장 임명은 지휘자" 수용 |
| 자기 그룹 악보만 Y (v0.6) | 지휘자는 하위 악보까지 Z (v0.7) | 기획 요청. 편집자 2명 이상 → `published_by` 기록과 기준 버전 검사를 ERD 규칙으로 승격. 총보 열람 전 단원으로 확정 |
| 지휘자 하위 악보 파생 (v0.5) | 자기 그룹 악보만 (v0.6) | 서로 다른 관리자의 동시 편집은 막지만, 동일 관리자의 여러 요청 충돌은 남는다. SHARE-006의 기준 버전 검사는 유지한다 |
| `Score.registered_by?` · `ScoreVersion.visibility`·`private_owner_id` (v0.3) | `Score.group_id` 필수, `ScoreVersion.group_id` 필수 (v0.4) | 개인 악보·개인본을 지원하지 않기로 결정. 1인 사용자는 1인 그룹 |
| 관리자 제약 없음 (v0.3) | `PartGroup.leader_membership_id FK,UK` (v0.4) | 그룹당 관리자 정확히 1명이라는 운영 전제를 ERD 제약으로 |
| `Orchestra` + `PartGroup` (v0.2) | `PartGroup` 트리 하나 (v0.3) | 두 entity 모두 `name`뿐이라 구조가 같았고, 요구사항은 "범위별 역할"만 요구. 파트 안의 파트도 수용. FK 4개 → 자기참조 2개 + `root_group_id`. 악단 전용 속성(DEC-07 가입 방식, DEC-13 소유권)이 생기면 `Orchestra` 재도입 또는 `group_kind` 추가 |
| `ScoreRelease` + `ScoreVersion` | `ScoreVersion` 하나 (visibility · version_status · base_version_id) | 개인본/공용본과 초안/배포를 한 버전 체인으로 관리 |
| `EvaluationDirective` | 폐기 → `MusicElement.value_payload` | 평가용 지시를 기호 요소로 흡수. 손글씨→지시 변환 경로는 아직 없음 |
| `ScoreAssignment` | 폐기 → `ScoreVersion.group_id` | 버전의 대상 그룹(하위 포함)이 배정을 대신함. 개인 단위 배정은 미지원 (DEC-07) |
| `MusicElement`(마디 포함) | `Measure` + `MusicElement` | 마디 제외·연주 순서·마디별 피드백이 마디 Entity를 요구 |
| `Score.pages` 값 객체 | `ScoreFile` (버전 소속) | 원본 파일이 버전마다 다를 수 있음 |
| `PracticeConfig` 값 객체 | `PracticeSession` 필드 스냅샷 | 세션이 기준을 소유하므로 별도 객체 불필요 |
| `Attempt` / `AnalysisResult` / `SessionReport` | `PracticeRun` / `ComprehensiveFeedback` / `PracticeReport` | 팀 명명으로 통일 |
| `PracticeActivity` | 폐기 → `PracticeSession.credited_seconds` | 세션 1건당 집계 1건이면 별도 Entity 불필요 (HIST-006은 세션 PK로 보장) |
| — | `Instrument`, `ScorePart` | 악기·파트 식별을 명시 (READ-007, SCORE-006) |

## 5. ERD에 없어 추가 논의가 필요한 것

| 항목 | 요구사항 | 현재 취급 |
|---|---|---|
| 세션별 반주 켜기·끄기 상태 | ACC-002/004/006 | ERD 없음. 세션 설정 스냅샷(`judgment_snapshot` 옆 `playback_snapshot`) 후보 |
| 악기별 음높이 변환 규칙 | READ-010, DEC-17 | `Instrument`에 필드 없음 |
| 평가용 지시의 작성자·배포 추적 | EDIT-008, EVAL-007 | `MusicElement`는 작성자 없음. 버전 단위(`ScoreVersion.created_by`)로만 추적 |
| 개인 단위 악보 배정 | ORG-004, DEC-07 | 대상이 그룹 단위뿐 (개인이면 1인 그룹) |
| 악단 전용 속성 (가입 방식, 소유권 이전) | DEC-07, DEC-13 | 루트 `PartGroup` 행에만 값이 생기면 `Orchestra` 재도입 또는 `group_kind` 검토 |
| 실시간 피드백 | LIVE-001~006 | 저장 대상 아님 (세션 중 처리) |

### 5.1 개정 18 후 남은 결정 — 영향과 권장안

개정 18 기준 공통 미결 없음. 마지막으로 남았던 사용자 추가 SYMBOL 요소의 `stable_key` 생성 규칙(E-6)은 서버 생성 `usr-{UUIDv7}`로 정해졌다(§2.1 기호 추가·삭제). 시트 고유 항목(클래스 05의 `PdfExportHandler` B측 기록 범위 등)은 각 시트의 '확정 전 결정할 사항' 참조. 운영 설정값(실행 시간 한도 T의 job_type별 초기값 = 실측 P95)은 설계 미결이 아니라 측정 후 설정한다.


## 6. 다이어그램

| 파일 | 내용 |
|---|---|
| `diagrams/erd/erd-00-overview` | 19 entity · 34 관계 · 패키지 zone (이름만) |
| `diagrams/erd/erd-full-fields` | 19 entity · 127 필드 · 34 관계 · **모든 필드**를 한 장에 |
| `diagrams/erd/erd-01-identity-org` … `erd-05-jobs` | 패키지별 필드·PK/FK·cardinality |
| `diagrams/class/class-00-overview` | 19 클래스 · 합성 관계 · 패키지 간 참조 |
| `diagrams/class/class-01-identity-org` … `class-05-jobs` | 패키지별 속성·**연산**·다중도 (05는 `JobService`·`JobResultHandler`·핸들러 실현 포함) |
| `diagrams/class/class-full-fields` | overview 배치에 01~05 통합: 24개 클래스 · Entity 필드 127개 · 연산 57개 · 관계 39개. 생략 없이 전개 |
| `diagrams/sequence/seq-01-realtime-loop` | UML 시퀀스 · 실시간 연습 루프 (클라이언트 전용, 라이프라인 5 · 메시지 11 · LOOP 1) |
| `diagrams/sequence/seq-02-session-save` | UML 시퀀스 · 세션 시작·회차 저장·종료 (서버 경계, 라이프라인 4 · 메시지 15 · LOOP 1 · ALT 1) |

`diagrams/`는 `flowchart/`(14장), `architecture/`(2장), `erd/`(7장), `class/`(7장), `sequence/`(2장), `ai-pipeline/`(3장), `flatten/`(Figma용 SVG 32개)으로 분류한다. 원본 Mermaid는 `erd.mmd`다.

시각 테마는 저장소 루트의 `ORCI_DIAGRAM_THEME.md`(Figma 와이어프레임 테마: 캔버스 `#f3f3f3`, 흰 노드, 초점 `#dedede` 면 + `#454545` 2px 외곽선, Noto Sans KR · Noto Sans Mono, 상자 모서리 0)를 따른다. `erd/`·`class/`·`sequence/`·`architecture/`·`ai-pipeline/`이 이 테마이고, `flowchart/` 14장은 아직 이전 흑백 스킨이다.

서비스 설계 폴더에서 재생성:

```sh
bun scripts/erd-specs.js
bun scripts/erd-full-spec.js
bun scripts/class-specs.js diagrams/class
bun scripts/class-full-spec.js
python3 scripts/flatten.py --standalone diagrams
bun scripts/sync-index.js
python3 scripts/flatten.py diagrams diagrams/flatten
```

`flatten.py --standalone`은 `diagrams/<종류>/*.svg` 32개를 제자리에서 고쳐 Inkscape 같은 브라우저 밖 렌더러에서도 그려지게 한다. CSS `var()`를 값으로 바꾸고, `rgba()`를 hex와 `*-opacity`로 나누고, `@import`를 지우고, class 규칙을 표현 속성으로 복사한다. `class`와 범위 지정 `<style>`은 남기므로 같은 파일을 `index.html`에 넣어도 브라우저 표시는 그대로다. 생성 스크립트가 `.svg`를 다시 쓰면 이 단계를 다시 실행한다. `sync-index.js`는 15·16장 아키텍처 2장, 17장 개요 2장, 18장 시퀀스 2장의 임베드를 갱신한다. Figma용 평탄화(`flatten.py diagrams diagrams/flatten`)는 `<style>`과 `class`까지 지우고 `data-class`는 보존하며, 정적 연산의 밑줄도 유지하고 모든 출력의 XML 구문을 검증한다.

전체 클래스판은 기존 00 개요와 01~05 상세판을 보존한 별도 참조 도식이다. 19개 Entity에 서비스·인터페이스·핸들러 5개를 추가하고, 상세판에서 접었던 필드·연산과 세 핸들러의 실현 계약을 모두 표시한다. 기존 합성·연관 의미를 유지하며 새 권한·저장 정책은 추가하지 않는다. 필드·연산·관계 누락과 연결선 관통·교차 넘김은 `bun scripts/class-full-check.js`로 검증한다.
