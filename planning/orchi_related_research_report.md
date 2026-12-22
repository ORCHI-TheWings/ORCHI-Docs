# 1. 관련 연구 조사 보고서

## 합주온 — 악보와 지휘자 지시 기반 실시간 연주 피드백 시스템

> **문서 상태:** v0.1 · 검토용 초안  
> **조사 기준일:** 2026-10-06  
> **기획 기준:** 「합주온 — 기능별 요구사항 명세서 v0.1」, `orchi_functional_requirements_v0_1_humanized.md`  
> **작성 근거:** 기존 Deep Research 「합주온 관련 연구 조사 보고서 초안」의 조사 본문과 출처 기록을 재구성했다. 신규 Deep Research는 실행하지 않았다.  
> **자료 구분:** 선행 연구·제품의 설명과 합주온에 대한 설계 제안을 구분한다. 기획서의 지원 악기, 평가 항목, 성능 목표, MVP 범위는 확정하지 않는다.

## 목차

1. 국내외 기술 동향 수준
   - 악보 인식과 구조화
   - 오케스트라 파트보의 문맥 표현
   - Score following과 연습 위치 추적
   - 음정·박자 수행 평가
   - 표현적 연주 평가와 설명형 피드백
   - 파트별 반주와 동기화
   - 신뢰도·판정 보류·실시간 품질
2. 국내외 경쟁기관 현황
3. 본 프로젝트의 기존 기술·제품·특허 등과의 차별성
4. 국내외 지식재산권 현황
5. 국내외 시장 현황
6. 참고문헌 및 원문 링크
7. 부록: 재편집·재확인 범위

## 조사 범위와 핵심 결론

합주온은 아마추어 오케스트라·밴드 단원이 악보와 지휘자·파트장의 지시를 확인하면서 자신의 파트를 연습하는 서비스다. PDF·사진 악보, 연습 위치, 실제 마이크 입력을 연결하고 진입·종료 안내, 음정·박자·표현 분석, 종합 피드백, 문제 구간 재연습을 지원하는 것이 목표다. 그룹 관리와 악보 배정, 공유 지시와 개인 필기, 연습 당시의 평가 기준을 구분하는 설계도 기획서에 포함되어 있다. [P1]

이 보고서는 음악 AI 전반보다 합주온의 연습 흐름을 구현하는 데 필요한 기술을 다룬다. 계정·공지·스트릭 같은 일반 서비스 기능은 독립적인 연구 주제로 확대하지 않았다. 하나의 마이크로 합주 전체를 분리해 연주자마다 채점하는 기능이나 원격 합주는 기획서의 확정 범위에 포함하지 않는다. [P1]

기존 조사에서 확인한 결과, 악보 인식, 악보·음원 동기화, 음정·박자 평가, 구간 반복, 파트별 반주 제어, 공유 필기는 이미 연구나 제품으로 구현된 영역이다. 합주온의 차별화 후보는 **악단에서 합의한 연주 지시를 버전이 있는 평가 기준으로 만들고, 그 기준을 실제 연주와 비교해 다음 연습으로 연결하는 구조**다. 이는 검증해야 할 프로젝트 가설이며, 선행기술이 전혀 없거나 성능 우위가 입증되었다는 뜻은 아니다. [S01–S07] [S15–S26] [P1]

---

### 1. 국내외 기술 동향 수준

#### 1.1 악보 인식: 기호 검출과 음악 구조 복원을 함께 다룬다

OMR(Optical Music Recognition)은 악보 이미지에서 기호를 찾고 이를 음악적 의미가 있는 데이터로 복원하는 기술이다. 음표나 플랫 기호를 찾는 것만으로는 충분하지 않다. 각 기호가 어느 오선·마디·성부에 속하는지, 다른 기호와 어떻게 연결되는지까지 알아야 연습과 평가에 사용할 수 있다. 기존 OMR Survey 역시 기호 검출과 음악 문서의 의미 구조 복원을 구분한다. [S08]

| 접근                             | 선행 연구가 다룬 문제와 해결 방법                                                        | 합주온에서 확인할 한계                                                                                                    |
| -------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 다단계 pipeline                  | 악보의 배치와 기호를 분석한 뒤, 검출 결과를 조합해 음악 구조를 복원한다.                 | 앞 단계의 오류가 뒤 단계로 전달된다. 저화질 이미지에서 기호 하나를 잘못 읽으면 음정·음가·마디 구조가 함께 어긋날 수 있다. |
| Full-page end-to-end OMR         | 페이지 전체에서 음악 인코딩을 직접 생성해 별도 layout analysis와 후처리 의존성을 줄인다. | 특정 악보 형태에서 얻은 결과를 모든 오케스트라 파트보에 그대로 적용할 수는 없다.                                          |
| System 단위 vision-language 접근 | 악보를 system 단위로 읽으면서 symbolic notation과 제목·주석 같은 텍스트를 함께 복원한다. | 텍스트를 읽는 것과 그 지시를 실제 연주 평가 규칙으로 바꾸는 것은 별개의 문제다.                                           |

표의 연구 근거는 OMR Survey, Ríos-Vila 등의 full-page 연구, LEGATO 2다. [S08–S10]

Ríos-Vila 등의 「End-to-End Full-Page Optical Music Recognition for Pianoform Sheet Music」은 convolutional layers와 autoregressive Transformer를 결합해 복잡한 pianoform 악보의 전체 페이지를 전사했다. 2026년 1월 발표된 연구로, 기존 full-page 처리에서 여러 전처리 단계가 필요하던 문제를 다룬다. 다만 평가 대상이 pianoform 악보라는 조건은 유지해서 해석해야 한다. 이 결과만으로 저화질 오케스트라 파트보의 모든 기호를 안정적으로 읽는다고 판단할 수는 없다. [S09]

2026년 7월 공개된 LEGATO 2는 system-level segmentation과 autoregressive vision-LM을 결합하고, 악보 기호뿐 아니라 포함된 텍스트도 전사하는 접근을 제안했다. 자동 인식과 문서 이해를 연결하는 연구 사례이지만, 합주온의 모든 악기·지시·입력 품질에 대한 검증을 대신하지는 않는다. [S10]

합주온에는 다음과 같은 human-in-the-loop 흐름이 적합하다는 것이 기존 조사의 제안이다.

> 원본 PDF·사진 → OMR → 불확실한 위치 표시 → 사용자 확인·정정 → 연습에 사용할 구조화 악보 확정

원본 열람, 인식 결과, 사용자 정정, 연습 준비 완료를 서로 다른 상태로 관리하면 잘못 읽은 악보를 확정된 평가 기준으로 사용하는 위험을 줄일 수 있다. 이는 기획서의 READ-001~009, SCORE-005~007과 연결된다. 수동으로 정리한 악보로 연주 분석을 검증하더라도 PDF·사진 인식까지 완성된 것으로 기록해서는 안 된다. [P1]

