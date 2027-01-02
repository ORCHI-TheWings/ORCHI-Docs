# AI 서버 연동 MVP 구성

작성일 2026-12-15. 상태: 초안. AI 파트와 합의하기 전이다.

MVP에서 실제로 만드는 범위를 적는다. 메시지와 결과 파일의 형식, 오류 코드, 재시도 규칙은 [연동 명세](ai-backend-spec.md)와 같고, 이 문서는 그중 어느 부분을 쓰는지만 정한다.

## 1. 전제

- MVP는 깨끗한 악보 이미지만 받는다.
- 이미지 복원은 하지 않는다. 복원을 거친 뒤 인식하면 정확도가 떨어지는 문제가 있어서다.
- 그래서 MVP에는 복원 워커, 복원 큐, 복원 단계 구현이 없다. 명세의 바로 경로(`DIRECT`, 결정 A10)만 쓴다.

## 2. 구조

큐는 2개다. 백엔드가 인식 큐에 넣고, 인식 워커가 이벤트 큐로 답한다.

```mermaid
flowchart LR
    app[앱] -->|"업로드 · 파일 등록 · 상태 폴링"| api

    subgraph bes[백엔드 서버]
        subgraph backend[백엔드 Java]
            api[API] --> jobs[JobService]
            jobs -->|같은 트랜잭션| outbox[(outbox)]
            outbox --> relay[릴레이]
            consumer[이벤트 소비자] --> jobs
            watchdog[감시 스케줄러] --> jobs
            jobs --> handler[RecognitionResultHandler]
        end
        store[(Object Storage)]
    end

    subgraph ais[AI 서버 Python · GPU 1개]
        inq[[인식 큐]]
        evq[[이벤트 큐]]
        subgraph recog[인식 워커 × M]
            ostage[인식 단계] --> norm[정규화]
        end
        inq --> recog
        recog -->|"STARTED · SUCCEEDED · FAILED"| evq
    end

    relay -->|"JobRequest · mode DIRECT"| inq
    consumer -->|"긴 폴링 · JobEvent"| evq

    api -.->|presigned URL| store
    recog -.->|원본 읽기 · 결과 쓰기| store
    handler -.->|notation.json 읽기| store
```

| 큐                                     | 방향               | 메시지                                  |
| -------------------------------------- | ------------------ | --------------------------------------- |
| `orchi-recognition-requests` (인식 큐) | 백엔드 → 인식 워커 | `JobRequest`, `payload.mode`는 `DIRECT` |
| `orchi-job-events` (이벤트 큐)         | 인식 워커 → 백엔드 | `JobEvent`                              |

큐 설정값은 명세 §6.1과 같다.

## 3. 처리 흐름

```mermaid
sequenceDiagram
    participant A as 앱
    participant B as 백엔드
    participant Q as 인식 큐
    participant O as 인식 워커
    participant S as Object Storage
    participant E as 이벤트 큐

    A->>B: 파일 등록 (POST score-files)
    B->>B: ScoreFile + ProcessingJob(QUEUED) + outbox, 한 트랜잭션
    B->>Q: JobRequest (attempt 1, mode DIRECT)
    Q->>O: 수신
    O->>E: JobEvent STARTED
    E->>B: QUEUED → RUNNING
    O->>S: 원본 이미지 읽기
    O->>O: 인식 단계 → 정규화
    O->>S: score.musicxml, metadata.json, notation.json 쓰기
    O->>E: JobEvent SUCCEEDED
    O->>Q: 메시지 삭제
    E->>B: 수신
    B->>S: notation.json 읽기
    B->>B: Measure·MusicElement 적재 + SUCCEEDED, 한 트랜잭션
    A->>B: 상태 폴링 (GET processing-jobs)
```

## 4. 명세에서 쓰는 부분

| 명세                       | MVP                                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------------------- |
| §5.1 `JobRequest`          | 쓴다. `payload.mode`는 항상 `DIRECT`, `payload.restoration`은 없다                                  |
| §5.2 `JobEvent`            | 쓴다. 세 종류 모두 인식 워커가 보낸다                                                               |
| §5.3 오류 코드             | `intermediate_not_found`를 뺀 12개. 원본을 읽는 워커는 인식 워커다                                  |
| §5.4 `metadata.json`       | 쓴다. `image.processed`는 `image.original`과 같고 `scale`은 `1.0`, `stages[]`에는 `omr` 하나만 있다 |
| §5.5 `notation.json`       | 쓴다. 좌표를 나눌 배율이 `1.0`이라 `layout`의 좌표가 곧 원본 좌표다                                 |
| §5.6 `payload.restoration` | 쓰지 않는다                                                                                         |
| §6.3 복원 워커 규칙        | 쓰지 않는다                                                                                         |
| §6.3 인식 워커 규칙        | 쓴다. 2번 단계는 바로 경로 쪽만 해당한다                                                            |
| §6.4 백엔드의 이벤트 처리  | 쓴다. 재시도는 인식 큐에 다시 넣는다                                                                |
| §6.5 Object Storage        | `restored.png`가 없다. 결과 파일은 3개다                                                            |
| §6.6 결과 검증과 적재      | 쓴다                                                                                                |
| §7.2 단계 인터페이스       | `RecognitionStage`만 구현한다. 입력 이미지는 원본이다                                               |
| §7.3 `workerVersion`       | `orci-ai-worker/{워커 버전} recognition/{인식 단계 버전}`                                           |
| §7.4 입력 한도             | 형식, 장수, 크기, 픽셀 한도(2,400만)를 쓴다. 복원 건너뛰기 규칙은 해당 없다                         |

