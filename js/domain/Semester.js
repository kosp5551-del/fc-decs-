import { CalendarDate } from "./CalendarDate.js";
import { DateRange } from "./DateRange.js";
import { BreakPolicy } from "./BreakPolicy.js";

const SESSION_WEEKDAYS = new Set([0, 2]); // 월, 수

/** 한 학기의 세션 날짜, 휴회 기간, 학사일정을 계산합니다. 공휴일에도 세션을 엽니다. */
export class Semester {
  #sessions;
  #sessionKeys;
  #events;

  constructor(data, breakPolicy = new BreakPolicy()) {
    this.id = data.id;
    this.name = data.name;
    this.midterm = DateRange.parse(data.midterm);
    this.final = DateRange.parse(data.final);
    this.breakRange = breakPolicy.rangeFor(this.midterm);
    this.firstSession = CalendarDate.parse(data.firstSession);
    /** 기말도 중간과 같은 규칙으로, 시험 2주 휴회 전날까지 세션을 엽니다. */
    this.lastDay = breakPolicy.rangeFor(this.final).start.addDays(-1);

    this.#events = [
      ...data.events.map((event) => ({ label: event.label, kind: event.kind, range: DateRange.parse(event) })),
      { label: "중간시험", kind: "exam", range: this.midterm },
      { label: "학기말시험", kind: "exam", range: this.final },
    ];
    this.#sessions = [...new DateRange(this.firstSession, this.lastDay)].filter(
      (date) => SESSION_WEEKDAYS.has(date.weekday) && !this.breakRange.contains(date),
    );
    this.#sessionKeys = new Set(this.#sessions.map((date) => date.iso));
  }

  get sessions() { return [...this.#sessions]; }

  isSession(date) { return this.#sessionKeys.has(date.iso); }
  isExam(date) { return this.midterm.contains(date) || this.final.contains(date); }
  isBreak(date) { return this.breakRange.contains(date); }
  eventsOn(date) { return this.#events.filter((event) => event.range.contains(date)); }

  /** 특별한 세션에 붙는 이름. 일반 세션이면 빈 문자열 */
  milestoneOf(date) {
    if (!this.isSession(date)) return "";
    if (date.equals(this.firstSession)) return "OT";
    const next = this.#sessions.find((session) => session.isAfter(date));
    const previous = this.#sessions.findLast((session) => session.isBefore(date));
    if (!next) return "마지막 세션";
    if (date.isBefore(this.breakRange.start) && next.isAfter(this.breakRange.end)) return "휴회 전 마지막";
    if (date.isAfter(this.breakRange.end) && previous?.isBefore(this.breakRange.start)) return "재개회";
    return "";
  }

  /** 달력에 그릴 달의 1일 목록 */
  get months() {
    const months = [];
    for (let month = this.firstSession.firstOfMonth; !month.isAfter(this.final.end); month = month.firstOfNextMonth) {
      months.push(month);
    }
    return months;
  }
}