#### 1.2 구조화 악보: 긴 쉼·큐·레터를 연습 알고리즘에 연결한다

MusicXML 4.0은 악보 정보를 교환하기 위한 공개 형식으로, 음표와 표기 정보를 구조적으로 표현한다. 기존 조사는 이를 합주온의 내부 악보 표현을 설계할 때 참고할 자료로 선정했다. 기획서가 MusicXML 직접 업로드를 필수 기능으로 확정한 것은 아니다. [S11–S14] [P1]

특히 MusicXML의 `<cue>`는 일반적인 재생 음표와 구분되는 cue note를 나타낸다. 공식 명세에서는 `<cue>`로 표시한 음표를 소리 내어 재생하지 않는다고 설명한다. 이 구분은 다른 악기의 큐를 화면에 보존하되 본인 연주 누락으로 채점하지 않는 합주온의 요구와 연결된다. [S13]

| 파트보 정보         | 기획서에서 필요한 처리                                                | 관련 요구사항                   |
| ------------------- | --------------------------------------------------------------------- | ------------------------------- |
| Multi-measure rest  | 악보의 압축된 쉼 표시는 유지하고 경과·남은 쉼과 다음 진입을 계산한다. | READ-005, RUN-004               |
| Cue note            | 다른 악기의 진입 힌트로 활용하되 본인 평가 대상과 구분한다.           | READ-006, EVAL-012              |
| Rehearsal letter    | 레터를 연습 위치 이동과 구간 경계에 연결한다.                         | READ-004, PRAC-004              |
| 박자·악상기호 변경  | 해당 위치부터 진행 시간과 평가 기준에 반영한다.                       | READ-003, EVAL-007              |
| 악기·성부·악보 배정 | 실제로 연주할 파트를 선택하고, 다른 파트의 반주·큐·지시와 구분한다.   | READ-007, ORG-004~006, PRAC-008 |

표에는 기획서의 기능을 구조화 악보와 어떻게 연결할지 정리했다. 특정 OMR 도구가 이 항목을 모두 정확히 인식한다는 성능표가 아니다. [P1]

#### 1.3 Score following: 반복·점프·실수 뒤에도 위치를 찾아야 한다

Score following은 실제 연주가 현재 악보의 어느 위치에 해당하는지 실시간으로 추적하는 기술이다. HMM, dynamic programming, online time warping 등이 연구되어 왔다. 합주온에서 중요한 상황은 곡을 처음부터 끝까지 정상적으로 연주할 때뿐 아니라, 틀린 구간을 반복하거나 다른 마디로 이동하고 긴 쉼 이후 다시 진입할 때다. [S15–S18]

Nakamura 등의 「Real-Time Audio-to-Score Alignment of Music Performances Containing Errors and Arbitrary Repeats and Skips」는 연주 오류, tempo 변화, 임의의 반복·건너뛰기를 포함하는 연주를 다뤘다. 기존 조사에서는 clarinet 연주의 반복·점프 이후 위치 추적 실험을 합주온과 가까운 사례로 정리했다. 연습·리허설 중 발생하는 불연속적인 진행을 연구 문제로 취급했다는 점이 중요하다. [S15]

국내 연구진이 참여한 Matchmaker는 Jiyun Park·Juhan Nam 등과 Johannes Kepler University 연구진의 실시간 score-following 연구다. ISMIR 2025 논문은 서로 다른 music representation과 alignment 방법을 비교할 수 있는 open-source Python library를 제시한다. 평가에는 (n)ASAP, Batik, Vienna4x22의 solo piano 자료를 사용했다. 같은 조건에서 baseline을 비교하는 데 유용하지만, 관악기·현악기와 합주 반주가 섞인 입력에 대한 성능은 별도로 확인해야 한다. [S16–S18]

합주온의 진행 모델은 다음 두 방식으로 구분한다. 아래의 적용 순서는 설계 제안이며 확정된 MVP 정책은 아니다. [P1]

| 방식                     | 현재 위치를 정하는 기준                | 적용 시 고려할 사항                                                                                                          |
| ------------------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 고정 time-axis           | 사용자가 설정한 BPM과 연주 순서        | 반주·메트로놈·진입 예고·평가의 공통 기준을 만들기 쉽다. 사용자가 속도를 바꾸더라도 앱이 자동으로 따라가는 기능은 아니다.     |
| Adaptive score following | 실제 입력에서 추정한 연주 위치와 tempo | 연주에 맞춰 진행할 수 있지만 반복·잘못된 음·긴 쉼·잡음에서 위치가 불확실해질 수 있다. 복구와 판정 보류를 함께 설계해야 한다. |

기존 조사는 고정 time-axis를 baseline으로 먼저 검증하고 score following을 비교 실험으로 연결하는 방향을 제안했다. 긴 쉼과 구간 이동까지 동일한 시간 기준으로 처리하는지 확인하는 것이 선행 과제다. [P1]

#### 1.4 음정·박자 평가: 관측값과 악보 기준을 연결한다

CREPE는 raw time-domain waveform을 입력받는 convolutional neural network 기반 monophonic pitch tracker다. 2018년 연구에서 pYIN과 비교한 결과와 noise robustness를 보고했으며, 공개 구현은 timestamp, F0, voicing confidence를 출력한다. 합주온에서는 음높이 관측값을 만드는 baseline 후보로 볼 수 있다. [S19–S20]

Pitch 추정만으로 연주 평가가 끝나지는 않는다. 같은 음을 검출하더라도 악보의 어느 음과 비교해야 하는지 모르면 맞음·틀림을 판단하기 어렵다. Huang 등의 ISMIR 2020 「Score-informed Networks for Music Performance Assessment」는 performance audio와 score information을 함께 사용하는 방식을 연구했다. 기존 조사는 이 연구를 통해 연주 평가에서 score context를 함께 고려할 필요성을 설명했다. [S21–S22]

MakeMusic Cloud의 공식 문서는 pitch, onset, duration의 허용 오차를 각각 cents, milliseconds, percentage로 조절하는 평가 설정을 설명한다. 따라서 느슨함·엄격함을 조절하는 기능은 합주온에 필요한 요구이지만 기능 자체를 새로운 평가 기술로 주장하기는 어렵다. [S02]

합주온에서 검증할 흐름은 `악보 위치 → 기준 음높이·시간 → 실제 관측값 → 적용 지시 → 판정과 신뢰도`다. 허용 오차를 조절하는 설정과 입력의 신뢰도가 낮아 판정을 보류하는 규칙은 구분한다. 악기별 표기와 실제 비교 음높이의 관계, 입력 지연 보정, 지원 음역은 기획서의 미결 사항으로 남겨 둔다. [P1]

