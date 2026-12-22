"""The ten figures of the be2ai guide. Every label restates ai-backend-spec.md or ai-backend-mvp.md; section numbers
are in comments."""
from svgkit import ACCENT, CARD, INK, MONO, MUTED, PAPER, TINT, ZONE, ZONE2, Fig, esc, tw

DASH = "5,4"
GPU_DASH = "2,3"


def stack(f, x, y, w, h, n=2, d=6):
    """Several processes of one kind: back cards offset down-right behind the front card at (x, y)."""
    for i in range(n, 0, -1):
        f.rect(x + i * d, y + i * d, w, h, fill=CARD, stroke=INK, stroke_opacity=0.55)
    f.rect(x, y, w, h, fill=CARD, stroke=INK)


GAP_Y = 508  # middle of the gap between the backend server and the AI server in figures 01 and 04


def backend_server(f, store_sub):
    """Spec §3.4 서버 배치: the backend server runs 백엔드 Java (§3.2) and Object Storage (A13). The same in figures 01
    and 04. The pipes to the AI server are drawn by the caller."""
    f.zone(24, 120, 992, 368, "백엔드 서버", "백엔드(Java) · PostgreSQL · Object Storage", title_anchor="end")
    f.zone(40, 176, 960, 216, "백엔드 Java", "백엔드 담당")
    f.path("M240 96 V232", stroke=INK)                                   # 앱 → API
    f.label(252, 113, "업로드 · 파일 등록 · 상태 폴링", anchor="start")
    f.path("M296 252 H376")                                              # API → JobService
    f.path("M376 340 H296")                                              # JobService → outbox
    f.label(336, 332, "같은 트랜잭션", bg=ZONE2)
    f.path("M184 340 H168")                                              # outbox → 릴레이
    f.path("M560 252 H504")                                              # 감시 스케줄러 → JobService
    f.path("M560 340 H504")                                              # 이벤트 소비자 → JobService
    f.path("M504 296 H744")                                              # JobService → handler
    f.path("M272 232 V208 H984 V416", dash=DASH)                         # presigned URL
    f.label(420, 200, "`presigned URL`", code_size=10, bg=ZONE2)
    f.path("M848 316 V416", dash=DASH)                                   # handler → notation.json
    f.label(856, 364, "`notation.json` 읽기", anchor="start", bg=ZONE2)
    f.node(184, 56, 112, 40, "앱")
    f.node(184, 232, 112, 40, "API")
    f.node(376, 232, 128, 128, "JobService")
    f.node(184, 320, 112, 40, "outbox", kind="store")
    f.node(72, 320, 96, 40, "릴레이")
    f.node(560, 232, 104, 40, "감시 스케줄러")
    f.node(560, 320, 104, 40, "이벤트 소비자")
    f.node(744, 276, 208, 40, "RecognitionResultHandler", name_size=13)
    f.node(680, 416, 320, 56, "Object Storage", [store_sub], kind="store")


def ai_server(f, h, tag, queues):
    """Spec §3.4: the AI server runs the queue broker and the workers. Broker zone x 40–704, queues at y 632–700."""
    f.zone(24, 528, 992, h, "AI 서버 · GPU 1개", tag, title_anchor="end")
    f.zone(40, 576, 664, 136, "큐 브로커", f"ElasticMQ 컨테이너 · 큐 {queues}개", title_x=412)


def recognition_card(f, x, y, sub):
    """인식 워커 × M (§3.1): front card 280 × 136 at (x, y) with the recognition stage and the normalizer."""
    stack(f, x, y, 280, 136)
    f.text(x + 140, y + 24, "인식 워커 × M", size=14, weight=700, anchor="middle")
    f.text(x + 140, y + 42, sub, size=12, fill=MUTED, anchor="middle")
    f.path(f"M{x + 188} {y + 76} H{x + 200}")
    f.node(x + 12, y + 52, 176, 48, "인식 단계", ["AI 파트 · `RecognitionStage`"], kind="focal")
    f.node(x + 200, y + 52, 68, 48, "정규화")
    f.text(x + 140, y + 122, "결과 저장 · 이벤트 발행", size=12, fill=MUTED, anchor="middle")


ARCH_LEGEND = [
    ("focal", "AI 파트 담당"),
    ("stack", "같은 워커 여러 개"),
    ("pipe", "서버를 넘는 연결: ● 연결을 거는 쪽 → 받는 쪽"),
    ("gpu", "GPU 공유"),
    None,
    ("line-ink", "서버 안 큐 메시지 · 앱 요청"),
    ("line", "서버 안 호출"),
    ("dash", "서버 안 Object Storage 접근"),
]


def fig_mvp_architecture():
    """ai-backend-mvp.md §1 전제, §2 구조, §5 구성 요소, §8; spec §3.2 for the backend, §3.4 for the servers."""
    f = Fig("be2ai-01-mvp-architecture", 1040, 1048,
            "MVP 구성: 서버 두 대, 바로 경로만 쓴다",
            "백엔드와 AI 서버는 다른 서버다. 백엔드 서버에는 백엔드 Java와 Object Storage(MinIO 컨테이너)가, AI 서버에는 "
            "큐 브로커(ElasticMQ 컨테이너)와 인식 워커 M개가 있다. MVP는 바로 경로(DIRECT)만 쓰고 큐는 인식 큐 "
            "orchi-recognition-requests와 이벤트 큐 orchi-job-events 두 개다. 서버를 넘는 연결은 둘이다. 백엔드가 AI 서버의 큐 "
            "브로커에 SQS API로 붙어 릴레이가 mode가 DIRECT인 JobRequest를 인식 큐에 넣고(SendMessage), 이벤트 소비자가 "
            "이벤트 큐를 긴 폴링해 JobEvent를 가져간다(ReceiveMessage). 인식 워커는 백엔드 서버의 Object Storage에 S3 API로 "
            "붙어 원본을 읽고 결과를 쓴다. 인식 워커는 같은 서버의 인식 큐에서 메시지를 받고 STARTED, SUCCEEDED, FAILED를 "
            "같은 서버의 이벤트 큐에 넣는다. 인식 워커는 GPU 1개를 함께 쓴다. 복원 워커, 복원 큐, 복원 단계 구현은 없다. "
            "인식 단계만 AI 파트 담당이다.")
    f.header("01 · MVP 구성 — 서버 두 대, 큐 2개, 인식 워커만 둔다", "MVP · ARCHITECTURE")
    backend_server(f, "MinIO 컨테이너")
    ai_server(f, 416, "인식 워커는 서빙 담당", 2)

    f.path("M144 700 V776", stroke=INK)                                  # 인식 큐 → 인식 워커
    f.path("M320 776 V744 H584 V700", stroke=INK)                        # 인식 워커 → 이벤트 큐
    f.label(452, 736, "`STARTED` · `SUCCEEDED` · `FAILED`", code_size=10, bg=ZONE)
    f.path("M364 870 H440", dash=GPU_DASH, head=None)                    # 인식 워커 → GPU
    f.label(128, 432, ["`SendMessage` · `JobRequest`", "`mode: DIRECT`"], anchor="start", code_size=10, bg=ZONE)
    f.label(600, 432, ["`ReceiveMessage` 긴 폴링", "`JobEvent`를 가져간다"], anchor="end", code_size=10, bg=ZONE)
    f.label(554, 796, "원본 읽기 · 결과 쓰기", bg=ZONE)

    f.node(56, 632, 176, 68, "인식 큐", ["`orchi-recognition-requests`", "`JobRequest` · `mode: DIRECT`"],
           kind="store")
    f.node(544, 632, 136, 68, "이벤트 큐", ["`orchi-job-events`", "`JobEvent`"], kind="store")
    recognition_card(f, 72, 776, "인식 큐 소비 · 원본 내려받기")
    f.node(440, 840, 192, 60, "GPU 1개", ["현재 A100 80GB", "인식 워커 M개가 함께 쓴다"], kind="external")
    f.text(1000, 868, "복원 워커 · 복원 큐 · 복원 단계 구현이 없다", size=12, fill=MUTED, anchor="end")
    f.text(1000, 886, "전체 설계로 넓힐 때 더한다 (MVP §7)", size=12, fill=MUTED, anchor="end")
    # the two connections between the servers (spec §3.4, MVP §8), drawn over the nodes so the dots show
    f.pipes([([(120, 360), (120, 632)], True, True),                     # 릴레이 → 인식 큐
             ([(612, 360), (612, 632)], True, True),                     # 이벤트 소비자 → 이벤트 큐
             ([(364, 808), (744, 808), (744, 472)], True, True)])        # 인식 워커 → Object Storage
    for x, s in ((120, "SQS API"), (612, "SQS API"), (744, "S3 API")):
        f.chip(x, GAP_Y, s)
    legend(f, 1000, ARCH_LEGEND)
    return f


