/** 주소의 # 뒤에 참여 코드, 학기, 보고 있는 페이지를 담습니다. # 뒤는 서버로 전송되지 않습니다. */
export class Router extends EventTarget {
  constructor() {
    super();
    addEventListener("hashchange", () => this.dispatchEvent(new Event("change")));
  }

  get #params() { return new URLSearchParams(location.hash.slice(1)); }

  get room() { return this.#params.get("room") ?? ""; }
  get semesterId() { return this.#params.get("semester") ?? ""; }
  get memberId() { return this.#params.get("page") ?? ""; }

  hrefFor(changes) {
    const params = this.#params;
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    return `#${params}`;
  }

  go(changes) { location.hash = this.hrefFor(changes); }
  replace(changes) { history.replaceState(null, "", this.hrefFor(changes)); }
}