#### 1.5 표현적 연주 평가: 데이터와 평가 기준의 범위가 중요하다

Dynamics, articulation, phrasing은 음높이처럼 하나의 값으로 정답을 정의하기 어렵다. 기존 조사는 표현 주석을 갖춘 데이터셋과 설명형 평가 모델을 이 문제의 주요 연구 사례로 정리했다. [S24–S26]

MOSA는 23명의 전문 연주자가 연주한 piano·violin solo 742개 performance를 포함한다. 30시간 이상, 57만 개 이상의 note로 구성되며, 연주 오디오·동작·semantic annotation을 함께 다룬다. 표현과 음악적 문맥을 연결하는 연구 자료로 참고할 수 있지만, 지원 악기가 piano와 violin 중심이라는 제한을 합주온의 검증 조건에 반영해야 한다. [S24–S25]

재편집 과정에서 확인한 Zenodo 안내에 따르면 MOSA의 전체 파일은 접근 요청이 필요하다. 공개된 데이터 설명을 읽을 수 있다는 것과 전체 학습 데이터를 바로 사용할 수 있다는 것은 다르다. 데이터 확보 절차는 구현 계획에서 별도로 확인할 사항이다. [S25]

LLaQo는 audio-language modeling으로 연주에 관한 질문에 답하고 formative feedback을 생성하는 연구다. Pitch accuracy, articulation, 연주 기법, 난이도 등 여러 차원의 평가를 다룬다. 이 사례는 연주 평가를 설명형 피드백으로 연결하는 방향을 보여 주지만, 실시간으로 모든 오케스트라 악기의 지휘 지시를 정확히 판정하는 시스템으로 해석해서는 안 된다. [S26]

합주온에서는 기호마다 관측 후보와 적용 조건을 정하는 방식이 필요하다. 다음 표는 기존 조사와 기획서에서 제안한 검증 항목이다. 판정식을 확정했거나 검증을 마친 목록은 아니다. [P1]

| 표현 요소             | 관측 후보                                              | 확인해야 할 한계                                                                                    |
| --------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Staccato              | 악보 음가에 대한 sounding duration과 음 사이 연결 관계 | 악기별 음의 끝, 잔향, 발음 방식에 따라 같은 기준을 적용하기 어려울 수 있다.                         |
| Crescendo·decrescendo | 지정 구간의 상대 loudness 변화                         | 악기·음역·기기·연주자 차이와 보정 범위를 정해야 한다. 구간이 끝나야 판단할 수 있는 요소도 구분한다. |
| Accent                | 주변 note와 비교한 attack·energy 차이                  | 강조를 어떤 관측 특징으로 정의할지, 비교할 음을 무엇으로 정할지 검증해야 한다.                      |
| 셈여림                | 지시된 강약과 구간별 관측 강도의 관계                  | 절대 강도와 상대 변화 중 평가할 범위를 정하고 입력 조건에 따른 차이를 확인한다.                     |

자유 필기를 자동으로 이해하는 기능과 구조화된 지시를 평가하는 기능도 분리한다. 초기에는 기호 도구로 지시를 등록하거나 담당자가 필기를 검토한 뒤 평가용 지시로 정리하는 방식이 기획서의 제안이다. [P1]

#### 1.6 파트별 반주: 재생 제어와 source separation은 다른 문제다

HT Demucs는 waveform과 spectrogram domain을 결합한 Transformer 계열 music source separation 연구다. 기존 조사는 대표적인 음원 분리 연구가 vocals, drums, bass, other 같은 소수 stem 구분을 중심으로 발전해 왔다는 점을 지적했다. MoisesDB는 240개 track과 hierarchical stem taxonomy를 제시하며 더 세밀한 음원 분리를 연구 대상으로 삼았다. [S27–S30]

ISMIR 2022의 「Source Separation of Piano Concertos with Test-Time Adaptation」는 piano와 orchestra를 분리하는 문제에서 isolated source recording 부족을 다루고 synthetic mixture와 test-time adaptation을 활용했다. 이 연구를 오케스트라의 모든 악기를 개별적으로 분리하는 기술로 확대해서 해석할 수는 없다. [S31]

합주온의 요구는 필요한 반주 파트를 켜거나 끄는 것이다. 반드시 완성된 녹음 한 개에서 반주를 자동으로 분리해야 하는 것은 아니다. 기존 조사는 MusicXML/MIDI에서 반주를 합성하거나 미리 준비한 stem을 사용하는 방법으로 재생 기능을 먼저 검증할 것을 제안했다. 반주 확보 경로는 DEC-03에서 결정할 사항이다. [P1]

구간 이동·반복·BPM 변경·마디 삭제가 있을 때 반주와 평가 위치가 함께 바뀌는지도 확인해야 한다. 한 파트를 음소거해도 다른 파트의 재생 시간이 달라져서는 안 되며, 본인 파트의 반주를 끄는 동작이 본인 연주 분석을 끄는 동작으로 연결되어서도 안 된다. 이는 ACC-004·006과 EDIT-009의 일관성 요구다. [P1]

#### 1.7 신뢰도·판정 보류·실시간 품질

기존 score-following 연구는 연주 오류와 잡음에 따른 위치 추적 문제를 다루고, CREPE는 pitch 추정과 함께 confidence를 제공한다. 다만 이 결과만으로 합주온의 모든 판정 신뢰도를 계산하는 방법이 완성되지는 않는다. 악보 인식 오류, 입력 품질, 위치 추적 실패, 평가 항목의 미지원 상태를 함께 다루는 방식은 합주온에서 검증할 설계 과제다. [S15] [S19–S20] [P1]

기획서는 `판정 보류`, `미지원`, `연주 누락`, `평가 대상 아님`을 구분한다. 큐나 삭제 마디처럼 본인 연주 대상이 아닌 요소, 입력이 불확실한 요소, 실제 수행이 누락된 요소를 같은 오답으로 합산하지 않는다는 원칙이다. 종합 피드백에서는 실제로 판정한 범위도 함께 표시하도록 제안한다. [P1]

실시간 품질은 필요한 오디오가 확보된 시점부터 피드백 표시까지의 지연과, 판단에 필요한 관측 구간의 길이를 구분해 측정한다. Crescendo처럼 구간 전체를 관찰해야 하는 항목을 단일 음의 시작 검출과 같은 지연 기준으로 비교하지 않는다. 여러 사용자의 독립 세션을 처리하는 성능 역시 하나의 마이크로 여러 연주자를 분리하는 정확도와 구분한다. [P1]

기존 보고서에는 합주온 조건에서 검증한 동시 세션 수, 지연, 비용 수치가 없다. 이 부분은 확정 성능으로 제시하지 않고 NFR-003~005의 실험 과제로 남긴다. [P1]

