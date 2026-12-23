export const MEMBER_COLOR_COUNT = 8;

/** 일정을 짜는 학회원 */
export class Member {
  static MAX_NAME = 20;

  constructor({ id, name, color, createdAt }) {
    this.id = id;
    this.name = name;
    this.color = color;
    this.createdAt = createdAt;
    Object.freeze(this);
  }

  /** 저장소에서 온 값은 믿지 않고 형태를 맞춥니다. 이름이 없으면 null */
  static fromRaw(id, raw) {
    const name = Member.cleanName(raw?.name);
    if (!name) return null;
    const color = Number.isInteger(raw.color) ? Math.abs(raw.color) % MEMBER_COLOR_COUNT : 0;
    return new Member({ id, name, color, createdAt: Number(raw.createdAt) || 0 });
  }

  static cleanName(value) {
    return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, Member.MAX_NAME) : "";
  }

  toRaw() { return { name: this.name, color: this.color, createdAt: this.createdAt }; }
}
