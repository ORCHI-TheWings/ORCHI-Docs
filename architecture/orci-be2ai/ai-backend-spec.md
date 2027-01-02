# AI 서버 연동 명세 (백엔드 ↔ AI 워커)

작성일 2026-12-15. 상태: 초안. AI 파트와 합의하기 전이다.

백엔드(Java)가 악보 인식 작업을 서빙 워커(Python, 아래에서는 워커)에 맡기고 결과를 돌려받는 방법을 정한다. 계약 버전은 2다. 버전 1은 ORCI-AI 저장소의 `docs/02-queue-contract.md`에 있는 현행 계약이다.

기준 문서:

- `architecture/orci-service-design/entities.md` §2.1 작업 재시도·작업 상태, §2.2 비동기 처리 규칙
- `architecture/orci-service-design/api-spec.md` §5.10 ProcessingJob, §5.11 Measure, §5.12 MusicElement
- 백엔드 저장소 `plans/IMPLEMENTATION_PLAN.md` §2 범위, §10 AI 팀과 정할 것
- ORCI-AI 저장소 `docs/01-pipeline.md`, `docs/02-queue-contract.md`

## 1. 범위

| 항목                                                   | 이 문서에서                                                                                        |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 악보 인식(`RECOGNITION`)                               | 요청·이벤트·결과 파일 형식을 모두 정한다                                                           |
| 반주 생성(`ACCOMPANIMENT`), PDF 내보내기(`PDF_EXPORT`) | 같은 봉투(§5.1)를 쓴다. `payload`와 `result`는 정하지 않았다 (§10)                                 |
| 악보 제목 인식                                         | 큐를 쓰지 않는 요청과 응답 방식의 HTTP API다. 형식과 연결 방법을 정한다 (§3.4, §5.7)               |
| 모델 연구와 최적화                                     | 다루지 않는다. 파이프라인 담당자의 일이다. 이 문서는 파이프라인의 입출력 인터페이스(§7.2)만 정한다 |
| 실시간 연주 판정                                       | 다루지 않는다. 앱 안에서 처리한다                                                                  |

## 2. 확정한 결정

| #   | 결정                                                                                                                                                                                                                                                                             | 근거                                                                                                                                          |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | 전송은 SQS API 큐 3개다: 복원 큐, 인식 큐, 이벤트 큐. 운영은 Amazon SQS, MVP와 로컬은 ElasticMQ 컨테이너를 쓴다                                                                                                                                                                  | 2026-12-14 사용자 확인. 설계 문서와 ORCI-AI v1 워커가 이미 SQS 기준이다                                                                       |
| A2  | MusicXML을 마디·요소 JSON으로 바꾸는 일은 워커의 후처리 단계가 한다. 백엔드는 MusicXML을 파싱하지 않는다                                                                                                                                                                         | 2026-12-14 사용자 확인. 백엔드 계획 결정 D3                                                                                                   |
| A3  | 재시도는 백엔드가 맡는다. 워커는 시도마다 이벤트를 보내고, 백엔드가 시도 횟수와 시간 한도를 관리한다. DLQ는 두지 않는다                                                                                                                                                          | 2026-12-14 사용자 확인. Entity 규칙 "작업 재시도"                                                                                             |
| A4  | 큰 데이터는 메시지에 넣지 않는다. 메시지는 Object Storage 키만 싣는다                                                                                                                                                                                                            | SQS 메시지 크기 한도. 결과 JSON은 악보 한 장에 수백 KB가 될 수 있다                                                                           |
| A5  | 워커는 단계별로 나눈다: 복원 워커 N개, 인식 워커 M개. 각 워커는 오래 떠 있는 프로세스이고 뜰 때 자기 단계의 모델을 한 번 올린다. 작업마다 모델을 새로 올리지 않고, 추론 API 서버도 따로 두지 않는다                                                                              | 2026-12-15 사용자 확인. 인식이 복원보다 느려 단계별로 워커 수를 따로 정한다(N < M). 모델 적재 비용은 프로세스가 뜰 때 한 번만 낸다            |
| A6  | 워커 프로세스에는 외부에서 들어오는 경로가 없다. 일은 큐로만 받는다. AI 서버가 밖으로 여는 것은 큐 브로커 앞의 리버스 프록시 하나다 (§3.4)                                                                                                                                       | 아키텍처 설명서 "Python 워커는 공개 경로가 없고 큐로만 일을 받습니다"                                                                         |
| A7  | 워커에 작업을 나눠 주는 일과 작업 손실 방지는 SQS 기능으로 한다. 분배 프로세스와 관리 프로세스를 따로 만들지 않는다 (§3.5)                                                                                                                                                       | 2026-12-15 사용자 확인. 워커가 죽으면 가시성 제한이 끝난 뒤 큐가 같은 메시지를 다른 워커에게 준다                                             |
| A8  | 인식 단계의 재시도 가능한 실패는 인식 단계만 다시 한다. 단계 한도를 넘으면 백엔드가 다음 시도를 그 경로의 처음부터 다시 시킨다. 복원 경로면 복원 단계부터, 바로 경로면 인식 단계부터다                                                                                           | 2026-12-15 사용자 확인                                                                                                                        |
| A9  | 모든 워커는 서버 한 대에서 GPU 1개를 함께 쓴다                                                                                                                                                                                                                                   | 2026-12-15 사용자 확인. 현재 서버는 A100 80GB 1대다                                                                                           |
| A10 | 경로는 두 가지다. 복원 경로(`RESTORE`)는 복원 워커를 거치고, 바로 경로(`DIRECT`)는 백엔드가 인식 큐에 바로 넣어 원본 이미지를 인식한다. 경로는 요청의 `payload.mode`에 적힌다. 그 값을 무엇으로 정하는지는 정하지 않았고(§10 Q13), 지금은 백엔드 설정 하나다                     | 2026-12-15 사용자 확인. 깨끗한 악보는 복원을 거치면 인식 정확도가 떨어진다                                                                    |
| A11 | MVP는 바로 경로만 쓴다. 복원 워커와 복원 큐를 두지 않는다. 구성은 `ai-backend-mvp.md`에 따로 적는다                                                                                                                                                                              | 2026-12-15 사용자 확인. MVP는 깨끗한 악보 이미지만 받는다                                                                                     |
| A12 | 백엔드와 AI 서버는 서로 다른 서버다. 큐 브로커는 AI 서버에 두고, 백엔드가 그 큐에 요청을 넣고 이벤트를 가져간다. AI 서버는 백엔드를 부르지 않는다 (§3.4)                                                                                                                         | 2026-12-16 사용자 확인                                                                                                                        |
| A13 | 악보 이미지와 결과 파일은 백엔드 쪽 Object Storage에 둔다. 큐 메시지에는 버킷과 키만 싣고, 워커가 Object Storage에 직접 접속해 읽고 쓴다 (§3.4)                                                                                                                                  | 2026-12-16 사용자 확인. 백엔드가 이미 Object Storage를 쓴다                                                                                   |
| A14 | 두 서버는 공인 IP와 도메인으로 연결한다. 큐는 `https://queue.<도메인>`의 리버스 프록시 뒤에 두고 프록시가 백엔드 서버 IP만 넘긴다. 워커는 Object Storage의 외부 주소 `https://storage.<도메인>`에 워커 전용 자격 증명으로 붙는다 (§3.4)                                          | 2026-12-17 사용자 확인: 두 서버를 서빙 담당이 관리해 포트와 도메인을 직접 열 수 있다. 프록시와 허용 방식은 이 문서가 정했다                   |
| A15 | AI 서버가 Docker를 쓸 수 없고 80과 443 포트를 받지 못하면 큐 브로커를 백엔드 서버에 둔다. 백엔드 서버가 AI 서버로 SSH 연결 하나를 열어 큐, Object Storage, 제목 인식 API를 잇는다. A12와 A14의 배치 대신 쓰고 메시지와 규칙은 같다. 백엔드 저장소의 배포 구성이 이 배치다 (§3.4) | 엘리스 인스턴스는 그 자체가 컨테이너다. 백엔드 저장소 `compose.deploy.yaml`과 `deploy/tunnel/`, ORCHI-AI 저장소 `guides/12-native-serving.md` |

## 3. 구성

### 3.1 담당

| 구성 요소                     | 담당                      | 하는 일                                                                                                                              |
| ----------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 백엔드 (Java)                 | 백엔드                    | 작업 행 생성, 요청 발행, 이벤트 소비, 재시도, 결과를 DB에 적재                                                                       |
| 복원 워커 (Python)            | 서빙 담당(이 문서 작성자) | 복원 큐 소비, 원본 내려받기, 복원 단계 호출, 복원 이미지 저장, 인식 큐 발행                                                          |
| 인식 워커 (Python)            | 서빙 담당(이 문서 작성자) | 인식 큐 소비, 입력 이미지(복원 이미지 또는 원본) 내려받기, 인식 단계 호출, 정규화(MusicXML → 마디·요소 JSON), 결과 저장, 이벤트 발행 |
| 복원 단계 (Python 라이브러리) | AI 파트                   | 이미지 한 장 → 화질 복원 → 복원 이미지                                                                                               |
| 인식 단계 (Python 라이브러리) | AI 파트                   | 이미지 한 장(복원 이미지 또는 원본) → 기호 인식 → 음계·박자 해석 → MusicXML + 메타데이터                                             |

AI 서버에서 모델(단계 구현)만 AI 파트가 만든다. 그 밖의 AI 서버 쪽 전부, 곧 워커, 큐 브로커, AI 서버의 compose와 배포, 서버 사이 연결과 운영은 서빙 담당이 구현하고 정한다. 서빙 담당은 백엔드 구현도 맡는다.

워커는 단계를 라이브러리로 불러온다. 워커와 단계 사이의 경계는 §7.2의 인터페이스 두 개다. 모델을 바꿔도 이 인터페이스가 같으면 워커와 백엔드는 바뀌지 않는다. 아래에서 "워커"는 두 워커를 함께 가리킨다.

### 3.2 구조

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
        reqq[[복원 큐]]
        midq[[인식 큐]]
        evq[[이벤트 큐]]
        subgraph rest[복원 워커 × N]
            rstage[복원 단계]
        end
        subgraph recog[인식 워커 × M]
            ostage[인식 단계] --> norm[정규화]
        end
        reqq --> rest
        rest -->|"JobRequest + payload.restoration"| midq
        midq --> recog
        rest -->|STARTED · FAILED| evq
        recog -->|"SUCCEEDED · FAILED · 바로 경로의 STARTED"| evq
    end

    relay -->|"JobRequest · mode RESTORE"| reqq
    relay -->|"JobRequest · mode DIRECT"| midq
    consumer -->|"긴 폴링 · JobEvent"| evq

    api -.->|presigned URL| store
    rest -.->|원본 읽기 · 복원 이미지 쓰기| store
    recog -.->|입력 이미지 읽기 · 결과 쓰기| store
    handler -.->|notation.json 읽기| store
