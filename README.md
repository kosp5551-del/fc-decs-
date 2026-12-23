# FC DECS 세션 플래너

학회원들이 각자 페이지에서 학기 세션(주최자, 세션명, 내용)을 짜고, 한 달력에서 비교하는 웹페이지입니다.

## 세션 날짜 규칙

- 매주 월·수에 진행합니다. 공휴일에도 진행합니다.
- 중간시험이 시작하는 주와 그 앞 주, 2주를 쉽니다.
- 기말 전 마지막 세션도 같은 규칙으로 계산한 **가안**입니다.

학기 날짜는 `js/data/semesters.js`, 휴회 규칙은 `js/domain/BreakPolicy.js`에서 고칩니다.

## 비용

두 서비스 모두 결제수단을 등록하지 않고 씁니다.

- **GitHub Pages**: 공개 저장소는 무료입니다.
- **Firebase Spark 요금제**: 저장 1GB, 월 다운로드 10GB, 동시 접속 100명까지 무료입니다. 한도를 넘으면 청구되지 않고 멈춥니다. **Blaze 요금제로 업그레이드하지 마세요.**

## 1. 웹에 올리기 (GitHub Pages)

1. 이 코드를 `main` 브랜치에 올립니다.
2. 저장소의 Settings → Pages에서 Source를 `Deploy from a branch`, 브랜치를 `main`, 폴더를 `/ (root)`로 고르고 저장합니다.

## 2. 6명이 함께 쓰기 (Firebase)

지금은 `js/config.js`에 데이터베이스가 연결되어 있습니다. 주소를 비우면 적은 내용이 **각자의 브라우저에만** 저장됩니다. 새로 연결할 때는 이렇게 합니다.

1. [Firebase 콘솔](https://console.firebase.google.com)에서 프로젝트를 만듭니다. Google Analytics는 끕니다.
2. Realtime Database를 만들고 **잠금 모드**로 시작합니다.
3. 규칙 탭에 `database.rules.json` 내용을 통째로 붙여 넣고 게시합니다.
4. 데이터 탭에 보이는 `https://…` 주소를 `js/config.js`의 `DATABASE_URL`에 넣고 올립니다.
5. 페이지를 열어 "새 일정표 만들기"를 누르고, "초대 링크 복사"로 학회원에게 링크를 보냅니다.

로그인이 없어서 **초대 링크를 가진 사람은 누구나 모든 페이지를 읽고 고칠 수 있습니다.** 링크를 공개된 곳에 올리지 말고, 가끔 "백업 저장"을 눌러 두세요.

## 코드 구조

| 클래스 | 역할 |
|---|---|
| `CalendarDate`, `DateRange` | 날짜와 기간 계산 |
| `BreakPolicy` | 시험 휴회 규칙 |
| `Semester` | 학기의 세션 날짜와 학사일정 |
| `Member`, `SessionEntry` | 이용자, 세션 기록 |
| `Store` → `LocalStore`, `FirebaseStore` | 저장 (브라우저 / 공유) |
| `PlanRepository` | 이용자와 기록의 추가, 수정, 삭제, 백업 |
| `CalendarView` → `MemberCalendarView`, `OverviewCalendarView` | 달력 화면 |
| `SemesterMap` | 한 학기를 압축한 상단 지도 |
| `Dialog` → `SessionDialog`, `CompareDialog`, `MemberDialog`, `HelpDialog`, `RoomDialog` | 입력 창 |
| `Router`, `App` | 주소 관리, 전체 연결 |

## 내 컴퓨터에서 실행

Node.js가 필요합니다. 설치할 패키지는 없습니다. `index.html`을 더블클릭하면 열리지 않습니다.

```
npm start            # http://localhost:4173, 실제 데이터베이스에 저장됨
npm run start:mock   # 가짜 Firebase로 공유 모드 시험
npm run start:local  # 이 브라우저에만 저장
npm test
```