def fig_architecture():
    """Spec §2 A1·A5·A7·A9·A10·A12·A13, §3.1 담당, §3.2 구조, §3.3 환경별 구현, §3.4 서버 배치, §6.1 큐, §7.1 GPU."""
    f = Fig("be2ai-04-architecture", 1040, 1072,
            "전체 설계 구성: 서버 두 대, 복원 경로와 바로 경로",
            "백엔드 서버에는 백엔드 Java와 Object Storage가, AI 서버에는 큐 3개를 둔 큐 브로커와 복원 워커 N개, 인식 워커 "
            "M개가 있다. 백엔드의 릴레이는 AI 서버의 큐 브로커에 붙어 요청마다 payload.mode에 따라 JobRequest를 넣는다. "
            "복원 경로(RESTORE)면 복원 큐 orchi-restoration-requests에 넣고, 복원 워커가 복원 단계를 실행한 뒤 JobRequest에 "
            "payload.restoration을 더해 같은 서버의 인식 큐 orchi-recognition-requests에 넣는다. 바로 경로(DIRECT)면 백엔드가 "
            "인식 큐에 바로 넣는다. 인식 워커가 인식 큐를 소비해 인식 단계와 정규화를 실행한다. N은 M보다 작다. 복원 워커는 "
            "STARTED와 FAILED를, 인식 워커는 SUCCEEDED와 FAILED, 바로 경로의 STARTED를 같은 서버의 이벤트 큐 orchi-job-events에 "
            "넣고, 백엔드의 이벤트 소비자가 이벤트 큐를 긴 폴링해 가져간다. 두 워커는 백엔드 서버의 Object Storage에 붙어 "
            "복원 워커는 원본을 읽고 restored.png를 쓰고, 인식 워커는 입력 이미지를 읽고 결과를 쓴다. 모든 워커는 GPU 1개를 "
            "함께 쓴다. 운영(나중)에는 큐가 Amazon SQS Standard, Object Storage가 Amazon S3다. 복원 단계와 인식 단계만 AI 파트 "
            "담당이다.")
    f.header("04 · 전체 설계 구성 — 서버 두 대, 경로 두 가지, 워커 두 종류", "ARCHITECTURE")
    f.text(1016, 64, "운영(나중): 큐는 Amazon SQS Standard, Object Storage는 Amazon S3 (§3.3)", size=12, fill=MUTED,
           anchor="end")
    backend_server(f, "MVP·로컬 MinIO 컨테이너")
    ai_server(f, 440, "워커는 모두 서빙 담당 · N < M", 3)

    f.path("M144 700 V776", stroke=INK)                                  # 복원 큐 → 복원 워커
    f.path("M248 776 V744 H312 V700", stroke=INK)                        # 복원 워커 → 인식 큐
    f.label(320, 720, ["`JobRequest` +", "`payload.restoration`"], anchor="start", code_size=10, bg=ZONE)
    f.path("M464 700 V776", stroke=INK)                                  # 인식 큐 → 인식 워커
    f.path("M600 776 V700", stroke=INK)                                  # 인식 워커 → 이벤트 큐
    f.label(608, 728, ["`SUCCEEDED` · `FAILED`", "바로 경로의 `STARTED`"], anchor="start", code_size=10, bg=ZONE)
    f.path("M260 776 V760 H456 a8 8 0 0 1 16 0 H584 V700", stroke=INK)  # 복원 워커 → 이벤트 큐 (hops 인식 큐 → 인식 워커)
    f.label(528, 752, "`STARTED` · `FAILED`", code_size=10, bg=ZONE)
    for d in ("M276 834 H292", "M424 834 H412"):                         # 워커 → GPU (A9)
        f.path(d, dash=GPU_DASH, head=None)
    f.label(272, 430, "`SendMessage` · 바로 경로 `mode: DIRECT`", code_size=10, bg=ZONE)
    f.label(112, 472, "`SendMessage` · 복원 경로 `mode: RESTORE`", anchor="start", code_size=10, bg=ZONE)
    f.label(600, 432, ["`ReceiveMessage` 긴 폴링", "`JobEvent`를 가져간다"], anchor="end", code_size=10, bg=ZONE)
    f.label(752, 648, ["복원 워커: 원본 읽기 · `restored.png` 쓰기", "인식 워커: 입력 이미지 읽기 · 결과 쓰기"],
            anchor="start", bg=ZONE)

    f.node(56, 632, 176, 68, "복원 큐", ["`orchi-restoration-requests`", "복원 경로 · `mode: RESTORE`"],
           kind="store")
    f.node(296, 632, 192, 68, "인식 큐", ["`orchi-recognition-requests`", "`JobRequest`"], kind="store")
    f.node(544, 632, 136, 68, "이벤트 큐", ["`orchi-job-events`", "`JobEvent`"], kind="store")
    stack(f, 56, 776, 208, 136)                                          # restoration workers × N
    f.text(160, 800, "복원 워커 × N", size=14, weight=700, anchor="middle")
    f.text(160, 818, "복원 큐 소비 · 원본 내려받기", size=12, fill=MUTED, anchor="middle")
    f.node(72, 828, 176, 48, "복원 단계", ["AI 파트 · `RestorationStage`"], kind="focal")
    f.rich(160, 898, "`restored.png` 저장 · 인식 큐 발행", size=12, weight=400, fill=MUTED, anchor="middle")
    recognition_card(f, 424, 776, "인식 큐 소비 · 입력 이미지 내려받기")
    f.node(292, 796, 120, 76, "GPU 1개", ["현재 A100 80GB", "N × 복원 모델", "+ M × 인식 모델"], kind="external")
    # the two connections between the servers (spec §3.4): queue (3 pipes) and storage (2 workers, one pipe)
    f.pipes([([(104, 360), (104, 632)], True, True),                     # RESTORE → 복원 큐
             ([(152, 360), (152, 440), (392, 440), (392, 632)], True, True),  # DIRECT → 인식 큐
             ([(612, 360), (612, 632)], True, True),                     # 이벤트 소비자 → 이벤트 큐
             ([(160, 924), (160, 948), (744, 948), (744, 472)], True, True),  # 복원 워커 → Object Storage
             ([(716, 808), (744, 808)], False, True)])                   # 인식 워커 → Object Storage (joins)
    for x, s in ((104, "SQS API"), (392, "SQS API"), (612, "SQS API"), (744, "S3 API")):
        f.chip(x, GAP_Y, s)
    legend(f, 1024, ARCH_LEGEND)
    return f


SERVER_LEGEND = [
    ("pipe", "서버를 넘는 연결: ● 연결을 거는 쪽 → 받는 쪽"),
    ("line-ink", "서버 안 큐 메시지"),
    ("dash", "서버 안 Object Storage 접근"),
    ("stack", "같은 워커 여러 개"),
]


def fig_mvp_servers():
    """ai-backend-mvp.md §8 서버 사이에서 요청을 보내고 받는 방법 (Mermaid and the five steps); spec §3.4."""
    f = Fig("be2ai-03-mvp-servers", 1040, 696,
            "MVP의 서버 사이 연결: 요청도 응답도 백엔드가 건다",
            "백엔드 서버에는 백엔드 Java와 Object Storage가, AI 서버에는 큐 브로커의 인식 큐와 이벤트 큐, 인식 워커 M개가 "
            "있다. ① 백엔드의 릴레이가 AI 서버의 인식 큐에 SendMessage로 JobRequest를 넣는다. 메시지에는 버킷과 키만 있다. "
            "② 인식 워커가 같은 서버의 인식 큐에서 메시지를 받고 백엔드 서버의 Object Storage에 붙어 원본을 읽는다. ③ 인식 "
            "워커가 결과 파일 3개를 Object Storage에 쓰고 같은 서버의 이벤트 큐에 JobEvent를 넣는다. ④ 백엔드의 이벤트 "
            "소비자가 AI 서버의 이벤트 큐를 ReceiveMessage로 긴 폴링해 JobEvent를 가져간다. ⑤ 백엔드가 자기 Object "
            "Storage에서 notation.json을 읽어 적재하고 이벤트 메시지를 DeleteMessage로 지운다. 서버를 넘는 연결은 백엔드가 "
            "큐 브로커에 거는 연결과 워커가 Object Storage에 거는 연결 두 가지다. AI 서버가 백엔드 API를 부르는 일은 없다.")
    f.header("03 · 서버 사이 연결 — 요청도 응답도 백엔드가 건다", "MVP · SERVERS · §8")
    f.zone(24, 72, 992, 200, "백엔드 서버", "백엔드(Java) · PostgreSQL · Object Storage(storage.<도메인>)", title_anchor="end")
    f.zone(24, 320, 992, 264, "AI 서버", "인식 워커는 서빙 담당", title_anchor="end")
    f.zone(40, 368, 488, 136, "큐 브로커", "ElasticMQ 컨테이너 · 큐 2개", title_x=184)

    f.path("M488 172 H656", dash=DASH)                                   # ⑤ 백엔드 → Object Storage
    f.label(572, 164, "⑤ `notation.json` 읽기", bg=ZONE)
    f.path("M160 488 V528 H640", stroke=INK)                             # ② 인식 큐 → 인식 워커
    f.label(400, 520, "② 메시지 받기", bg=ZONE)
    f.path("M640 456 H496", stroke=INK)                                  # ③ 인식 워커 → 이벤트 큐
    f.label(568, 448, "③ `JobEvent` 넣기", code_size=10, bg=ZONE)
    f.label(160, 240, ["① `SendMessage` · `JobRequest`", "메시지에는 버킷과 키만 있다"], anchor="start", code_size=10,
            bg=ZONE)
    f.label(400, 240, ["④ `ReceiveMessage` 긴 폴링 · `JobEvent`", "⑤ 적재 뒤 `DeleteMessage`"], anchor="start",
            code_size=10, bg=ZONE)
    f.label(708, 400, "② 원본 읽기", anchor="end", bg=ZONE)
    f.label(872, 400, "③ 결과 쓰기 (파일 3개)", anchor="start", bg=ZONE)

    f.node(56, 128, 432, 88, "백엔드 Java", ["릴레이 · 이벤트 소비자"])
    f.node(656, 128, 328, 88, "Object Storage", ["MinIO 컨테이너", "원본 이미지 · 결과 파일 3개"], kind="store")
    f.node(72, 424, 176, 64, "인식 큐", ["`orchi-recognition-requests`"], kind="store")
    f.node(320, 424, 176, 64, "이벤트 큐", ["`orchi-job-events`"], kind="store")
    stack(f, 640, 432, 304, 112)
    f.text(792, 480, "인식 워커 × M", size=14, weight=700, anchor="middle")
    f.text(792, 500, "인식 단계 → 정규화", size=12, fill=MUTED, anchor="middle")
    f.pipes([([(152, 216), (152, 424)], True, True),                     # ① 릴레이 → 인식 큐
             ([(392, 216), (392, 424)], True, True),                     # ④ 이벤트 소비자 → 이벤트 큐
             ([(720, 432), (720, 216)], True, True),                     # ② 인식 워커 → Object Storage
             ([(864, 432), (864, 216)], True, True)])                    # ③ 인식 워커 → Object Storage
    for x, s in ((152, "SQS API · queue.<도메인>"), (392, "SQS API · queue.<도메인>"), (720, "S3 API"), (864, "S3 API")):
        f.chip(x, 296, s)
    f.text(24, 620, "AI 서버가 백엔드 API를 부르는 일은 없다 (MVP §8).", size=14, italic=True, serif=True)
    legend(f, 672, SERVER_LEGEND)
    return f