```

### 3.3 환경별 구현

| 요소           | MVP·로컬                                                                                   | 운영(나중)                    |
| -------------- | ------------------------------------------------------------------------------------------ | ----------------------------- |
| 큐             | AI 서버의 ElasticMQ 컨테이너                                                               | Amazon SQS Standard           |
| Object Storage | 백엔드 서버의 MinIO 컨테이너                                                               | Amazon S3                     |
| 워커           | compose의 `restoration-worker`(N개), `recognition-worker`(M개) 서비스. GPU 1개를 함께 쓴다 | GPU 서버 1대 (현재 A100 80GB) |

코드는 SQS API와 S3 API만 쓴다. 환경은 엔드포인트 설정으로 바꾼다. ElasticMQ는 기본 설정에서 메시지를 메모리에만 둔다. AI 서버나 브로커가 재시작하면 대기 중인 메시지가 사라지므로 §6.4의 재발행 규칙이 필요하다.

### 3.4 서버 배치와 서버 사이 연결

백엔드와 AI 서버는 물리적으로 다른 서버다. 이 절은 MVP·로컬 구성(ElasticMQ, MinIO)의 배치다. 운영에서 Amazon SQS와 Amazon S3를 쓰면 큐와 저장소가 두 서버 밖에 있고, 두 서버 모두 밖으로만 연결한다. 메시지와 규칙은 같다.

이 문서의 다른 표에서 `→`는 메시지나 파일이 가는 방향이다. 아래 "서버 사이의 연결" 표에서만 연결을 거는 쪽을 뜻한다.

| 서버        | 실행하는 것                                        |
| ----------- | -------------------------------------------------- |
| 백엔드 서버 | 백엔드(Java), PostgreSQL, Object Storage           |
| AI 서버     | 큐 브로커(큐 3개, MVP는 2개), 복원 워커, 인식 워커 |

서버 사이의 연결은 세 가지다.

| 연결   | 거는 쪽 → 받는 쪽                   | 방식           | 쓰는 일                                                                              |
| ------ | ----------------------------------- | -------------- | ------------------------------------------------------------------------------------ |
| 큐     | 백엔드 → AI 서버의 큐 브로커        | SQS API (HTTP) | 요청 넣기(`SendMessage`), 이벤트 가져오기(`ReceiveMessage` 긴 폴링, `DeleteMessage`) |
| 저장소 | 워커 → 백엔드 서버의 Object Storage | S3 API (HTTP)  | 원본 읽기, 복원 이미지와 결과 쓰기·읽기                                              |
| 제목   | 백엔드 → AI 서버의 제목 인식 API    | HTTP           | 이미지 한 장을 보내고 그 응답으로 제목을 받는다 (§5.7)                               |

- 요청도 응답도 백엔드가 건다. 백엔드가 큐에 넣고, 백엔드가 이벤트 큐를 긴 폴링해 가져간다. AI 서버가 백엔드 API를 부르는 콜백은 없다.
- 제목 인식만 이미지 바이트가 백엔드에서 AI 서버로 바로 간다. 악보를 만들기 전에 부르므로 Object Storage에 올린 파일이 없다.
- 이미지 바이트는 큐를 지나지 않는다. 메시지에는 버킷과 키만 있고, 주소(엔드포인트)는 없다. 백엔드와 워커는 같은 버킷·키를 각자 설정된 주소로 접속한다. 백엔드는 내부 주소, 워커는 백엔드 서버의 외부 주소(`https://storage.<도메인>`)다.
- 워커는 같은 서버의 브로커에 로컬 주소로 붙는다. 복원 워커가 인식 큐에 넣는 일은 AI 서버 안에서 끝난다.

경로별로 서버를 넘는 통신:

| 단계        | 바로 경로 (MVP)                       | 복원 경로                                                   |
| ----------- | ------------------------------------- | ----------------------------------------------------------- |
| 요청        | 백엔드 → 인식 큐                      | 백엔드 → 복원 큐                                            |
| 원본 읽기   | 인식 워커 ← Object Storage            | 복원 워커 ← Object Storage                                  |
| 복원 이미지 | 없음                                  | 복원 워커 → Object Storage → 인식 워커 (쓰기 1번, 읽기 1번) |
| 결과 쓰기   | 인식 워커 → Object Storage (파일 3개) | 같다                                                        |
| 이벤트      | 백엔드 ← 이벤트 큐                    | 같다                                                        |

복원 이미지는 원본의 16배 픽셀이라 수십 MB다. 복원 경로에서는 이 파일이 서버 사이를 두 번 오간다. 두 워커가 같은 서버에 있으므로 AI 서버의 로컬 디스크에 두는 방법도 있다 (§10 Q15).

접근 제한:

- ElasticMQ에는 인증이 없다. 그래서 ElasticMQ 포트는 AI 서버 밖에 열지 않고, 앞에 둔 리버스 프록시가 백엔드 서버 IP에서 온 요청만 넘긴다 (아래 "연결 방법").
- 워커는 Object Storage에 워커 전용 자격 증명으로 붙는다. 권한은 §6.5의 범위다. 앱이 쓰는 presigned URL과는 별개다.

한쪽이 닿지 않을 때:

| 상황                                                         | 처리                                                                                                      |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| 백엔드가 큐에 넣지 못한다                                    | 릴레이가 outbox 행을 남기고 다시 시도한다. 작업은 `QUEUED`에 머물고 `attempt`는 오르지 않는다             |
| 백엔드가 이벤트 큐를 읽지 못한다                             | 이벤트는 큐에 남는다. 소비자가 다시 붙으면 이어서 받는다. 그동안 T를 넘긴 작업은 `timeout`으로 재시도된다 |
| 브로커가 재시작해 메시지가 사라졌다                          | 감시 스케줄러의 대기 한도와 T가 찾아내 다시 발행한다 (§6.4)                                               |
| 워커가 Object Storage에 닿지 못한다                          | `FAILED storage_error`(재시도 가능)                                                                       |
| 백엔드가 제목 인식 API에 닿지 못하거나 제때 답을 받지 못한다 | 앱에 `503 TITLE_RECOGNITION_UNAVAILABLE`을 준다. 다시 시도하지 않는다. 앱은 곡명 칸을 그대로 둔다         |

연결 방법:

두 서버는 공인 IP와 도메인으로 연결한다. 두 서버 모두 서빙 담당이 관리하므로 포트와 DNS를 직접 연다. 사설망(VPN)은 두지 않는다. 도메인은 `orchi.fun`으로 정했다(2027-01-02). 이 문서의 `<도메인>`은 이 값이다 (§10 Q16).

| 연결   | 거는 쪽이 쓰는 주소        | 받는 것                                                                        | 막는 방법                                                                                          |
| ------ | -------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 큐     | `https://queue.<도메인>`   | AI 서버의 리버스 프록시(Caddy). 받은 요청을 같은 서버의 ElasticMQ에 넘긴다     | 프록시가 백엔드 서버 IP에서 온 요청만 넘기고 나머지는 거부한다                                     |
| 저장소 | `https://storage.<도메인>` | 백엔드 서버의 Object Storage. 앱이 presigned URL로 쓰는 외부 주소와 같은 주소  | 워커 전용 자격 증명과 그 권한 (§6.5)                                                               |
| 제목   | `https://title.<도메인>`   | AI 서버의 리버스 프록시(Caddy). 받은 요청을 같은 서버의 제목 인식 API에 넘긴다 | 프록시가 백엔드 서버 IP에서 온 요청만 넘긴다. API는 `Authorization: Bearer` 토큰도 검사한다 (§5.7) |

- AI 서버가 밖에 여는 포트는 80과 443이고, 둘 다 리버스 프록시가 받는다. 80은 TLS 인증서 발급(ACME)과 443으로 넘기는 데만 쓴다. ElasticMQ 포트(9324)는 호스트에 열지 않고 compose 내부 망에만 둔다.
- IP 허용은 프록시 설정에 건다. Docker가 연 포트는 호스트 방화벽(ufw 등) 규칙을 거치지 않아서, 호스트 방화벽만으로는 막히지 않는다. 클라우드 보안 그룹을 쓰면 거기서도 443을 백엔드 서버 IP로만 연다. 80은 인증서 발급 때문에 열어 둔다.
- 백엔드 서버의 공인 IP는 고정이어야 한다. 고정할 예정이고 주소는 아직 확인하지 않았다 (§10 Q17). 바뀌면 프록시의 허용 목록을 고친다. 고정할 수 없으면 두 서버를 WireGuard로 묶고 큐를 그 망에만 연다.
- 프록시의 응답 시간 제한은 긴 폴링 대기(SQS 최대 20초)보다 길게 둔다.
- 워커는 같은 서버의 브로커에 `http://elasticmq:9324`로 붙고 프록시를 지나지 않는다.
- 연결을 연 뒤 백엔드 서버에서 큐 이름으로 `GetQueueUrl`을 부르고, 받은 주소로 `SendMessage`가 되는지 확인한다. 받은 주소가 `localhost:9324`라서 실패하면 ElasticMQ의 `node-address`를 `https://queue.<도메인>:443`으로 맞춘다.

Docker를 쓸 수 없는 AI 서버:

AI 서버가 그 자체로 컨테이너라 Docker를 쓸 수 없고 80과 443 포트를 받지 못할 때의 배치다(A15, 엘리스 인스턴스). 큐 브로커를 백엔드 서버로 옮기고, 리버스 프록시와 도메인 대신 백엔드 서버가 AI 서버로 거는 SSH 연결 하나를 쓴다. 메시지, 큐 이름, 동작 규칙은 위와 같다.

| 서버        | 실행하는 것                                                                  |
| ----------- | ---------------------------------------------------------------------------- |
| 백엔드 서버 | 백엔드(Java), PostgreSQL, Object Storage, 큐 브로커. 모두 compose의 서비스다 |
| AI 서버     | 인식 워커와 제목 인식 API. 컨테이너 없이 `supervisord`로 상주 실행한다       |

