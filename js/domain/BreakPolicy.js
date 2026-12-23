import { DateRange } from "./DateRange.js";

/**
 * 시험 휴회 규칙: 시험이 시작하는 주와 그 앞 주, 모두 2주(월~일)를 쉽니다.
 * 예) 26-2학기 중간시험 10/20 시작 → 10/7 마지막 세션, 10/26 재개회
 */
export class BreakPolicy {
  constructor(weeks = 2) {
    this.weeks = weeks;
  }

  rangeFor(exam) {
    const examMonday = exam.start.monday;
    return new DateRange(examMonday.addDays(-7 * (this.weeks - 1)), examMonday.addDays(6));
  }
}