def fig_servers():
    """Spec §3.4 경로별로 서버를 넘는 통신 (복원 경로 열), in the order of §4 처리 흐름; §3.2 for the event edges."""
    f = Fig("be2ai-05-servers", 1040, 968,
            "복원 경로의 서버 사이 통신: 큐 3개",
            "복원 경로의 통신을 명세 §4 순서로 번호를 붙였다. ① 백엔드가 AI 서버의 복원 큐에 SendMessage로 JobRequest를 "
            "넣는다. 복원 워커는 같은 서버의 복원 큐에서 받고 STARTED를 같은 서버의 이벤트 큐에 넣는다. ② 복원 워커가 "
            "백엔드 서버의 Object Storage에서 원본을 읽고 ③ restored.png를 쓴다. ④ 복원 워커가 같은 서버의 인식 큐에 "
            "발행한다. 이 발행은 AI 서버 안에서 끝난다. 인식 워커가 인식 큐에서 받아 ⑤ Object Storage에서 restored.png를 "
            "읽고 ⑥ 결과 파일 3개를 쓴다. ⑦ 인식 워커가 같은 서버의 이벤트 큐에 SUCCEEDED를 넣는다. ⑧ 백엔드가 이벤트 큐를 "
            "ReceiveMessage로 긴 폴링해 가져가고 DeleteMessage로 지운다. ⑨ 백엔드가 자기 Object Storage에서 notation.json을 "
            "읽는다. 서버를 넘는 것은 ①과 ⑧(큐 연결, SQS API), ②③⑤⑥(저장소 연결, S3 API)이다. ④와 ⑦은 AI 서버 안에서, ⑨는 "
            "백엔드 서버 안에서 끝난다. 복원 이미지는 원본의 16배 픽셀이라 수십 MB이고 서버 사이를 두 번 오간다.")
    f.header("05 · 복원 경로의 서버 사이 통신 — 큐 3개, 번호는 명세 §4 순서", "SERVERS · §3.4 · §4")
    f.zone(24, 72, 992, 192, "백엔드 서버", "백엔드(Java) · PostgreSQL · Object Storage(storage.<도메인>)", title_anchor="end")
    f.zone(24, 312, 992, 400, "AI 서버", "워커는 서빙 담당", title_anchor="end")
    f.zone(168, 344, 304, 352, "큐 브로커", "ElasticMQ 컨테이너 · 큐 3개", title_anchor="end")

    f.path("M456 168 H600", dash=DASH)                                   # ⑨ 백엔드 → Object Storage
    f.label(528, 160, "⑨ `notation.json` 읽기", bg=ZONE)
    f.path("M392 424 H600", stroke=INK)                                  # 복원 큐 → 복원 워커
    f.label(536, 416, "받기", bg=ZONE)
    f.path("M600 464 H528 V520 H392", stroke=INK)                        # ④ 복원 워커 → 인식 큐
    f.label(460, 512, "④ 인식 큐 발행", bg=ZONE)
    f.path("M392 556 H600", stroke=INK)                                  # 인식 큐 → 인식 워커
    f.label(496, 548, "받기", bg=ZONE)
    f.path("M600 488 H560 V548 a8 8 0 0 1 0 16 V616 H392", stroke=INK)  # 복원 워커 → 이벤트 큐 (hops 인식 큐 → 인식 워커)
    f.label(476, 608, "`STARTED`", code_size=10, bg=ZONE)
    f.path("M600 632 H392", stroke=INK)                                  # ⑦ 인식 워커 → 이벤트 큐
    f.label(476, 652, "⑦ `SUCCEEDED`", code_size=10, bg=ZONE)

    f.node(56, 128, 400, 80, "백엔드 Java", ["릴레이 · 이벤트 소비자"])
    f.node(600, 128, 400, 80, "Object Storage", ["MinIO 컨테이너", "원본 · `restored.png` · 결과 파일 3개"], kind="store")
    f.node(216, 400, 176, 64, "복원 큐", ["`orchi-restoration-requests`"], kind="store")
    f.node(216, 504, 176, 64, "인식 큐", ["`orchi-recognition-requests`"], kind="store")
    f.node(216, 608, 176, 64, "이벤트 큐", ["`orchi-job-events`"], kind="store")
    for y, name, sub in ((392, "복원 워커 × N", "복원 단계"), (544, "인식 워커 × M", "인식 단계 → 정규화")):
        stack(f, 600, y, 176, 104)
        f.text(688, y + 46, name, size=14, weight=700, anchor="middle")
        f.text(688, y + 66, sub, size=12, fill=MUTED, anchor="middle")
    f.pipes([([(264, 208), (264, 400)], True, True),                     # ① 백엔드 → 복원 큐
             ([(72, 208), (72, 640), (216, 640)], True, True),           # ⑧ 백엔드 → 이벤트 큐
             ([(640, 392), (640, 208)], True, True),                     # ② 복원 워커: 원본 읽기
             ([(720, 392), (720, 208)], True, True),                     # ③ 복원 워커: restored.png 쓰기
             ([(788, 576), (816, 576), (816, 208)], True, True),         # ⑤ 인식 워커: restored.png 읽기
             ([(788, 616), (888, 616), (888, 208)], True, True)])        # ⑥ 인식 워커: 결과 쓰기
    for x, s in ((72, "⑧"), (264, "①"), (640, "②"), (720, "③"), (816, "⑤"), (888, "⑥")):
        f.badge(x, 240, s, bg=ZONE)
    for x, s in ((72, "SQS API"), (264, "SQS API"), (640, "S3 API"), (720, "S3 API"), (816, "S3 API"),
                 (888, "S3 API")):
        f.chip(x, 288, s)

    # which communication crosses the servers (spec §3.4 경로별로 서버를 넘는 통신, 복원 경로)
    f.path("M24 736.5 H1016", stroke=INK, opacity=0.22, head=None)
    cols = [
        (24, "서버를 넘는다 · 큐 연결 `SQS API`",
         ["① 백엔드 → 복원 큐: `SendMessage` · `JobRequest`", "⑧ 백엔드 → 이벤트 큐: `ReceiveMessage` 긴 폴링,",
          "  `JobEvent`를 가져가고 처리 뒤 `DeleteMessage`"]),
        (376, "서버를 넘는다 · 저장소 연결 `S3 API`",
         ["② 복원 워커: 원본 읽기", "③ 복원 워커: `restored.png` 쓰기", "⑤ 인식 워커: `restored.png` 읽기",
          "⑥ 인식 워커: 결과 파일 3개 쓰기"]),
        (712, "서버 안에서 끝난다",
         ["④ 복원 워커 → 인식 큐 · AI 서버 안", "⑦ 인식 워커 → 이벤트 큐 · AI 서버 안", "받기 · `STARTED` · AI 서버 안",
          "⑨ 백엔드 → Object Storage · 백엔드 서버 안"]),
    ]
    for x, head, rows in cols:
        f.rich(x, 764, head, size=13, weight=700, fill=INK, code_size=11, code_weight=500)
        for i, row in enumerate(rows):
            indent = 16 if row.startswith("  ") else 0                  # continuation of the row above
            f.rich(x + indent, 790 + 20 * i, row.strip(), size=12, weight=400, fill=INK)
            if f.rich_w(row) > 336:
                print(f"  ! {f.id}: panel row '{row}' is ~{f.rich_w(row):.0f}px")
    f.rich(24, 892, "③과 ⑤의 복원 이미지는 원본의 16배 픽셀이라 수십 MB다. 복원 경로에서는 이 파일이 서버 사이를 두 번 오간다 "
                    "(§3.4, §10 Q15).", size=12, weight=400, fill=MUTED)
    legend(f, 944, SERVER_LEGEND)
    return f


def legend(f, y, items):
    """items: (kind, text) entries; None starts a new row 24px lower."""
    f.path(f"M24 {y - 20.5} H{f.w - 24}", stroke=INK, opacity=0.22, head=None)
    x = 24
    for item in items:
        if item is None:
            x, y = 24, y + 24
            continue
        kind, text = item
        if kind in ("focal", "backend", "store", "optional"):
            style = Fig.STYLES[kind]
            if kind == "optional":
                f.rect(x, y - 11, 28, 16, fill=PAPER, stroke=None)
            f.rect(x, y - 11, 28, 16, fill=style[0], fill_opacity=style[1], stroke=style[2],
                   stroke_opacity=style[3], sw=style[4], dash=style[5])
            sw = 28
        elif kind == "zone":
            f.rect(x + 0.5, y - 10.5, 28, 15, fill="none", stroke=INK, stroke_opacity=0.43, dash=DASH)
            sw = 28
        elif kind == "pipe":
            f.pipes([([(x + 5, y - 3), (x + 48, y - 3)], True, True)])
            sw = 48
        elif kind == "line":
            f.path(f"M{x} {y - 3} H{x + 34}")
            sw = 34
        elif kind == "line-ink":
            f.path(f"M{x} {y - 3} H{x + 34}", stroke=INK)
            sw = 34
        elif kind == "dash":
            f.path(f"M{x} {y - 3} H{x + 34}", dash=DASH)
            sw = 34
        elif kind == "open":
            f.path(f"M{x} {y - 3} H{x + 34}", stroke=INK, dash=DASH, head="open")
            sw = 34
        elif kind == "accent":
            f.path(f"M{x} {y - 3} H{x + 34}", stroke=ACCENT, sw=2, dash=DASH, head="open")
            sw = 34
        elif kind == "stack":
            stack(f, x, y - 13, 22, 14, d=3)
            sw = 28
        elif kind == "key":
            f.path(f"M{x} {y - 3} H{x + 34}", stroke=ACCENT, sw=2)
            sw = 34
        elif kind == "gpu":
            f.path(f"M{x} {y - 3} H{x + 34}", dash=GPU_DASH, head=None)
            sw = 34
        f.rich(x + sw + 8, y + 1, text, size=12, weight=400, fill=MUTED)
        x += sw + 8 + f.rich_w(text, 12) + 28
        if x - 28 > f.w - 24:
            print(f"  ! {f.id}: legend overflows to {x - 28:.0f}")
    if y + 20 > f.h:
        print(f"  ! {f.id}: legend ends at {y + 20}, figure is {f.h} tall")


HEAD_Y = 92  # top of the participant heads; the server zones start above them