| 연결   | SSH 전달                                                                                 | 쓰는 쪽         |
| ------ | ---------------------------------------------------------------------------------------- | --------------- |
| 큐     | `RemoteForward`. AI 서버의 `127.0.0.1:9324`를 백엔드 서버의 `127.0.0.1:9324`로           | 인식 워커       |
| 저장소 | `RemoteForward`. AI 서버의 `127.0.0.1:9000`을 백엔드 서버의 `127.0.0.1:9000`으로         | 인식 워커       |
| 제목   | `LocalForward`. 백엔드 서버의 Docker 브리지 주소 8000번을 AI 서버의 `127.0.0.1:8000`으로 | 백엔드 컨테이너 |

- 백엔드는 같은 compose 망의 브로커에 `http://elasticmq:9324`로 붙는다. 워커는 터널로 온 `http://127.0.0.1:9324`와 `http://127.0.0.1:9000`에 붙는다.
- AI 서버의 프로세스는 모두 `127.0.0.1`만 쓴다. ElasticMQ 포트는 백엔드 서버에서도 `127.0.0.1`에만 연다. 도메인, 인증서, 리버스 프록시는 AI 서버에 두지 않는다.
- 터널은 백엔드 서버의 systemd 서비스가 유지하고 끊기면 다시 연결한다. 끊긴 동안 요청은 큐에 남고, T를 넘긴 작업은 §6.4의 감시가 다시 발행한다.
- 설정은 백엔드 저장소의 `compose.deploy.yaml`, `deploy/tunnel/`과 ORCHI-AI 저장소의 `deploy/native/`에 있다.

### 3.5 작업 분배와 손실 방지

분배 프로세스와 관리 프로세스는 없다. 그 역할을 아래가 맡는다.

| 역할                            | 맡는 것                                                                                                                     |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 큐의 작업을 워커에게 나눠 주기  | 같은 단계의 워커들이 같은 큐를 긴 폴링한다. 큐가 메시지 하나를 워커 하나에게만 준다. 작업 단위는 이미지 한 장이다           |
| 워커가 죽었을 때 작업 되살리기  | 워커는 단계가 끝난 뒤에만 메시지를 지운다. 죽으면 가시성 제한(120초)이 끝난 뒤 큐가 같은 메시지를 다른 워커에게 준다 (§6.3) |
| 계속 죽게 만드는 작업 걸러 내기 | 수신 횟수가 한도를 넘으면 `FAILED worker_crash_loop`로 끝낸다 (§6.3)                                                        |
| 죽은 워커 다시 띄우기           | compose의 재시작 정책. A15의 배치에서는 `supervisord`의 자동 재시작                                                         |
| 큐 밖에서 사라진 작업 찾기      | 백엔드 감시 스케줄러의 시간 한도 T와 대기 한도 (§6.4)                                                                       |

## 4. 처리 흐름

복원 경로의 흐름이다. 바로 경로에서는 백엔드가 `JobRequest`를 인식 큐에 넣고, 인식 워커가 `STARTED`를 보낸 뒤 원본 이미지를 읽어 인식한다. 복원 워커와 `restored.png`가 없다. 바로 경로의 흐름은 `ai-backend-mvp.md`에 있다.

```mermaid
sequenceDiagram
    participant A as 앱
    participant B as 백엔드
    participant Q as 복원 큐
    participant R as 복원 워커
    participant M as 인식 큐
    participant O as 인식 워커
    participant S as Object Storage
    participant E as 이벤트 큐

    A->>B: 파일 등록 (POST score-files)
    B->>B: ScoreFile + ProcessingJob(QUEUED) + outbox, 한 트랜잭션
    B->>Q: JobRequest (attempt 1)
    Q->>R: 수신
    R->>E: JobEvent STARTED
    E->>B: QUEUED → RUNNING
    R->>S: 원본 이미지 읽기
    R->>R: 복원 단계
    R->>S: restored.png 쓰기
    R->>M: JobRequest + payload.restoration
    R->>Q: 요청 메시지 삭제
    M->>O: 수신
    O->>S: restored.png 읽기
    O->>O: 인식 단계 → 정규화
    O->>S: score.musicxml, metadata.json, notation.json 쓰기
    O->>E: JobEvent SUCCEEDED
    O->>M: 인식 큐 메시지 삭제
    E->>B: 수신
    B->>S: notation.json 읽기
    B->>B: Measure·MusicElement 적재 + SUCCEEDED, 한 트랜잭션
    A->>B: 상태 폴링 (GET processing-jobs)
```

## 5. 데이터 타입

공통 규칙:

- JSON 필드 이름은 camelCase다.
- ID는 백엔드가 만든 UUID 문자열이다. 시각은 ISO 8601 UTC(`2026-12-15T04:10:00Z`)다.
- `schemaVersion`은 정수다. 필드 추가는 버전을 올리지 않는다. 받는 쪽은 모르는 필드를 무시한다. 필드 삭제나 의미 변경은 버전을 올린다.
- 메시지에 사용자·그룹 ID를 넣지 않는다. 권한 검사는 백엔드가 큐에 넣기 전에 끝낸다. 버전 1의 `userId`, `groupId`는 뺐다.

### 5.1 JobRequest: 백엔드 → 워커 (복원 큐 또는 인식 큐)

```json
{
  "schemaVersion": 2,
  "jobId": "019403a2-7c1e-7b3a-9f10-2f6f0c1d8e01",
  "jobType": "RECOGNITION",
  "versionId": "019403a1-11aa-7d55-8c22-6a0b7e9f4c10",
  "attempt": 1,
  "requestedAt": "2026-12-15T04:10:00Z",
  "payload": {
    "mode": "RESTORE",
    "sources": [
      {
        "fileId": "019403a1-9d0c-7e21-b6f4-0c7a5d2e3b77",
        "fileOrder": 1,
        "bucket": "orci",
        "key": "scores/019403a1-11aa-7d55-8c22-6a0b7e9f4c10/files/1.png",
        "contentType": "image/png",
        "byteSize": 3481223
      }
    ],
    "parts": [
      {
        "partIndex": 0,
        "scorePartId": "019403a0-55e1-7c3b-a0d2-4f8e6b1c2d90",
        "name": "Flute"
      }
    ],
    "output": {
      "bucket": "orci",
      "prefix": "recognition/019403a1-11aa-7d55-8c22-6a0b7e9f4c10/019403a2-7c1e-7b3a-9f10-2f6f0c1d8e01/1/"
    }
  }
}
```

| 필드            | 타입     | 필수 | 내용                                                                             |
| --------------- | -------- | ---- | -------------------------------------------------------------------------------- |
| `schemaVersion` | integer  | ✓    | `2`                                                                              |
| `jobId`         | uuid     | ✓    | `ProcessingJob.jobId`. 재시도해도 같다                                           |
| `jobType`       | enum     | ✓    | `RECOGNITION` · `ACCOMPANIMENT` · `PDF_EXPORT`. 이 문서는 `RECOGNITION`만 정한다 |
| `versionId`     | uuid     | ✓    | 대상 `ScoreVersion`                                                              |
| `attempt`       | integer  | ✓    | 이 메시지가 몇 번째 시도인지. 1부터 3까지                                        |
| `requestedAt`   | datetime | ✓    | `ProcessingJob.requestedAt`                                                      |
| `payload`       | object   | ✓    | `jobType`별 입력. `RECOGNITION`이면 아래 `RecognitionInput`                      |

`RecognitionInput`:

| 필드                      | 타입    | 필수 | 내용                                                                                                                                         |
| ------------------------- | ------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `sources`                 | array   | ✓    | 원본 파일. `fileOrder` 오름차순. 계약 2에서는 길이가 정확히 1이다                                                                            |
| `sources[].fileId`        | uuid    | ✓    | `ScoreFile.fileId`                                                                                                                           |
| `sources[].fileOrder`     | integer | ✓    | `ScoreFile.fileOrder`                                                                                                                        |
| `sources[].bucket`, `key` | string  | ✓    | 원본 객체. `key`는 `ScoreFile.fileUri`(불변 최종 키)                                                                                         |
| `sources[].contentType`   | string  | ✓    | `image/jpeg` 또는 `image/png`                                                                                                                |
| `sources[].byteSize`      | integer | ✓    | 등록 때 검증한 크기                                                                                                                          |
| `parts`                   | array   | ✓    | 악보의 `ScorePart` 전부, 생성 순서(ID 오름차순). 1개 이상. 워커는 인식한 각 파트에 이 목록의 `scorePartId` 하나를 붙여 결과로 돌려준다(§5.5) |
| `parts[].partIndex`       | integer | ✓    | 0부터                                                                                                                                        |
| `parts[].scorePartId`     | uuid    | ✓    | `ScorePart.scorePartId`                                                                                                                      |
| `parts[].name`            | string  | ✓    | `ScorePart.partName`. 워커는 MusicXML `part-name`과 대조할 수 있다(맞지 않아도 실패하지 않는다)                                              |
| `output.bucket`, `prefix` | string  | ✓    | 결과를 쓸 위치. `prefix`는 `/`로 끝나고 시도마다 다르다                                                                                      |
| `mode`                    | enum    | ✓    | `RESTORE`(복원 경로) 또는 `DIRECT`(바로 경로). 백엔드는 `RESTORE`면 복원 큐에, `DIRECT`면 인식 큐에 발행한다                                 |
| `restoration`             | object  |      | 복원 워커만 넣는다 (§5.6). 백엔드는 넣지 않는다                                                                                              |

경로는 백엔드 설정으로 정한다. 사용자가 업로드할 때 고르게 할지는 정하지 않았다 (§10 Q13). 워커는 자기 큐와 `mode`가 맞지 않는 메시지(복원 큐의 `DIRECT`, 인식 큐의 `payload.restoration` 없는 `RESTORE`)를 `invalid_request`로 끝낸다.

`sources`를 배열로 둔 것은 여러 장 입력을 열 때 형식을 바꾸지 않기 위해서다.

### 5.2 JobEvent: 워커 → 백엔드 (이벤트 큐)

세 종류다. 공통 필드는 같다.

| 필드                                       | 타입     | 필수          | 내용                                                               |
| ------------------------------------------ | -------- | ------------- | ------------------------------------------------------------------ |
| `schemaVersion`                            | integer  | ✓             | `2`                                                                |
| `eventId`                                  | uuid     | ✓             | 이벤트마다 새로 만든다. 로그 추적용이다. 중복 판정에는 쓰지 않는다 |
| `eventType`                                | enum     | ✓             | `STARTED` · `SUCCEEDED` · `FAILED`                                 |
| `jobId`, `jobType`, `versionId`, `attempt` |          | ✓             | 요청의 값을 그대로 돌려준다                                        |
| `workerVersion`                            | string   | ✓             | `ProcessingJob.workerVersion`에 저장할 값. 형식은 §7.3             |
| `startedAt`                                | datetime | ✓             | 워커가 이 시도를 시작한 시각. 세 종류 모두에 넣는다                |
| `occurredAt`                               | datetime | ✓             | 이벤트를 만든 시각                                                 |
| `result`                                   | object   | `SUCCEEDED`만 | `jobType`별 결과. `RECOGNITION`이면 `RecognitionOutput`            |
| `error`                                    | object   | `FAILED`만    | `JobError`                                                         |

