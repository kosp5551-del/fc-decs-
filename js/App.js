import { DATABASE_URL } from "./config.js";
import { SEMESTERS } from "./data/semesters.js";
import { Semester } from "./domain/Semester.js";
import { LocalStore } from "./storage/LocalStore.js";
import { FirebaseStore } from "./storage/FirebaseStore.js";
import { PlanRepository, PlanError } from "./PlanRepository.js";
import { Router } from "./Router.js";
import { el } from "./ui/dom.js";
import { SemesterMap } from "./ui/SemesterMap.js";
import { MemberCalendarView, OverviewCalendarView } from "./ui/CalendarView.js";
import { SessionDialog, CompareDialog, MemberDialog, HelpDialog, RoomDialog } from "./ui/dialogs.js";

const STATUS_TEXT = {
  local: "이 브라우저에만 저장돼요",
  connecting: "연결 중",
  online: "실시간 공유 중",
  offline: "연결이 끊겼어요. 다시 연결하는 중",
};

/** 각 부품을 연결하고 화면을 그립니다. */
export class App {
  static ROOM_KEY = "fcdecs.room";
  #router = new Router();
  #semesters = SEMESTERS.map((data) => new Semester(data));
  #store;
  #repository;
  #ui;
  #toastTimer;

  constructor(root) {
    const $ = (id) => root.getElementById(id);
    this.#ui = {
      semester: $("semester"), tabs: $("tabs"), summary: $("summary"), map: $("map"), page: $("page"), calendar: $("calendar"),
      status: $("status"), share: $("share"), exportButton: $("export"), importButton: $("import"),
      importFile: $("import-file"), toast: $("toast"),
    };
  }

  start() {
    const ui = this.#ui;
    ui.semester.append(...this.#semesters.map(({ id, name }) => el("option", { value: id }, name)));
    if (!DATABASE_URL) {
      this.#open(new LocalStore());
      return;
    }
    const room = this.#router.room || localStorage.getItem(App.ROOM_KEY) || "";
    if (RoomDialog.isValid(room)) this.#openRoom(room);
    else {
      new RoomDialog({
        createCode: () => PlanRepository.createId(),
        onReady: (code) => this.#openRoom(code),
      }).open();
    }
  }

  #openRoom(room) {
    localStorage.setItem(App.ROOM_KEY, room);
    this.#router.replace({ room });
    this.#ui.share.hidden = false;
    // 다른 일정표 링크를 같은 탭에 붙여 넣으면 처음부터 다시 엽니다.
    this.#router.addEventListener("change", () => {
      if (this.#router.room && this.#router.room !== room) location.reload();
    });
    this.#open(new FirebaseStore(DATABASE_URL, room));
  }

  #open(store) {
    this.#store = store;
    this.#repository = new PlanRepository(store);
    const ui = this.#ui;
    ui.semester.addEventListener("change", () => this.#router.go({ semester: ui.semester.value }));
    ui.exportButton.addEventListener("click", () => this.#export());
    ui.importButton.addEventListener("click", () => ui.importFile.click());
    ui.importFile.addEventListener("change", () => this.#import());
    ui.share.addEventListener("click", () => this.#share());
    store.addEventListener("change", () => this.#render());
    store.addEventListener("status", () => this.#render());
    this.#router.addEventListener("change", () => this.#render());
    this.#render();
    store.connect();
  }

  get #semester() {
    return this.#semesters.find(({ id }) => id === this.#router.semesterId) ?? this.#semesters[0];
  }

  #render() {
    const { status } = this.#store;
    this.#ui.status.textContent = STATUS_TEXT[status];
    this.#ui.status.dataset.status = status;
    this.#ui.semester.value = this.#semester.id;
    if (status === "connecting") {
      this.#ui.calendar.replaceChildren(el("p", { class: "loading" }, "일정을 불러오는 중이에요."));
      return;
    }

    const focusedDate = document.activeElement?.dataset?.date;
    const member = this.#repository.memberById(this.#router.memberId);
    this.#renderTabs(member);
    this.#renderSummary(member);
    const options = { semester: this.#semester, repository: this.#repository };
    const view = member
      ? new MemberCalendarView({ ...options, member, onSelect: (date) => this.#edit(member, date) })
      : new OverviewCalendarView({ ...options, onSelect: (date) => this.#compare(date) });
    // 이용자 페이지에서는 화면의 강조색이 그 사람의 색으로 바뀝니다.
    this.#ui.page.className = member ? `member-${member.color}` : "";
    this.#ui.map.replaceChildren(new SemesterMap({
      semester: this.#semester, view, onJump: (date) => this.#jumpTo(date),
    }).render());
    this.#ui.calendar.replaceChildren(view.render());
    if (focusedDate) this.#focusDate(focusedDate);
  }

  #renderTabs(current) {
    const { sessions } = this.#semester;
    const tab = (label, href, selected, className = "", count = "") =>
      el("a", { href, class: `tab ${className}`, "aria-current": selected && "page" },
        el("span", { class: "tab-name" }, label), count && el("span", { class: "tab-count" }, count));
    this.#ui.tabs.replaceChildren(
      tab("전체 보기", this.#router.hrefFor({ page: "" }), !current),
      ...this.#repository.members.map((member) =>
        tab(member.name, this.#router.hrefFor({ page: member.id }), member.id === current?.id, `member-${member.color}`,
          `${this.#writtenCount(member)}/${sessions.length}`)),
      el("button", { type: "button", class: "add-member", onclick: () => this.#addMember() }, "+ 이용자 추가"));
  }

  #renderSummary(member) {
    const { sessions } = this.#semester;
    let line = "이용자를 추가하면 각자의 페이지가 생겨요.";
    if (member) {
      line = `세션 ${sessions.length}회 중 ${this.#writtenCount(member)}회를 적었어요. 날짜를 눌러 적어 보세요.`;
    } else if (this.#repository.members.length > 0) {
      line = `세션 ${sessions.length}회의 계획을 모아 봤어요. 날짜를 누르면 서로 비교할 수 있어요.`;
    }
    this.#ui.summary.replaceChildren(
      el("h1", {}, member ? `${member.name}의 계획` : "전체 보기"),
      el("p", {}, line),
      el("div", { class: "summary-actions" },
        member && el("button", { type: "button", class: "quiet-button", onclick: () => this.#editMember(member) }, "이용자 수정"),
        el("button", { type: "button", class: "help-button", onclick: () => new HelpDialog().open() }, "사용 방법")));
  }

  #writtenCount(member) {
    return this.#semester.sessions.filter((date) => !this.#repository.entryOf(member.id, date).isEmpty).length;
  }

  #jumpTo(date) {
    this.#ui.calendar.querySelector(`[data-date="${date.iso}"]`)?.scrollIntoView({ block: "center" });
    this.#focusDate(date.iso);
  }

  #focusDate(iso) {
    this.#ui.calendar.querySelector(`[data-date="${iso}"]`)?.focus({ preventScroll: true });
  }

  #edit(member, date) {
    const dialog = new SessionDialog({ repository: this.#repository, member, date });
    // 저장하면 달력을 새로 그리므로, 보던 날짜로 키보드 위치를 돌려놓습니다.
    dialog.root.addEventListener("close", () => this.#focusDate(date.iso));
    dialog.open();
  }

  #compare(date) {
    new CompareDialog({
      repository: this.#repository, date, hrefForMember: (member) => this.#router.hrefFor({ page: member.id }),
    }).open();
  }

  #addMember() {
    new MemberDialog({ repository: this.#repository, onSaved: (member) => this.#router.go({ page: member.id }) }).open();
  }

  #editMember(member) {
    new MemberDialog({ repository: this.#repository, member, onRemoved: () => this.#router.go({ page: "" }) }).open();
  }

  async #share() {
    const url = `${location.origin}${location.pathname}#room=${this.#router.room}`;
    try {
      await navigator.clipboard.writeText(url);
      this.#toast("초대 링크를 복사했어요. 학회원에게만 보내 주세요.");
    } catch {
      prompt("이 링크를 복사해 학회원에게 보내 주세요.", url);
    }
  }

  #export() {
    const blob = new Blob([JSON.stringify(this.#repository.exportData(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    el("a", { href: url, download: "fc-decs-일정-백업.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async #import() {
    const [file] = this.#ui.importFile.files;
    if (!file) return;
    try {
      if (!confirm("파일 내용을 지금 일정에 합칠까요? 같은 이용자의 같은 날짜는 파일 내용으로 바뀌어요.")) return;
      await this.#repository.importData(JSON.parse(await file.text()));
      this.#toast("파일 내용을 합쳤어요.");
    } catch (error) {
      console.error(error);
      this.#toast(error instanceof PlanError ? error.message : "파일을 가져오지 못했어요. 백업 파일과 인터넷 연결을 확인해 주세요.");
    } finally {
      this.#ui.importFile.value = "";
    }
  }

  #toast(message) {
    clearTimeout(this.#toastTimer);
    this.#ui.toast.textContent = message;
    this.#toastTimer = setTimeout(() => { this.#ui.toast.textContent = ""; }, 5000);
  }
}
