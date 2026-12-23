import { el } from "./dom.js";
import { CalendarDate } from "../domain/CalendarDate.js";
import { DateRange } from "../domain/DateRange.js";

/** 달력의 뼈대. 세션 칸 안에 무엇을 그릴지는 자식 클래스가 정합니다. */
export class CalendarView {
  constructor({ semester, repository, onSelect }) {
    this.semester = semester;
    this.repository = repository;
    this.onSelect = onSelect;
  }

  /** @returns {{ body: Node[], summary: string }} */
  describeSession(_date) { throw new Error("describeSession()을 구현해야 합니다."); }

  /** 그 날짜가 얼마나 채워졌는지 0~1 */
  fillOf(_date) { throw new Error("fillOf()를 구현해야 합니다."); }

  render() {
    return el("div", { class: "calendar" }, this.semester.months.map((month) => this.#renderMonth(month)));
  }

  #renderMonth(first) {
    const last = first.firstOfNextMonth.addDays(-1);
    const heading = `month-${first.iso}`;
    return el("section", { class: "month", "aria-labelledby": heading },
      el("h2", { id: heading }, `${first.month}월 `, el("span", {}, String(first.year))),
      el("div", { class: "weekdays", "aria-hidden": "true" }, [..."월화수목금토일"].map((name) => el("span", {}, name))),
      el("div", { class: "days" },
        Array.from({ length: first.weekday }, () => el("div", { class: "day blank" })),
        [...new DateRange(first, last)].map((date) => this.#renderDay(date)),
        Array.from({ length: 6 - last.weekday }, () => el("div", { class: "day blank" }))));
  }

  #renderDay(date) {
    const events = this.semester.eventsOn(date);
    const isSession = this.semester.isSession(date);
    const isBreak = this.semester.isBreak(date);
    const milestone = this.semester.milestoneOf(date);
    // 여러 날 이어지는 일정은 첫날, 그 달 1일, 세션 날에만 이름을 적습니다.
    const isLabelled = ({ range }) => range.start.equals(date) || date.day === 1 || isSession;
    const labelled = events.filter(isLabelled);
    const bars = events.filter((event) => event.kind !== "info" && !event.range.start.equals(event.range.end));
    if (isBreak) bars.unshift({ label: "휴회", kind: "rest", range: this.semester.breakRange });
    const texts = labelled.filter((event) => !bars.includes(event));
    const isBreakStart = isBreak && date.equals(this.semester.breakRange.start);

    const classes = ["day", ...new Set(events.map((event) => `has-${event.kind}`))];
    if (isSession) classes.push("session");
    if (date.weekday > 4) classes.push("weekend");
    if (date.equals(CalendarDate.today())) classes.push("today");
    if (!isSession && labelled.length === 0 && !isBreakStart) classes.push("quiet");

    const head = el("span", { class: "day-head" },
      el("time", { datetime: date.iso }, String(date.day), el("span", { class: "day-weekday" }, ` ${date.weekdayName}`)),
      milestone && el("span", { class: "milestone" }, milestone));
    const labels = [
      ...bars.map((event) => CalendarView.#renderBar(event, date, isLabelled(event) || date.weekday === 0)),
      ...texts.map((event) => el("span", { class: `event ${event.kind}` }, event.label)),
    ];
    if (!isSession) return el("div", { class: classes.join(" ") }, head, labels);

    const { body, summary } = this.describeSession(date);
    return el("button", {
      type: "button",
      class: classes.join(" "),
      "data-date": date.iso,
      "aria-label": [date.label, milestone, ...labelled.map((event) => event.label), summary].filter(Boolean).join(", "),
      onclick: () => this.onSelect(date),
    }, head, labels, body);
  }

  /** 여러 날 이어지는 일정을 옆 칸과 붙는 띠로 그립니다. */
  static #renderBar({ label, kind, range }, date, isLabelled) {
    const classes = ["bar", kind];
    if (range.start.equals(date)) classes.push("bar-start");
    if (range.end.equals(date)) classes.push("bar-end");
    return el("span", { class: classes.join(" ") }, isLabelled ? label : "\u00a0");
  }
}

/** 이용자 한 명의 페이지 */
export class MemberCalendarView extends CalendarView {
  constructor(options) {
    super(options);
    this.member = options.member;
  }

  fillOf(date) { return this.repository.entryOf(this.member.id, date).isEmpty ? 0 : 1; }

  describeSession(date) {
    const entry = this.repository.entryOf(this.member.id, date);
    if (entry.isEmpty) return { body: [el("span", { class: "slot empty" }, "+ 세션 적기")], summary: "비어 있음" };
    const content = entry.content && el("span", { class: "entry-content" }, entry.content);
    if (entry.off) {
      return { body: [el("span", { class: "slot off" }, el("span", { class: "entry-title" }, "휴회"), content)], summary: "휴회" };
    }
    return {
      body: [el("span", { class: "slot" },
        el("span", { class: "entry-title" }, entry.title || "세션명 미정"),
        el("span", { class: "entry-host" }, entry.host || "주최자 미정"),
        content)],
      summary: `${entry.title || "세션명 미정"}, 주최 ${entry.host || "미정"}`,
    };
  }
}

/** 모두의 계획을 한 달력에 겹쳐 보는 페이지 */
export class OverviewCalendarView extends CalendarView {
  #itemsOn(date) {
    return this.repository.members
      .map((member) => ({ member, entry: this.repository.entryOf(member.id, date) }))
      .filter(({ entry }) => !entry.isEmpty);
  }

  fillOf(date) { return this.#itemsOn(date).length / Math.max(1, this.repository.members.length); }

  describeSession(date) {
    const items = this.#itemsOn(date);
    if (items.length === 0) return { body: [el("span", { class: "placeholder" }, "아직 없음")], summary: "작성한 사람 없음" };
    return {
      body: [el("span", { class: "stack" }, items.map(({ member, entry }) =>
        el("span", { class: `stack-item member-${member.color}` },
          el("b", {}, member.name), ` ${entry.off ? "휴회" : entry.title || "세션명 미정"}`)))],
      summary: `${items.length}명 작성`,
    };
  }
}