`startedAt`을 모든 이벤트에 넣는 이유: Standard 큐는 순서를 보장하지 않는다. `SUCCEEDED`가 `STARTED`보다 먼저 와도 백엔드가 `startedAt`을 채울 수 있다.

성공 이벤트:

```json
{
  "schemaVersion": 2,
  "eventId": "019403a3-0b2c-7f00-a1d2-5e8c9b7a6f33",
  "eventType": "SUCCEEDED",
  "jobId": "019403a2-7c1e-7b3a-9f10-2f6f0c1d8e01",
  "jobType": "RECOGNITION",
  "versionId": "019403a1-11aa-7d55-8c22-6a0b7e9f4c10",
  "attempt": 1,
  "workerVersion": "orci-ai-worker/0.2.0 restoration/0.1.0 recognition/0.1.0",
  "startedAt": "2026-12-15T04:10:02Z",
  "occurredAt": "2026-12-15T04:10:41Z",
  "result": {
    "notation": {
      "bucket": "orci",
      "key": "recognition/…/1/notation.json",
      "byteSize": 182044,
      "sha256": "…"
    },
    "musicXml": {
      "bucket": "orci",
      "key": "recognition/…/1/score.musicxml",
      "byteSize": 96120,
      "sha256": "…"
    },
    "metadata": {
      "bucket": "orci",
      "key": "recognition/…/1/metadata.json",
      "byteSize": 912,
      "sha256": "…"
    },
    "summary": {
      "partCount": 1,
      "measureCount": 24,
      "elementCount": 311,
      "uncertainElementCount": 7
    }
  }
}
```

`RecognitionOutput`:

| 필드       | 타입        | 필수 | 내용                                                                |
| ---------- | ----------- | ---- | ------------------------------------------------------------------- |
| `notation` | `ObjectRef` | ✓    | 마디·요소 JSON (§5.5). 백엔드가 적재하는 유일한 파일                |
| `musicXml` | `ObjectRef` | ✓    | 파이프라인이 낸 평문 MusicXML. 백엔드는 읽지 않고 보관만 한다       |
| `metadata` | `ObjectRef` | ✓    | 파이프라인 메타데이터 (§5.4)                                        |
| `summary`  | object      | ✓    | 개수 4개. 백엔드가 `notation.json`을 읽은 뒤 개수가 같은지 확인한다 |

`ObjectRef` = `{ bucket: string, key: string, byteSize: integer, sha256: string(hex) }`.

실패 이벤트:

```json
{
  "schemaVersion": 2,
  "eventId": "019403a3-4d5e-7a11-b0c3-9f1e2d3c4b55",
  "eventType": "FAILED",
  "jobId": "019403a2-7c1e-7b3a-9f10-2f6f0c1d8e01",
  "jobType": "RECOGNITION",
  "versionId": "019403a1-11aa-7d55-8c22-6a0b7e9f4c10",
  "attempt": 1,
  "workerVersion": "orci-ai-worker/0.2.0 restoration/0.1.0 recognition/0.1.0",
  "startedAt": "2026-12-15T04:10:02Z",
  "occurredAt": "2026-12-15T04:10:05Z",
  "error": {
    "code": "invalid_image",
    "retryable": false,
    "message": "PNG 헤더를 읽을 수 없다"
  }
}
```

`JobError`:

| 필드        | 타입    | 필수 | 내용                                                  |
| ----------- | ------- | ---- | ----------------------------------------------------- |
| `code`      | string  | ✓    | §5.3의 값. `ProcessingJob.errorCode`에 저장한다       |
| `retryable` | boolean | ✓    | `false`면 백엔드가 바로 `FAILED`로 확정한다           |
| `message`   | string  |      | 운영 로그용. DB에 저장하지 않고 앱에 보여 주지 않는다 |

### 5.3 오류 코드

| 코드                     | 내는 곳          | 재시도 | 뜻                                                                                 |
| ------------------------ | ---------------- | ------ | ---------------------------------------------------------------------------------- |
| `invalid_request`        | 복원·인식        | ✗      | 메시지 형식이 틀렸거나 모르는 `schemaVersion`·`jobType`이다                        |
| `invalid_source`         | 원본을 읽는 워커 | ✗      | 버킷이나 키가 허용 범위 밖이다                                                     |
| `source_not_found`       | 원본을 읽는 워커 | ✗      | 원본 객체가 없다                                                                   |
| `invalid_image`          | 원본을 읽는 워커 | ✗      | 이미지를 디코딩할 수 없거나 JPEG·PNG가 아니다                                      |
| `image_too_large`        | 원본을 읽는 워커 | ✗      | 크기나 픽셀 수가 한도를 넘는다 (§7.4)                                              |
| `no_music_detected`      | 인식             | ✗      | 오선을 찾지 못했다. 마디가 0개다                                                   |
| `intermediate_not_found` | 인식             | ✓      | 복원 이미지가 없거나 `sha256`이 다르다. 단계 재시도 없이 바로 복원 단계로 돌아간다 |
| `pipeline_error`         | 복원·인식        | ✓      | 단계가 분류되지 않은 예외를 냈다                                                   |
| `storage_error`          | 복원·인식        | ✓      | Object Storage 읽기·쓰기가 실패했다                                                |
| `out_of_memory`          | 복원·인식        | ✓      | 메모리나 GPU 메모리가 부족했다                                                     |
| `worker_crash_loop`      | 복원·인식        | ✓      | 같은 메시지를 수신 한도보다 많이 받았다 (§6.3)                                     |
| `timeout`                | 백엔드           | ✓      | `RUNNING`이 시간 한도 T를 넘겼다                                                   |
| `result_invalid`         | 백엔드           | ✗      | `notation.json`이 없거나 형식·개수 검증에 실패했다                                 |
| `version_discarded`      | 백엔드           | ✗      | 초안 폐기나 그룹 삭제로 버전이 `DISCARDED`가 되어 진행 중이던 작업을 끝냈다 (§6.4) |
| `version_superseded`     | 백엔드           | ✗      | 배포로 버전이 `SUPERSEDED`가 되어 진행 중이던 `RECOGNITION` 작업을 끝냈다 (§6.4)   |

재시도 가능한 오류가 3번째 시도에서 나면 그 코드가 최종 `errorCode`가 된다.

### 5.4 metadata.json: 파이프라인 메타데이터

인식 워커가 조립해 저장한다. 복원 경로에서는 `image`와 `restoration` 단계 항목을 `payload.restoration`(§5.6)에서, 나머지를 인식 단계의 결과에서 가져온다. 바로 경로에서는 `image.processed`가 `image.original`과 같고 `scale`이 `1.0`이며 `stages[]`에 `restoration` 항목이 없다. 백엔드는 읽지 않는다.

"원본을 읽는 워커"(§5.3)는 복원 경로에서는 복원 워커, 바로 경로에서는 인식 워커다.

```json
{
  "schemaVersion": 2,
  "musicXmlVersion": "4.0",
  "title": null,
  "partCount": 1,
  "scoreAudioOffsetMs": null,
  "image": {
    "original": { "width": 2480, "height": 3508 },
    "processed": { "width": 9920, "height": 14032 },
    "scale": 4.0
  },
  "stages": [
    {
      "name": "restoration",
      "engine": "Real-ESRGAN x4",
      "version": "0.1.0",
      "applied": true,
      "durationMs": 21400
    },
    {
      "name": "omr",
      "engine": "…",
      "version": "0.1.0",
      "applied": true,
      "durationMs": 14900
    }
  ],
  "layout": [
    {
      "xmlId": "n-12",
      "bbox": { "x": 1204, "y": 2208, "width": 96, "height": 240 },
      "confidence": 0.93
    }
  ]
}
```

| 필드                                                          | 타입   | 필수 | 내용                                                                                             |
| ------------------------------------------------------------- | ------ | ---- | ------------------------------------------------------------------------------------------------ |
| `musicXmlVersion`, `title`, `partCount`, `scoreAudioOffsetMs` |        | ✓    | 버전 1과 같다. `scoreAudioOffsetMs`는 지금 `null`이다                                            |
| `image.original`, `image.processed`                           | object | ✓    | 원본과 인식에 쓴 이미지의 픽셀 크기                                                              |
| `image.scale`                                                 | number | ✓    | `processed / original`. 복원을 건너뛰면 `1.0`                                                    |
| `stages[]`                                                    | array  | ✓    | 단계별 엔진, 단계 구현의 버전(`version`), 실행 여부, 걸린 시간                                   |
| `layout[]`                                                    | array  |      | 요소별 위치와 신뢰도. `xmlId`는 MusicXML 요소의 `id` 속성. `bbox`는 `processed` 이미지 픽셀 좌표 |

`layout`이 필요한 이유: 백엔드의 `MusicElement.sourcePosition`(원본 좌표)과 `UNCERTAIN` 표시는 요소별 위치와 신뢰도에서 나온다. MusicXML만으로는 둘 다 얻을 수 없다. 파이프라인이 `layout`을 낼 수 있는지는 AI 파트와 확인해야 한다 (§10 Q1).

### 5.5 notation.json: 마디·요소 (워커 → 백엔드)

인식 워커의 정규화 단계가 MusicXML과 `metadata.json`으로 만든다. 백엔드의 `Measure`, `MusicElement` 행과 1:1로 대응한다.

MusicXML에 없는 정보를 더하는 파일이 아니다. 백엔드 API는 마디와 요소를 행으로 저장하고(정정, 기호 추가, 연습 결과가 이 행을 가리킨다), 그러려면 누군가 MusicXML을 마디·요소로 풀고 `stableKey`를 붙이고 `layout`의 좌표와 신뢰도를 요소에 맞춰야 한다. 그 변환을 워커가 하고 결과를 이 파일로 넘긴다 (A2). 이 파일을 없애려면 같은 변환을 백엔드가 Java로 해야 한다.

