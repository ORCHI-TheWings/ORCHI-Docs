// Full ERD spec (every entity with every field, every relation) for gen-erd.js.
// Usage: bun erd-full-spec.js [outDir]   then   bun erd-check.js ../diagrams/erd/erd-full-fields.svg
// Layout follows erd-00-overview: A top-left, B top-right, B′ under B, C along the bottom.
// Edge points run parent (1 side) → child (FK side); geometry sits on the 4px grid.
import { emit } from './gen-erd.js';

import { REV, STATUS_TAIL, RULE, DEC_NONE } from './erd-specs.js';
const KIND = `erd.mmd ${REV.label}`;
// 개정 13: PracticeSession grew to 12 fields (bottom 1448), so the canvas, zone C and the score_part_id run below it each moved down 16px.
// 개정 14: User grew to 4 fields (bottom 544), so the six lines leaving its bottom start 16px lower; canvas and zones are unchanged.
// 개정 15: only two field comments and the rule text changed, so the geometry is the same as 개정 14.
// 개정 16: User grew to 5 fields (bottom 560), so the six lines leaving its bottom start 16px lower again; canvas and zones are unchanged.
// 개정 17: only rule 25·26 text changed, so the geometry is the same as 개정 16.
// 개정 18: User has 6 fields (bottom 576), so the six lines leaving its bottom start 16px lower; RefreshToken sits above User in A's free top-left corner.
//   Annotation has 9 fields (bottom 1112) and PracticeReport 5; the other boxes and the canvas are unchanged.
const W = 2432, H = 1608;

// Detail sheet that owns each entity (and so each relation, by its child entity).
const SHEET_NAME = { 'erd-01-identity-org': '01 계정·조직', 'erd-02-score-version': '02 악보·파트·버전', 'erd-03-measure-element': '03 마디·요소·필기·반주', 'erd-04-practice-feedback': '04 연습·분석·결과', 'erd-05-jobs': '05 작업' };
const HOME = {};
for (const [sheet, ids] of Object.entries({
  'erd-01-identity-org': ['User', 'RefreshToken', 'PartGroup', 'Membership', 'Announcement'],
  'erd-02-score-version': ['Instrument', 'Score', 'ScorePart', 'ScoreVersion', 'ScoreFile'],
  'erd-05-jobs': ['ProcessingJob'],
  'erd-03-measure-element': ['Measure', 'MusicElement', 'Annotation', 'AccompanimentPart'],
  'erd-04-practice-feedback': ['PracticeSession', 'PracticeRun', 'ComprehensiveFeedback', 'PracticeReport'],
})) for (const id of ids) HOME[id] = sheet;
const sheetLink = (slug) => `<a href="${slug}.html">${SHEET_NAME[slug]}</a>`;

