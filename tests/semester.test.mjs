import test from "node:test";
import assert from "node:assert/strict";
import { SEMESTERS } from "../js/data/semesters.js";
import { Semester } from "../js/domain/Semester.js";
import { CalendarDate } from "../js/domain/CalendarDate.js";

const named = (semester, name) => semester.sessions.find((date) => semester.milestoneOf(date) === name)?.iso;

test("26-2학기 실제 사례: 10/7 마지막, 10/26 재개회", () => {
  const semester = new Semester({
    id: "t", name: "t", firstSession: "2026-09-02",
    midterm: { start: "2026-10-20", end: "2026-10-26" }, final: { start: "2026-12-15", end: "2026-12-21" }, events: [],
  });
  assert.equal(named(semester, "휴회 전 마지막"), "2026-10-07");
  assert.equal(named(semester, "재개회"), "2026-10-26");
});

test("27-1학기 세션 날짜 (공휴일 5/3, 5/5 포함)", () => {
  const semester = new Semester(SEMESTERS[0]);
  assert.deepEqual(semester.sessions.map((date) => date.iso.slice(5)), [
    "03-03", "03-08", "03-10", "03-15", "03-17", "03-22", "03-24", "03-29", "03-31", "04-05", "04-07",
    "04-26", "04-28", "05-03", "05-05", "05-10", "05-12", "05-17", "05-19", "05-24", "05-26", "05-31", "06-02",
  ]);
  assert.equal(named(semester, "OT"), "2027-03-03");
});

test("27-2학기 휴회 전후, 추석과 대체공휴일에도 세션", () => {
  const semester = new Semester(SEMESTERS[1]);
  assert.equal(named(semester, "휴회 전 마지막"), "2027-10-06");
  assert.equal(named(semester, "재개회"), "2027-10-25");
  assert.ok(semester.isSession(CalendarDate.parse("2027-09-15")));
  assert.ok(semester.isSession(CalendarDate.parse("2027-10-04")));
});

test("날짜: 요일, 달 넘김, 잘못된 날짜", () => {
  assert.equal(CalendarDate.parse("2027-03-03").weekdayName, "수");
  assert.equal(CalendarDate.parse("2027-12-31").firstOfNextMonth.iso, "2028-01-01");
  assert.throws(() => CalendarDate.parse("2027-02-30"), RangeError);
});
