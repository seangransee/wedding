import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { currentProgramIndex, parseProgram, parseProgramTime, programMinutes } from "./program.ts";

test("parseProgramTime reads 12-hour times and carries past midnight", () => {
  assert.equal(parseProgramTime("4:30 pm"), 16 * 60 + 30);
  assert.equal(parseProgramTime("12:00 pm"), 12 * 60);
  assert.equal(parseProgramTime("11:55 PM"), 23 * 60 + 55);
  assert.equal(parseProgramTime("12:15 am"), 24 * 60 + 15);
  assert.equal(parseProgramTime("9 pm"), 21 * 60);
  assert.equal(parseProgramTime("soon"), null);
  assert.equal(parseProgramTime("13:00 pm"), null);
});

test("parseProgram reads titles, times and notes", () => {
  const items = parseProgram(`### Ceremony
5:00 pm

### Dinner
6:30 pm

Toasts
and cake.

Dancing.
`);
  assert.deepEqual(items, [
    { title: "Ceremony", time: "5:00 pm", startMinutes: 1020, notes: [] },
    { title: "Dinner", time: "6:30 pm", startMinutes: 1110, notes: ["Toasts and cake.", "Dancing."] },
  ]);
  assert.throws(() => parseProgram("### Oops\nNo time here"));
});

test("content/program.md parses in time order", () => {
  const items = parseProgram(readFileSync("content/program.md", "utf8"));
  assert.ok(items.length > 0);
  items.slice(1).forEach((item, index) => assert.ok(item.startMinutes >= items[index].startMinutes, item.title));
});

test("currentProgramIndex follows Chicago time on the wedding day", () => {
  const items = parseProgram("### A\n4:30 pm\n\n### B\n5:00 pm\n\n### C\n11:55 pm\n");
  // Chicago is UTC-6 in December.
  assert.equal(currentProgramIndex(items, new Date("2026-12-12T22:29:00Z")), -1); // 4:29 pm
  assert.equal(currentProgramIndex(items, new Date("2026-12-12T22:30:00Z")), 0); // 4:30 pm
  assert.equal(currentProgramIndex(items, new Date("2026-12-12T23:10:00Z")), 1); // 5:10 pm
  assert.equal(currentProgramIndex(items, new Date("2026-12-13T05:58:00Z")), 2); // 11:58 pm
  assert.equal(currentProgramIndex(items, new Date("2026-12-13T06:00:00Z")), -1); // midnight: over
  assert.equal(currentProgramIndex(items, new Date("2026-12-11T23:10:00Z")), -1); // the day before
  assert.equal(programMinutes(new Date("2026-12-13T07:00:00Z")), 25 * 60); // 1 am that night
});
