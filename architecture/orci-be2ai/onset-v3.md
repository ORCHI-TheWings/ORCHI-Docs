# 연주 시작 시점 보정 결과 연동안

## 백엔드에서 지금 받는 데이터

[DIRECT v2 계약](ai-backend-spec.md)의 NOTE와 CUE에 기둥 방향과 출처를 추가한다. 버전과 결과 파일 수는 유지한다. 워커는 성공 이벤트의 result로 score.musicxml, metadata.json, notation.json의 위치를 알린다. 백엔드는 notation.json을 읽는다. 이 문서의 v3는 AI의 시점 보정 알고리즘 버전이다. 큐 메시지와 notation.json의 schemaVersion은 2다.

인식 결과에서 parts[].measures[].elements[]의 beatOffset은 **마디 시작부터 4분음표 단위로 센 시간**이다. duration도 같은 단위다. 예를 들어 6/8박자에서 8분음표 하나는 0.5다. 마디 시작은 0이고, 위치를 모른다는 뜻으로 0을 쓰지 않는다.

| 경로                                       | 읽는 방법                                                                                                                   |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| jobId, versionId                           | 동일한 인식 작업과 악보 버전인지 대조한다. 재시도 결과는 성공 이벤트의 attempt와 저장 경로로 구분한다.                      |
| pages[]                                    | fileOrder와 page로 원본 쪽을 구분한다. page 생략 시 0이다. width와 height는 원본 픽셀 크기다.                               |
| parts[]                                    | partIndex는 0부터 시작한다. scorePartId는 요청과 연결한 파트 ID다.                                                          |
| measures[]                                 | stableKey로 마디를 찾는다. playOrder는 재생 순서이고 displayNumber는 인쇄 번호다.                                           |
| measures[].sourcePosition                  | fileOrder와 page가 원본 쪽을 가리킨다. bbox는 좌상단 기준 픽셀 x, y, width, height이며 미확정이면 null이다.                 |
| elements[]                                 | stableKey로 요소를 찾는다. 음표의 성부와 오선은 valuePayload.voice, valuePayload.staff다. 원소 순서로 키를 추측하지 않는다. |
| elements[].sourcePosition.bbox, confidence | 현재 요소별 위치와 신뢰도는 null일 수 있다. 보정 후보의 확률을 이 필드로 대체하지 않는다.                                   |

## 음표별 기둥 방향과 출처

신규 판독의 `parts[].measures[].elements[].valuePayload`에서 읽는다. 다음은 같은 음표의 MusicXML과 JSON 중 기둥 관련 부분이다.

```xml
<note id="orchi-recovered-stem-1">
  <pitch><step>G</step><octave>4</octave></pitch>
  <duration>1</duration>
  <voice>1</voice>
  <type>quarter</type>
  <stem>up</stem>
  <staff>1</staff>
</note>
```

```json
{
  "voice": 1,
  "staff": 1,
  "stem": "up",
  "stemSource": "recovered"
}
```

| 판독 상태                    | MusicXML                                                  | stem             | stemSource |
| ---------------------------- | --------------------------------------------------------- | ---------------- | ---------- |
| Copista가 이미 기록한 방향   | `<stem>up</stem>` 또는 `<stem>down</stem>`                | up 또는 down     | original   |
| 이미지에서 보완한 방향       | 같은 stem 요소와 음표의 `orchi-recovered-stem-` 접두사 ID | up 또는 down     | recovered  |
| 명시된 양방향 또는 기둥 없음 | `<stem>double</stem>` 또는 `<stem>none</stem>`            | double 또는 none | original   |
| 미확정                       | stem 생략                                                 | null             | null       |

- original에는 Copista가 빔에서 추정해 원래 XML에 쓰는 방향도 포함한다. recovered는 기존 방향이 없고 음표 머리 옆 세로선이 뚜렷할 때만 쓴다. 겹치는 선이나 근거가 약한 음표는 미확정으로 둔다.
- 화음 구성음과 꾸밈음도 각 음의 값을 읽는다. 성부 번호나 이웃 음표로 방향을 임의 지정하지 않는다. REST와 SYMBOL에는 두 필드를 추가하지 않는다.
- 기존 저장 결과를 재전송할 때는 필드가 빠질 수 있다. 두 필드가 없으면 미확정으로 처리한다. XML의 note id는 문서 내부 출처 표식이며 백엔드 연결 키로 쓰지 않는다. 원본의 stableKey를 유지한다.
- 기둥 정보는 기본 인식 출력에서 읽는다. 아래 시점 보정 제안에는 중복 저장하지 않는다. 별도 제안이 없어도 음표별 기둥 정보는 사용할 수 있다.

## 추가로 검토할 데이터

