import { CalendarDate } from "./domain/CalendarDate.js";
import { Member, MEMBER_COLOR_COUNT } from "./domain/Member.js";
import { SessionEntry } from "./domain/SessionEntry.js";

/** 사용자에게 그대로 보여줘도 되는 오류 */
export class PlanError extends Error {}

/** 학회원과 세션 기록을 다루는 유일한 창구 */
export class PlanRepository {
  #store;

  constructor(store) {
    this.#store = store;
  }

  static createId() {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  get members() {
    return Object.entries(this.#store.tree.get("members") ?? {})
      .map(([id, raw]) => Member.fromRaw(id, raw))
      .filter(Boolean)
      .sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  }

  memberById(id) { return this.members.find((member) => member.id === id) ?? null; }

  entryOf(memberId, date) {
    return SessionEntry.fromRaw(this.#store.tree.get(`entries/${memberId}/${date.iso}`));
  }

  async addMember(rawName) {
    const name = this.#validName(rawName);
    const member = new Member({ id: PlanRepository.createId(), name, color: this.#nextColor(), createdAt: Date.now() });
    await this.#store.update({ [`members/${member.id}`]: member.toRaw() });
    return member;
  }

  async renameMember(id, rawName) {
    const member = this.memberById(id);
    if (!member) throw new PlanError("이미 삭제된 이용자예요.");
    const name = this.#validName(rawName, id);
    await this.#store.update({ [`members/${id}`]: { ...member.toRaw(), name } });
  }

  async removeMember(id) {
    await this.#store.update({ [`members/${id}`]: null, [`entries/${id}`]: null });
  }

  async saveEntry(memberId, date, fields) {
    if (!this.memberById(memberId)) throw new PlanError("이미 삭제된 이용자예요.");
    const entry = new SessionEntry({ ...fields, updatedAt: Date.now() });
    await this.#store.update({ [`entries/${memberId}/${date.iso}`]: entry.isEmpty ? null : entry.toRaw() });
  }

  exportData() {
    const members = {};
    const entries = {};
    for (const member of this.members) {
      members[member.id] = member.toRaw();
      entries[member.id] = this.#store.tree.get(`entries/${member.id}`) ?? {};
    }
    return { app: "fc-decs-planner", version: 1, members, entries };
  }

  /** 백업 파일을 지금 데이터에 합칩니다. 같은 이용자의 같은 날짜는 파일 내용으로 바뀝니다. */
  async importData(data) {
    if (data?.app !== "fc-decs-planner" || data.version !== 1) throw new PlanError("이 플래너의 백업 파일이 아니에요.");
    const changes = {};
    for (const [id, rawMember] of Object.entries(data.members ?? {})) {
      const member = /^[0-9a-f]{24}$/.test(id) ? Member.fromRaw(id, rawMember) : null;
      if (!member) continue;
      changes[`members/${id}`] = member.toRaw();
      for (const [iso, rawEntry] of Object.entries(data.entries?.[id] ?? {})) {
        try { CalendarDate.parse(iso); } catch { continue; }
        const entry = SessionEntry.fromRaw(rawEntry);
        if (!entry.isEmpty) changes[`entries/${id}/${iso}`] = entry.toRaw();
      }
    }
    if (Object.keys(changes).length === 0) throw new PlanError("파일에 가져올 내용이 없어요.");
    await this.#store.update(changes);
  }

  /** 아직 안 쓴 색을 먼저 고릅니다. */
  #nextColor() {
    const used = new Set(this.members.map((member) => member.color));
    const free = Array.from({ length: MEMBER_COLOR_COUNT }, (_, index) => index).find((index) => !used.has(index));
    return free ?? this.members.length % MEMBER_COLOR_COUNT;
  }

  #validName(rawName, ownId = null) {
    const name = Member.cleanName(rawName);
    if (!name) throw new PlanError("이름을 입력해 주세요.");
    if (this.members.some((member) => member.id !== ownId && member.name === name)) {
      throw new PlanError("같은 이름이 이미 있어요. 구분되는 이름으로 적어 주세요.");
    }
    return name;
  }
}
