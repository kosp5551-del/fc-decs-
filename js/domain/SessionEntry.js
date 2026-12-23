const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** 한 학회원이 한 세션 날짜에 적은 내용 */
export class SessionEntry {
  static MAX = Object.freeze({ host: 40, title: 80, content: 2000 });

  constructor({ host = "", title = "", content = "", off = false, updatedAt = 0 } = {}) {
    this.host = text(host, SessionEntry.MAX.host);
    this.title = text(title, SessionEntry.MAX.title);
    this.content = text(content, SessionEntry.MAX.content);
    this.off = off === true;
    this.updatedAt = Number(updatedAt) || 0;
    Object.freeze(this);
  }

  static fromRaw(raw) { return new SessionEntry(raw && typeof raw === "object" ? raw : {}); }

  get isEmpty() { return !this.off && !this.host && !this.title && !this.content; }

  toRaw() {
    return { host: this.host, title: this.title, content: this.content, off: this.off, updatedAt: this.updatedAt };
  }
}