```json
{
  "schemaVersion": 2,
  "jobId": "019403a2-7c1e-7b3a-9f10-2f6f0c1d8e01",
  "versionId": "019403a1-11aa-7d55-8c22-6a0b7e9f4c10",
  "pages": [
    {
      "fileId": "019403a1-9d0c-7e21-b6f4-0c7a5d2e3b77",
      "fileOrder": 1,
      "page": 0,
      "width": 2480,
      "height": 3508
    }
  ],
  "parts": [
    {
      "partIndex": 0,
      "scorePartId": "019403a0-55e1-7c3b-a0d2-4f8e6b1c2d90",
      "name": "Flute",
      "measures": [
        {
          "stableKey": "m-0-1",
          "displayNumber": "1",
          "playOrder": 1,
          "sourcePosition": {
            "fileOrder": 1,
            "page": 0,
            "bbox": { "x": 210, "y": 480, "width": 520, "height": 180 }
          },
          "elements": [
            {
              "stableKey": "e-0-1-1",
              "elementType": "SYMBOL",
              "beatOffset": 0,
              "duration": 0,
              "valuePayload": {
                "symbolType": "TIME_SIGNATURE",
                "beats": 4,
                "beatType": 4
              },
              "sourcePosition": {
                "fileOrder": 1,
                "page": 0,
                "bbox": { "x": 262, "y": 520, "width": 20, "height": 60 }
              },
              "recognitionStatus": "RECOGNIZED",
              "confidence": 0.98
            },
            {
              "stableKey": "e-0-1-2",
              "elementType": "NOTE",
              "beatOffset": 0,
              "duration": 1,
              "valuePayload": {
                "pitch": { "step": "G", "alter": 0, "octave": 4 },
                "noteType": "quarter",
                "dots": 0,
                "voice": 1,
                "staff": 1,
                "stem": "up",
                "stemSource": "recovered"
              },
              "sourcePosition": {
                "fileOrder": 1,
                "page": 0,
                "bbox": { "x": 301, "y": 552, "width": 24, "height": 60 }
              },
              "recognitionStatus": "UNCERTAIN",
              "confidence": 0.41
            }
          ]
        }
      ]
    }
  ]
}
```

최상위:

| 필드                  | 타입    | 필수 | 내용                                                                                                                                                                                                                                    |
| --------------------- | ------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jobId`, `versionId`  | uuid    | ✓    | 요청의 값. 백엔드가 이벤트의 값과 같은지 확인한다                                                                                                                                                                                       |
| `pages[]`             | array   | ✓    | 원본 쪽별 픽셀 크기. 모든 좌표의 기준이다. 항목은 `fileId`, `fileOrder`, `page`, `width`, `height`이고 `(fileOrder, page)`가 겹치지 않는다. `page`는 그 파일 안의 쪽 번호로 0부터 세며, 이미지는 항상 0이다. `page`가 없으면 0으로 본다 |
| `parts[]`             | array   | ✓    | MusicXML `part-list` 순서. 1개 이상                                                                                                                                                                                                     |
| `parts[].partIndex`   | integer | ✓    | 0부터                                                                                                                                                                                                                                   |
| `parts[].scorePartId` | uuid    | ✓    | 이 파트가 대응하는 요청 `payload.parts`의 `scorePartId`. 기본은 같은 `partIndex`의 값이고, 워커가 MusicXML `part-name`과 요청 `name`을 대조해 다른 파트로 정할 수 있다. 백엔드는 `partIndex`가 아니라 이 값으로 적재한다                |
| `parts[].name`        | string? |      | MusicXML `part-name`. 없으면 `null`                                                                                                                                                                                                     |
| `parts[].measures[]`  | array   | ✓    | 문서 순서                                                                                                                                                                                                                               |

마디 (`Measure`로 적재):

| 필드             | 타입    | 필수 | 대응 필드        | 내용                                                                                                                       |
| ---------------- | ------- | ---- | ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `stableKey`      | string  | ✓    | `stableKey`      | `m-{partIndex}-{n}`. `n`은 그 파트 안에서 1부터 세는 문서 순서다. 표시 번호가 아니다                                       |
| `displayNumber`  | string  | ✓    | `displayNumber`  | MusicXML `measure@number`                                                                                                  |
| `playOrder`      | integer | ✓    | `playOrder`      | 1부터. 계약 2에서는 문서 순서와 같다. 도돌이표를 펼치지 않는다 (§10 Q4)                                                    |
| `sourcePosition` | object  | ✓    | `sourcePosition` | `{ fileOrder, page, bbox }`. 마디 영역. 백엔드가 바꾸지 않고 저장해 앱에 내려 준다 (API 명세 v1.6, E-27). 아래 "마디 영역" |
| `elements[]`     | array   | ✓    |                  | `beatOffset` 오름차순, 같으면 문서 순서. 빈 배열 가능                                                                      |

요소 (`MusicElement`로 적재):

| 필드                | 타입    | 필수 | 대응 필드           | 내용                                                                                                                           |
| ------------------- | ------- | ---- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `stableKey`         | string  | ✓    | `stableKey`         | `e-{partIndex}-{마디 n}-{k}`. `k`는 그 마디 안에서 1부터 세는 문서 순서다. `usr-`로 시작하지 않는다                            |
| `elementType`       | enum    | ✓    | `elementType`       | `NOTE` · `REST` · `REHEARSAL_LETTER` · `CUE` · `SYMBOL`                                                                        |
| `beatOffset`        | number  | ✓    | `beatOffset`        | 마디 시작부터의 위치. 4분음표가 1이다. 소수 6자리로 반올림한다                                                                 |
| `duration`          | number  | ✓    | `duration`          | 길이. 단위는 같다. 길이가 없는 기호는 `0`                                                                                      |
| `valuePayload`      | object  | ✓    | `valuePayload`      | `elementType`별 값. 아래 표                                                                                                    |
| `sourcePosition`    | object  | ✓    | `sourcePosition`    | `{ fileOrder, page, bbox }`. `bbox`는 원본 이미지 픽셀, 원점은 왼쪽 위. 위치를 모르면 `bbox: null`. `page`가 없으면 0으로 본다 |
| `recognitionStatus` | enum    | ✓    | `recognitionStatus` | `RECOGNIZED` 또는 `UNCERTAIN`. 나머지 두 값은 백엔드만 쓴다                                                                    |
| `confidence`        | number? |      | (저장하지 않음)     | 0부터 1. 파이프라인이 주지 않으면 `null`                                                                                       |

좌표 변환: 파이프라인의 `layout[].bbox`는 복원된 이미지 기준이다. 워커가 `image.scale`로 나눠 원본 좌표로 바꾸고 정수로 반올림한다. 앱은 원본 이미지를 보여 주고 필기(`Annotation.sourcePosition`)도 원본 좌표를 쓰기 때문이다.

마디 영역: 마디의 `sourcePosition.bbox`는 인식기가 검출한 마디 영역이다. 요소의 `bbox`와 따로 채우므로 요소의 `bbox`가 모두 `null`이어도 값이 있을 수 있다.

- 가로는 마디의 왼쪽 세로줄부터 오른쪽 세로줄까지, 세로는 그 파트의 오선이다. 오선이 여럿인 파트는 맨 위 오선부터 맨 아래 오선까지를 하나로 합친다. 오선 밖으로 나간 음표와 기호는 들어가지 않을 수 있다.
- 좌표는 원본 이미지의 픽셀이다. 사진에 회전 정보(EXIF)가 있으면 그 방향으로 돌린 뒤의 픽셀이고, `pages[]`의 `width`, `height`도 같은 기준이다. 워커가 기울기를 바로잡은 이미지에서 읽었으면 원본 좌표로 되돌린다.
- 값은 쪽 안으로 자른 정수다. `x`와 `y`는 0 이상이고 `x + width`와 `y + height`는 쪽의 `width`와 `height`를 넘지 않는다.
- 검출한 영역과 MusicXML 마디의 대응이 확실하지 않으면 그 마디의 `bbox`는 `null`이다. 짐작한 좌표를 넣지 않는다. 그 단에 보이지 않는 파트의 마디도 `null`이다.
- 여러 마디 쉼표로 늘어난 마디들은 인쇄된 한 칸의 영역을 함께 쓴다.

`UNCERTAIN` 판정 (워커):

1. `confidence`가 기준값보다 낮다. 기준값은 워커 설정이고 초기값은 측정한 뒤 정한다.
2. 마디의 음표·쉼표 길이 합이 박자표와 맞지 않으면 그 마디의 `NOTE`·`REST` 전부.

`valuePayload` (계약 2 초안. API 명세의 요소 종류가 확정되면(DEC-18) 고친다):

| `elementType`      | 필드                                                                                                                                                                                                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NOTE`             | `pitch { step: "A"–"G", alter: -2–2, octave }`, `noteType`(MusicXML `type` 값), `dots`, `voice`, `staff`, `chord`(boolean, 앞 음표와 같은 화음), `tie`(`"start"` · `"stop"` · `"both"` · `null`), `grace`(boolean), `stem`(up · down · double · none · null), `stemSource`(original · recovered · null) |
| `REST`             | `noteType`, `dots`, `voice`, `staff`, `measureRest`(boolean)                                                                                                                                                                                                                                            |
| `CUE`              | `NOTE`와 같다                                                                                                                                                                                                                                                                                           |
| `REHEARSAL_LETTER` | `text`                                                                                                                                                                                                                                                                                                  |
| `SYMBOL`           | `symbolType` + 종류별 값. `CLEF { sign, line }`, `KEY_SIGNATURE { fifths, mode }`, `TIME_SIGNATURE { beats, beatType }`, `DYNAMIC { value }`, `TEMPO { beatUnit, perMinute, text }`, `ARTICULATION { value, targetStableKey }`, `BARLINE { style, repeat }`                                             |

NOTE와 CUE는 각 음의 기둥 방향을 전달한다. 기존 MusicXML의 방향은 `original`, 누락된 방향을 이미지에서 복원하면 `recovered`다. 명시적으로 기둥이 없는 `none`과 미확정 `null`을 구분한다. 미확정이면 두 값이 모두 null이다. REST에는 두 필드가 없으며 이전 결과에서는 NOTE와 CUE에도 없을 수 있다. [기둥 정보와 보정 파일의 구분](onset-v3.md)을 참고한다.

### 5.6 payload.restoration: 복원 워커가 덧붙이는 부분

복원 경로에서 복원 워커는 받은 `JobRequest`에 `payload.restoration`을 더해 인식 큐에 넣는다. 나머지 필드는 그대로다. 그래서 인식 큐의 메시지는 어느 경로에서나 `JobRequest`다. 이 필드가 있으면 인식 워커는 원본 대신 `restoration.image`를 읽는다.