#### 1.8 국내외 기술 수준의 종합

해외 선행 연구에서는 OMR, score following, pitch estimation, score-informed assessment, expressive performance assessment가 각각 연구되어 왔다. 국내에서는 KAIST 연구진이 참여한 Matchmaker를 실시간 위치 추적의 직접적인 비교 자료로 확인했다. 국내 연주 평가의 선행기술은 전자부품연구원의 공개 특허 사례에서도 찾을 수 있다. [S08–S26] [S45]

다만 확보한 자료만으로 국가별 기술 수준을 순위화하거나 국내 연구 수준을 단정하지는 않는다. 합주온에 적용할 때의 구분은 다음과 같다.

| 구분                         | 기존 조사에서 확인한 수준                               | 합주온에 남는 검증                                            |
| ---------------------------- | ------------------------------------------------------- | ------------------------------------------------------------- |
| 음정·기본 시간 요소 평가     | 연구·공개 구현·상용 기능이 존재한다.                    | 지원 악기와 입력 조건에서의 정확도, 지연 보정, 악보 위치 연결 |
| 악보 인식과 위치 추적        | 전체 페이지 전사와 실시간 정렬 연구가 존재한다.         | 저화질 파트보, 큐·긴 쉼, 반복·점프·삭제 구간 처리             |
| 표현 분석과 설명형 피드백    | 표현 주석 데이터와 audio-language 평가 연구가 있다.     | 지휘자별 지시를 측정 기준으로 바꾸는 방식과 악기별 타당성     |
| 악단 협업과 자동 평가의 연결 | 공유 악보·주석 관리와 자동 평가가 각각 제품화되어 있다. | 지시 버전·평가 근거·재연습을 하나의 흐름으로 연결한 사용 효과 |

이 표는 조사 결과를 합주온의 요구에 대응시킨 해석이며 수치화된 기술성숙도 평가가 아니다. [S01–S07] [S08–S26] [P1]

---

### 2. 국내외 경쟁기관 현황

#### 2.1 기관·기업·제품 비교

기능 비교는 기존 Deep Research가 확보한 공식 설명을 기준으로 한다. 제품이 기능을 소개하고 있다는 사실과 독립적인 실험으로 정확도를 검증했다는 사실은 구분한다. 공개 설명에서 확인되지 않은 기능도 없다고 단정하지 않는다.

| 기관·제품                           | 구분                          | 기존 조사에서 확인한 관련 기능                                                                                                  | 합주온과의 비교                                                                                                   | 근거                      |
| ----------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------- |
| MakeMusic Cloud                     | 해외·자동 평가 및 음악 학습   | 반주, loop, metronome, microphone/MIDI 입력, pitch·rhythm·duration 평가, 음표별 시각 피드백, tolerance 설정, 연습시간 확인      | 기본 연주 평가의 직접 비교 대상이다. 합주온은 악단의 표현 지시와 평가 기준의 연결을 검증해야 한다.                | [S01–S02] [S23] [S32]     |
| Soundslice                          | 해외·악보와 연습 도구         | PDF/photo scanner, MusicXML import/export, tempo·loop, metronome/count-in, part hide/mute, multitrack stems, 녹음과 악보 동기화 | 악보 처리와 개인 연습 기능이 넓게 겹친다. 단순 구간 반복이나 파트 음소거만으로 차별화하기 어렵다.                 | [S03] [S33]               |
| Tomplay                             | 해외·콘텐츠와 반주 중심 연습  | Backing track, tempo 조절, loop, annotation, recording, 일부 자료에서 real-time note recognition 안내                           | 개인 연습의 콘텐츠와 반주가 강점이다. 음 인식의 대상 악기·콘텐츠 범위를 전체 카탈로그로 일반화하지 않는다.        | [S04] [S34] [S48]         |
| Newzik                              | 해외·악단 협업 및 디지털 악보 | 파트·버전·접근 권한, shared/private annotations, 배포, PDF/MusicXML, LiveScore, Smart Annotations                               | 협업 악보의 직접 비교 대상이다. 공유한 지시를 실제 performance evaluation에 적용하는 연결이 합주온의 검증 과제다. | [S05–S07] [S35–S36] [S47] |
| ChoraLine                           | 해외·합창 성부 연습           | 성부별 rehearsal recording, 구간 구분, verbal signpost, loop, 속도 조절                                                         | 오케스트라 악기 파트의 직접 대체재보다 진입 안내와 파트 준비 흐름의 참고 사례다.                                  | [S37] [S49]               |
| MUNIT AI                            | 국내·연주 분석                | 기존 조사에서 audio/video 업로드 후 pitch·rhythm·expression, 구간 피드백, 종합 report를 소개한 것으로 기록했다.                 | 사후 분석과 겹친다. 실시간 처리와 지휘자 지시 버전의 평가 연결 여부는 추가 확인이 필요하다.                       | [S38–S39]                 |
| mymusic5 / MPAG                     | 국내·디지털 악보 인접 서비스  | 기존 조사에서 sheet-music marketplace와 연주를 듣고 page turn을 수행하는 모바일 viewer를 확인했다.                              | 악보 유통·열람 측면의 인접 사업자다. 악단별 지시를 평가 기준으로 사용하는 구조와 구분한다.                        | [S40]                     |
| KAIST Music and Audio Computing Lab | 국내·연구기관                 | Matchmaker 등 MIR 및 실시간 score-following 연구                                                                                | 제품 경쟁자보다 baseline과 비교 방법을 제공하는 선행 연구기관으로 분류한다.                                       | [S16–S18]                 |

MUNIT AI와 mymusic5는 기존 조사에서 확보한 사례를 유지했다. 이번 재편집에서는 MUNIT AI 페이지의 기능 본문이 충분히 반환되지 않았고 mymusic5 소개 페이지를 다시 읽지 못했으므로, 두 서비스의 기능·규모를 새로 검증한 정보로 표기하지 않는다. 이번에 확인하지 못했다는 이유로 해당 기능이 없다고 판단하지는 않는다.

#### 2.2 비교에서 특히 주의할 점

MakeMusic Cloud를 과제 제출용 LMS로만 설명하면 겹치는 기능을 과소평가하게 된다. 공식 문서에는 개별 악기의 지시·tempo·구간 설정, 실시간 시각 평가, pitch·onset·duration 허용 오차 조절이 함께 설명되어 있다. 합주온의 차이는 학습 관리 여부만으로 정하기보다, 연주 표현 지시를 실제 자동 판정 규칙으로 연결하는 범위에서 확인하는 편이 적절하다. [S02]

