import { el } from "./dom.js";
import { Dialog } from "./Dialog.js";
import { Member } from "../domain/Member.js";
import { SessionEntry } from "../domain/SessionEntry.js";
import { PlanError } from "../PlanRepository.js";

const field = (label, control) => el("label", { class: "field" }, el("span", {}, label), control);

/** 세션 하나를 적는 창 */
export class SessionDialog extends Dialog {
  #original;

  constructor({ repository, member, date }) {
    super(date.label, { sheet: true });
    this.root.classList.add(`member-${member.color}`);
    this.repository = repository;
    this.member = member;
    this.date = date;
    this.#original = repository.entryOf(member.id, date);
    const entry = this.#original;

    this.host = el("input", { type: "text", maxlength: SessionEntry.MAX.host, list: "host-names", autocomplete: "off" });
    this.title = el("input", { type: "text", maxlength: SessionEntry.MAX.title, autocomplete: "off" });
    this.content = el("textarea", { rows: 6, maxlength: SessionEntry.MAX.content });
    this.off = el("input", { type: "checkbox" });
    this.host.value = entry.host;
    this.title.value = entry.title;
    this.content.value = entry.content;
    this.off.checked = entry.off;

    this.form.append(
      el("p", { class: "dialog-note owner" }, `${member.name}의 계획`),
      field("세션 주최자", this.host),
      field("세션명", this.title),
      field("세션 내용", this.content),
      el("label", { class: "check" }, this.off, "이 날은 휴회"),
      el("datalist", { id: "host-names" }, repository.members.map(({ name }) => el("option", { value: name }))),
      this.errorBox,
      el("footer", {},
        !entry.isEmpty && el("button", { type: "button", class: "danger-button", onclick: () => this.#clear() }, "내용 지우기"),
        el("button", { type: "submit", class: "primary-button" }, "저장")));
  }

  get #draft() {
    return new SessionEntry({
      host: this.host.value, title: this.title.value, content: this.content.value, off: this.off.checked,
    });
  }

  get isDirty() {
    const draft = this.#draft;
    return ["host", "title", "content", "off"].some((key) => draft[key] !== this.#original[key]);
  }

  async submit() {
    return this.isDirty ? this.#save(this.#draft) : true;
  }

  async #save(entry) {
    const latest = this.repository.entryOf(this.member.id, this.date);
    if (latest.updatedAt !== this.#original.updatedAt
      && !confirm("작성하는 동안 다른 사람이 이 날짜를 고쳤어요. 내 내용으로 덮어쓸까요?")) return false;
    await this.repository.saveEntry(this.member.id, this.date, entry);
    return true;
  }

  #clear() {
    if (confirm(`${this.date.label} 내용을 지울까요?`)) this.run(() => this.#save(new SessionEntry()));
  }
}

/** 한 날짜에 모두가 적은 내용을 비교하는 창 */
export class CompareDialog extends Dialog {
  constructor({ repository, date, hrefForMember }) {
    super(date.label, { sheet: true });
    const { members } = repository;
    this.form.append(members.length === 0
      ? el("p", {}, "이용자를 추가하면 각자의 계획을 여기서 비교할 수 있어요.")
      : el("ul", { class: "compare" }, members.map((member) => {
        const entry = repository.entryOf(member.id, date);
        return el("li", { class: `member-${member.color}` },
          el("a", { href: hrefForMember(member), onclick: () => this.close() }, member.name),
          entry.isEmpty
            ? el("p", { class: "placeholder" }, "아직 안 적었어요")
            : [
              el("p", { class: "entry-title" }, entry.off ? "휴회" : entry.title || "세션명 미정"),
              !entry.off && el("p", { class: "entry-host" }, `주최 ${entry.host || "미정"}`),
              entry.content && el("p", { class: "entry-content" }, entry.content),
            ]);
      })));
  }
}

/** 이용자를 추가하거나 이름을 바꾸는 창 */
export class MemberDialog extends Dialog {
  constructor({ repository, member = null, onSaved = () => {}, onRemoved = () => {} }) {
    super(member ? "이용자 수정" : "이용자 추가");
    this.repository = repository;
    this.member = member;
    this.onSaved = onSaved;
    this.onRemoved = onRemoved;
    this.name = el("input", { type: "text", maxlength: Member.MAX_NAME, autocomplete: "off" });
    this.name.value = member?.name ?? "";
    this.form.append(field("이름", this.name), this.errorBox,
      el("footer", {},
        member && el("button", { type: "button", class: "danger-button", onclick: () => this.#remove() }, "페이지 삭제"),
        el("button", { type: "submit", class: "primary-button" }, member ? "저장" : "추가")));
  }

  async submit() {
    if (this.member) await this.repository.renameMember(this.member.id, this.name.value);
    else this.onSaved(await this.repository.addMember(this.name.value));
  }

  #remove() {
    if (!confirm(`${this.member.name}의 페이지와 적은 내용을 모두 삭제할까요? 되돌릴 수 없어요.`)) return;
    this.run(async () => {
      await this.repository.removeMember(this.member.id);
      this.onRemoved();
    });
  }
}

/** 사용 방법을 알려주는 창 */
export class HelpDialog extends Dialog {
  static #STEPS = [
    ["내 이름 누르기", "이용자 목록에서 내 이름을 누르면 내 페이지가 열려요. 이름이 이미 있으면 새로 추가하지 마세요."],
    ["날짜 누르기", "점선으로 된 “+ 세션 적기” 칸을 누르면 입력창이 열려요. 세션은 월·수에 있고, 휴회 기간에는 칸이 없어요."],
    ["세 칸 적기", [
      ["세션 주최자", "그날 세션을 맡는 사람. 예: 홍길동"],
      ["세션명", "세션 제목. 예: 재무제표 읽는 법"],
      ["세션 내용", "진행 순서, 다룰 주제, 준비물 등을 자유롭게"],
    ]],
    ["저장 누르기", "저장을 눌러야 다른 사람에게도 보여요. 아직 못 정한 칸은 비워 두고 나중에 채워도 돼요."],
    ["전체 보기로 비교하기", "“전체 보기”에서 모두의 계획을 볼 수 있어요. 날짜를 누르면 그날 계획을 나란히 비교해요."],
  ];