```json
{
  "startedAt": "2026-12-15T04:10:02Z",
  "original": { "width": 2480, "height": 3508 },
  "image": {
    "bucket": "orci",
    "key": "recognition/…/1/restored.png",
    "byteSize": 41820331,
    "sha256": "…",
    "width": 9920,
    "height": 14032
  },
  "engine": "Real-ESRGAN x4",
  "version": "0.1.0",
  "applied": true,
  "scale": 4.0,
  "durationMs": 21400
}
```

| 필드                                | 타입     | 필수 | 내용                                                                                |
| ----------------------------------- | -------- | ---- | ----------------------------------------------------------------------------------- |
| `startedAt`                         | datetime | ✓    | 복원 워커가 이 시도를 시작한 시각. 인식 워커가 이벤트의 `startedAt`에 그대로 넣는다 |
| `original.width`, `original.height` | integer  | ✓    | 원본 이미지의 픽셀 크기                                                             |
| `image`                             | object   | ✓    | 인식에 쓸 이미지. `ObjectRef`에 `width`, `height`(integer, 픽셀)를 더한 것          |
| `engine`, `version`                 | string   | ✓    | 복원 단계의 엔진과 버전                                                             |
| `applied`                           | boolean  | ✓    | 복원 모델을 실행했는지                                                              |
| `scale`                             | number   | ✓    | `image / original`. 건너뛰면 `1.0`                                                  |
| `durationMs`                        | integer  | ✓    | 복원 단계에 걸린 시간                                                               |

### 5.7 제목 인식 API (백엔드 → AI 서버)

악보 첫 쪽 이미지에서 곡 제목을 읽는다. 큐를 쓰지 않는다. 백엔드가 앱의 요청 하나를 처리하는 동안 부르고 그 응답으로 결과를 받는다. 앱 쪽 API는 `api-spec.md` §5.6의 제목 인식이다. 구현은 ORCHI-AI 저장소의 `src/orchi_ai/ocr/title/api.py`이고 실행 방법은 그 저장소의 `guides/07-local-study.md`에 있다.

```http
POST /v1/score-title
Authorization: Bearer <토큰>
Content-Type: image/png

(이미지 바이트)
```

```json
{
  "title": "봄날의 기억",
  "confidence": 91.0,
  "boxes": [[807, 55, 1188, 125]],
  "reason": "ok"
}
```

| 필드         | 타입    | 필수 | 내용                                                                                    |
| ------------ | ------- | ---- | --------------------------------------------------------------------------------------- |
| `title`      | string? | ✓    | 읽은 제목. 여러 줄이면 줄바꿈(`\n`)으로 잇는다. 읽지 못했으면 `null`                    |
| `confidence` | number? | ✓    | OCR 점수의 평균(0~100). `title`이 `null`이면 `null`                                     |
| `boxes`      | array   | ✓    | 제목 줄마다 `[왼쪽, 위, 오른쪽, 아래]` 픽셀. 회전을 바로잡은 이미지의 좌표다            |
| `reason`     | string  | ✓    | `ok`, `no_title_region`(제목 자리를 찾지 못함), `needs_review`(읽은 글자를 믿기 어려움) |

- 요청 본문은 PNG 또는 JPEG 한 장의 바이트 그대로다. 최대 20MiB, 2,400만 픽셀이다.
- 오류는 `{ "error": "<이름>" }`이다. `401 unauthorized` 토큰이 다르다. `413 image_too_large` 크기나 픽셀 수를 넘었다. `415 unsupported_media_type` PNG도 JPEG도 아니다. `422 invalid_image` 이미지로 읽을 수 없다.
- 토큰은 두 서버에 같은 값을 환경 변수로 넣는다. AI 서버는 `ORCHI_TITLE_TOKEN`이 없으면 시작하지 않는다.
- 백엔드는 `title`만 쓴다. 줄바꿈을 공백 하나로 바꿔 앱에 준다. `confidence`와 `boxes`는 쓰지 않는다.
- 백엔드는 응답을 기다리는 시간에 한도를 둔다(운영 설정값, 초기값 10초). 한도를 넘거나 연결하지 못하거나 `401`, `5xx`를 받으면 앱에 `503 TITLE_RECOGNITION_UNAVAILABLE`을 준다. `413`은 `413`으로, `422`는 `400 INVALID_IMAGE`로 바꿔 준다.
- 백엔드와 AI 서버 어느 쪽도 이미지를 저장하지 않는다.

## 6. 동작 규칙

### 6.1 큐

| 큐                                     | 방향                                      | 메시지                                                                                                | 초기 설정                                  |
| -------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `orchi-restoration-requests` (복원 큐) | 백엔드 → 복원 워커                        | `JobRequest`, `mode: RESTORE`                                                                         | 가시성 제한 120초, 보관 14일, 긴 폴링 20초 |
| `orchi-recognition-requests` (인식 큐) | 복원 워커 → 인식 워커, 백엔드 → 인식 워커 | `JobRequest`. 복원 워커가 넣은 것은 `payload.restoration`이 있고, 백엔드가 넣은 것은 `mode: DIRECT`다 | 가시성 제한 120초, 보관 14일, 긴 폴링 20초 |
| `orchi-job-events`                     | 워커 → 백엔드                             | `JobEvent`                                                                                            | 가시성 제한 30초, 보관 14일, 긴 폴링 20초  |

셋 다 Standard 큐다. 중복 전달과 순서 뒤바뀜을 전제로 한다. 작업 종류별로 큐를 나눌지는 반주·PDF 계약을 정할 때 본다.

### 6.2 `attempt`

- `ProcessingJob.attempt`는 워커가 시작했다고 알려 온 시도 수다. 작업을 만들 때 0이다.
- 백엔드는 `job.attempt + 1`을 `JobRequest.attempt`에 넣어 발행한다. `mode`가 `RESTORE`면 복원 큐에, `DIRECT`면 인식 큐에 넣는다. 재시도도 같은 규칙이다.
- 워커는 받은 `attempt`를 모든 이벤트에 그대로 넣는다.

### 6.3 워커의 메시지 처리

두 워커에 공통인 규칙:

- 처리하는 동안 30초마다 가시성 제한을 120초로 연장한다. 워커가 죽으면 2분 안에 다른 워커가 같은 메시지를 이어받는다.
- 다음 단계로 넘기는 발행(인식 큐 또는 이벤트 큐)이 성공한 뒤에 받은 메시지를 지운다. 발행에 실패하면 지우지 않는다.
- 메시지 형식이 틀리면 `FAILED invalid_request`를 발행하고 메시지를 지운다. `jobId`를 읽을 수 없으면 로그만 남기고 지운다.

복원 워커 (복원 큐):

1. 수신 횟수(`ApproximateReceiveCount`)가 한도(초기 3)를 넘으면 처리하지 않고 `FAILED worker_crash_loop`를 발행한 뒤 메시지를 지운다. DLQ를 대신하는 규칙이다.
2. `STARTED`를 발행한다.
3. `output.prefix`에 `restored.png`가 이미 있으면 다시 계산하지 않는다.
4. 원본을 읽어 검사하고 복원 단계를 실행한 뒤 `restored.png`를 쓴다. 복원을 건너뛰는 경우(§7.4)에도 인식에 쓸 이미지를 `restored.png`로 쓰고 `scale`을 `1.0`으로 적는다.
5. 받은 `JobRequest`에 `payload.restoration`을 더해 인식 큐에 발행하고 요청 메시지를 지운다.
6. 실패하면 `FAILED`를 발행하고 요청 메시지를 지운다. 단계 재시도는 없다. 첫 단계라서 백엔드의 다음 시도가 곧 이 단계의 재시도다.

인식 워커 (인식 큐):

1. `output.prefix`에 `notation.json`이 이미 있으면 다시 계산하지 않는다. 있는 파일로 `SUCCEEDED`를 발행한다.
2. 입력 이미지를 정한다.
   - `payload.restoration`이 있으면(복원 경로) `restoration.image`를 읽는다. 없거나 `sha256`이 다르면 `FAILED intermediate_not_found`를 발행하고 메시지를 지운다.
   - 없으면(바로 경로) 첫 수신 때 `STARTED`를 발행하고, 원본을 읽어 검사한다(§7.4). 이 시도의 `startedAt`은 인식 워커가 시작한 시각이다.
3. 인식 단계와 정규화를 실행한다. 결과는 `score.musicxml`, `metadata.json`, `notation.json` 순서로 쓴다. `notation.json`이 완료 표시다.
4. `SUCCEEDED`를 발행하고 인식 큐 메시지를 지운다.
5. 재시도하지 않는 실패(§5.3)면 `FAILED`를 발행하고 메시지를 지운다.
6. 재시도 가능한 실패면 수신 횟수를 본다. 단계 한도(초기 2)보다 작으면 메시지를 지우지 않고 가시성 제한을 30초로 줄인다. 같은 메시지가 다시 와서 인식 단계만 다시 한다. 이벤트는 보내지 않는다. 단계 한도에 닿았으면 그 코드로 `FAILED`(`retryable: true`)를 발행하고 메시지를 지운다.
7. 예외를 남기지 못하고 죽은 경우: 받은 메시지의 수신 횟수가 단계 한도를 넘으면 처리하지 않고 `FAILED worker_crash_loop`를 발행한 뒤 메시지를 지운다.

인식 워커가 보낸 재시도 가능한 `FAILED`는 §6.4대로 처리된다. 백엔드가 `attempt`를 올려 다시 발행한다. 복원 경로면 복원 큐에 넣으므로 다음 시도는 복원 단계부터 다시 한다. 결과 위치가 시도마다 달라 앞 시도의 복원 이미지를 쓰지 않는다. 바로 경로면 인식 큐에 다시 넣는다. 어느 경로에서나 작업 하나에서 인식 단계는 많아야 6번(단계 한도 2 × 최대 시도 3) 실행된다.

같은 입력으로 복원을 다시 하면 같은 이미지가 나올 수 있다. 복원 경로의 다음 시도를 바로 경로로 바꿔 보낼지는 정하지 않았다 (§10 Q11).

### 6.4 백엔드의 이벤트 처리

작업 행을 잠근 뒤 판정한다. `a`는 `job.attempt`, `e`는 `event.attempt`다.

| 작업 상태              | 조건        | 처리                                                                                            |
| ---------------------- | ----------- | ----------------------------------------------------------------------------------------------- |
| `SUCCEEDED` · `FAILED` | 모두        | 무시한다                                                                                        |
| `QUEUED`               | `e = a + 1` | 받는다. `attempt = e`, `startedAt`, `workerVersion`을 기록하고 아래 "이벤트 종류별" 처리를 한다 |
| `RUNNING`              | `e = a`     | `STARTED`는 무시한다. `SUCCEEDED`·`FAILED`는 아래 처리를 한다                                   |
| 그 밖                  |             | 무시한다. 지난 시도의 늦은 이벤트다                                                             |