def draw_sequence(fid, title, desc, heading, kicker, parts, zones, msgs, acts, callout):
    """A sequence diagram. parts: (name, sub, centre x, width); zones: (server name, x0, x1) drawn around the
    participants that run on that server (spec §3.4); msgs: (from x, to x, label lines, style, label x, anchor);
    acts: (centre x, first message index, last message index, extra px below the last); callout: (message index,
    right edge x, lines) drawn right-aligned under that self-message."""
    rows, y = [], HEAD_Y + 80
    for i, m in enumerate(msgs):
        n = len(m[2])
        if m[3] == "self":
            ay = y + 8
            rows.append(ay)
            y = ay + max(16, 16 * n) + 20 + (20 * len(callout[2]) + 8 if i == callout[0] else 0)
        else:
            ay = y + 16 * n + 6
            rows.append(ay)
            y = ay + 18
    bottom = y + 8
    f = Fig(fid, 1040, bottom + 64, title, desc)
    f.header(heading, kicker)
    for name, x0, x1 in zones:
        f.zone(x0, 52, x1 - x0, bottom + 8 - 52, name, fill_opacity=0)
    for name, sub, cx, w in parts:
        f.path(f"M{cx}.5 {HEAD_Y + 48} V{bottom}", stroke=INK, opacity=0.22, dash="3,3", head=None)
    for cx, i0, i1, extra in acts:
        y0, y1 = rows[i0] - 4, rows[i1] + extra
        f.rect(cx - 5, y0, 10, y1 - y0, fill=INK, fill_opacity=0.06, stroke=MUTED, sw=0.8)
    for name, sub, cx, w in parts:
        f.node(cx - w // 2, HEAD_Y, w, 48, name, [sub] if sub else [],
               name_size=14 if tw(name, 14) + 16 <= w else 13, sub_code_size=9)
    for (x0, x1, lines, style, lx, anchor), ay in zip(msgs, rows):
        n = len(lines)
        if style == "self":
            f.path(f"M{x0 + 5} {ay} H{x0 + 32} V{ay + 16} H{x0 + 6}")
            f.label(x0 + 40, ay + 4, lines, anchor="start")
            continue
        sgn = 1 if x1 > x0 else -1
        a, b = x0 + 5 * sgn, x1 - 5 * sgn
        if style == "async":
            f.path(f"M{a} {ay} H{b}", stroke=INK, dash=DASH, head="open")
        elif style == "key":
            f.path(f"M{a} {ay} H{b}", stroke=ACCENT, sw=2, dash=DASH, head="open")
        elif style == "call-ink":
            f.path(f"M{a} {ay}.5 H{b}", stroke=INK)
        else:
            f.path(f"M{a} {ay}.5 H{b}")
        x = lx if lx is not None else (x0 + x1) / 2
        f.label(x, ay - 8 - 16 * (n - 1), lines, anchor=anchor)
    i, right, lines = callout
    for k, line in enumerate(lines):
        w = round(tw(line, 14))
        f.rect(right - w - 4, rows[i] + 30 + 20 * k, w + 8, 20, fill=PAPER, stroke=None)
        f.text(right, rows[i] + 45 + 20 * k, line, size=14, italic=True, serif=True, anchor="end")
    legend(f, bottom + 44, [
        ("line-ink", "앱 요청 (HTTP)"),
        ("line", "호출: Object Storage · 메시지 삭제 · 자기 처리"),
        ("open", "큐 메시지 발행·수신"),
        ("accent", "성공 이벤트"),
        ("zone", "서버"),
    ])
    return f


def fig_mvp_sequence():
    """ai-backend-mvp.md §3 처리 흐름. Message text is that section's, numbered in order. Participants are grouped by
    the server they run on (spec §3.4), so every message that crosses the gap between the two zones crosses servers."""
    parts = [("앱", None, 60, 72), ("백엔드", None, 192, 96), ("Object Storage", None, 352, 144),
             ("인식 큐", "`orchi-recognition-requests`", 560, 176), ("인식 워커", None, 736, 112),
             ("이벤트 큐", "`orchi-job-events`", 920, 128)]
    A, B, S, Q, O, E = (cx for _, _, cx, _ in parts)
    msgs = [
        (A, B, ["① 파일 등록", "(`POST score-files`)"], "call-ink", None, "middle"),
        (B, B, ["② `ScoreFile` + `ProcessingJob(QUEUED)` + `outbox`,", "한 트랜잭션"], "self", None, None),
        (B, Q, ["③ `JobRequest` (attempt 1, mode DIRECT)"], "async", B + 12, "start"),
        (Q, O, ["④ 수신"], "async", None, "middle"),
        (O, E, ["⑤ `JobEvent` `STARTED`"], "async", None, "middle"),
        (E, B, ["⑥ `QUEUED` → `RUNNING`"], "async", B + 20, "start"),
        (O, S, ["⑦ 원본 이미지 읽기"], "call", None, "middle"),
        (O, O, ["⑧ 인식 단계 → 정규화"], "self", None, None),
        (O, S, ["⑨ `score.musicxml`,", "`metadata.json`,", "`notation.json` 쓰기"], "call", None, "middle"),
        (O, E, ["⑩ `JobEvent` `SUCCEEDED`"], "key", None, "middle"),
        (O, Q, ["⑪ 메시지 삭제"], "call", None, "middle"),
        (E, B, ["⑫ 수신"], "async", B + 20, "start"),
        (B, S, ["⑬ `notation.json` 읽기"], "call", B + 20, "start"),
        (B, B, ["⑭ `Measure`·`MusicElement` 적재 + `SUCCEEDED`,", "한 트랜잭션"], "self", None, None),
        (A, B, ["⑮ 상태 폴링", "(`GET processing-jobs`)"], "call-ink", None, "middle"),
    ]
    return draw_sequence(
        "be2ai-02-mvp-sequence", "MVP 처리 흐름: 인식 작업 한 건",
        "참여자를 서버별로 묶었다. 백엔드 서버에는 백엔드와 Object Storage가, AI 서버에는 인식 큐, 인식 워커, 이벤트 큐가 "
        "있다. 앱이 파일을 등록하면 백엔드가 ScoreFile, ProcessingJob(QUEUED), outbox를 한 트랜잭션에 쓰고 attempt 1, mode "
        "DIRECT인 JobRequest를 AI 서버의 인식 큐에 넣는다. 인식 워커는 메시지를 받아 STARTED를 이벤트 큐에 보내고, 백엔드 "
        "서버의 Object Storage에서 원본을 읽고, 인식 단계와 정규화를 거쳐 결과 파일 세 개를 쓴 뒤 SUCCEEDED를 보내고 "
        "메시지를 지운다. 백엔드는 이벤트 큐에서 이벤트를 받아 notation.json을 읽고 Measure와 MusicElement 적재와 "
        "SUCCEEDED 기록을 한 트랜잭션에 한다. 앱은 상태를 폴링한다.",
        "02 · MVP 처리 흐름 — 인식 작업 한 건", "MVP · SEQUENCE · §3", parts,
        [("백엔드 서버", 128, 440), ("AI 서버", 456, 1016)], msgs,
        [(B, 0, 2, 4), (B, 5, 5, 8), (O, 3, 10, 4), (B, 11, 13, 24), (A, 14, 14, 8)],
        (7, O - 16, ("AI 파트 코드는", "⑧의 인식 단계에서만 불린다.", "정규화는 워커가 한다 (명세 §3.1)")))


def fig_sequence():
    """Spec §4 처리 흐름 (복원 경로). Message text is §4's, numbered in order. Participants are grouped by server."""
    parts = [("앱", None, 52, 56), ("백엔드", None, 140, 72), ("Object Storage", None, 264, 128),
             ("복원 큐", "`orchi-restoration-requests`", 440, 160), ("복원 워커", None, 572, 80),
             ("인식 큐", "`orchi-recognition-requests`", 704, 160), ("인식 워커", None, 836, 80),
             ("이벤트 큐", "`orchi-job-events`", 948, 104)]
    A, B, S, Q, R, M, O, E = (cx for _, _, cx, _ in parts)
    msgs = [
        (A, B, ["① 파일 등록", "(`POST score-files`)"], "call-ink", None, "middle"),
        (B, B, ["② `ScoreFile` + `ProcessingJob(QUEUED)` + `outbox`,", "한 트랜잭션"], "self", None, None),
        (B, Q, ["③ `JobRequest` (attempt 1)"], "async", B + 12, "start"),
        (Q, R, ["④ 수신"], "async", None, "middle"),
        (R, E, ["⑤ `JobEvent` `STARTED`"], "async", None, "middle"),
        (E, B, ["⑥ `QUEUED` → `RUNNING`"], "async", B + 20, "start"),
        (R, S, ["⑦ 원본 이미지 읽기"], "call", None, "middle"),
        (R, R, ["⑧ 복원 단계"], "self", None, None),
        (R, S, ["⑨ `restored.png` 쓰기"], "call", None, "middle"),
        (R, M, ["⑩ `JobRequest` + `payload.restoration`"], "async", R + 12, "start"),
        (R, Q, ["⑪ 요청 메시지 삭제"], "call", None, "middle"),
        (M, O, ["⑫ 수신"], "async", None, "middle"),
        (O, S, ["⑬ `restored.png` 읽기"], "call", None, "middle"),
        (O, O, ["⑭ 인식 단계 → 정규화"], "self", None, None),
        (O, S, ["⑮ `score.musicxml`,", "`metadata.json`,", "`notation.json` 쓰기"], "call", None, "middle"),
        (O, E, ["⑯ `JobEvent` `SUCCEEDED`"], "key", O + 12, "start"),
        (O, M, ["⑰ 인식 큐 메시지 삭제"], "call", None, "middle"),
        (E, B, ["⑱ 수신"], "async", B + 20, "start"),
        (B, S, ["⑲ `notation.json` 읽기"], "call", B + 20, "start"),
        (B, B, ["⑳ `Measure`·`MusicElement` 적재 + `SUCCEEDED`,", "한 트랜잭션"], "self", None, None),
        (A, B, ["㉑ 상태 폴링", "(`GET processing-jobs`)"], "call-ink", None, "middle"),
    ]
    return draw_sequence(
        "be2ai-06-sequence", "전체 설계 처리 흐름: 복원 경로의 인식 작업 한 건",
        "참여자를 서버별로 묶었다. 백엔드 서버에는 백엔드와 Object Storage가, AI 서버에는 복원 큐, 복원 워커, 인식 큐, 인식 "
        "워커, 이벤트 큐가 있다. 앱이 파일을 등록하면 백엔드가 ScoreFile, ProcessingJob(QUEUED), outbox를 한 트랜잭션에 쓰고 "
        "JobRequest attempt 1을 AI 서버의 복원 큐에 넣는다. 복원 워커는 메시지를 받아 STARTED를 이벤트 큐에 보내고, 백엔드 "
        "서버의 Object Storage에서 원본을 읽어 복원 단계를 실행하고, restored.png를 쓴 뒤 JobRequest에 payload.restoration을 "
        "더해 같은 서버의 인식 큐에 보내고 요청 메시지를 지운다. 인식 워커는 인식 큐에서 받아 restored.png를 읽고 인식 "
        "단계와 정규화를 거쳐 결과 파일 세 개를 쓴 뒤 SUCCEEDED를 보내고 인식 큐 메시지를 지운다. 백엔드는 이벤트 큐에서 "
        "이벤트를 받아 notation.json을 읽고 Measure와 MusicElement 적재와 SUCCEEDED 기록을 한 트랜잭션에 한다. 앱은 상태를 "
        "폴링한다.",
        "06 · 복원 경로의 처리 흐름 — 인식 작업 한 건", "SEQUENCE · §4", parts,
        [("백엔드 서버", 92, 340), ("AI 서버", 352, 1016)], msgs,
        [(B, 0, 2, 4), (B, 5, 5, 8), (R, 3, 10, 4), (O, 11, 16, 4), (B, 17, 19, 24), (A, 20, 20, 8)],
        (13, O - 16, ("AI 파트 코드는", "⑧과 ⑭에서만 불린다.", "정규화는 워커가 한다 (§3.1)")))


