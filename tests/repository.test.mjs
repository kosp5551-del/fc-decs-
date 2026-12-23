import test from "node:test";
import assert from "node:assert/strict";
import { PlanRepository, PlanError } from "../js/PlanRepository.js";
import { LocalStore } from "../js/storage/LocalStore.js";
import { DataTree } from "../js/storage/DataTree.js";
import { CalendarDate } from "../js/domain/CalendarDate.js";

class FakeStorage {
  #data = new Map();
  getItem(key) { return this.#data.get(key) ?? null; }
  setItem(key, value) { this.#data.set(key, value); }
}
const open = (storage = new FakeStorage()) => {
  const store = new LocalStore(storage);
  store.connect();
  return new PlanRepository(store);
};
const day = CalendarDate.parse("2027-03-03");

test("6명을 추가하면 색이 겹치지 않고 각자 내용이 분리된다", async () => {
  const repository = open();
  for (const name of ["가", "나", "다", "라", "마", "바"]) await repository.addMember(name);
  const { members } = repository;
  assert.equal(new Set(members.map(({ color }) => color)).size, 6);
  await repository.saveEntry(members[0].id, day, { title: "OT" });
  assert.equal(repository.entryOf(members[0].id, day).title, "OT");
  assert.ok(repository.entryOf(members[1].id, day).isEmpty);
});

test("빈 이름과 중복 이름은 거절한다", async () => {
  const repository = open();
  await repository.addMember("가");
  await assert.rejects(repository.addMember("  "), PlanError);
  await assert.rejects(repository.addMember(" 가 "), PlanError);
});

test("두 탭이 번갈아 저장해도 서로 지우지 않는다", async () => {
  const storage = new FakeStorage();
  const [first, second] = [open(storage), open(storage)];
  await first.addMember("가");
  await second.addMember("나");
  assert.equal(open(storage).members.length, 2);
});

test("이용자를 지우면 내용도 지워지고, 빈 내용 저장은 삭제다", async () => {
  const repository = open();
  const member = await repository.addMember("가");
  await repository.saveEntry(member.id, day, { title: "A" });
  await repository.saveEntry(member.id, day, {});
  assert.deepEqual(repository.exportData().entries[member.id], {});
  await repository.removeMember(member.id);
  assert.equal(repository.members.length, 0);
  await assert.rejects(repository.saveEntry(member.id, day, { title: "A" }), PlanError);
});

test("백업을 다른 브라우저에 합치고, 엉뚱한 파일은 거절한다", async () => {
  const [source, target] = [open(), open()];
  const member = await source.addMember("가");
  await source.saveEntry(member.id, day, { host: "가", title: "OT", content: "소개" });
  await target.addMember("나");
  await target.importData(JSON.parse(JSON.stringify(source.exportData())));
  assert.equal(target.members.length, 2);
  assert.equal(target.entryOf(member.id, day).content, "소개");
  await assert.rejects(target.importData({ hello: 1 }), PlanError);
});

test("깨진 저장 데이터가 있어도 열린다", () => {
  const storage = new FakeStorage();
  storage.setItem(LocalStore.KEY, "{broken");
  assert.equal(open(storage).members.length, 0);
  assert.equal(storage.getItem(`${LocalStore.KEY}.broken`), "{broken");
});

test("위험한 경로는 막는다", () => {
  assert.throws(() => new DataTree().set("__proto__/x", 1), TypeError);
});