Newzik은 공유 필기만 제공하는 제품으로 볼 수 없다. 2026년 4월 28일 배포된 OMR 2.9.4의 공식 변경 내역에는 dynamics, articulation, accidentals를 인식하고 강조하는 Smart Annotations가 포함된다. 악상기호를 읽고 표시하는 기능과, 사용자가 수정한 표현 지시의 실제 수행을 판정하는 기능은 구분해서 비교해야 한다. [S06]

기존 자료에서는 합주온이 구상한 모든 연결을 하나의 제품이 같은 방식으로 제공하는지까지 입증하지 못했다. 따라서 경쟁 제품에 없는 유일한 서비스라는 주장 대신, 제품별로 이미 제공하는 기능과 추가 검증이 필요한 연결을 제시한다.

---

### 3. 본 프로젝트의 기존 기술·제품·특허 등과의 차별성

#### 3.1 이미 존재하는 기능과 차별화 후보

| 구분                | 선행 기술·제품과 겹치는 부분                  | 합주온이 검증할 차별화 후보                                             | 관련 요구사항                             |
| ------------------- | --------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------- |
| 악보 기반 자동 평가 | Pitch·onset·duration 비교와 허용 오차 조절    | 지휘자·파트장의 표현 지시를 평가 규칙으로 구조화하고 해당 버전으로 판정 | EDIT-003, EVAL-007·011                    |
| 협업 악보           | 공유 annotation, 파트별 배포, 버전 관리       | 공유 지시의 버전과 실제 연습 결과를 연결해 당시 판정 기준을 설명        | EDIT-008, SHARE-005, REPORT-006, HIST-003 |
| 파트 연습           | 악보·음원 동기화, loop, tempo 변경, part mute | 긴 쉼·큐·레터·삭제 구간을 진입 안내와 평가 대상 구분에 함께 활용        | READ-004~006, RUN-003~005, EVAL-012       |
| 시각적 피드백       | 음표별 결과 표시와 오류 위치 안내             | 근거·관측값·기준 차이·신뢰도와 보류 사유를 함께 제시                    | EVAL-008~010, LIVE-003~005                |
| 연습 이력           | 과거 결과·연습시간 조회                       | 악보·지시가 바뀌어도 당시 기준을 보존하고 문제 구간 재연습으로 연결     | REPORT-004·006, HIST-001~003              |

선행 기능의 근거는 MakeMusic Cloud, Soundslice, Newzik과 연주 평가·정렬 연구다. 합주온 열의 내용은 기획서와 기존 조사의 설계 해석이며 구현 완료 기능을 뜻하지 않는다. [S01–S07] [S15–S26] [S32–S37] [P1]

#### 3.2 지휘자 해석을 machine-readable evaluation rule로 만든다

합주온은 지휘자의 필기를 화면에 보여 주는 데서 그치지 않고 평가 기준으로 연결하려 한다. 어느 악보 버전의 어느 파트·마디·음표에 어떤 지시를 적용했고, 그 지시가 판정 기준을 어떻게 바꾸었는지 설명할 수 있어야 한다. [P1]

> 악보 버전 → 연주 파트 → 마디·음표 범위 → 지시 종류 → 측정 기준 → 실제 관측값 → 판정과 피드백

예를 들어 Staccato 지시를 평가에 반영한다면, 해당 음표의 수행을 일반적인 길이 기준으로만 볼지 지시를 반영한 기준으로 볼지를 구분한다. Crescendo는 지시가 적용된 구간과 강약 변화의 관측 범위를 연결한다. 이 예시는 평가 규칙을 구성하는 방향이며 특정 duration 비율이나 loudness 임계값을 확정하는 설명은 아니다. [P1]

Score-informed assessment가 악보 문맥의 필요성을 다루고 Newzik이 공유 지시·버전 관리의 선행 사례를 제공한다는 점에서, 합주온의 연구 과제는 두 영역을 연습 평가 흐름으로 연결하는 데 있다. [S05–S07] [S21–S22]

#### 3.3 오케스트라 파트보 문맥을 진행과 채점에 함께 사용한다

Cue note, multi-measure rest, rehearsal letter는 화면 편의를 위한 표시이면서 연습 알고리즘의 입력이다. 긴 쉼 중에는 진입까지 남은 위치를 안내하고, 큐는 다른 악기의 소리를 참고하는 정보로 보존하며, 본인 연주 평가에서는 제외한다. [S13] [P1]

마디 삭제나 레터 이동이 있으면 반주·박자 표시·진입 예고·평가 대상도 같은 위치를 가리켜야 한다. 이 정보를 하나의 연습 흐름으로 연결하는 것이 합주온의 적용상 차별화 후보다. 다만 큐 표기나 마디 이동 자체를 새로 발명한 기능으로 주장하지 않는다. [P1]

#### 3.4 판정 근거와 평가 이력을 함께 보존한다

불확실한 입력을 오답으로 처리하면 사용자는 실제 연주 문제와 시스템 오류를 구분하기 어렵다. 합주온은 판정 결과에 악보 위치, 적용 지시, 관측값과 기준의 차이, confidence, 판정 보류 사유를 연결하는 방향을 제안한다. [P1]

버전 관리 자체는 Newzik 등에서도 확인된다. 합주온이 검증할 부분은 그 버전이 특정 연습 세션의 평가 기준이었다는 provenance를 남기는 것이다. 연습 중 새 지시가 배포되어도 진행 중인 세션의 기준을 바꾸지 않고, 과거 피드백을 열었을 때 당시의 지시와 판정을 확인할 수 있도록 한다. [S05] [S47] [P1]

#### 3.5 차별성을 확인할 비교 실험

아래 실험은 기획서의 검수 시나리오와 기존 조사의 개발 제안을 정리한 것이다. 아직 수행한 실험이나 확인된 성능 수치가 아니다. [P1]

| 검증 질문                                    | 비교 조건                                              | 확인할 결과                                            |
| -------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------ |
| 지휘자 지시가 평가 기준에 실제로 반영되는가? | 같은 구간에서 지시 적용 전·후 또는 서로 다른 지시 버전 | 판정 기준·설명·적용 버전이 의도대로 달라지는지         |
| 파트보 문맥을 사용하는 것이 필요한가?        | 큐·긴 쉼을 처리한 경우와 처리하지 않은 경우            | 잘못된 연주 누락 판정, 진입 안내 오류                  |
| 판정 보류가 잘못된 피드백을 줄이는가?        | 불확실 입력에서 항상 판정하는 경우와 보류하는 경우     | 실제 판정한 비율, 판정 정확도, 보류 사유의 이해도      |
| 진행 방식에 따라 품질이 어떻게 달라지는가?   | 고정 time-axis와 adaptive score following              | 반복·점프·긴 쉼 이후 위치 추적, 피드백 지연            |
| 결과가 다음 연습에 도움이 되는가?            | 기존 연습 도구와 합주온의 피드백·재연습 흐름           | 문제 구간을 찾는 시간, 같은 오류의 재발, 피드백 이해도 |