def diamond(f, cx, cy, w, h, lines):
    f.add(f'<path d="M{cx - w // 2} {cy} L{cx} {cy - h // 2} L{cx + w // 2} {cy} L{cx} {cy + h // 2} z" '
          f'fill="{CARD}" stroke="{INK}" stroke-width="1"/>')
    base = cy + 4 - 8 * (len(lines) - 1)
    for i, l in enumerate(lines):
        f.rich(cx, base + 16 * i, l, size=12, weight=500, fill=INK, anchor="middle", code_size=11)


def end_mark(f, cx, cy):
    f.circle(cx, cy, 8, fill=PAPER, stroke=INK)
    f.circle(cx, cy, 5, fill=INK)


def fig_states():
    """§6.2 attempt, §6.3 워커의 메시지 처리 (인식 단계 재시도), §6.4 백엔드의 이벤트 처리."""
    f = Fig("be2ai-07-states", 1040, 996,
            "작업 상태와 두 겹의 재시도",
            "작업은 attempt 0인 QUEUED로 생긴다. QUEUED에서 e = a + 1인 STARTED를 받으면 attempt = e, startedAt, "
            "workerVersion을 기록하고 RUNNING이 된다. RUNNING에서 SUCCEEDED를 받으면 notation.json을 검증해 통과하면 "
            "SUCCEEDED, 실패하면 FAILED result_invalid로 끝난다. FAILED를 받으면 retryable이 false면 FAILED, true면 "
            "attempt가 3보다 작을 때 QUEUED로 되돌리고 다음 시도를 지연 발행하며 attempt가 3이면 FAILED다. 감시 "
            "스케줄러는 startedAt부터 T가 지난 RUNNING을 timeout 재시도 가능 실패처럼 처리하고, 대기 한도가 지난 QUEUED는 "
            "같은 attempt로 다시 발행한다. 재시도는 두 겹이다. 바깥 재시도는 백엔드가 attempt를 올려 다시 발행하는 것이고, "
            "복원 경로면 복원 큐에 넣어 복원 단계부터, 바로 경로면 인식 큐에 다시 넣는다. 안쪽 재시도는 인식 워커가 한다. 인식 단계의 재시도 가능한 실패에서 수신 "
            "횟수가 단계 한도(초기 2)보다 작으면 메시지를 지우지 않고 가시성 제한을 30초로 줄여 같은 메시지로 인식 단계만 "
            "다시 하고, 이벤트는 보내지 않는다. 단계 한도에 닿으면 FAILED(retryable: true)를 보낸다. 작업 하나에서 인식 "
            "단계는 많아야 6번 실행된다.")
    f.header("07 · 작업 상태와 재시도 — 판정은 백엔드가 한다", "STATE · §6.2–6.4")

    # notes on what is ignored (§6.4 판정 표)
    f.rich(1016, 72, "`QUEUED`에서는 `e = a + 1`인 이벤트만 받는다. `SUCCEEDED`·`FAILED`가 먼저 와도",
           size=12, weight=400, fill=MUTED, anchor="end")
    f.rich(1016, 88, "`attempt = e` 등을 기록하고 같은 판정을 한다 (Standard 큐는 순서를 보장하지 않는다)",
           size=12, weight=400, fill=MUTED, anchor="end")
    f.rich(1016, 108, "무시: 끝난 작업에 온 이벤트 · `RUNNING`에 온 `STARTED` · 지난 시도의 늦은 이벤트",
           size=12, weight=400, fill=MUTED, anchor="end")

    # edges
    f.circle(48, 196, 6)
    f.path("M54 196 H136")
    f.label(95, 188, "작업 생성")
    f.label(95, 216, "`attempt = 0`")
    f.path("M168 172 V140 H240 V172")                                    # 대기 한도 재발행
    f.label(204, 98, ["감시: 마지막 발행부터 대기 한도(30분)가 지났는데 이벤트가 없다",
                      "→ 같은 `attempt`로 다시 발행 · 시도 횟수에 넣지 않는다"])
    f.path("M272 196 H496")                                              # STARTED
    f.label(384, 188, "`STARTED` (`e = a + 1`)", fill=INK)
    f.label(384, 216, ["`attempt = e`,", "`startedAt` · `workerVersion` 기록"])
    f.path("M632 196 H720")                                              # SUCCEEDED 이벤트
    f.label(676, 188, "`SUCCEEDED`", fill=INK)
    f.label(676, 216, "`e = a`")
    f.path("M864 196 H896", stroke=ACCENT, sw=2)
    f.label(880, 186, "통과")
    f.path("M952 220 V244")
    end_mark(f, 952, 252)
    f.path("M564 220 V332")                                              # FAILED 이벤트
    f.label(556, 272, ["`FAILED`", "`e = a`"], anchor="end", fill=INK)
    f.path("M648 276 H568", dash=DASH)                                   # 감시: T 초과
    f.label(652, 316, ["`startedAt`부터", "T(10분)가 지남 →", "`timeout`, 재시도 가능"], anchor="start", fill=MUTED)
    f.path("M492 360 H432")                                              # retryable true
    f.label(462, 352, "`true`", fill=INK)
    f.path("M360 332 V256 H232 V220")                                    # attempt < 3 → QUEUED
    f.label(352, 284, ["예: `QUEUED`로 되돌리고", "다음 시도를 지연 발행", "(2번째 30초 · 3번째 120초)"],
            anchor="end")
    f.path("M564 388 V456")                                              # retryable false
    f.label(572, 420, ["`false`: `errorCode` 기록"], anchor="start")
    f.path("M360 388 V480 H496")                                         # attempt = 3
    f.label(368, 420, ["아니요 (`attempt = 3`):", "그 코드가 최종 `errorCode`"], anchor="start")
    f.path("M792 224 V480 H632")                                         # 검증 실패
    f.label(800, 300, ["실패: `result_invalid`", "재시도하지 않는다"], anchor="start")
    f.path("M564 504 V528")
    end_mark(f, 564, 536)

    # nodes
    f.node(136, 172, 136, 48, "`QUEUED`")
    f.node(496, 172, 136, 48, "`RUNNING`")
    f.node(896, 172, 112, 48, "`SUCCEEDED`")
    f.node(496, 456, 136, 48, "`FAILED`", kind="focal")
    f.node(648, 260, 112, 32, "감시 스케줄러", kind="optional", name_size=12)
    diamond(f, 792, 196, 144, 56, ["`notation.json`", "검증 (§6.6)"])
    diamond(f, 564, 360, 144, 56, ["`retryable`?"])
    diamond(f, 360, 360, 144, 56, ["`attempt < 3`?"])

    # outer retry: the attempt strip (§6.2, §6.3, 초기값 표)
    f.path("M24 563.5 H1016", stroke=INK, opacity=0.22, head=None)
    f.rich(24, 592, "바깥 재시도 · 백엔드가 `attempt`를 올려 다시 발행한다 · 최대 3회",
           size=14, weight=700, fill=INK, code_size=13)
    f.text(1016, 592, "복원 경로는 복원 큐에 넣어 복원 단계부터, 바로 경로는 인식 큐에 다시 넣는다", size=12,
           fill=MUTED, anchor="end")
    y = 608
    f.node(24, y, 120, 76, "작업 생성", ["`job.attempt = 0`"])
    f.path(f"M144 {y + 38} H176")
    xs = [176, 424, 672]
    names = ["시도 1", "시도 2 · 30초 지연", "시도 3 · 120초 지연"]
    nxt = xs[1:] + [912]
    for i, (x, name) in enumerate(zip(xs, names)):
        f.node(x, y, 160, 76, name, [f"`JobRequest.attempt = {i + 1}`", f"받으면 `job.attempt = {i + 1}`",
                                     "인식 단계 최대 2번"])
        f.path(f"M{x + 160} {y + 38} H{nxt[i]}")
        f.label((x + 160 + nxt[i]) / 2, y + 26, ["재시도 가능", "실패"])
    f.node(912, y, 104, 76, "`FAILED`", ["최종 `errorCode`"])

    # inner retry inside one attempt (§6.3 복원 워커 6, 인식 워커 2·4–7)
    f.path("M24 711.5 H1016", stroke=INK, opacity=0.22, head=None)
    f.rich(24, 740, "안쪽 재시도 · 시도 하나 안에서 인식 워커가 인식 단계만 다시 한다 · 인식 단계는 많아야 6번 "
                    "(단계 한도 2 × 최대 시도 3)", size=14, weight=700, fill=INK, code_size=13)
    f.circle(48, 840, 6)                                                 # 복원 경로의 JobRequest
    f.path("M54 840 H96")
    f.label(48, 822, "복원 경로")
    f.circle(296, 776, 6)                                                # 바로 경로의 JobRequest
    f.path("M296 782 V814")
    f.label(284, 780, "바로 경로", anchor="end")
    f.path("M216 840 H256", stroke=INK)                                  # 복원 → 인식 큐
    f.path("M432 840 H480", stroke=INK)                                  # 인식 큐 → 인식
    f.path("M600 840 H720")                                              # 재시도 가능한 실패 → 판정
    f.label(660, 832, "재시도 가능한 실패", fill=INK)
    f.path("M816 808 V792 H344 V814", stroke=INK, dash=DASH, head="open")  # 예: 같은 메시지가 다시 온다
    f.label(580, 768, ["예: 메시지를 지우지 않고 가시성 제한을 30초로 줄인다",
                       "같은 메시지가 다시 와서 인식 단계만 다시 한다 · 이벤트는 보내지 않는다"], fill=INK)
    f.path("M512 860 V900", stroke=ACCENT, sw=2)                         # 성공
    f.label(520, 884, "성공", anchor="start")
    f.path("M584 860 V920 H744")                                         # 재시도하지 않는 실패
    f.label(664, 944, ["재시도하지 않는 실패,", "`intermediate_not_found`"])
    f.path("M816 872 V900")                                              # 아니요
    f.label(824, 888, "아니요: `retryable: true`", anchor="start")
    f.path("M888 920 H920")
    f.label(928, 916, ["백엔드가 판정", "(위 상태도)"], anchor="start", fill=MUTED)
    f.path("M156 860 V900")                                              # 복원 실패
    f.label(164, 884, "실패: 단계 재시도 없음", anchor="start")
    f.label(96, 960, "백엔드의 다음 시도가 곧 이 단계의 재시도다", anchor="start")

    f.node(96, 820, 120, 40, "복원 단계", ["복원 워커"], name_size=13)
    f.node(256, 814, 176, 52, "인식 큐", ["`orchi-recognition-requests`"], kind="store")
    f.node(480, 820, 120, 40, "인식 단계", ["인식 워커"], name_size=13)
    diamond(f, 816, 840, 192, 64, ["수신 횟수 <", "단계 한도(초기 2)?"])
    f.node(448, 900, 128, 40, "`SUCCEEDED` 발행", name_size=12)
    f.node(744, 900, 144, 40, "`FAILED` 발행", name_size=12)
    f.node(96, 900, 120, 40, "`FAILED` 발행", name_size=12)
    return f


