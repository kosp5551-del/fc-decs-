const DAY_MS = 86_400_000;
const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

/** 시간대 영향을 받지 않는 불변 날짜. 내부는 항상 UTC 자정입니다. */
export class CalendarDate {
  #ms;

  constructor(ms) {
    this.#ms = ms;
    Object.freeze(this);
  }

  static parse(iso) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!match) throw new TypeError(`잘못된 날짜: ${iso}`);
    const date = new CalendarDate(Date.UTC(+match[1], +match[2] - 1, +match[3]));
    if (date.iso !== iso) throw new RangeError(`없는 날짜: ${iso}`);
    return date;
  }

  /** 사용자의 현지 달력 기준 오늘 */
  static today(now = new Date()) {
    return new CalendarDate(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }

  get iso() { return new Date(this.#ms).toISOString().slice(0, 10); }
  get year() { return new Date(this.#ms).getUTCFullYear(); }
  get month() { return new Date(this.#ms).getUTCMonth() + 1; }
  get day() { return new Date(this.#ms).getUTCDate(); }
  /** 월요일 0 ~ 일요일 6 */
  get weekday() { return (new Date(this.#ms).getUTCDay() + 6) % 7; }
  get weekdayName() { return WEEKDAYS[this.weekday]; }
  get label() { return `${this.month}월 ${this.day}일 (${this.weekdayName})`; }
  get monday() { return this.addDays(-this.weekday); }
  get firstOfMonth() { return this.addDays(1 - this.day); }
  get firstOfNextMonth() { return new CalendarDate(Date.UTC(this.year, this.month, 1)); }

  addDays(count) { return new CalendarDate(this.#ms + count * DAY_MS); }
  isBefore(other) { return this.iso < other.iso; }
  isAfter(other) { return this.iso > other.iso; }
  equals(other) { return this.iso === other.iso; }
}