이벤트 종류별:

| 이벤트                       | 처리                                                                                                                                                             |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `STARTED`                    | `RUNNING`으로 바꾼다                                                                                                                                             |
| `SUCCEEDED`                  | `notation.json`을 읽고 검증한다. 통과하면 `JobService.succeed`로 마디·요소 적재와 `SUCCEEDED` 기록을 한 트랜잭션에 한다. 검증에 실패하면 `FAILED result_invalid` |
| `FAILED`, `retryable: false` | `JobService.fail`로 `FAILED`와 `errorCode`를 기록한다                                                                                                            |
| `FAILED`, `retryable: true`  | `attempt < 3`이면 `QUEUED`로 되돌리고 다음 시도를 지연 발행한다. `attempt = 3`이면 `FAILED`와 `errorCode`를 기록한다                                             |

처리가 끝나면 이벤트 메시지를 지운다. 트랜잭션이 실패하면 지우지 않고 다시 받는다.

버전이 닫힐 때의 작업 정리: 백엔드는 버전 상태를 바꾸기 전에 그 버전의 작업 행을 잠그고 끝낸다. 그래서 이미 들어온 결과는 버전이 닫히기 전에 적재되거나, 작업이 먼저 끝나 결과가 위 표의 "`SUCCEEDED` · `FAILED`: 무시"로 버려진다. 워커는 취소 통지를 받지 않는다. 처리 중이던 시도는 끝까지 실행되고, 그 이벤트와 결과 객체는 무시된다(객체는 보관 삭제가 작업 접두사째 지운다).

| 버전 변화                          | 끝내는 작업                      | `errorCode`          |
| ---------------------------------- | -------------------------------- | -------------------- |
| 초안 폐기, 그룹 삭제 → `DISCARDED` | `QUEUED`·`RUNNING` 작업 모두     | `version_discarded`  |
| 새 버전 배포로 대체 → `SUPERSEDED` | `QUEUED`·`RUNNING` `RECOGNITION` | `version_superseded` |

결과를 적재할 때 버전이 `DRAFT`·`ACTIVE`가 아니면 `FAILED result_invalid`다.

감시 스케줄러:

| 조건                                                            | 처리                                                     |
| --------------------------------------------------------------- | -------------------------------------------------------- |
| `RUNNING`이고 `startedAt`부터 T가 지났다                        | `FAILED timeout, retryable: true`를 받은 것처럼 처리한다 |
| `QUEUED`이고 마지막 발행부터 대기 한도가 지났는데 이벤트가 없다 | 같은 `attempt`로 다시 발행한다. 시도 횟수에 넣지 않는다  |

초기값:

| 설정              | 초기값                            | 비고                                                          |
| ----------------- | --------------------------------- | ------------------------------------------------------------- |
| 최대 시도         | 3                                 | Entity 규칙                                                   |
| 재시도 지연       | 2번째 시도 30초, 3번째 시도 120초 | SQS `DelaySeconds`. 한도는 900초                              |
| T (`RECOGNITION`) | 10분                              | 임시값. 실측 P95로 바꾼다                                     |
| 대기 한도         | 30분                              | 큐가 밀려 있으면 중복 처리가 생기지만 결과는 한 번만 적용된다 |

### 6.5 Object Storage

| 대상        | 키                                                                                           | 쓰는 곳   |
| ----------- | -------------------------------------------------------------------------------------------- | --------- |
| 원본        | `ScoreFile.fileUri`                                                                          | 백엔드    |
| 복원 이미지 | `recognition/{versionId}/{jobId}/{attempt}/restored.png`                                     | 복원 워커 |
| 인식 결과   | `recognition/{versionId}/{jobId}/{attempt}/score.musicxml`, `metadata.json`, `notation.json` | 인식 워커 |

- Object Storage는 백엔드 서버에 있고 워커는 다른 서버에서 붙는다 (§3.4).
- 워커 자격 증명은 원본 접두사 읽기와 `recognition/` 접두사 읽기·쓰기만 가진다.
- 워커는 메시지의 버킷과 키가 설정된 허용 범위 안인지 확인한 뒤에 접근한다.
- `ProcessingJob.resultRef`에는 성공한 시도의 접두사(`recognition/{versionId}/{jobId}/{attempt}/`)를 저장한다. 14일 보관 삭제는 이 접두사 아래 객체를 모두 지운다. 실패한 시도의 접두사는 작업이 끝날 때 지운다.

### 6.6 백엔드의 결과 검증과 적재

`RecognitionResultHandler`가 하는 일이다.

1. `notation.json`의 `sha256`과 `byteSize`가 이벤트와 같은지 확인한다.
2. `jobId`, `versionId`가 작업과 같은지, 마디·요소·불확실 요소 수가 `summary`와 같은지 확인한다.
3. `stableKey`가 파트 안에서(마디), 버전 안에서(요소) 겹치지 않는지, `usr-`로 시작하지 않는지 확인한다.
4. `parts[]`를 `parts[].scorePartId`로 그 악보의 `ScorePart`에 대응시킨다. 모든 `scorePartId`가 그 악보의 파트이고 서로 다르며, 개수가 악보의 파트 수와 같아야 한다. 어긋나면 `result_invalid` (§10 Q3).
5. `pages[]`의 `(fileOrder, page)`가 겹치지 않는지, 마디와 요소의 `sourcePosition`이 가리키는 `(fileOrder, page)`가 `pages[]`에 있는지 확인한다. 같은 파일의 여러 쪽은 `fileOrder`가 같고 `page`가 다르다. `bbox`는 `null`이거나 `x`, `y`가 0 이상이고 `width`, `height`가 1 이상인 정수 객체이며, `x + width`가 해당 쪽의 `width` 이하이고 `y + height`가 해당 쪽의 `height` 이하인지 확인한다.
6. 마디와 요소를 넣는다. `measureId`, `elementId`는 백엔드가 만든다. `isExcluded`는 `false`다. 마디와 요소의 `sourcePosition`은 받은 값을 바꾸지 않고 저장한다. `page`가 없으면 0을 넣어 저장한다.

하나라도 실패하면 아무것도 넣지 않고 `FAILED result_invalid`로 끝낸다. 재시도하지 않는다. 같은 입력이면 같은 결과가 나오기 때문이다.

## 7. 워커 구조

### 7.1 모듈

| 모듈         | 하는 일                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| `consumer`   | 자기 단계의 큐 긴 폴링, 가시성 연장, 수신 횟수 검사, 메시지 삭제                                     |
| `contracts`  | `JobRequest`(`payload.restoration` 포함), `JobEvent`, `notation.json`, `metadata.json`의 타입과 검증 |
| `storage`    | Object Storage 읽기·쓰기, 허용 범위 검사                                                             |
| `stages`     | §7.2 인터페이스 두 개와 구현 선택. 모델은 프로세스가 뜰 때 한 번 올린다                              |
| `normalizer` | MusicXML + `metadata.json` → `notation.json`. `stableKey` 생성, 좌표 변환, `UNCERTAIN` 판정          |
| `publisher`  | 이벤트 발행, 인식 큐 발행                                                                            |

코드 저장소와 배포 이미지는 하나다. 실행할 때 역할(`restoration` 또는 `recognition`)을 고른다. 복원 워커는 인식 모델을 올리지 않고, 인식 워커는 복원 모델을 올리지 않는다.

프로세스 하나가 작업을 한 번에 하나씩 처리한다. 처리량은 단계별 워커 프로세스 수 N, M으로 조절한다. 인식이 더 느리므로 N < M이다. 모든 프로세스가 GPU 1개에 자기 모델을 따로 올리므로 GPU 메모리 사용량은 N × 복원 모델 + M × 인식 모델이다. 80GB 안에 들어가는 N, M은 측정해서 정한다 (§10 Q10).

### 7.2 단계 인터페이스 (AI 파트와의 경계)

```python
class RestorationStage(Protocol):
    version: str

    def run(self, image_path: Path, work_dir: Path) -> RestorationResult: ...


@dataclass
class RestorationResult:
    image_path: Path      # 인식에 쓸 이미지 (PNG)
    applied: bool         # 복원 모델을 실행했는지
    scale: float          # 결과 / 원본. 건너뛰면 1.0
    engine: str           # 예: "Real-ESRGAN x4"


class RecognitionStage(Protocol):
    version: str

    def run(self, image_path: Path, work_dir: Path) -> RecognitionResult: ...


@dataclass
class RecognitionResult:
    musicxml_path: Path   # 평문 MusicXML (score-partwise), UTF-8
    engine: str
    metadata: dict        # §5.4의 musicXmlVersion · title · partCount · scoreAudioOffsetMs · layout


class StageInputError(Exception):
    code: str             # invalid_image · image_too_large · no_music_detected
```

- 단계는 로컬 파일만 읽고 쓴다. 큐와 Object Storage를 모른다.
- 형식, 크기, 픽셀 한도(§7.4)는 워커가 단계를 부르기 전에 검사한다. 단계는 그 검사를 통과한 이미지를 받는다. 그래도 읽을 수 없으면 어느 단계든 `invalid_image`를 낼 수 있다. `no_music_detected`는 인식 단계만 낸다.
- 두 단계는 서로를 부르지 않는다. 복원 단계의 출력 파일이 인식 단계의 입력 파일이다.
- `StageInputError`는 재시도하지 않는 실패다. 메모리 부족 예외(`MemoryError`, CUDA 메모리 부족)는 `out_of_memory`, 그 밖의 예외는 `pipeline_error`로 처리한다. 둘 다 재시도한다.
- 각 단계의 `version`은 `metadata.json`의 `stages[].version`에 들어간다.
- `stages[].name`은 `restoration`, `omr` 두 값이다. 기호 인식과 음계·박자 해석은 `omr` 하나로 적는다. `durationMs`는 워커가 잰다.
- `layout`을 내려면 MusicXML 요소에 `id` 속성을 붙이고 `metadata["layout"]`에 같은 `id`로 위치와 신뢰도를 넣는다.

### 7.3 `workerVersion`

`orci-ai-worker/{워커 버전} restoration/{복원 단계 버전} recognition/{인식 단계 버전}` 형식이다. 예: `orci-ai-worker/0.2.0 restoration/0.1.0 recognition/0.1.0`. 두 워커는 같은 이미지로 배포하므로 두 단계의 버전을 모두 안다. 복원 단계가 설치되지 않은 배포(MVP)에서는 `restoration/…` 부분을 뺀다. 워커가 처리하기 전의 값은 백엔드 계획 SG8의 `"unassigned"`다.

