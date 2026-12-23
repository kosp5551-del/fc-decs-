import { el } from "./dom.js";

/**
 * 한 학기를 한 줄로 압축한 지도. 세로 한 칸이 한 주이고, 위는 월요일, 아래는 수요일입니다.
 * 누르면 달력의 그 날짜로 갑니다. 달력과 내용이 같아 화면 낭독기와 Tab 이동에서는 뺍니다.
 */
export class SemesterMap {
  constructor({ semester, view, onJump }) {
    this.semester = semester;
    this.view = view;
    this.onJump = onJump;
  }

  render() {
    const weeks = [];
    const last = this.semester.final.end;
    for (let monday = this.semester.firstSession.monday; !monday.isAfter(last); monday = monday.addDays(7)) {
      weeks.push(monday);
    }
    return el("div", { class: "map", "aria-hidden": "true" }, weeks.map((monday, index) => {
      const { month } = monday.addDays(2); // 달이 걸친 주는 수요일 기준
      const isNewMonth = index === 0 || month !== weeks[index - 1].addDays(2).month;
      return el("div", { class: "map-week" },
        el("span", { class: "map-month" }, isNewMonth ? `${month}월` : ""),
        [monday, monday.addDays(2)].map((date) => this.#renderCell(date)));
    }));
  }

  #renderCell(date) {
    if (this.semester.isSession(date)) {
      const fill = this.view.fillOf(date);
      return el("button", {
        type: "button",
        tabindex: "-1",
        class: `map-cell map-session${fill > 0 ? " map-filled" : ""}`,
        style: `--fill: ${Math.round(30 + fill * 70)}%`,
        title: date.label,
        onclick: () => this.onJump(date),
      }, String(date.day));
    }
    if (this.semester.isExam(date)) return el("span", { class: "map-cell map-exam" }, "시험");
    if (this.semester.isBreak(date)) return el("span", { class: "map-cell map-break" }, "휴회");
    return el("span", { class: "map-cell" });
  }
}