def stage_frame(f, x, y, signature, errors):
    """The AI part's stage (§7.2): grey focal frame with its signature, contract line and input errors."""
    f.rect(x, y, 456, 168, fill=TINT, stroke=ACCENT, sw=2)
    f.rich(x + 16, y + 24, signature, size=12, weight=500, fill=INK, code_size=11)
    f.rich(x + 16, y + 42, "AI 파트 담당 · 로컬 파일만 읽고 쓰며 큐와 Object Storage를 모른다", size=12, weight=500, fill=INK)
    f.rich(x + 16, y + 132, f"`StageInputError.code`: {errors}", size=12, weight=400, fill=INK)
    f.rich(x + 16, y + 150, "→ 재시도하지 않는 실패. 그 밖의 예외는 재시도한다 (§7.2)", size=12, weight=400, fill=INK)


def fig_pipeline():
    """§3.1 담당, §5.4 image·stages, §5.5 좌표 변환, §5.6 payload.restoration, §6.3 처리 순서, §6.5 저장 위치,
    §7.1 normalizer, §7.2 인터페이스, §7.4 복원 건너뛰기."""
    f = Fig("be2ai-08-stages", 1040, 968,
            "두 워커 안의 단계와 AI 파트와의 경계",
            "복원 워커는 내려받은 원본 이미지의 로컬 경로를 RestorationStage.run(image_path, work_dir)에 넘긴다. 복원 단계는 "
            "화질 복원을 거쳐 RestorationResult(image_path, applied, scale, engine)를 돌려준다. 복원 워커는 restored.png를 "
            "저장하고 받은 JobRequest에 payload.restoration을 더해 인식 큐에 발행한다. 바로 경로에서는 백엔드가 mode가 "
            "DIRECT인 JobRequest를 인식 큐에 바로 넣는다. 인식 워커는 복원 경로면 restoration.image를, 바로 경로면 원본을 "
            "내려받아 RecognitionStage.run(image_path, work_dir)에 넘긴다. 인식 단계는 기호 인식과 음계·박자 해석을 거쳐 "
            "RecognitionResult(musicxml_path, engine, metadata)를 돌려준다. 인식 워커의 정규화가 stableKey 생성, 좌표 변환, "
            "UNCERTAIN 판정을 해 notation.json을 만들고, score.musicxml, metadata.json, notation.json 순서로 "
            "recognition/{versionId}/{jobId}/{attempt}/ 아래에 쓴다. 좌표는 layout[].bbox를 image.scale로 나눠 원본 이미지 "
            "픽셀로 바꾼다.")
    f.header("08 · 두 워커 안의 단계 — AI 파트와의 경계는 인터페이스 두 개", "STAGES · §5.4 §5.6 §7.2")

    # restoration worker (restoration path only)
    f.zone(24, 64, 880, 232, "복원 워커 Python", "서빙 담당 · 복원 경로에서만")
    f.path("M152 196 H184", stroke=INK)
    f.node(40, 164, 112, 64, "원본 이미지", ["`image_path`", "JPEG · PNG 한 장"], kind="input")
    f.text(40, 252, "원본 내려받기가", size=12, fill=MUTED)
    f.text(40, 268, "받은 로컬 파일", size=12, fill=MUTED)
    stage_frame(f, 184, 112, "`RestorationStage.run(image_path, work_dir) -> RestorationResult`",
                "`invalid_image` · `image_too_large`")
    f.node(200, 168, 144, 48, "화질 복원", ["예: `Real-ESRGAN x4`"])
    f.rich(360, 188, "건너뛰면 `scale = 1.0`", size=12, weight=500, fill=INK)
    f.rich(360, 206, "4배 결과가 4,800만을 넘으면 건너뛴다 (§7.4)", size=12, weight=400, fill=INK)
    f.path("M640 148 H672", stroke=INK)
    f.path("M780 192 V216")
    f.node(672, 104, 216, 88, "`RestorationResult`",
           ["`image_path: Path` · PNG", "`applied: bool` · `scale: float`", "`engine: str`"])
    f.node(672, 216, 216, 64, "`restored.png` 저장", ["`payload.restoration`을 더해", "인식 큐에 발행"])

    # recognition queue: fed by the restoration worker (RESTORE) or straight by the backend (DIRECT)
    f.zone(24, 424, 880, 400, "인식 워커 Python", "서빙 담당", title_anchor="end")
    f.path("M780 280 V344 H216", stroke=INK)
    f.label(560, 336, "`JobRequest` + `payload.restoration`", fill=INK, code_size=10)
    f.path("M248 382 H216", stroke=ACCENT, sw=2)
    f.path("M96 392 V484", stroke=INK)
    f.node(40, 328, 176, 64, "인식 큐", ["`orchi-recognition-requests`", "`JobRequest`"], kind="store")
    f.node(248, 360, 168, 44, "백엔드", ["바로 경로 · `mode: DIRECT`"], kind="optional", name_size=13)

    # recognition worker
    f.path("M152 508 H184", stroke=INK)
    f.node(40, 484, 112, 48, "입력 이미지", ["`image_path`"], kind="input")
    f.text(40, 560, "복원 경로:", size=12, fill=MUTED)
    f.rich(40, 576, "`restoration.image`", size=12, weight=400, fill=MUTED)
    f.text(40, 596, "바로 경로: 원본", size=12, fill=MUTED)
    stage_frame(f, 184, 456, "`RecognitionStage.run(image_path, work_dir) -> RecognitionResult`",
                "`no_music_detected`")
    f.path("M328 536 H360", stroke=INK)
    f.node(200, 512, 128, 48, "기호 인식")
    f.node(360, 512, 144, 48, "음계·박자 해석")
    f.path("M640 520 H672", stroke=INK)
    f.path("M780 564 V588")
    f.path("M780 652 V676")
    f.node(672, 476, 216, 88, "`RecognitionResult`",
           ["`musicxml_path: Path`", "평문 MusicXML (`score-partwise`)", "`engine: str` · `metadata: dict`"])
    f.node(672, 588, 216, 64, "정규화 · `normalizer`", ["`stableKey` 생성 · 좌표 변환", "`UNCERTAIN` 판정 → `notation.json`"])
    f.node(672, 676, 216, 64, "결과 저장", ["`score.musicxml` → `metadata.json`", "→ `notation.json` 순서로 쓴다"])

    # coordinate conversion (§5.4 image, §5.5 좌표 변환)
    f.text(40, 660, "좌표 변환 (정규화가 한다)", size=14, weight=700)
    f.rect(56.5, 676.5, 64, 90, fill=CARD, stroke=MUTED)
    f.rect(84.5, 704.5, 12, 24, fill="none", stroke=ACCENT, sw=1)
    f.rich(136, 700, "`image.processed` 9920 × 14032", size=12, weight=500, fill=INK)
    f.rich(136, 718, "`layout[].bbox`: 이 이미지의 픽셀", size=12, weight=400, fill=MUTED)
    f.path("M372 716 H432", stroke=INK)
    f.label(402, 708, "÷ `image.scale`", fill=INK, bg=None)
    f.label(402, 734, "예시 4.0", bg=None)
    f.rect(448.5, 706.5, 16, 23, fill=CARD, stroke=MUTED)
    f.rect(455.5, 713.5, 3, 6, fill="none", stroke=ACCENT, sw=1)
    f.rich(476, 700, "`image.original` 2480 × 3508", size=12, weight=500, fill=INK)
    f.rich(476, 718, "`sourcePosition.bbox`: 원본 픽셀", size=12, weight=400, fill=MUTED)
    f.rich(476, 736, "원점은 왼쪽 위", size=12, weight=400, fill=MUTED)
    f.rich(136, 760, "바로 경로는 `scale`이 `1.0`이라 `layout` 좌표가 곧 원본 좌표다", size=12, weight=400, fill=MUTED)
    f.rich(40, 790, "`metadata.json`은 인식 워커가 조립한다. 복원 경로에서는 `image`와 `restoration` 단계 항목을 "
                    "`payload.restoration`에서,", size=12, weight=400, fill=INK)
    f.rich(40, 808, "나머지를 인식 단계의 결과에서 가져온다. 바로 경로에서는 `stages[]`에 `restoration` 항목이 없다 (§5.4)",
           size=12, weight=400, fill=INK)

    # Object Storage (§6.5)
    f.path("M888 244 H936 V864", dash=DASH)
    f.path("M780 740 V864", dash=DASH)
    f.node(24, 864, 992, 80, "", kind="store", check=False)
    f.text(40, 896, "Object Storage", size=14, weight=700)
    f.rich(40, 918, "`recognition/{versionId}/{jobId}/{attempt}/`", size=12, code_size=11, fill=ACCENT)
    f.node(336, 880, 136, 48, "① `score.musicxml`", ["백엔드는 보관만"], name_size=12)
    f.node(488, 880, 144, 48, "② `metadata.json`", ["백엔드는 읽지 않는다"], name_size=12)
    f.node(648, 880, 160, 48, "③ `notation.json`", ["완료 표시 · 백엔드가 적재"], name_size=12)
    f.node(872, 880, 128, 48, "`restored.png`", ["복원 워커가 쓴다"], name_size=12)
    return f


# ---------------------------------------------------------------------------- class diagrams
ROW = 18