실험용 변환기가 같은 인식 결과에서 바뀐 시작 시점만 별도 JSON으로 내보낸다. 운영 워커가 전송하는 네 번째 파일은 아직 없다. 백엔드가 이 파일을 기다리거나, 없다는 이유로 인식 성공을 실패로 바꾸지 않는다.

[전체 JSON 예시](onset-v3.example.json)와 [JSON Schema](onset-v3.schema.json)를 함께 제공한다. 아래는 예시에서 첫 번째 변경만 발췌한 것이다. 예시의 식별자는 설명용이다.

```json
{
  "schemaVersion": 1,
  "algorithm": "beadsolver-v3",
  "ticksPerQuarter": 480,
  "jobId": "019403a2-7c1e-7b3a-9f10-2f6f0c1d8e01",
  "versionId": "019403a1-11aa-7d55-8c22-6a0b7e9f4c10",
  "changes": [
    {
      "partIndex": 0,
      "measureStableKey": "m-0-3",
      "elementStableKeys": ["e-0-3-20"],
      "originalTick": 360,
      "proposedTick": 300
    }
  ]
}
```

| 필드                        | 형식                  | 의미                                                                                                  |
| --------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------- |
| schemaVersion               | 정수 1                | 보정 파일 자체의 형식 버전                                                                            |
| algorithm                   | 문자열 beadsolver-v3  | 기존 판독을 유지하며 검증된 시점만 제안하는 실험 모델                                                 |
| ticksPerQuarter             | 정수 480              | 4분음표 한 개에 해당하는 tick 수                                                                      |
| jobId, versionId            | 비어 있지 않은 문자열 | 원본 notation.json에서 복사한다. 운영 ID는 DIRECT v2 형식을 따른다.                                   |
| changes                     | 배열                  | 마디별 변경 제안만 포함한다. 빈 배열은 변경 없음이다. 실험 배치에서는 변경 없는 곡의 파일을 생략한다. |
| partIndex, measureStableKey | 0 이상 정수, 문자열   | 원본 파트와 마디를 지정한다. 현재 실험은 단일 파트 한 쪽만 지원한다.                                  |
| elementStableKeys           | 문자열 배열, 1개 이상 | 같은 시점으로 옮길 대표음과 화음 구성음의 키다. 하나의 키는 한 번만 등장한다.                         |
| originalTick, proposedTick  | 0 이상 정수           | 마디 시작 기준의 기존 시점과 제안 시점이다. 차이값이나 곡 전체 누적 시간이 아니다.                    |

## 수신 측 검증과 변환 예시

1. 같은 인식 작업, 버전, 시도의 원본에만 연결한다. 재인식하면 stableKey가 달라질 수 있다. 보정 파일에 attempt가 없으므로 원본과 같은 시도의 저장 경로임을 확인할 수 없으면 적용하지 않는다.
2. 파트와 마디를 찾고 elementStableKeys가 모두 해당 마디에 한 번씩 있는지 확인한다. 기존 beatOffset이 originalTick / 480을 소수 여섯 자리로 반올림한 값과 같은지 확인한다. 중복 키, 누락, 기존 시점 불일치가 있으면 보정 파일 전체를 보류한다.
3. 보정 미리보기에서만 proposedTick / 480을 사용한다. 예시의 360 → 300은 0.75 → 0.625다. 두 번째 변경 420 → 360은 0.875 → 0.75다. 같은 마디의 변경을 함께 검증한다. 화음의 일부만 옮기지 않는다.
4. 박자표 길이와 성부 내 새 겹침을 확인한다. 원본 MusicXML, 요소 키, 음가, 원본 좌표는 유지한다. 이 제안에는 음가 수정, 화음 분리, 헤어핀 좌표, 자동 저장 명령이 포함되지 않는다.

## 적용 범위와 검증 근거

기존 시점을 유지하고 세 번의 재탐색이 합의한 상위 후보를 검토한다. 같은 마디에서 이동량이 같은 후보끼리 점수를 비교한다. 추가 후보는 같은 오선의 다른 성부에서도 같은 시점을 지지할 때만 채택한다. 마디 길이와 새 겹침을 검사한다.

오류 집중 표본에서 87/121개가 90/121개로, 별도 표본에서 1,708/1,729개가 1,709/1,729개로 늘었다. 채점 가능한 기존 정답의 손실은 없었다. 별도 표본에서 바뀐 기호 중 두 개는 정답을 대응할 수 없었고, 검증 조건을 정하는 데 이 표본도 참고했다. 이 결과는 서비스 자동 적용의 근거로 충분하지 않다. ±3 tick 허용은 별도 평가 지표이며 출력값을 반올림하거나 120 tick 단위로 맞추지 않는다.
