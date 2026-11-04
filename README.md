# ORCI Docs

합주온(ORCI) 팀의 문서 저장소입니다. 설계 문서, 팀 협업 규칙, 의사결정 기록(ADR)을 관리합니다.

| 문서                                                      | 내용                                         |
| --------------------------------------------------------- | -------------------------------------------- |
| [코딩 스타일 가이드](docs/coding-style-guide.md)          | 파트별 스타일 가이드, 포매터·린터, 실행 명령 |
| [팀 협업 규칙](docs/team-workflow.md)                     | 브랜치, 커밋, PR, 리뷰, 병합 규칙            |
| [의사결정 기록(ADR)](docs/adr/0001-coding-style-guide.md) | 중요한 기술 결정과 그 이유                   |

## 저장소 구성

| 저장소   | 내용                                              |
| -------- | ------------------------------------------------- |
| Backend  | Spring Boot API 서버(`be/`) + AI 추론 서버(`ai/`) |
| Frontend | Expo + React Native 앱                            |
| Docs     | 이 저장소                                         |

제출 서류 원본(Word·PDF)은 Google Drive로 공유하고, 저장소에는 Markdown 문서만 둡니다.

## 문서 포맷과 린트

Node.js 22에서 다음 명령을 실행합니다.

```bash
npm ci
npm run format
npm run format:check
npm run lint
```
