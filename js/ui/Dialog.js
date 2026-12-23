import { el } from "./dom.js";
import { PlanError } from "../PlanRepository.js";

/** 모든 창의 공통 동작: 열기, 닫기, 저장 중 중복 클릭 방지, 오류 표시 */
export class Dialog {
  #busy = false;

  /** sheet를 켜면 가운데 창 대신 오른쪽 패널로 엽니다. */
  constructor(title, { sheet = false } = {}) {
    this.errorBox = el("p", { class: "form-error", role: "alert" });
    this.form = el("form", { method: "dialog", novalidate: true });
    this.root = el("dialog", { "aria-label": title, class: sheet && "sheet" }, this.form);
    this.form.append(el("header", {}, el("h2", {}, title),
      el("button", { type: "button", class: "quiet-button", onclick: () => this.requestClose() }, "닫기")));
    this.root.addEventListener("cancel", (event) => {
      event.preventDefault();
      this.requestClose();
    });
    this.root.addEventListener("close", () => this.root.remove());
    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.run(() => this.submit());
    });
  }

  get isDirty() { return false; }
  async submit() {}

  open() {
    document.body.append(this.root);
    this.root.showModal();
    this.form.querySelector("input, textarea")?.focus();
  }

  close() { this.root.close(); }

  requestClose() {
    if (this.#busy) return;
    if (this.isDirty && !confirm("저장하지 않은 내용이 있어요. 닫을까요?")) return;
    this.close();
  }

  /** 작업이 끝나면 창을 닫습니다. 작업이 false를 돌려주거나 실패하면 열어 둡니다. */
  async run(task) {
    if (this.#busy) return;
    this.#busy = true;
    this.errorBox.textContent = "";
    const buttons = [...this.form.querySelectorAll("button")];
    buttons.forEach((button) => { button.disabled = true; });
    try {
      if ((await task()) !== false) this.close();
    } catch (error) {
      if (error instanceof PlanError) {
        this.errorBox.textContent = error.message;
      } else {
        console.error(error);
        this.errorBox.textContent = "저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요. 적은 내용은 그대로 있어요.";
      }
    } finally {
      this.#busy = false;
      buttons.forEach((button) => { button.disabled = false; });
    }
  }
}