재시도는 명세와 같다. 재시도 가능한 실패는 인식 워커가 같은 메시지로 한 번 더 하고(단계 한도 2), 그래도 실패하면 `FAILED`를 보낸다. 백엔드가 `attempt`를 올려 인식 큐에 다시 넣는다(최대 시도 3).

## 5. 구성 요소

| 요소             | MVP                                                                                |
| ---------------- | ---------------------------------------------------------------------------------- |
| 큐               | AI 서버의 ElasticMQ 컨테이너. 큐 2개                                               |
| Object Storage   | 백엔드 서버의 MinIO 컨테이너                                                       |
| 워커             | AI 서버 compose의 `recognition-worker` 서비스 M개. `ORCHI_WORKER_ROLE=recognition` |
| 백엔드 경로 설정 | `DIRECT` 고정                                                                      |
| 리버스 프록시    | AI 서버의 Caddy. `https://queue.<도메인>`, 백엔드 서버 IP만 넘긴다 (명세 §3.4)     |

AI 서버가 Docker를 쓸 수 없으면 명세 §3.4의 "Docker를 쓸 수 없는 AI 서버" 배치를 쓴다(A15). 큐는 백엔드 서버의 compose에, 인식 워커는 AI 서버의 `supervisord`에 두고 리버스 프록시 대신 SSH 터널로 잇는다.

워커에 필요한 환경 변수는 명세 §7.5에서 `ORCHI_RESTORATION_QUEUE`, `ORCHI_RESTORATION_STAGE`, `ORCHI_MAX_RECEIVE_COUNT`를 뺀 것이다.

## 6. AI 파트가 할 일

1. `RecognitionStage`를 구현한다 (명세 §7.2). 원본 이미지 한 장을 받아 평문 MusicXML과 메타데이터를 낸다.
2. 요소별 위치와 신뢰도(`layout`)를 낼 수 있는지 답한다 (명세 §10 Q1).
3. 인식 단계의 처리 시간과 GPU 메모리 사용량을 재서 알려 준다. 서빙 담당이 시간 한도 T와 워커 수 M을 정하는 데 쓴다 (명세 §10 Q6, Q10).

AI 파트가 만드는 것은 `RecognitionStage` 구현 하나다. 아래는 서빙 담당(이 문서 작성자)이 한다.

1. 인식 워커: 큐 소비, 원본 내려받기, 단계 호출, 정규화, 결과 저장, 이벤트 발행 (명세 §6.3, §7).
2. AI 서버의 compose: ElasticMQ(큐 2개), 리버스 프록시, `recognition-worker` M개.
3. 서버 사이 연결: `queue.<도메인>`과 `storage.<도메인>`의 DNS, 프록시의 백엔드 서버 IP 허용, 워커 전용 Object Storage 자격 증명 (명세 §3.4 "연결 방법").
4. 백엔드 쪽 연동: outbox 릴레이, 이벤트 소비자, 감시 스케줄러, 결과 적재 (명세 §9).

## 7. 전체 설계로 넓힐 때

워커 코드와 메시지 형식은 바꾸지 않는다. 아래만 더한다.

1. 복원 단계 구현(`RestorationStage`)과 복원 워커 서비스.
2. 복원 큐 `orchi-restoration-requests`.
3. 백엔드 경로 설정에 `RESTORE` 추가. `RESTORE` 요청은 복원 큐로 발행한다.

깨끗한 악보는 그 뒤에도 바로 경로로 보낼 수 있다. 경로를 누가 고르는지는 정하지 않았다 (명세 §10 Q13).

## 8. 서버 사이에서 요청을 보내고 받는 방법

백엔드와 AI 서버는 다른 서버다. 큐 2개는 AI 서버에 있고, Object Storage는 백엔드 서버에 있다 (명세 §3.4).

```mermaid
flowchart LR
    subgraph bes[백엔드 서버]
        be[백엔드 Java]
        store[(Object Storage)]
    end

    subgraph ais[AI 서버]
        inq[[인식 큐]]
        evq[[이벤트 큐]]
        worker[인식 워커 × M]
        inq --> worker
        worker --> evq
    end

    be -->|"① SendMessage · JobRequest"| inq
    be -->|"④ ReceiveMessage 긴 폴링 · JobEvent"| evq
    worker -.->|"② 원본 읽기"| store
    worker -.->|"③ 결과 쓰기"| store
    be -.->|"⑤ notation.json 읽기"| store
```

1. 앱이 올린 악보 이미지는 백엔드 서버의 Object Storage에 있다. 백엔드는 파일 등록 때 `ScoreFile`, `ProcessingJob`, outbox 행을 한 트랜잭션에 기록하고, 릴레이가 AI 서버의 인식 큐에 `JobRequest`를 넣는다. 메시지에는 이미지의 버킷과 키만 있다.
2. 인식 워커가 같은 서버의 인식 큐에서 메시지를 받고, 백엔드 서버의 Object Storage에 붙어 원본 이미지를 읽는다.
3. 인식 워커가 결과 파일 3개를 같은 Object Storage에 쓰고, 같은 서버의 이벤트 큐에 `JobEvent`를 넣는다.
4. 백엔드의 이벤트 소비자가 AI 서버의 이벤트 큐를 긴 폴링해 `JobEvent`를 가져온다.
5. 백엔드가 자기 Object Storage에서 `notation.json`을 읽어 DB에 적재하고 이벤트 메시지를 지운다.

서버를 넘는 연결은 둘이다: 백엔드가 AI 서버의 큐 브로커에 거는 연결(`https://queue.<도메인>`)과, 워커가 백엔드 서버의 Object Storage에 거는 연결(`https://storage.<도메인>`)이다. AI 서버가 백엔드 API를 부르는 일은 없다. 접근 제한과 한쪽이 닿지 않을 때의 처리는 명세 §3.4와 같다.