### 7.4 입력 한도

| 항목 | 워커                                                      | 백엔드 업로드 제한 |
| ---- | --------------------------------------------------------- | ------------------ |
| 형식 | JPEG, PNG                                                 | JPEG, PNG (초기값) |
| 장수 | 1                                                         | 1 (초기값)         |
| 크기 | 20MiB                                                     | 장당 15MB          |
| 픽셀 | 2,400만. 4배 복원 결과가 4,800만을 넘으면 복원을 건너뛴다 | 검사하지 않는다    |

백엔드 제한이 워커 한도보다 작거나 같아야 한다. HEIC, PDF, 여러 장은 계약 2 밖이다.

### 7.5 설정

| 환경 변수                                                                                       | 내용                                                                                                  |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `ORCHI_WORKER_ROLE`                                                                             | `restoration` 또는 `recognition`                                                                      |
| `ORCHI_SQS_ENDPOINT`, `ORCHI_RESTORATION_QUEUE`, `ORCHI_RECOGNITION_QUEUE`, `ORCHI_EVENT_QUEUE` | 큐 주소와 이름. 주소는 같은 서버의 브로커다. A15의 배치에서는 터널로 온 `http://127.0.0.1:9324`다     |
| `ORCHI_S3_ENDPOINT`, `ORCHI_ALLOWED_BUCKET`, `ORCHI_SOURCE_PREFIX`, `ORCHI_RESULT_PREFIX`       | 저장소 주소와 허용 범위. 주소는 백엔드 서버 Object Storage의 외부 주소 `https://storage.<도메인>`이다 |
| `ORCHI_MAX_RECEIVE_COUNT`                                                                       | 복원 큐 수신 한도. 초기 3                                                                             |
| `ORCHI_STAGE_MAX_RECEIVE_COUNT`                                                                 | 인식 단계 한도. 초기 2                                                                                |
| `ORCHI_UNCERTAIN_THRESHOLD`                                                                     | `UNCERTAIN` 기준값                                                                                    |
| `ORCHI_RESTORATION_STAGE`, `ORCHI_RECOGNITION_STAGE`                                            | 단계 구현 선택                                                                                        |

워커 수 N, M은 워커 설정이 아니라 compose의 서비스별 복제 수다. A15의 배치에서는 `supervisord`의 프로세스 수다.

자격 증명은 AWS SDK 표준 방식으로 받는다. 이미지나 저장소에 넣지 않는다.

## 8. 계약 1과 달라진 점

| 항목                | 계약 1 (ORCI-AI 현행)                 | 계약 2                                                                   |
| ------------------- | ------------------------------------- | ------------------------------------------------------------------------ |
| 요청                | `source` 1개, `userId`·`groupId` 포함 | `payload.sources[]`, `output`, `attempt`, `jobType`. 사용자·그룹 ID 제거 |
| 결과                | `status: succeeded` · `failed`        | `eventType: STARTED` · `SUCCEEDED` · `FAILED`                            |
| 결과 파일           | MusicXML, 메타데이터                  | 둘에 `notation.json` 추가                                                |
| 결과 키             | `recognition/{versionId}/{jobId}/`    | 뒤에 `{attempt}/` 추가                                                   |
| 재시도              | 요청 큐 재전달과 DLQ                  | 백엔드가 `attempt`로 관리. DLQ 없음                                      |
| 오류                | `invalid_image`, `invalid_source`     | `retryable` 표시와 코드 13개                                             |
| 워커 구조           | 워커 하나가 복원과 인식을 모두 한다   | 복원 워커와 인식 워커로 나누고 큐를 하나씩 둔다                          |
| 복원                | 항상 시도한다                         | 요청마다 `payload.mode`로 고른다. MVP는 복원 없이 `DIRECT`만 쓴다        |
| 시작 시각·워커 버전 | 없음                                  | 모든 이벤트에 포함                                                       |

## 9. 백엔드에 생기는 일

이 명세를 구현하는 다음 계획의 입력이다.

- `JobDispatcher`의 outbox 구현과 릴레이. outbox 테이블(작업 ID, 시도, 발행 시각, 지연)
- 이벤트 큐 소비자와 §6.4의 판정
- 감시 스케줄러 (T 초과, 대기 한도 초과)
- `RecognitionResultHandler` (§6.6)
- 마디 `sourcePosition`의 저장과 조회, 편집 저장 때의 복사, `pages[]`를 `(fileOrder, page)`로 구분하는 검사 (§5.5, §6.6, 백엔드 이슈 #55)
- 제목 인식 API를 부르는 클라이언트와 앱 쪽 API `POST /part-groups/{groupId}/scores/recognize-title`. 주소, 토큰, 대기 한도를 설정으로 받고, 설정이 없으면 기능을 끈다 (§3.4, §5.7, 문서 이슈 #24)
- `ProcessingJob.resultRef`가 접두사일 때의 보관 삭제 (기능 12 `feat/retention-cleanup`에 영향)
- 경로 설정(`RESTORE` 또는 `DIRECT`)과 그에 따른 발행 큐 선택
- AI 서버의 큐 주소 `https://queue.<도메인>` 설정. 릴레이와 이벤트 소비자가 이 주소로 붙고, 닿지 않을 때 다시 시도한다 (§3.4). A15의 배치에서는 같은 compose 망의 `http://elasticmq:9324`다
- 워커 전용 Object Storage 자격 증명을 만든다. Object Storage는 앱의 presigned URL 때문에 이미 외부 주소가 있다 (§3.4, §6.5)
- 백엔드 서버의 compose에는 큐와 워커를 넣지 않는다. ElasticMQ, 리버스 프록시, `restoration-worker`, `recognition-worker`는 AI 서버의 compose에 둔다. MVP는 `recognition-worker`만
- A15의 배치에서는 ElasticMQ를 백엔드 서버의 배포 compose(`compose.deploy.yaml`)에 두고, 백엔드 서버에 SSH 터널 서비스를 둔다 (§3.4)

## 10. 정하지 않은 것

| #   | 질문                                                                                                                                    | 누구와                                                           | 정해지기 전 동작                                                                                                                                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | 파이프라인이 요소별 위치와 신뢰도(`layout`)를 낼 수 있는가                                                                              | AI 파트                                                          | 요소는 `bbox: null`, `confidence: null`이다. 마디의 `bbox`는 검출한 마디 영역으로 채운다(§5.5 마디 영역, AI 이슈 #10). `UNCERTAIN`은 박자 검사로만 나온다 |
| Q2  | `UNCERTAIN` 기준값                                                                                                                      | AI 파트                                                          | 실제 악보로 측정한 뒤 정한다                                                                                                                              |
| Q3  | 인식한 파트 수와 `ScorePart` 수가 다를 때                                                                                               | 문서 저장소                                                      | `result_invalid`로 실패한다. 대응은 요청에 보낸 `scorePartId`로 한다(백엔드 계획 결정 DL-0008)                                                            |
| Q4  | 도돌이표·반복 기호를 `playOrder`에 반영할지                                                                                             | AI 파트, 앱                                                      | 문서 순서                                                                                                                                                 |
| Q5  | `valuePayload` 형식과 `SYMBOL` 종류 목록                                                                                                | 문서 저장소 (DEC-18), 앱                                         | §5.5 초안                                                                                                                                                 |
| Q6  | T의 실제 값과 기준. T에는 인식 큐에서 기다린 시간과 인식 단계 재시도가 들어간다. 단계별로 재려면 진행 이벤트를 추가해야 한다            | 서빙 담당. AI 파트의 복원·인식 단계 처리 시간 실험 결과로 정한다 | 작업 전체 기준 10분                                                                                                                                       |
| Q7  | PDF, HEIC, 여러 장 입력 시점                                                                                                            | AI 파트                                                          | 지원하지 않는다                                                                                                                                           |
| Q8  | `ACCOMPANIMENT`, `PDF_EXPORT`의 `payload`와 `result`                                                                                    | AI 파트                                                          | 정하지 않았다. 작업은 `QUEUED`에 머문다                                                                                                                   |
| Q9  | 마디 `sourcePosition`을 `Measure`에 저장할지                                                                                            | 문서 저장소                                                      | 정했다(2026-12-27). 저장하고 `GET /measures`로 내려 준다 (API 명세 v1.6, E-27, 백엔드 이슈 #55)                                                           |
| Q10 | 워커 수 N, M                                                                                                                            | 서빙 담당. AI 파트가 잰 처리 시간과 GPU 메모리로 정한다          | 임시 N = 1, M = 2                                                                                                                                         |
| Q11 | 복원 경로에서 인식이 단계 한도까지 실패했을 때 다음 시도를 어떻게 보낼지. 후보: 복원 경로로 그대로 다시 보낸다, 바로 경로로 바꿔 보낸다 | AI 파트 (복원본과 원본의 인식 정확도 실험)                       | 복원 경로로 그대로 다시 보낸다                                                                                                                            |
| Q12 | `restored.png`를 작업이 끝난 뒤에도 둘지                                                                                                | 서빙 담당                                                        | 결과와 함께 두고 14일 보관 규칙을 따른다                                                                                                                  |
| Q13 | 경로를 누가 고르는지. 후보: 백엔드 설정 하나, 사용자가 업로드할 때 선택, 이미지 품질을 보고 자동 선택                                   | 문서 저장소, AI 파트                                             | 백엔드 설정 하나. MVP는 `DIRECT`                                                                                                                          |
| Q15 | 복원 이미지를 Object Storage 대신 AI 서버 로컬 디스크에 둘지                                                                            | 서빙 담당                                                        | Object Storage에 둔다                                                                                                                                     |
| Q16 | 도메인 이름. 큐 주소 `queue.<도메인>`과 Object Storage 외부 주소 `storage.<도메인>`에 쓴다                                              | 서빙 담당                                                        | 정했다(2027-01-02). `orchi.fun`이다. 주소는 설정값이라(§7.5, §9) 코드는 도메인 이름에 매이지 않는다                                                       |
| Q17 | 백엔드 서버의 고정 공인 IP. 프록시의 허용 목록에 넣는다                                                                                 | 서빙 담당                                                        | 고정할 예정이다. 고정할 수 없으면 두 서버를 WireGuard로 묶는다 (§3.4)                                                                                     |
| Q18 | 제목 인식 API를 AI 서버에서 실행하고 `title.<도메인>` 경로를 여는 일. 같은 토큰을 두 서버에 넣는다. A15의 배치에서는 SSH 터널로 잇는다  | 서빙 담당                                                        | 열기 전에는 백엔드가 기능을 끄고 앱에 `503`을 준다 (§5.7)                                                                                                 |