사용 악기, 입력 장치, 악보 품질, 평가할 기호, 정답 기준을 먼저 정해야 조건별 결과를 비교할 수 있다. 최종적으로 주장할 차별성은 기능 수가 아니라 비교 실험에서 확인한 정확도·신뢰도·연습 효과다. [P1]

**차별성 정리:** 합주온은 악단에서 정한 연주 해석을 버전이 있는 평가 기준으로 구조화하고, 오케스트라 파트보의 문맥과 실제 연주를 연결해 개인 연습에서 수행 여부를 확인하는 시스템을 목표로 한다. 독창성·성능 우위·특허성은 각각 별도로 검증한다.

---

### 4. 국내외 지식재산권 현황

#### 4.1 기존 조사에서 확인한 공개 특허

다음은 기존 Deep Research에 포함된 특허 문헌이다. 표는 공개된 기술 주제를 정리한 것으로 청구항 전체의 법적 범위를 판정한 결과가 아니다. 특정 기술을 자유롭게 사용할 수 있는지 또는 합주온이 침해하지 않는지를 결론 내리지 않는다.

| 공개·등록번호   | 명칭·주체                                                                                                        | 기존 조사에서 파악한 기술 내용                                                        | 합주온과의 관련성                                | 출처  |
| --------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------ | ----- |
| US5952597A      | Method and apparatus for real-time correlation of a performance to a musical score                               | 실제 연주를 악보의 예상 범위와 대응시켜 위치·tempo를 추적하고 반주·표시·분석에 활용   | 실시간 악보·연주 연결이라는 넓은 개념의 선행기술 | [S41] |
| US6107559A      | Method and apparatus for real-time correlation of a performance to a musical score                               | 앞선 문헌과 관련된 실시간 연주·악보 대응 기술                                         | Score following과 평가 연결 검토 시 참고할 문헌  | [S42] |
| US8660678B1     | Automatic score following / Tonara Ltd                                                                           | 악보 위치와 tempo를 포함한 2차원 state space의 확률분포로 연주를 대응                 | 위치·tempo 동시 추적, 반주·화면 제어와 관련      | [S43] |
| US20180122260A1 | Musical performance evaluation system and method / 공개 페이지의 Original Assignee: Individual                   | 마이크 입력과 악보의 주파수·음 길이를 비교하고 pitch·rhythm·tempo 오류 및 이력을 처리 | 악보 기준의 자동 연주 평가와 세션 기록에 관련    | [S44] |
| KR20110076314A  | Performance Evaluation Apparatus and Method Using Audio Feature Analysis / 기존 조사에서 전자부품연구원으로 확인 | 오디오의 pitch·박자·tempo 특징과 원본 악보 특징을 비교해 연주 결과를 표시             | 국내 자동 연주 평가 선행기술                     | [S45] |

US5952597A·US6107559A의 출원인과 현재 권리 상태는 이 초안에서 확정하지 않았다. 국내 특허의 주체·기술 내용은 기존 조사 기록을 유지했으며 이번 재편집에서 원문을 다시 읽지는 못했다.

#### 4.2 법적 상태를 해석할 때의 제한

US8660678B1은 이번에 열람한 Google Patents 페이지에서 `Expired - Fee Related`, US20180122260A1은 `Abandoned`로 표시되었다. 기존 조사는 KR20110076314A의 상태를 `Ceased`로 기록했지만 이번에는 재확인하지 못했다. 이 표시만으로 공식 등록원부상의 권리 상태를 판단하지 않는다. Google Patents 역시 상태 표시에 법률 분석을 수행하지 않았다고 안내한다. [S43–S45]

합주온의 핵심을 단순히 마이크 입력과 악보를 비교하는 자동 평가라고 정의하면 위 문헌과 넓게 겹친다. 향후 특허 검토에서는 지휘 지시의 구조화와 평가 parameter의 연결, 큐·긴 쉼을 활용한 진입 추적, score-position confidence와 acoustic confidence를 결합한 abstention, 지시 버전과 assessment provenance의 연결처럼 구체적인 처리 구조를 조사할 필요가 있다. 이는 기존 조사가 제시한 추가 검토 후보이며 등록 가능성을 보장하지 않는다. [S41–S45] [P1]

출원이나 사업화 판단 단계에서는 KIPRIS·USPTO·EPO 등의 공식 자료와 전문가 검토로 청구항, 관련 출원, 국가별 권리 상태를 확인해야 한다. 이 보고서는 선행기술 검토의 출발점으로 사용한다.

---

### 5. 국내외 시장 현황

#### 5.1 확인된 것은 인접 서비스의 이용·콘텐츠 지표다

기존 조사에는 합주온의 직접 시장 규모를 산출할 수 있는 일관된 모집단, 유료 사용자 수, 객단가 자료가 없다. 따라서 광범위한 음악교육 시장 수치를 합주온의 TAM으로 옮기지 않고, 인접 서비스의 공식 이용·콘텐츠 지표를 참고자료로 제시한다.

| 서비스    | 기존 조사·원문에서 확인한 지표                                            | 자료명·확인 범위                                                          | 해석 시 주의할 점                                                                                     |
| --------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Newzik    | 이번 재확인 페이지: 사용자 45만 명, 기관 150곳 이상, 관리 악보 1,400만 개 | Newzik 공식 홈페이지, 2026-10-06 열람 [S46]                               | 기존 보고서의 약 50만 명과 차이가 있어 아래에서 별도로 설명한다. 모두 기업이 공개한 서로 다른 지표다. |
| Tomplay   | 편곡 악보 10만 개 이상; 기존 조사에서는 악기 26개도 기록                  | 공식 한국어 홈페이지와 Instruments, 기존 조사 기준 2026-10-06 [S34] [S48] | 악보 수는 사용자 수나 매출이 아니다. 이번에는 10만 개 이상이라는 문구를 재확인했다.                   |
| ChoraLine | 연간 합창 연주자 2만5천 명 이용                                           | Choral & SATB Specialists, 2026-10-06 열람 [S49]                          | 회사가 안내한 이용 지표다. 오케스트라 악기 연주자의 규모로 환산하지 않는다.                           |
| mymusic5  | 기존 조사: 악보 50만 개 이상, creator 1만 명 이상                         | About mymusic5, 기존 Deep Research 기록 [S40]                             | 이번에 소개 페이지를 재확인하지 못했다. 직접 검증한 최신 수치로 사용하지 않는다.                      |

**수치 불일치 기록:** 기존 Deep Research는 Newzik 사용자를 약 50만 명으로 적었다. 이번에 읽은 프랑스어 공식 홈페이지는 `450k utilisateurs`로 표시되어 있어, 재작성본의 표에는 45만 명을 사용했다. 언어별 페이지, 집계 시점 또는 원문의 반올림 차이인지는 확인되지 않았다. 사용자 수 감소로 해석하지 않는다. 기존 표현은 별도의 조사 원문 보존본에 남겼다. [S46]

