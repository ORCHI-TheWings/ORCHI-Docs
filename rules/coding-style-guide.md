# 코딩 스타일 가이드

파트별로 사용하는 언어와 프레임워크에 맞는 스타일 가이드를 정하고, 포매터와 린터로 자동 검사합니다.
CI에서 린터를 통과한 PR만 병합합니다. GitHub의 강제 적용 상태는 [팀 협업 규칙](team-workflow.md)을 참고합니다.

## 파트별 기준

| 파트                                  | 스타일 가이드                                                                                            | 포매터                        | 린터                             |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------- | -------------------------------- |
| BE (Java + Spring Boot)               | [Google Java Style](https://google.github.io/styleguide/javaguide.html)                                  | Spotless + google-java-format | Checkstyle (`google_checks.xml`) |
| FE (TypeScript + React Native + Expo) | [Google TypeScript Style](https://google.github.io/styleguide/tsguide.html), 팀 FE 스타일 가이드(Notion) | Prettier 3                    | ESLint + `eslint-config-expo`    |
| AI (Python)                           | [Google Python Style](https://google.github.io/styleguide/pyguide.html)                                  | Ruff (`ruff format`)          | Ruff (`ruff check`) + mypy       |

## 실행 명령

| 파트 | 포맷 자동 정리                                                                        | CI와 동일한 검사                                                                                                          |
| ---- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| BE   | `./gradlew spotlessApply`                                                             | `./gradlew spotlessCheck checkstyleMain checkstyleTest`                                                                   |
| FE   | `npm run format`                                                                      | `npm run format:check && npm run lint && npm run typecheck`                                                               |
| AI   | `uv run --locked ruff format src tests && uv run --locked ruff check --fix src tests` | `uv run --locked ruff format --check src tests && uv run --locked ruff check src tests && uv run --locked mypy src tests` |

명령은 각 파트 저장소의 루트에서 실행합니다.

## CI 병합 기준

| 저장소   | 병합 필수 체크                       |
| -------- | ------------------------------------ |
| Backend  | `pr-title`, `be-lint`, `be-test`     |
| Frontend | `pr-title`, `fe-lint`, `fe-test`     |
| Docs     | `pr-title`, `docs-lint`              |
| AI       | 없음. 위 검사 명령을 직접 실행합니다 |

## 규칙 예외와 변경

- BE: `checkstyle-suppressions.xml`에 팀이 합의한 예외만 둡니다. 현재는 테스트 코드의 Javadoc·메서드명 규칙만 제외합니다.
- AI: mypy는 `strict` 모드이며, 타입 스텁이 없는 라이브러리(`copisteria`, `tesserocr`, `starlette`)에만 `ignore_missing_imports`를 사용합니다.
- 규칙을 바꾸려면 PR로 설정 파일과 이 문서를 함께 수정하고, 큰 변경은 [ADR](../adr/0000-template.md)로 남깁니다.
