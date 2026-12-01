# 원장님 달력

김주아 원장님(@juah91-lang) 개인 달력 — 학원/개인 일정을 한 화면에서 보는 모바일 웹앱(PWA)입니다.

- 앱 주소: https://juah91-lang.github.io/my-calendar/
- GitHub Pages(정적 호스팅) + `events.json` 데이터 파일 구조
- 홈 화면에 추가하면 앱처럼 열립니다.

## 일정 넣고 고치는 방법 (피클 → git push)

`events.json` 하나만 고치면 됩니다. 저장소를 clone 해서 파일을 수정하고 push 하면 몇 분 안에(보통 1분 이내) 앱에 반영됩니다.

```powershell
git clone https://github.com/juah91-lang/my-calendar.git
# events.json 수정
git add events.json
git commit -m "일정 추가: 12월 학부모 상담"
git push
```

### events.json 형식

```json
{
  "updated": "2026-12-01T08:45:00+09:00",
  "timezone": "Asia/Seoul",
  "events": [
    {
      "id": "academy-20261205-parent-meeting",
      "title": "12월 학부모 상담",
      "start": "2026-12-05",
      "end": "2026-12-06",
      "startTime": "14:00",
      "endTime": "18:00",
      "category": "academy",
      "location": "SR영어독서학원",
      "memo": "원생 3명 학부모"
    }
  ]
}
```

| 필드 | 필수 | 설명 |
| --- | --- | --- |
| `id` | 권장 | 고유 문자열. 고칠 때 같은 id를 찾아 바꾸면 됩니다. |
| `title` | 필수 | 일정 이름 |
| `start` | 필수 | 시작 날짜 `YYYY-MM-DD` |
| `end` | 선택 | 마지막 날(포함). 여러 날 일정은 마지막 날짜까지. 하루면 생략. |
| `startTime` | 선택 | `HH:MM` (24시간). 없으면 종일 일정. |
| `endTime` | 선택 | `HH:MM` |
| `category` | 필수 | `"academy"`(학원, 파란색) 또는 `"personal"`(개인, 분홍색) |
| `location` | 선택 | 장소 |
| `memo` | 선택 | 메모. 줄바꿈 `\n` 사용 가능. |

### 주의

- `end`는 **마지막 날을 포함**합니다. (구글 캘린더는 종료일이 미포함이므로 옮길 때 하루 빼야 합니다.)
- JSON 문법(쉼표, 큰따옴표)이 틀리면 앱이 데이터를 못 읽습니다. push 전에 `python -m json.tool events.json` 로 확인하세요.
- 반영이 안 된 것처럼 보이면 앱 우상단 새로고침 버튼을 누르세요. GitHub Pages 캐시 때문에 최대 10분 정도 걸릴 수 있습니다.

## 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 뼈대 |
| `styles.css` | 모바일 우선 스타일 |
| `app.js` | 달력 렌더링, 필터, 일정 목록 |
| `events.json` | **일정 데이터 (여기만 고치면 됨)** |
| `manifest.webmanifest` | 홈 화면 추가(PWA) 설정 |
| `sw.js` | 오프라인 캐시 |
| `icons/` | 앱 아이콘 |
| `tools/make_icons.py` | 아이콘 재생성 스크립트 |

## 홈 화면에 추가 (갤럭시)

1. 휴대폰 브라우저(Chrome 또는 삼성 인터넷)에서 앱 주소를 엽니다.
2. 오른쪽 위 ⋮ (또는 ≡) → **홈 화면에 추가** / **앱 설치**를 누릅니다.
3. 이름을 확인하고 **추가**를 누르면 바탕화면 아이콘이 생깁니다. 이후엔 주소창 없이 앱처럼 열립니다.

## 보안·공개 범위

- 저장소는 **공개(public)** 상태입니다. GitHub Pages 무료 플랜은 공개 저장소만 배포할 수 있기 때문입니다.
- 주소를 아는 사람은 누구나 열람할 수 있습니다. 검색 노출을 막기 위해 `robots.txt`와 `noindex` 메타 태그를 넣어 두었습니다.
- PIN 잠금은 원장님 요청에 따라 넣지 않았습니다.