이 수치들은 디지털 악보 관리, 파트 연습, 반주 콘텐츠에 사용 기반이 있다는 참고자료다. 서비스별 사용자·기관·악보·creator를 합산하거나 국내 합주온 고객 수로 환산할 근거는 없다. [S34] [S40] [S46] [S48–S49]

#### 5.2 합주온의 초기 대상과 미확인 사항

기존 조사는 합주 전 각자의 파트를 준비해야 하는 아마추어 오케스트라·관악단·학생 오케스트라를 초기 대상 가설로 제안했다. 지휘자·파트장 지시의 전달, 파트별 악보, 진입·표현 연습이라는 기획서의 문제와 직접 연결되기 때문이다. 이는 외부 통계로 확인한 시장 규모가 아니라 서비스 기획에서 도출한 대상 가설이다. [P1]

현재 자료로는 국내에서 도입할 가능성이 있는 악단 수, 실제 개인 연습 빈도, 지휘 지시를 앱에 입력할 의향, 단원·악단의 지불 의사, 기존 도구에서 전환할 이유를 확정할 수 없다. 따라서 이 초안에는 시장 규모나 예상 매출의 추정치를 넣지 않는다. 시장성 판단은 실제 대상 사용자 조사와 도입·사용 실험을 거쳐 보완할 사항이다.

#### 5.3 프로젝트에 대한 종합 판단

합주온의 초기 성과는 많은 악기를 한 번에 지원하는 것보다, 제한된 악기와 악보에서 지시·연주·피드백의 연결을 검증하는 데 두는 편이 기존 조사와 기획서에 부합한다. OMR과 사용자 정정, 공통 time-axis, pitch·onset·duration 평가를 먼저 확인하고, 측정 범위를 정의한 표현 지시와 판정 보류를 연결하는 개발 순서를 제안한다. 이 순서는 최종 MVP 범위를 확정하지 않는다. [P1]

관련 연구 조사로 확인한 핵심은 개별 기능의 부재가 아니다. 기존 기술을 오케스트라 단원의 실제 연습 문제에 맞춰 연결하고, 지휘 지시의 반영 여부와 피드백의 근거를 확인할 수 있게 하는 것이 합주온의 검증 목표다. 최종 보고서에서는 구현한 기능, 지원 조건, 비교 결과, 아직 해결하지 못한 부분을 나누어 기록한다.

---

## 6. 참고문헌 및 원문 링크

[P1] 「합주온 — 기능별 요구사항 명세서」, v0.1, 2026-10-06. 파일: `orchi_functional_requirements_v0_1_humanized.md`. 본문에 명시한 요구사항 ID와 미결 사항의 기준 문서다.

[R0] 기존 Deep Research 「합주온 관련 연구 조사 보고서 초안」, 2026-10-06. 이번 작업에서 파일 보관함의 본문과 인용 메타데이터를 복원했다. 아래 [S01]~[S49]는 그 기록에 연결된 외부 출처다. 전수 재검색한 새 참고문헌 목록은 아니다.