const full = {
  slug: 'erd-full-fields', W, H, rev: REV, statusTail: STATUS_TAIL, cardLabels: false, navLabel: '전체 필드',
  eyebrow: 'ORCHI / ERD 전체',
  title: 'ERD 전체 · entity 19개·필드 127개·관계 34개',
  heading: '전체 / ERD 필드 전체 — 패키지 5개, entity 19개, 필드 127개, 관계 34개',
  kindTag: `ER · FULL · FIT ${W} × ${H} · ${KIND}`,
  desc: '계정·조직, 악보·파트·버전, 마디·요소·필기·반주, 연습·분석·결과, 작업 다섯 패키지의 entity 19개와 필드 127개, 관계 34개를 표시한다.',
  lead: '00 개요와 같은 패키지 배치에 entity마다 필드 전부(타입, PK·FK·UK 태그, 선택 FK의 <code>?</code>)를 적었다. <code>ScoreVersion</code>은 구조(마디·요소·필기·반주)와 연습 세션이 함께 기대는 기준이고, <code>PracticeSession</code>은 그 기준을 시작 시점에 고정해 결과를 해석하는 단위다. 악보(<code>Score</code>)는 <code>PartGroup</code>에 속하고 버전의 대상은 그 악보의 그룹이며, 버전은 그 그룹과 모든 상위 그룹의 LEADER가 올리고 배포한다. 인식 같은 비동기 처리는 <code>ProcessingJob</code>이 버전마다 기록한다.',
  context: [
    ['패키지', 'A 계정·조직 (5) · B 악보·파트·버전 (5) · B′ 마디·요소·필기·반주 (4) · C 연습·분석·결과 (4) · D 작업 (1)'],
    ['다른 시트', `<a href="erd-00-overview.html">00 개요</a> (이름만) · 상세 ${Object.keys(SHEET_NAME).map(sheetLink).join(' · ')}`],
    ['요구사항 범위', '§3.2 구분해야 하는 개념 · §6 권한 모델 초안 · §7.1 데이터 개념 초안 · §7.2 일관성 규칙 · §8.1 상태 전이'],
  ],
  figcaption: `ER · full fit ${W} × ${H} · entity 19개 / 필드 127개 / 관계 34개 전부. 선 끝 기호가 다중도(crow’s foot)이고, 선 가운데 라벨은 자식 쪽 FK 필드명이다. 다중도를 글자로 적은 표기는 아래 관계 표에 있다. 선이 반원으로 넘어가는 1곳이 그림의 유일한 교차다. <code>PartGroup</code> 왼쪽 위 루프가 <code>parent_group_id</code>, 왼쪽 아래 루프가 <code>root_group_id</code> 자기참조이고, 마지막 필드 <code>group_status</code>는 개정 12에서 더한 삭제 상태다. <code>PracticeSession</code>의 <code>judgment_snapshot</code> 바로 아래 필드 <code>accompaniment_snapshot</code>은 개정 13에서 더한 반주 설정 스냅샷이다. <code>User</code>의 두 번째·세 번째 필드 <code>email</code>(UK)·<code>password_hash</code>는 개정 18에서 <code>handle</code> 대신 더한 로그인 ID·검색 키와 비밀번호 해시이고, 마지막 필드 <code>timezone</code>은 개정 16에서 더한 시간대(일일 연습시간의 날짜 경계)다. <code>User</code> 바로 위의 <code>RefreshToken</code>은 개정 18에서 더한 entity이고, <code>Membership.user_id</code>는 그 자리를 비켜 <code>User</code> 오른쪽 변에서 나간다. <code>Annotation</code>의 마지막 두 필드 <code>visibility</code>·<code>detached</code>도 개정 18에서 더했다. <code>PartGroup</code> 윗변 오른쪽 끝에서 위로 올라 <code>ProcessingJob</code> 위를 넘어가는 선이 <code>Score.group_id</code>다. <code>User</code> 아랫변에서 나와 <code>Announcement</code> 아래를 나란히 지나는 세 선은 안쪽부터 <code>requested_by</code>, <code>created_by</code>, <code>published_by</code>다. 셋은 A와 B 사이 틈으로 올라가 <code>requested_by</code>는 <code>ProcessingJob</code> 왼쪽 변으로, 작성자 <code>created_by</code>와 배포자 <code>published_by</code>는 나란히 <code>ScoreVersion</code> 왼쪽 변으로 들어간다. 굵은 테두리·회색 면 상자 2개가 핵심 entity다. 좁은 화면에서는 좌우로 스크롤한다.`,
  relSheet: (r) => sheetLink(HOME[r.child]),
  zones: [
    { x: 40, y: 64, w: 944, h: 760, title: 'A · 계정·조직' },
    { x: 1048, y: 64, w: 1344, h: 608, title: 'B · 악보·파트·버전', anchor: 'end', outline: 'M 1392 64 H 2392 V 672 H 1048 V 416 H 1392 Z' },
    { x: 1080, y: 112, w: 296, h: 288, title: 'D · 작업', tx: 1096, ty: 136 },
    { x: 1080, y: 688, w: 976, h: 456, title: 'B′ · 마디·요소·필기·반주', ty: 1128 },
    { x: 360, y: 1176, w: 1528, h: 352, title: 'C · 연습·분석·결과', anchor: 'end', ty: 1512 },
  ],
  boxes: [
    // A
    { id: 'RefreshToken', x: 72, y: 104, w: 240 },
    { id: 'User', x: 72, y: 432, w: 240 },
    { id: 'Membership', x: 536, y: 208, w: 240 },
    { id: 'PartGroup', x: 712, y: 416, w: 240 },
    { id: 'Announcement', x: 536, y: 592, w: 240 },
    // B: ProcessingJob over ScoreVersion, Score row on top, ScoreFile beside ScoreVersion
    { id: 'ProcessingJob', x: 1112, y: 144, w: 240 },
    { id: 'Score', x: 1448, y: 144, w: 240 },
    { id: 'ScorePart', x: 1784, y: 144, w: 240 },
    { id: 'Instrument', x: 2120, y: 144, w: 240 },
    { id: 'ScoreVersion', x: 1112, y: 432, w: 240, focal: true },
    { id: 'ScoreFile', x: 1448, y: 488, w: 240 },
    // B′
    { id: 'AccompanimentPart', x: 1448, y: 712, w: 240 },
    { id: 'Annotation', x: 1112, y: 920, w: 240 },
    { id: 'Measure', x: 1448, y: 920, w: 240 },
    { id: 'MusicElement', x: 1784, y: 920, w: 240 },
    // C
    { id: 'PracticeReport', x: 392, y: 1208, w: 240 },
    { id: 'PracticeSession', x: 728, y: 1208, w: 240, focal: true },
    { id: 'PracticeRun', x: 1112, y: 1208, w: 240 },
    { id: 'ComprehensiveFeedback', x: 1616, y: 1208, w: 240 },
  ],
  edges: [
    // A internal: PartGroup's two self-reference loops turn on its left side; Membership's two PartGroup lines are nested elbows
    { rel: 'PartGroup.parent_group_id', pts: [[712, 440], [672, 440], [672, 376], [744, 376], [744, 416]], lab: { seg: 1, side: 'l' } },
    // PartGroup grew to 5 fields in 개정 12 (bottom 544): the root loop drops 32px and stays 16px above Announcement
    { rel: 'PartGroup.root_group_id', pts: [[744, 544], [744, 576], [672, 576], [672, 520], [712, 520]], lab: { seg: 2, side: 'l' } },
    // 개정 18: Membership.user_id leaves User's right side so RefreshToken can take the corner above User
    { rel: 'Membership.user_id', pts: [[312, 456], [440, 456], [440, 240], [536, 240]], lab: { seg: 1 } },
    { rel: 'RefreshToken.user_id', pts: [[192, 432], [192, 248]] },
    { rel: 'Membership.group_id', pts: [[888, 416], [888, 272], [776, 272]], lab: { seg: 1 } },
    { rel: 'Membership.root_group_id', pts: [[856, 416], [856, 304], [776, 304]], lab: { seg: 0, side: 'l', y: 384 } },
    { rel: 'Announcement.group_id', pts: [[856, 544], [856, 656], [776, 656]], lab: { side: 'l' } },
    { rel: 'Announcement.author_id', pts: [[280, 576], [280, 656], [536, 656]], lab: { seg: 1 } },
    // A → B: PartGroup climbs over ProcessingJob to Score; requested_by, created_by and published_by leave User's bottom,
    // pass under Announcement as a nested 28px-spaced bundle (labels above each line), then rise in the A–B gap 16px apart:
    // requested_by (inner) into ProcessingJob, created_by and its parallel published_by into ScoreVersion's left side
    { rel: 'Score.group_id', pts: [[920, 416], [920, 104], [1480, 104], [1480, 144]], lab: { seg: 1 } },
    { rel: 'ProcessingJob.requested_by', pts: [[232, 576], [232, 744], [1000, 744], [1000, 264], [1112, 264]], lab: { seg: 1, x: 440 } },
    { rel: 'ScoreVersion.created_by', pts: [[184, 576], [184, 772], [1016, 772], [1016, 472], [1112, 472]], lab: { seg: 1, x: 440 } },
    { rel: 'ScoreVersion.published_by', pts: [[160, 576], [160, 800], [1032, 800], [1032, 496], [1112, 496]], lab: { seg: 1, x: 440 } },
    // B internal
    { rel: 'ProcessingJob.version_id', pts: [[1232, 432], [1232, 384]] },
    { rel: 'ScorePart.score_id', pts: [[1688, 200], [1784, 200]] },
    { rel: 'ScorePart.instrument_id', pts: [[2120, 184], [2024, 184]] },
    { rel: 'ScoreVersion.score_id', pts: [[1528, 272], [1528, 448], [1352, 448]], lab: { seg: 0 } },
    { rel: 'ScoreVersion.base_version_id', pts: [[1352, 576], [1400, 576], [1400, 640], [1320, 640], [1320, 608]], lab: { seg: 2, side: 'b' } },
    { rel: 'ScoreFile.version_id', pts: [[1352, 536], [1448, 536]] },
    // B → B′: Measure lines wrap around AccompanimentPart
    { rel: 'AccompanimentPart.version_id', pts: [[1288, 608], [1288, 776], [1448, 776]], lab: { seg: 1 } },
    { rel: 'AccompanimentPart.score_part_id', pts: [[1816, 256], [1816, 776], [1688, 776]], lab: { seg: 1 } },
    { rel: 'Measure.version_id', pts: [[1240, 608], [1240, 880], [1480, 880], [1480, 920]], lab: { seg: 1 } },
    { rel: 'Measure.score_part_id', pts: [[1864, 256], [1864, 880], [1656, 880], [1656, 920]], lab: { seg: 1 } },
    { rel: 'Annotation.version_id', pts: [[1192, 608], [1192, 920]], lab: { side: 'l' } },
    // B′ internal, A → B′
    { rel: 'MusicElement.measure_id', pts: [[1688, 952], [1784, 952]] },
    { rel: 'Annotation.measure_id', pts: [[1448, 1000], [1352, 1000]] },
    { rel: 'Annotation.author_id', pts: [[136, 576], [136, 1000], [1112, 1000]], lab: { seg: 1, x: 600 } },
    // → C
    { rel: 'PracticeSession.version_id', pts: [[1112, 552], [1064, 552], [1064, 1240], [968, 1240]], lab: { seg: 2 } },
    { rel: 'PracticeSession.user_id', pts: [[104, 576], [104, 1400], [728, 1400]], lab: { seg: 1, x: 248 } },
    { rel: 'PracticeSession.score_part_id', pts: [[2024, 232], [2072, 232], [2072, 1480], [920, 1480], [920, 1448]], lab: { seg: 2, x: 1500 } },
    { rel: 'PracticeRun.session_id', pts: [[968, 1296], [1112, 1296]] },
    { rel: 'ComprehensiveFeedback.run_id', pts: [[1352, 1240], [1616, 1240]] },
    { rel: 'ComprehensiveFeedback.measure_id', pts: [[1656, 1080], [1656, 1208]], lab: { y: 1160 } },
    { rel: 'ComprehensiveFeedback.element_id', pts: [[1816, 1112], [1816, 1208]] },
    { rel: 'PracticeReport.session_id', pts: [[728, 1240], [632, 1240]] },
  ],
  notes: [
    'A는 왼쪽 위, B는 오른쪽 위, B′는 B 아래, C는 맨 아래다. 작업 모듈 D는 ScoreVersion 위의 독립 영역이다. B 영역은 D를 포함하지 않는 ㄴ자 경계로 구분했다. 모든 필드를 표시하면서 00 개요의 패키지 배치와 관계 순서를 따랐다.',
    '교차는 1곳이고, 00 개요가 설명한 K<sub>3,3</sub> 구조 {<code>ScoreVersion</code>, <code>ScorePart</code>, <code>User</code>} × {<code>Score</code>, <code>Measure</code>, <code>PracticeSession</code>}(User–Score는 <code>Membership</code>·<code>PartGroup</code> 경유, User–Measure는 <code>Annotation</code> 경유)에서 나온다. B′ 왼쪽에서 <code>Annotation.author_id</code>가 <code>PracticeSession.version_id</code>를 넘는다. 이 구조 때문에 평면에서는 교차를 1개보다 줄일 수 없다. <code>ProcessingJob.requested_by</code>와 개정 8에서 더한 <code>ScoreVersion.published_by</code>는 <code>created_by</code>와 나란한 경로만 더해 교차를 늘리지 않는다.',
    '<code>User</code>의 관계 8개 중 5개(<code>ScoreVersion.published_by</code>, <code>ScoreVersion.created_by</code>, <code>ProcessingJob.requested_by</code>, <code>Annotation.author_id</code>, <code>PracticeSession.user_id</code>)가 패키지 A 밖으로 나가며, 모두 <code>User</code> 아랫변에서 출발한다. <code>requested_by</code>·<code>created_by</code>·<code>published_by</code>는 <code>Announcement</code> 아래를 28px 간격으로 나란히 지나 A와 B 사이 틈으로 올라가고, FK 라벨은 세 선 모두 각자 선 위에 둔다. A·B 위쪽은 <code>PartGroup</code>에서 <code>Score</code>로 가는 <code>Score.group_id</code> 한 선만 지나며, 패키지 B의 제목은 이 선을 비켜 영역 오른쪽 위에 두었다.',
    '<code>Membership</code>과 <code>Announcement</code>는 모두 <code>User</code>와 <code>PartGroup</code>을 함께 참조하는 연결 entity여서 두 상자 위·아래에 놓았다. <code>PartGroup</code> → <code>Membership</code>의 두 관계(<code>group_id</code>·<code>root_group_id</code>)는 겹친 꺾은선이다. <code>PartGroup</code>의 자기참조 2개는 왼쪽 변에서 위·아래로 도는 루프다.',
    ...Object.values(RULE),
    '<code>PartGroup</code>은 트리다. 상위 그룹이 없는 최상위 그룹이 악단이다. 활성 행의 <code>UK(user_id, root_group_id)</code>, 사이클·재부모화 금지, <code>root_group_id</code> 비정규화 규칙과 그 근거는 01 시트에 있다.',
    '<code>ScoreVersion</code>의 자기참조(<code>base_version_id</code>)는 상자 오른쪽에서 나와 아래로 돌아 아랫변 오른쪽 끝으로 들어온다.',
    '패키지 경계는 erd.mmd 개정 18 머리 주석을 따른다. entity·필드·관계는 추가·삭제·개명하지 않았다. 개정 13에서 <code>PracticeSession</code>에 필드가 하나 늘어 상자가 16px 길어졌으므로, 그 아랫변으로 들어오는 <code>PracticeSession.score_part_id</code>와 패키지 C 영역, 캔버스 높이를 함께 16px 내렸다. 개정 14에서는 <code>User</code>에 <code>handle</code>이 늘어 상자가 16px 길어졌으므로, 그 아랫변에서 나가는 선 여섯 개(<code>Announcement.author_id</code> · <code>ProcessingJob.requested_by</code> · <code>ScoreVersion.created_by</code> · <code>published_by</code> · <code>Annotation.author_id</code> · <code>PracticeSession.user_id</code>)의 출발점만 16px 내렸다. 캔버스와 패키지 영역, 교차 위치는 그대로다. 개정 15는 필드 주석 두 개(<code>ProcessingJob.status</code>·<code>requested_by</code>)와 규칙 문구만 바꿨으므로 그림은 개정 14와 같다. 개정 16에서는 <code>User</code>에 <code>timezone</code>이 늘어 상자가 다시 16px 길어졌으므로, 같은 선 여섯 개의 출발점을 다시 16px 내렸다. 캔버스와 패키지 영역, 교차 위치는 이번에도 그대로다. 개정 17은 규칙 25·26의 문구만 바꿨으므로 그림은 개정 16과 같다. 개정 18에서는 <code>User</code>가 여섯 줄(<code>handle</code> 삭제, <code>email</code>·<code>password_hash</code> 추가)이 되어 같은 선 여섯 개의 출발점을 다시 16px 내렸고, 새 entity <code>RefreshToken</code>을 <code>User</code> 위 빈 자리에 두면서 <code>Membership.user_id</code>를 <code>User</code> 오른쪽 변으로 옮겼다. <code>Annotation</code>은 두 줄 길어지고 <code>PracticeReport</code>는 두 줄 짧아졌지만 나가는 선의 위치는 그대로다.',
  ],
  trace: [
    ['§3.2', '악단 → 최상위 <code>PartGroup</code> · 파트 그룹 → 하위 <code>PartGroup</code> · 연주 파트 → <code>ScorePart</code> · 악보 원본 → <code>ScoreFile</code> · 구조화된 악보 → <code>Measure</code>·<code>MusicElement</code> · 시각적 필기 → <code>Annotation</code> · 연습 세션 → <code>PracticeSession</code> · 판정 보류 → <code>ComprehensiveFeedback.judgment_status</code>', '명시 · 제안'],
    ['§6, AUTH-005', '관리자 = <code>Membership.role</code> LEADER. 편집 범위 Z: 악보 편집은 소속 그룹과 그 하위 그룹(<code>subtree()</code>)까지다. 조직 관리 연산(<code>createSubGroup</code> · <code>addMember</code> · <code>assignLeader</code> · <code>moveMember</code>)도 같은 <code>canManage(target)</code> 술어로 판정하고, 최상위 LEADER 교체는 지휘자 본인만 한다. LEADER 소속의 <code>leave</code>·<code>withdraw</code>·<code>moveMember</code>는 <code>assignLeader</code>로 후임을 지정한 뒤에만 하고, <code>assignLeader</code>는 현 LEADER가 그 그룹 하위 트리의 악보에 쓴 열린 초안이 남아 있으면 거부한다. 구성원이 LEADER 한 명뿐인 그룹은 탈퇴 대신 <code>deleteGroup</code>으로 그 그룹의 <code>Membership</code>·<code>Announcement</code>와 소유 악보·그 아래 행을 함께 폐기한다(호출자는 그 그룹에 <code>canManage</code>가 참인 LEADER, 하위 그룹이 있거나 구성원이 둘 이상이거나 호출자가 아닌 사용자의 열린 초안이 소유 악보에 남아 있으면 거부). 삭제된 그룹은 <code>group_status</code>가 폐기됨이 되어 <code>subtree()</code>·공지·열람·<code>canManage</code> 대상에서 빠진다. 가입은 앱 가입 뒤 관리자의 <code>addMember</code> 직접 초대이고, 초대할 사용자는 <code>User.email</code>(UK) 완전 일치로 찾는다. 관리자의 구성원 제외는 <code>removeMember</code>(규칙 30)', '제안 · 가입 경로(개정 13)·검색 키(개정 14, 개정 18에서 email로)는 팀 결정'],
    ['SHARE-001, 006, EDIT-008', '파트보는 소유 그룹과 모든 상위 그룹의 LEADER가 편집·배포. 악보당 열린 초안 1개(<code>UK(score_id) WHERE version_status=초안</code>)로 편집 권한자 사이의 초안 충돌을 막고, 초안은 작성자만 수정, 폐기는 작성자 또는 상위 그룹 LEADER. 폐기된 초안과 그에 붙은 행은 보관하되 구성원 화면에서 숨기고(초안은 세션이 없어 연습 이력에 나타나지 않음) 폐기 시각 기준 14일 뒤 S3 산출물과 함께 하드 삭제. 배포 때 <code>base_version_id</code> 기준 버전 검사는 동일 사용자의 오래된 요청 방어. 작성자 <code>ScoreVersion.created_by?</code>·배포자 <code>published_by?</code>. 총보 편집은 지휘자만, 열람은 전 단원', '명시 · 제안'],
    ['ORG-003, 007, AUTH-003', '탈퇴한 <code>Membership</code>은 <code>membership_status</code> 탈퇴됨으로 14일 보관 뒤 하드 삭제, 재가입은 <code>addMember</code> 새 행, 활성 행만 <code>UK(user_id, root_group_id)</code>. 회원 탈퇴해도 <code>User</code> 행은 영구 보관(FK 유지, 표시 이름만 ‘탈퇴한 사용자’), 개인 결과는 14일 뒤 하드 삭제. 삭제 그룹 자료는 두 층으로 하드 삭제: 내용 행(<code>ScoreFile</code> · <code>Annotation</code> · <code>AccompanimentPart</code> · 탈퇴 <code>Membership</code> · <code>Announcement</code>)과 S3 산출물(<code>ProcessingJob.result_ref</code> 포함, 지우면 null)은 14일 뒤, <code>ProcessingJob</code> 행은 내용 행이 아니라 대상 버전과 함께 보관·삭제, 구조 행(<code>PartGroup</code> · <code>Score</code> · <code>ScorePart</code> · <code>ScoreVersion</code> · <code>Measure</code> · <code>MusicElement</code>)은 세션이 참조하는 <code>ScoreVersion</code>을 그 버전의 <code>Measure</code> · <code>MusicElement</code> 전부와 함께, 그 악보의 <code>ScorePart</code> 전부(<code>Measure.score_part_id</code> 보호, 악보 단위)와 조상 행(<code>Score</code> · <code>PartGroup</code>)도 함께 이력 읽기 전용으로 보관하고 참조되지 않는 버전은 그 마디·요소와 함께 14일 뒤 삭제, 참조 세션이 모두 삭제되면 14일 뒤 파트 · <code>Score</code> · <code>PartGroup</code>까지 삭제, 보관 중인 버전의 <code>base_version_id?</code>가 삭제된 버전을 가리키면 null', '팀 결정(개정 13)'],
    ['§7.1', '개념 12개 → entity 18개. 연주 순서는 <code>Measure.play_order</code>·<code>is_excluded</code>, 활동 집계는 <code>PracticeSession.credited_seconds</code>, 인식·반주 생성·PDF 내보내기 작업은 <code>ProcessingJob</code>이 맡는다', '제안'],
    ['§7.2', '1 조직≠악보(<code>Membership</code>과 <code>Score.group_id</code> 분리) · 2 <code>stable_key</code> · 4·5 세션 스냅샷(<code>judgment_snapshot</code>·<code>accompaniment_snapshot</code>), <code>analyzer_version</code>(앱 알고리즘 버전, 재분석 없음)·<code>worker_version</code> · 7 <code>judgment_status</code>', '제안'],
    ['§8.1', '<code>ScoreVersion.version_status</code>(초안 → 활성 → 대체됨, 초안 → 폐기됨, 그룹 삭제 때만 활성·대체됨 → 폐기됨) · <code>PartGroup.group_status</code>(활성 · 폐기됨, <code>deleteGroup</code>) · <code>Membership.membership_status</code>·<code>User.account_status</code>(활성 · 탈퇴됨) · 버전 준비 상태(최신 RECOGNITION 작업에서 유도, 파생 버전은 최초 인식 버전의 작업 기준) · <code>ProcessingJob.status</code>(QUEUED → RUNNING → SUCCEEDED | FAILED, ‘확인 필요’는 상태값이 아니라 SUCCEEDED + 불확실 요소 수 &gt; 0에서 유도) · <code>PracticeSession.session_status</code>(진행 · 종료 · 중단, 일시정지·준비 값 없음) · <code>Annotation.visibility</code>(PRIVATE · SHARED)', '제안'],
    ['SCORE-007, READ-008~009, NFR-009', '<code>ProcessingJob</code> status(4값, 업로드 때 인식 자동 요청 · 규칙 24) · attempt(최대 3), 재시도는 전송·실행 실패만 지수 백오프로(결정적 실패는 즉시 FAILED, DLQ 없이 FAILED 행, 재처리는 새 작업, 실행 시간 한도 T 초과는 실패 시도, T는 <code>job_type</code>별 운영 설정값 · 초기값 실측 P95), 결과는 큐의 결과 메시지를 <code>JobResultHandler</code>로 <code>job_id</code> 멱등·한 트랜잭션 적용, 클라이언트는 <code>status</code> 폴링, 재인식 금지(SUCCEEDED에 적용)와 정정, <code>stable_key</code> 기준 upsert', '제안 · 재시도·결과 전달(개정 14)과 작업 상태·T(개정 15)는 팀 결정'],
    ['§8.1-8, DEC-14', '개인 결과(<code>PracticeSession</code> · <code>PracticeRun</code> · <code>ComprehensiveFeedback</code> · <code>PracticeReport</code>)는 본인만 조회, 관리자(LEADER)도 불가, 공유는 MVP 범위 밖 (규칙 20)', '팀 결정(개정 14)'],
    ['SHARE-003', 'PDF 내보내기는 그 악보를 열람할 수 있는 구성원 전원과 이력 경로의 세션 본인(그룹 삭제로 소속이 탈퇴됨이어도 허용)이 요청, 버전당 1회 생성(<code>result_ref</code>가 있는 SUCCEEDED PDF_EXPORT 작업은 버전당 최대 1건, 있으면 새 작업 없이 그 <code>result_ref</code> 반환), 버전이 대체됨·폐기됨이 되면 14일 뒤 S3 산출물 삭제와 <code>result_ref</code> null(예외 없음), 삭제 뒤 이력 경로로 요청하면 새 작업(그 파일은 생성 시각 기준 14일 뒤 같은 방식으로 삭제), <code>ProcessingJob</code> 행은 대상 <code>ScoreVersion</code> 행이 남아 있는 동안 보관하고 버전과 함께 삭제, 캐시 단위는 악보 전체 한 파일·버전당 1파일이고 1차 MVP는 필기 없는 원본만(필기를 넣은 PDF는 후순위·캐시하지 않는 별도 요청, SHARE-007) (규칙 23)', '팀 결정(개정 14·15)'],
    ['HIST-004~005, RUN-006, DEC-15', '총 연습시간과 일일 연습시간(<code>User.timezone</code>의 날짜별 <code>credited_seconds</code> 합, 기본 Asia/Seoul)은 전용 필드 없이 <code>PracticeSession</code>에서 계산, 연속 연습일(스트릭, HIST-005)은 폐기 (규칙 25). 일시정지·재개는 클라이언트 전용 · 서버 모델 없음, 서버가 아는 세션 상태는 진행 → 종료 | 중단 (‘준비’는 <code>begin</code> 이전의 화면 단계라 행 없음 · 규칙 26). <code>credited_seconds</code> = <code>ended_at</code> − <code>started_at</code>, 쉼 포함, 중단 세션은 마지막 <code>PracticeRun.ended_at</code>까지(닫히지 않은 회차면 그 <code>started_at</code>, 회차 없으면 0), 자정 넘김은 <code>started_at</code>의 날에 전부 귀속 (규칙 27)', '팀 결정(개정 16·17)'],
  ],
  decisions: [
    DEC_NONE,
    '§3.2의 ‘악보 배정’과 ‘평가용 지시’는 이 ERD에 별도 entity가 없다. 악보 소유 그룹(<code>Score.group_id</code>, 02)과 <code>MusicElement</code>(03)로 충분한지 정한다. 상세는 01·03 시트.',
    '악단 전용 속성이 생기면 <code>PartGroup</code>에 <code>group_kind</code>를 추가하거나 <code>Orchestra</code>를 다시 두는 안을 검토한다. 지금은 최상위 그룹과 하위 그룹의 필드가 같고, 관리자 명칭(지휘자·파트장)만 트리 위치로 갈린다. 상세는 01 시트.',
    'SCORE-002의 등록자별 조회와 그룹 소유 악보 조회의 요구사항 정합성. 상세는 02 시트.',
    '세션 중 기준 변경(§7.2-4)의 표현. 상세는 04 시트.',
    'DEC-07 · DEC-08 · DEC-09 · DEC-10 · DEC-12 · DEC-13 — 요구사항 명세서 §11.1.',
  ],
};

await emit(full);