def class_box(f, x, y, w, name, rows=(), stereo=None, kind="backend", enum=False, note=None, note_x=None):
    """UML class: header (stereotype, name), then one row per field: name: type ··· marker.

    marker: "✓" 필수, "" 필수 아님, "–" 명세 표에 없는 필드, or a condition such as "SUCCEEDED만".
    Returns {field: row centre y} for wiring.
    """
    head = 44 if stereo else 30
    h = head + len(rows) * ROW + 10
    fill, fo, stroke, so, sw, dash, _ = Fig.STYLES[kind]
    f.rect(x, y, w, h, fill=CARD, stroke=None)
    f.rect(x, y, w, h, fill=fill, fill_opacity=fo, stroke=stroke, stroke_opacity=so, sw=sw, dash=dash)
    cx = x + w / 2
    if stereo:
        f.rich(cx, y + 17, f"«{stereo}»", size=12, weight=500, fill=MUTED if kind != "focal" else INK,
               anchor="middle", code_size=10)
        f.rich(cx, y + 35, name, size=13, weight=700, fill=INK, anchor="middle", code_size=12, code_weight=500)
    else:
        f.rich(cx, y + 20, name, size=13, weight=700, fill=INK, anchor="middle", code_size=12, code_weight=500)
    f.path(f"M{x} {y + head}.5 H{x + w}", stroke=INK, opacity=0.22, head=None)
    ys = {}
    for i, r in enumerate(rows):
        base = y + head + 6 + i * ROW + 12
        ys[r[0] if not enum else r] = base - 4
        if enum:
            f.text(x + 10, base, r, size=11, mono=True)
            continue
        field, typ, mark = r
        f.codes += [field] + ([f": {typ}"] if typ else [])
        tail = f'<tspan fill="{MUTED}">{esc(": " + typ)}</tspan>' if typ else ""
        f.add(f'<text x="{x + 10}" y="{base}" font-family="{esc(MONO)}" font-size="11" font-weight="400" '
              f'fill="{INK}">{esc(field)}{tail}</text>')
        if mark:
            if mark in ("✓", "–"):
                f.text(x + w - 12, base, mark, size=12, weight=500, fill=INK if mark == "✓" else MUTED,
                       anchor="middle")
            else:
                f.rich(x + w - 6, base, mark, size=11, weight=500, fill=MUTED, anchor="end", code_size=10)
        need = 10 + tw(f"{field}: {typ}", 11, True) + 10 + (tw(mark, 11) if mark not in ("✓", "–", "") else 16)
        if need > w + 1:
            print(f"  ! {f.id}: row '{field}' needs ~{need:.0f}px, box is {w}px")
    if note:
        for i, line in enumerate(note):
            f.rich(x if note_x is None else note_x, y + h + 18 + 16 * i, line, size=12, weight=400, fill=MUTED)
    return ys, h


def class_legend(f, y):
    f.path(f"M24 {y - 20.5} H{f.w - 24}", stroke=INK, opacity=0.22, head=None)
    items = [("✓", "필수"), ("빈칸", "필수 아님"), ("–", "필드 표에 행이 없는 필드: 정의·설명·예시에서 가져왔고 타입은 그 값의 형"),
             ("?", "타입 뒤: null일 수 있다")]
    x = 24
    for mark, text in items:
        f.text(x, y, mark, size=12, weight=700, fill=INK)
        x += tw(mark, 12) + 6
        f.text(x, y, text, size=12, fill=MUTED)
        x += tw(text, 12) + 24
    x += 4
    f.path(f"M{x} {y - 4} H{x + 34}", stroke=INK, head="filled", start=None)
    f.add(f'<path d="M{x} {y - 4} L{x + 9} {y - 8.5} L{x + 18} {y - 4} L{x + 9} {y + 0.5} z" fill="{INK}"/>')
    f.text(x + 42, y, "포함 (◆ 쪽이 바깥 객체)", size=12, fill=MUTED)
    if x + 42 + tw("포함 (◆ 쪽이 바깥 객체)", 12) > f.w - 24:
        print(f"  ! {f.id}: class legend overflows")


def has(f, d, x0, y0, x1, y1, label=None, lx=None, ly=None, anchor="start", bg=PAPER):
    """Composition: filled diamond on the owner (x0,y0), arrow to the part."""
    f.path(d, stroke=INK, start="diamond")
    if label:
        f.label(lx, ly, label, anchor=anchor, bg=bg)


def fig_message_classes():
    """§5 공통 규칙, §5.1 JobRequest·RecognitionInput, §5.2 JobEvent·RecognitionOutput·ObjectRef·JobError,
    §5.6 payload.restoration."""
    f = Fig("be2ai-09-message-types", 1040, 1156,
            "메시지 데이터 타입: JobRequest와 JobEvent",
            "복원 큐와 인식 큐의 메시지 JobRequest는 schemaVersion, jobId, jobType, versionId, attempt, requestedAt, "
            "payload를 가진다. jobType이 RECOGNITION이면 payload는 RecognitionInput이고 sources 배열, parts 배열(partIndex, scorePartId, name), mode(RESTORE 또는 "
            "DIRECT), output, 필수가 아닌 restoration을 가진다. restoration은 복원 경로에서 복원 워커만 넣고 startedAt, "
            "original, image, engine, version, applied, scale, durationMs를 가진다. 이벤트 큐 메시지 JobEvent는 eventType "
            "STARTED·SUCCEEDED·FAILED와 요청의 jobId, jobType, versionId, attempt, 그리고 workerVersion, startedAt, "
            "occurredAt을 가진다. SUCCEEDED에만 result(RecognitionOutput: notation, musicXml, metadata ObjectRef와 "
            "summary)가, FAILED에만 error(JobError: code, retryable, message)가 있다.")
    f.header("09 · 메시지 데이터 타입 — 메시지에는 Object Storage 키만 싣는다", "UML CLASS · §5.1 §5.2 §5.6")
    f.zone(24, 64, 480, 696, "복원 큐 · 인식 큐", "백엔드 → 워커 · `JobRequest`")
    f.zone(536, 64, 480, 676, "이벤트 큐 `orchi-job-events`", "워커 → 백엔드 · `JobEvent`")
    f.zone(24, 792, 992, 300, "`payload.restoration` · 복원 워커가 덧붙이는 부분", "복원 경로에서만 · 백엔드는 넣지 않는다",
           title_anchor="end")

    # request side
    jr, jr_h = class_box(f, 48, 124, 216, "JobRequest", [
        ("schemaVersion", "integer", "✓"), ("jobId", "uuid", "✓"), ("jobType", "enum", "✓"),
        ("versionId", "uuid", "✓"), ("attempt", "integer", "✓"), ("requestedAt", "datetime", "✓"),
        ("payload", "object", "✓")], kind="focal")
    jt, _ = class_box(f, 304, 124, 176, "jobType", ["RECOGNITION", "ACCOMPANIMENT", "PDF_EXPORT"],
                      stereo="enumeration", enum=True)
    f.path(f"M264 {jr['jobType']} H304", dash=DASH)
    ri, ri_h = class_box(f, 48, 368, 216, "RecognitionInput", [
        ("sources", "array", "✓"), ("parts", "array", "✓"), ("mode", "enum", "✓"), ("output", "object", "✓"),
        ("restoration", "object", "")],
        stereo="`payload` · `RECOGNITION`")
    md, _ = class_box(f, 304, 300, 176, "mode", ["RESTORE", "DIRECT"], stereo="enumeration", enum=True,
                      note=["`RESTORE`: 복원 큐에 발행", "`DIRECT`: 인식 큐에 발행"])
    f.path(f"M264 {ri['mode']} H296 V345 H304", dash=DASH)
    has(f, f"M120 {124 + jr_h} V368", 0, 0, 0, 0, ["`payload`", "`jobType`이 `RECOGNITION`일 때"],
        lx=128, ly=338, bg=None)
    src, _ = class_box(f, 48, 548, 216, "payload.sources[]", [
        ("fileId", "uuid", "✓"), ("fileOrder", "integer", "✓"), ("bucket", "string", "✓"), ("key", "string", "✓"),
        ("contentType", "string", "✓"), ("byteSize", "integer", "✓")], stereo="원본 파일 항목",
        note=["`fileOrder` 오름차순 · 계약 2에서는 길이 1", "`contentType`: `image/jpeg` 또는 `image/png`"])
    has(f, f"M120 {368 + ri_h} V548", 0, 0, 0, 0, ["`sources`"], lx=128, ly=532, bg=None)
    out, _ = class_box(f, 304, 548, 176, "payload.output", [("bucket", "string", "✓"), ("prefix", "string", "✓")],
                       stereo="결과를 쓸 위치", note=["`prefix`는 `/`로 끝나고", "시도마다 다르다"])
    has(f, f"M264 {ri['output']} H392 V548", 0, 0, 0, 0, ["`output`"], lx=400, ly=532, bg=None)

    # payload.restoration (§5.6): added by the restoration worker on the restoration path only
    has(f, f"M264 {ri['restoration']} H284 V820 H164 V844", 0, 0, 0, 0,
        ["`restoration`", "복원 워커만 넣는다"], lx=292, ly=704, bg=None)
    rs, rs_h = class_box(f, 48, 844, 232, "payload.restoration", [
        ("startedAt", "datetime", "✓"), ("original", "object", "✓"), ("image", "object", "✓"),
        ("engine", "string", "✓"), ("version", "string", "✓"), ("applied", "boolean", "✓"), ("scale", "number", "✓"),
        ("durationMs", "integer", "✓")], stereo="복원 경로")
    f.rich(48, 844 + rs_h + 18, "`startedAt`: 인식 워커가 이벤트의 `startedAt`에 그대로 넣는다", size=12, weight=400,
           fill=MUTED)
    f.rich(48, 844 + rs_h + 34, "`scale`: `image / original` · 건너뛰면 `1.0`", size=12, weight=400, fill=MUTED)
    og, _ = class_box(f, 320, 868, 176, "restoration.original", [("width", "integer", "✓"), ("height", "integer", "✓")],
                      stereo="원본 이미지의 픽셀 크기")
    has(f, f"M280 {rs['original']} H320", 0, 0, 0, 0)
    im, im_h = class_box(f, 536, 868, 216, "restoration.image", [
        ("bucket", "string", "–"), ("key", "string", "–"), ("byteSize", "integer", "–"), ("sha256", "string(hex)", "–"),
        ("width", "number", "–"), ("height", "number", "–")], stereo="`ObjectRef` + `width`, `height`",
        note=["인식에 쓸 이미지 (`restored.png`)", "있으면 인식 워커가 원본 대신 읽는다"])
    has(f, f"M280 {rs['image']} H304 V{rs['image'] + 40} H536", 0, 0, 0, 0)
    for i, line in enumerate(("복원 경로에서 복원 워커는 받은", "`JobRequest`에 `payload.restoration`을", "더해 인식 큐에 넣는다.",
                              "나머지 필드는 그대로다. 그래서", "인식 큐의 메시지는 어느 경로에서나", "`JobRequest`다 (§5.6).")):
        f.rich(784, 884 + 18 * i, line, size=12, weight=400, fill=MUTED)

    # event side
    je, je_h = class_box(f, 560, 124, 232, "JobEvent", [
        ("schemaVersion", "integer", "✓"), ("eventId", "uuid", "✓"), ("eventType", "enum", "✓"),
        ("jobId", "uuid", "✓"), ("jobType", "enum", "✓"), ("versionId", "uuid", "✓"), ("attempt", "integer", "✓"),
        ("workerVersion", "string", "✓"), ("startedAt", "datetime", "✓"), ("occurredAt", "datetime", "✓"),
        ("result", "object", "`SUCCEEDED`만"), ("error", "object", "`FAILED`만")], kind="focal")
    et, _ = class_box(f, 832, 124, 160, "eventType", ["STARTED", "SUCCEEDED", "FAILED"], stereo="enumeration", enum=True)
    f.path(f"M792 {je['eventType']} H832", dash=DASH)
    err, _ = class_box(f, 832, 280, 160, "JobError", [("code", "string", "✓"), ("retryable", "boolean", "✓"),
                                                       ("message", "string", "")],
                       note=["`code`: 오류 코드 표의 값"])
    has(f, f"M792 {je['error']} H812 V{err['retryable']} H832", 0, 0, 0, 0)
    # copied request fields
    f.path(f"M560 {je['versionId']} H264", stroke=INK, dash=DASH, head="open")
    f.label(390, je['versionId'] - 8, ["`jobId` · `jobType` · `versionId` · `attempt`"], fill=INK, bg=None)
    f.label(390, je['versionId'] + 18, ["요청의 값을 그대로 돌려준다"], bg=None)
    ro, ro_h = class_box(f, 560, 472, 232, "RecognitionOutput", [
        ("notation", "ObjectRef", "✓"), ("musicXml", "ObjectRef", "✓"), ("metadata", "ObjectRef", "✓"),
        ("summary", "object", "✓")], stereo="`result` · `RECOGNITION`")
    has(f, f"M640 {124 + je_h} V472", 0, 0, 0, 0, ["`result`"], lx=648, ly=456, bg=None)
    ref, _ = class_box(f, 824, 472, 176, "ObjectRef", [
        ("bucket", "string", "–"), ("key", "string", "–"), ("byteSize", "integer", "–"),
        ("sha256", "string(hex)", "–")], kind="backend")
    has(f, f"M792 {ro['musicXml']} H824", 0, 0, 0, 0, ["×3"], lx=808, ly=ro['musicXml'] - 8, anchor="middle",
        bg=None)
    sm, _ = class_box(f, 560, 628, 248, "result.summary", [
        ("partCount", "number", "–"), ("measureCount", "number", "–"), ("elementCount", "number", "–"),
        ("uncertainElementCount", "number", "–")])
    has(f, f"M640 {472 + ro_h} V628", 0, 0, 0, 0, ["`summary` · 개수 4개"], lx=648, ly=612, bg=None)
    f.rich(824, 660, "백엔드가 `notation.json`을", size=12, weight=400, fill=MUTED)
    f.rich(824, 676, "읽은 뒤 개수가 같은지 확인", size=12, weight=400, fill=MUTED)
    class_legend(f, 1132)
    return f