[S01] Practice - MakeMusic. [원문](https://www.makemusic.com/practice/)

[S02] Creating an Assignment: Performance Assessment – MakeMusic Cloud Help Center. [원문](https://help.makemusic.com/hc/en-us/articles/360026371253-Creating-an-Assignment-Performance-Assessment)

[S03] Soundslice features. [원문](https://www.soundslice.com/features/)

[S04] I Alone Sheet Music by Live | Tomplay. [원문](https://tomplay.com/sheet-music/live/i-alone)

[S05] Newzik Ensemble | Collaborative platform for orchestras and operas. [원문](https://newzik.com/en/ensemble)

[S06] Newzik OMR 2.9.4 : Newzik Support. [원문](https://support.newzik.com/en/support/solutions/articles/77000588385-newzik-omr-2-9-4)

[S07] Newzik iOS 7.12.0 Release Notes : Newzik Support. [원문](https://support.newzik.com/en/support/solutions/articles/77000595989-newzik-ios-7-12-0-release-notes)

[S08] Understanding Optical Music Recognition. [원문](https://arxiv.org/abs/1908.03608)

[S09] End-to-End Full-Page Optical Music Recognition for Pianoform Sheet Music | International Journal of Computer Vision | Springer Nature Link. [원문](https://link.springer.com/article/10.1007/s11263-025-02654-6)

[S10] LEGATO 2: Toward Multimodal Sheet Music Recognition and Understanding. [원문](https://arxiv.org/abs/2607.05769)

[S11] MusicXML 4.0. [원문](https://www.w3.org/2021/06/musicxml40/)

[S12] musicxml.xsd | MusicXML 4.0. [원문](https://www.w3.org/2021/06/musicxml40/listings/musicxml.xsd/)

[S13] The `<cue>` element | MusicXML 4.0. [원문](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/cue/)

[S14] The `<note>` element | MusicXML 4.0. [원문](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/note/)

[S15] Real-Time Audio-to-Score Alignment of Music Performances Containing Errors and Arbitrary Repeats and Skips. [원문](https://arxiv.org/abs/1512.07748)

[S16] ISMIR 2025: Matchmaker: An Open-Source Library for Real-Time Piano Score Following and Systematic Evaluation. [원문](https://ismir2025program.ismir.net/poster_92.html)

[S17] Music and Audio Computing Lab | CT | KAIST. [원문](https://mac.kaist.ac.kr/pubs.html)

[S18] Matchmaker: An Open-Source Library for Real-Time Piano Score Following and Systematic Evaluation | Zenodo. [원문](https://zenodo.org/records/17811551)

[S19] CREPE: A Convolutional Representation for Pitch Estimation. [원문](https://arxiv.org/abs/1802.06182)

[S20] GitHub - marl/crepe: CREPE: A Convolutional REpresentation for Pitch Estimation -- pre-trained model (ICASSP 2018) · GitHub. [원문](https://github.com/marl/crepe)

[S21] SCORE-INFORMED NETWORKS FOR MUSIC PERFORMANCE ASSESSMENT. [원문](https://archives.ismir.net/ismir2020/paper/000307.pdf)

[S22] ISMIR 2020: Score-informed Networks for Music Performance Assessment. [원문](https://program.ismir2020.net/poster_6-18.html)

[S23] Understanding Visual Assessment (Students & Performers) – MakeMusic Cloud Help Center. [원문](https://help.makemusic.com/hc/en-us/articles/360026214894-Understanding-Visual-Assessment-Students-Performers)

[S24] MOSA: Music Motion With Semantic Annotation Dataset for Cross-Modal Music Processing | IEEE Journals & Magazine | IEEE Xplore. [원문](https://ieeexplore.ieee.org/abstract/document/10542439/)

[S25] MOSA: Music mOtion and Semantic Annotation dataset. [원문](https://zenodo.org/records/11393449)

[S26] LLaQo: Towards a Query-Based Coach in Expressive Music Performance Assessment. [원문](https://arxiv.org/abs/2409.08795)

[S27] Hybrid Transformers for Music Source Separation. [원문](https://doi.org/10.48550/arXiv.2211.08553)

[S28] Hybrid Transformers for Music Source Separation. [원문](https://arxiv.org/abs/2211.08553)

[S29] ISMIR 2023: MoisesDB: A Dataset for Source Separation Beyond 4 Stems. [원문](https://ismir2023program.ismir.net/poster_160.html)

[S30] Moisesdb: A dataset for source separation beyond 4-stems. [원문](https://arxiv.org/abs/2307.15913)

[S31] ISMIR 2022: Source Separation of Piano Concertos with Test-Time Adaptation. [원문](https://ismir2022program.ismir.net/poster_187.html)

[S32] Viewing how you spend your practice time – MakeMusic Cloud Help Center. [원문](https://help.makemusic.com/hc/en-us/articles/360026372513-Viewing-how-you-spend-your-practice-time)

[S33] Scan sheet music with Soundslice. [원문](https://www.soundslice.com/sheet-music-scanner/)

[S34] Tomplay - 백킹 트랙과 함께하는 인터랙티브 악보 | Tomplay. [원문](https://tomplay.com/kr)

[S35] Newzik Web | Library management and LiveScores conversions. [원문](https://newzik.com/en/web)

[S36] Using Livescores on Newzik Web : Newzik Support. [원문](https://support.newzik.com/en/support/solutions/articles/77000495897-using-livescores-on-newzik-web)

[S37] Voice Part Rehearsal App : Choraline. [원문](https://www.choraline.com/voice-part-rehearsal-app)

[S38] 뮤닛 AI - AI 음악 코칭 | MUNIT. [원문](https://munit.site/munit-ai)

[S39] 뮤닛(MUNIT) | AI 음악 분석 · 피아노·기타·보컬. [원문](https://munit.site/)

[S40] About mymusic5 | Global Sheet Music Marketplace. [원문](https://www.mymusic5.com/about-us)

[S41] US5952597A - Method and apparatus for real-time correlation of a performance to a musical score - Google Patents. [원문](https://patents.google.com/patent/US5952597)

[S42] US6107559A - Method and apparatus for real-time correlation of a performance to a musical score - Google Patents. [원문](https://patents.google.com/patent/US6107559)

[S43] US8660678B1 - Automatic score following - Google Patents. [원문](https://patents.google.com/patent/US8660678B1/en)

[S44] US20180122260A1 - Musical performance evaluation system and method - Google Patents. [원문](https://patents.google.com/patent/US20180122260A1/en)

[S45] KR20110076314A - Performance Evaluation Apparatus and Method Using Audio Feature Analysis - Google Patents. [원문](https://patents.google.com/patent/KR20110076314A/en)

[S46] Newzik | Partition numérique pour musiciens, ensembles et écoles. [원문](https://newzik.com/)

[S47] Music Score App: Collaborate with Others - Newzik. [원문](https://newzik.com/en/resources-sheet-music-app/sheet-music-collaboration-musicians)

[S48] Instruments - Tomplay Interactive Sheet Music | Tomplay. [원문](https://tomplay.com/instruments)

[S49] Choral & SATB Specialists : Choraline. [원문](https://www.choraline.com/choral-and-satb-specialists)

---

## 7. 부록: 재편집·재확인 범위

### 7.1 기존 조사와 이번 작업의 구분

이 문서는 기존 Deep Research의 본문과 인용 기록을 복원한 뒤, 사용자가 지정한 보고서 항목에 맞춰 재편집한 초안이다. 연구를 새로 실행하지 않았으며 참고문헌도 기존 조사에 연결된 49개 외부 링크를 유지했다. 같은 연구의 논문·코드·데이터·발표 페이지가 각각 포함되므로 49편의 서로 다른 연구를 뜻하지는 않는다.

이번에는 기존 출처 일부를 열어 문구와 서지정보를 확인했다. 재확인한 내용에는 full-page OMR·LEGATO 2의 발표 시점, MusicXML의 cue 정의, Matchmaker의 평가 자료, MOSA의 규모·접근 조건, MakeMusic의 평가 설정, Newzik의 Smart Annotations, 일부 특허의 공개 상태 표시, 인접 서비스의 이용·콘텐츠 지표가 포함된다. 모든 출처를 다시 읽거나 실험 결과를 재현한 것은 아니다.

Newzik 사용자 수는 기존 조사와 재확인한 공식 페이지의 값이 달라 5.1절에 차이를 기록했다. MOSA의 데이터 접근 조건은 1.5절에 재확인 내용으로 표시했다. MUNIT AI·mymusic5와 일부 특허처럼 이번에 본문을 충분히 읽지 못한 자료는 기존 조사에서 확인한 범위로 구분했다. 기존 조사 문장은 별도 파일 `orchi_research_source_archive.md`에 보존했다.

### 7.2 문장과 형식 편집

한국어 문장은 im-not-ai 저장소에 공개된 Humanize Korean 지침과 Quick Rules를 읽고 다듬었다. 설치형 플러그인이나 별도 CLI를 실행한 것은 아니다. 기술 용어, 논문·제품·특허명, 요구사항 ID, 수치·날짜·출처는 문장 교정 대상에서 제외했다. 자료를 재확인해 수정한 사항과 문체를 다듬은 사항은 구분했다.

- 편집 지침: [Humanize Korean](https://raw.githubusercontent.com/epoko77-ai/im-not-ai/main/codex/skills/humanize-korean/SKILL.md)
- 세부 규칙: [Quick Rules](https://raw.githubusercontent.com/epoko77-ai/im-not-ai/main/.claude/skills/humanize-korean/references/quick-rules.md)

목차는 제목과 계층만 남겼고 본문 heading으로 이동하는 내부 URL은 넣지 않았다. 참고문헌의 외부 원문 링크는 유지했다. 연구 결과, 제품의 공식 소개, 기획서의 요구, 조사자의 설계 제안을 서로 구분했으며 미검증 내용을 완료된 기능이나 확정된 성능으로 바꾸지 않았다.

**검토가 필요한 부분:** 최종 제출 전에는 미확인 출처, 국내 경쟁 서비스의 실제 지원 범위, 특허의 공식 권리 상태, 사용자 조사 결과를 보완해야 한다. 이 초안은 구현 성과 보고나 법률·시장성에 대한 확정 판단을 대신하지 않는다.