  constructor() {
    super("사용 방법", { sheet: true });
    this.form.append(
      el("ol", { class: "steps" }, HelpDialog.#STEPS.map(([title, detail]) => el("li", {},
        el("h3", {}, title),
        Array.isArray(detail)
          ? el("dl", {}, detail.map(([term, text]) => [el("dt", {}, term), el("dd", {}, text)]).flat())
          : el("p", {}, detail)))),
      el("p", { class: "dialog-note" }, "고치려면 적은 날짜를 다시 누르세요. 그날 쉬자는 의견이면 “이 날은 휴회”에 체크하세요."),
      el("p", { class: "dialog-note" }, "로그인이 없어서 다른 사람 페이지도 고쳐져요. 내 페이지에만 적고, 링크는 학회 밖으로 보내지 마세요."));
  }
}

/** 공유 모드에서 참여 코드가 없을 때 뜨는 창 */
export class RoomDialog extends Dialog {
  constructor({ createCode, onReady }) {
    super("일정표 열기");
    this.onReady = onReady;
    this.code = el("input", { type: "text", autocomplete: "off", spellcheck: "false" });
    this.form.querySelector("header button").remove();
    this.form.append(
      el("p", { class: "dialog-note" }, "학회원에게 받은 링크로 들어오면 이 창은 뜨지 않아요."),
      field("참여 코드 또는 받은 링크", this.code),
      this.errorBox,
      el("footer", {},
        el("button", { type: "button", onclick: () => this.run(() => onReady(createCode())) }, "새 일정표 만들기"),
        el("button", { type: "submit", class: "primary-button" }, "열기")));
  }

  static isValid(code) { return /^[0-9a-f]{24}$/.test(code); }

  requestClose() {} // 코드 없이는 쓸 수 없으므로 닫지 않습니다.

  async submit() {
    const value = this.code.value.trim();
    const code = /room=([0-9a-f]+)/.exec(value)?.[1] ?? value;
    if (!RoomDialog.isValid(code)) throw new PlanError("참여 코드가 맞지 않아요. 받은 링크를 통째로 붙여 넣어 보세요.");
    this.onReady(code);
  }
}
