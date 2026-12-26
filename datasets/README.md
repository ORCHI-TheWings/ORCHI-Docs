# 인식 실험 자료

악보 인식(OMR) 모델 실험에 쓰는 입력 자료를 둔다. 저작권이 만료된 자료만 올린다(`rules/team-workflow.md`).

## `imslp_parts/`: IMSLP 악보 스캔

[IMSLP](https://imslp.org)에서 손으로 받은 옛 판본 악보다. 파트보가 중심이고 총보도 있다. 인식이 어려운 입력(오래된 판각, 얼룩, 도장, 연필 표시)을 모으는 용도다. 곡별 폴더에 두고 파일명은 IMSLP에서 받은 그대로 둔다. 파일명 앞의 `IMSLP` 뒤 숫자가 IMSLP 파일 번호다.

### `imslp_parts/beethoven_sym5/`: 베토벤 교향곡 5번 Op.67

| 파일                                                    | 내용                                                    | 쪽수 |
| ------------------------------------------------------- | ------------------------------------------------------- | ---- |
| `IMSLP440395-PMLP01586-Flutes.pdf`                      | 플루트 파트. 판 번호 2662.R. 도장과 연필 연습 기호 있음 | 14   |
| `IMSLP575956-PMLP1586-beethoven-hummel_symf-05_cel.pdf` | 훔멜 편곡판의 첼로 파트. 관현악 원곡 파트와 음이 다르다 | 8    |

정답 파일은 아직 없다. 플루트 파트는 OpenScore Orchestra 코퍼스([Hauptstimme](https://github.com/MarkGotham/Hauptstimme))의 총보 인코딩에서 뽑아 맞출 수 있다. 판본이 달라 슬러와 쉼표 묶음은 어긋날 수 있다.

### `imslp_parts/tchaikovsky_sym6/`: 차이콥스키 교향곡 6번 Op.74

Jurgenson 판 총보 228쪽이다. 원본 PDF가 GitHub 파일 크기 한도를 넘어 둘로 나눴다.

| 파일                                                          | 내용           | 쪽수 |
| ------------------------------------------------------------- | -------------- | ---- |
| `IMSLP933210-PMLP2511-Tchaikovsky-Op74-Jurgenson-19097-1.pdf` | 총보 1~118쪽   | 118  |
| `IMSLP933210-PMLP2511-Tchaikovsky-Op74-Jurgenson-19097-2.pdf` | 총보 119~228쪽 | 110  |
