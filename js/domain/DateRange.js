import { CalendarDate } from "./CalendarDate.js";

/** 시작일과 종료일을 모두 포함하는 기간 */
export class DateRange {
  constructor(start, end) {
    if (end.isBefore(start)) throw new RangeError("종료일이 시작일보다 빠릅니다.");
    this.start = start;
    this.end = end;
    Object.freeze(this);
  }

  static parse({ start, end = start }) {
    return new DateRange(CalendarDate.parse(start), CalendarDate.parse(end));
  }

  contains(date) { return !date.isBefore(this.start) && !date.isAfter(this.end); }

  *[Symbol.iterator]() {
    for (let date = this.start; !date.isAfter(this.end); date = date.addDays(1)) yield date;
  }
}