def fig_result_classes():
    """§5.4 metadata.json, §5.5 notation.json (최상위, 마디, 요소, 좌표 변환)."""
    f = Fig("be2ai-10-result-files", 1040, 1032,
            "결과 파일 데이터 타입: metadata.json과 notation.json",
            "metadata.json은 schemaVersion, 계약 1과 같은 musicXmlVersion·title·partCount·scoreAudioOffsetMs, "
            "image(original, processed, scale), stages 배열(name, engine, version, applied, durationMs), 선택 필드 layout "
            "배열을 가진다. "
            "layout 항목은 xmlId, processed 이미지 픽셀 bbox, confidence를 가진다. notation.json은 jobId, versionId, "
            "pages 배열, parts 배열을 가진다. 파트는 partIndex, 요청에서 받은 scorePartId, name, measures를, 마디는 stableKey, displayNumber, "
            "playOrder, sourcePosition, elements를, 요소는 stableKey, elementType, beatOffset, duration, valuePayload, "
            "sourcePosition, recognitionStatus, confidence를 가진다. sourcePosition은 fileOrder와 원본 이미지 픽셀 "
            "bbox를 가지며 bbox는 null일 수 있다.")
    f.header("10 · 결과 파일 데이터 타입 — metadata.json과 notation.json", "UML CLASS · §5.4 §5.5")
    f.zone(24, 64, 456, 600, "`metadata.json`", "인식 워커가 조립해 저장한다 · 백엔드는 읽지 않는다")
    f.zone(520, 64, 496, 896, "`notation.json`", "인식 워커의 정규화가 만든다 · 백엔드가 적재")

    # metadata.json
    md, md_h = class_box(f, 40, 120, 224, "metadata.json", [
        ("schemaVersion", "integer", "–"), ("musicXmlVersion", "(계약 1)", "✓"),
        ("title", "(계약 1)", "✓"), ("partCount", "(계약 1)", "✓"), ("scoreAudioOffsetMs", "(계약 1)", "✓"),
        ("image", "object", "✓"), ("stages", "array", "✓"), ("layout", "array", "")], kind="focal")
    st, _ = class_box(f, 288, 120, 176, "stages[]", [
        ("name", "string", "–"), ("engine", "string", "–"), ("version", "string", "–"), ("applied", "boolean", "–"),
        ("durationMs", "number", "–")], kind="backend")
    has(f, f"M264 {md['stages']} H276 V176 H288", 0, 0, 0, 0)
    ly, ly_h = class_box(f, 288, 268, 176, "layout[]", [
        ("xmlId", "string", "–"), ("bbox", "object", "–"), ("confidence", "number", "–")],
        stereo="요소별 위치와 신뢰도")
    has(f, f"M264 {md['layout']} H288", 0, 0, 0, 0)
    lb, lb_h = class_box(f, 288, 432, 176, "layout[].bbox", [
        ("x", "number", "–"), ("y", "number", "–"), ("width", "number", "–"), ("height", "number", "–")],
        stereo="`processed` 이미지 픽셀",
        note=["`xmlId`: MusicXML 요소의 `id` 속성", "정규화가 `image.scale`로 나눠", "원본 좌표로 바꾼다"])
    has(f, f"M376 {268 + ly_h} V432", 0, 0, 0, 0)
    im, im_h = class_box(f, 40, 372, 224, "metadata.image", [
        ("original", "object", "✓"), ("processed", "object", "✓"), ("scale", "number", "✓")],
        note=["`scale` = `processed` / `original`", "복원을 건너뛰면 1.0"], note_x=72)
    has(f, f"M100 {120 + md_h} V372", 0, 0, 0, 0)
    sz, _ = class_box(f, 40, 536, 224, "original · processed", [("width", "number", "–"), ("height", "number", "–")],
                      stereo="픽셀 크기")
    has(f, f"M56 {372 + im_h} V536", 0, 0, 0, 0)

    # notation.json
    nt, nt_h = class_box(f, 544, 120, 216, "notation.json", [
        ("schemaVersion", "integer", "–"), ("jobId", "uuid", "✓"), ("versionId", "uuid", "✓"),
        ("pages", "array", "✓"), ("parts", "array", "✓")], kind="focal")
    pg, pg_h = class_box(f, 544, 296, 216, "pages[]", [
        ("fileId", "string", "–"), ("fileOrder", "number", "–"), ("width", "number", "–"),
        ("height", "number", "–")], note=["원본 파일별 픽셀 크기 · 모든 좌표의 기준"])
    has(f, f"M600 {120 + nt_h} V296", 0, 0, 0, 0)
    pt, pt_h = class_box(f, 784, 192, 216, "parts[]", [
        ("partIndex", "integer", "✓"), ("scorePartId", "uuid", "✓"), ("name", "string?", ""),
        ("measures", "array", "✓")])
    has(f, f"M760 {nt['parts']} H784", 0, 0, 0, 0)
    f.rich(1000, 192 + pt_h + 18, "MusicXML `part-list` 순서 · 1개 이상", size=12, weight=400, fill=MUTED,
           anchor="end")
    ms, ms_h = class_box(f, 784, 344, 216, "measures[]", [
        ("stableKey", "string", "✓"), ("displayNumber", "string", "✓"), ("playOrder", "integer", "✓"),
        ("sourcePosition", "object", "✓"), ("elements", "array", "✓")], stereo="`Measure`로 적재")
    has(f, f"M800 {192 + pt_h} V344", 0, 0, 0, 0)
    el, el_h = class_box(f, 784, 536, 216, "elements[]", [
        ("stableKey", "string", "✓"), ("elementType", "enum", "✓"), ("beatOffset", "number", "✓"),
        ("duration", "number", "✓"), ("valuePayload", "object", "✓"), ("sourcePosition", "object", "✓"),
        ("recognitionStatus", "enum", "✓"), ("confidence", "number?", "")], stereo="`MusicElement`로 적재")
    has(f, f"M892 {344 + ms_h} V536", 0, 0, 0, 0)
    sp, sp_h = class_box(f, 544, 488, 216, "sourcePosition", [("fileOrder", "number", "–"), ("bbox", "object?", "–")])
    has(f, f"M784 {ms['sourcePosition']} H720 V488", 0, 0, 0, 0)
    has(f, f"M784 {el['sourcePosition']} H736 V{488 + sp_h}", 0, 0, 0, 0)
    sb, sb_h = class_box(f, 544, 612, 160, "sourcePosition.bbox", [
        ("x", "number", "–"), ("y", "number", "–"), ("width", "number", "–"), ("height", "number", "–")],
        stereo="원본 이미지 픽셀",
        note=["원점은 왼쪽 위", "위치를 모르면 `bbox: null`"])
    has(f, f"M600 {488 + sp_h} V612", 0, 0, 0, 0)
    et, _ = class_box(f, 544, 808, 192, "elementType", ["NOTE", "REST", "REHEARSAL_LETTER", "CUE", "SYMBOL"],
                      stereo="enumeration", enum=True)
    f.path(f"M808 {536 + el_h} V784 H640 V808", dash=DASH)
    rs, _ = class_box(f, 840, 776, 160, "recognitionStatus", ["RECOGNIZED", "UNCERTAIN"], stereo="enumeration",
                      enum=True, note=["워커는 이 두 값만 쓴다.", "나머지 두 값은 백엔드만 쓴다"])
    f.path(f"M920 {536 + el_h} V776", dash=DASH)

    # layout[].bbox → sourcePosition.bbox
    f.path(f"M464 {lb['x']} H496 V{sb['y']} H544", stroke=INK, dash=DASH, head="open")

    # valuePayload pointer
    f.rect(40, 704, 424, 72, fill=PAPER, stroke=INK, stroke_opacity=0.55, dash="4,3")
    f.rich(56, 728, "`valuePayload`: `elementType`별 값", size=12, weight=700, fill=INK, code_size=11)
    f.rich(56, 748, "필드 목록은 §5.5 `valuePayload` 표 (계약 2 초안).", size=12, weight=400, fill=MUTED)
    f.rich(56, 766, "API 명세의 요소 종류가 확정되면(DEC-18) 고친다.", size=12, weight=400, fill=MUTED)
    class_legend(f, 1008)
    return f
