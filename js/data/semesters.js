/**
 * 서강대 2027학년도 학사일정 (2026-12-24 확인)
 * https://www.sogang.ac.kr/ko/academic-support/calendar?tab=0
 * 공휴일은 학사일정에 없어 따로 넣었습니다. 공휴일에도 세션은 진행합니다.
 *
 * kind: exam(시험) | holiday(공휴일·휴가) | festival(축제) | info(기타)
 * end를 생략하면 하루짜리 일정입니다.
 */
export const SEMESTERS = [
  {
    id: "2027-1",
    name: "2027년 1학기",
    firstSession: "2027-03-03",
    midterm: { start: "2027-04-20", end: "2027-04-26" },
    final: { start: "2027-06-15", end: "2027-06-21" },
    events: [
      { start: "2027-03-01", label: "삼일절", kind: "holiday" },
      { start: "2027-03-02", label: "개강", kind: "info" },
      { start: "2027-03-02", end: "2027-03-08", label: "수강 변경", kind: "info" },
      { start: "2027-03-11", label: "개강미사", kind: "info" },
      { start: "2027-03-25", end: "2027-03-26", label: "부활절휴가", kind: "holiday" },
      { start: "2027-03-29", label: "수강취소 마감", kind: "info" },
      { start: "2027-04-18", label: "개교기념일", kind: "info" },
      { start: "2027-05-01", label: "노동절", kind: "holiday" },
      { start: "2027-05-03", label: "노동절 대체공휴일", kind: "holiday" },
      { start: "2027-05-05", label: "어린이날", kind: "holiday" },
      { start: "2027-05-13", label: "부처님오신날", kind: "holiday" },
      { start: "2027-05-20", end: "2027-05-21", label: "개교기념 축제", kind: "festival" },
      { start: "2027-06-06", label: "현충일", kind: "holiday" },
      { start: "2027-06-22", label: "여름방학", kind: "info" },
    ],
  },
  {
    id: "2027-2",
    name: "2027년 2학기 (가안)",
    firstSession: "2027-09-01",
    midterm: { start: "2027-10-20", end: "2027-10-26" },
    final: { start: "2027-12-15", end: "2027-12-21" },
    events: [
      { start: "2027-09-01", label: "개강", kind: "info" },
      { start: "2027-09-01", end: "2027-09-07", label: "수강 변경", kind: "info" },
      { start: "2027-09-09", label: "개강미사", kind: "info" },
      { start: "2027-09-14", end: "2027-09-16", label: "추석 연휴", kind: "holiday" },
      { start: "2027-09-20", end: "2027-09-24", label: "서강문화제", kind: "festival" },
      { start: "2027-09-28", label: "수강취소 마감", kind: "info" },
      { start: "2027-10-03", label: "개천절", kind: "holiday" },
      { start: "2027-10-04", label: "개천절 대체공휴일", kind: "holiday" },
      { start: "2027-10-09", label: "한글날", kind: "holiday" },
      { start: "2027-10-11", label: "한글날 대체공휴일", kind: "holiday" },
      { start: "2027-12-22", label: "겨울방학", kind: "info" },
    ],
  },
];
