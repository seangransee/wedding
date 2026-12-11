import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  autoOpenProgramIndex,
  currentProgramIndex,
  formatProgramMinutes,
  parseProgram,
  parseProgramListItem,
  parseProgramNotice,
  parseProgramTime,
  parseProgramLink,
  personalizeProgram,
  programLinkDue,
  programMinutes,
  programPhotosDue,
  programMomentAt,
  unpluggedNoticeDue,
  weddingPartyRoles,
} from "./program.ts";

test("parseProgramTime reads 12-hour times and carries past midnight", () => {
  assert.equal(parseProgramTime("4:30 pm"), 16 * 60 + 30);
  assert.equal(parseProgramTime("12:00 pm"), 12 * 60);
  assert.equal(parseProgramTime("11:55 PM"), 23 * 60 + 55);
  assert.equal(parseProgramTime("12:15 am"), 24 * 60 + 15);
  assert.equal(parseProgramTime("9 pm"), 21 * 60);
  assert.equal(parseProgramTime("soon"), null);
  assert.equal(parseProgramTime("13:00 pm"), null);
});

test("parseProgram reads titles, times, subtitles and details", () => {
  const items = parseProgram(`### Ceremony
5:00 pm

### Band
8:30 pm
Set 1

Toasts
and cake.

![The band](/program/band.webp)
`);
  assert.deepEqual(items, [
    { title: "Ceremony", time: "5:00 pm", startMinutes: 1020, subtitle: [], details: [] },
    {
      title: "Band",
      time: "8:30 pm",
      startMinutes: 1230,
      subtitle: ["Set 1"],
      details: [
        { type: "text", text: "Toasts and cake." },
        { type: "image", alt: "The band", src: "/program/band.webp" },
      ],
    },
  ]);
  assert.throws(() => parseProgram("### Oops\nNo time here"));
});

test("parseProgramLink reads the link and its note", () => {
  assert.deepEqual(parseProgramLink("[Share your photos](https://example.com/album)\n\nAdd them\nany time."), {
    label: "Share your photos",
    href: "https://example.com/album",
    note: "Add them any time.",
  });
  assert.deepEqual(parseProgramLink(readFileSync("content/program-photos.md", "utf8")).label, "Share your photos");
  assert.throws(() => parseProgramLink("Share your photos"));
});

test("the photo album bar shows from 5:30 pm on the wedding day, and ever after", () => {
  assert.equal(programPhotosDue(programMomentAt(17 * 60 + 29).getTime()), false);
  assert.equal(programPhotosDue(programMomentAt(17 * 60 + 30).getTime()), true);
  assert.equal(programPhotosDue(programMomentAt(25 * 60).getTime()), true);
  assert.equal(programPhotosDue(new Date("2026-12-01T00:00:00Z").getTime()), false);
  assert.equal(programPhotosDue(new Date("2027-01-01T00:00:00Z").getTime()), true);
});

test("the View the program link shows from 4:30 pm until midnight on the wedding day", () => {
  assert.equal(programLinkDue(programMomentAt(16 * 60 + 29).getTime()), false);
  assert.equal(programLinkDue(programMomentAt(16 * 60 + 30).getTime()), true);
  assert.equal(programLinkDue(programMomentAt(23 * 60 + 59).getTime()), true);
  assert.equal(programLinkDue(programMomentAt(24 * 60).getTime()), false);
  assert.equal(programLinkDue(new Date("2026-12-12T22:30:00Z").getTime()), true);
  assert.equal(programLinkDue(new Date("2026-12-01T00:00:00Z").getTime()), false);
  assert.equal(programLinkDue(new Date("2027-01-01T00:00:00Z").getTime()), false);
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
  assert.equal(currentProgramIndex(items, new Date("2026-12-13T06:00:00Z")), 2); // midnight: still the last event
  assert.equal(currentProgramIndex(items, new Date("2026-12-13T08:00:00Z")), -1); // 2 am: over
  assert.equal(currentProgramIndex(items, new Date("2026-12-11T23:10:00Z")), -1); // the day before
  assert.equal(programMinutes(new Date("2026-12-13T07:00:00Z")), 25 * 60); // 1 am that night
});

test("autoOpenProgramIndex opens the first event before the evening starts, and while it runs", () => {
  const items = parseProgram("### Seating\n4:30 pm\n\nMeet them.\n\n### Ceremony\n5:00 pm\n\nVows.\n");
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-07T18:00:00Z")), 0); // days before
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-12T22:00:00Z")), 0); // 4:00 pm
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-12T22:59:00Z")), 0); // 4:59 pm
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-12T23:00:00Z")), 1); // 5:00 pm: ceremony
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-14T00:00:00Z")), -1); // after
});

test("autoOpenProgramIndex opens the event now, or the next one when now has no details", () => {
  const items = parseProgram(
    "### Seating\n4:30 pm\n\n### Ceremony\n5:00 pm\n\nVows.\n\n### Cocktails\n5:30 pm\n\nDrinks.\n\n### Break\n10:00 pm\n\n### End\n12:00 am\n",
  );
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-12T22:00:00Z")), 1); // 4:00 pm: seating has no details
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-12T22:30:00Z")), 1); // 4:30 pm: ceremony
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-12T23:29:00Z")), 1); // 5:29 pm: ceremony
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-12T23:30:00Z")), 2); // 5:30 pm: cocktails
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-13T04:10:00Z")), -1); // 10:10 pm: break, nothing next
  assert.equal(autoOpenProgramIndex(items, new Date("2026-12-14T00:00:00Z")), -1); // another day
});

test("programMomentAt and formatProgramMinutes agree with the Chicago clock", () => {
  const items = parseProgram("### A\n4:30 pm\n\n### B\n5:00 pm\n");
  assert.equal(programMomentAt(16 * 60 + 45).toISOString(), "2026-12-12T22:45:00.000Z");
  assert.equal(programMinutes(programMomentAt(25 * 60)), 25 * 60);
  assert.equal(currentProgramIndex(items, programMomentAt(17 * 60)), 1);
  assert.equal(formatProgramMinutes(16 * 60 + 45), "4:45 PM");
  assert.equal(formatProgramMinutes(24 * 60), "12:00 AM");
  assert.equal(formatProgramMinutes(12 * 60 + 5), "12:05 PM");
});

test("parseProgramListItem reads roles, notes and paw prints", () => {
  assert.deepEqual(parseProgramListItem("- Officiant: Stephanie Nader"), {
    label: "Officiant",
    names: ["Stephanie Nader"],
    note: "",
    paw: false,
    vegetarian: false,
  });
  assert.deepEqual(parseProgramListItem("- Mavis Lorimer {paw} — The family dog"), {
    label: "",
    names: ["Mavis Lorimer"],
    note: "The family dog",
    paw: true,
    vegetarian: false,
  });
  assert.equal(parseProgramListItem("- Caprese Skewer {veg} — Mozzarella").vegetarian, true);
  assert.equal(parseProgramListItem("- Caprese Skewer {veg} — Mozzarella").names[0], "Caprese Skewer");
  assert.deepEqual(parseProgramListItem("- *On Friendship*, by Robert Johnson — Read by Connie"), {
    label: "",
    names: ["*On Friendship*, by Robert Johnson"],
    note: "Read by Connie",
    paw: false,
    vegetarian: false,
  });
});

test("weddingPartyRoles groups by title in order, plural when shared, without the officiant", () => {
  const roles = weddingPartyRoles([
    { name: "Steph", title: "Officiant" },
    { name: "Andrew", title: "Best Man" },
    { name: "Mark", title: "Groomsman" },
    { name: "Natalie", title: "Bridesmaid" },
    { name: "Alec", title: "Groomsman" },
    { name: "Alanna", title: "Bridesmaid" },
  ]);
  assert.deepEqual(
    roles.map((role) => [role.label, role.names]),
    [
      ["Best Man", ["Andrew"]],
      ["Groomsmen", ["Mark", "Alec"]],
      ["Bridesmaids", ["Natalie", "Alanna"]],
    ],
  );
});

test("parseProgram builds headings, merged role lists and notices", () => {
  const [ceremony] = parseProgram(
    "### Ceremony\n5:00 pm\n\n> Unplugged\n>\n> Phones away.\n\n#### Party\n\n{wedding-party}\n\n- Ring Bearer: Nala {paw}\n\n- Ann — Aunt\n",
    {
      weddingParty: [{ label: "Best Man", names: ["Andrew"], note: "", paw: false, vegetarian: false }],
    },
  );
  assert.deepEqual(
    ceremony.details.map((detail) => detail.type),
    ["notice", "heading", "list", "list"],
  );
  assert.deepEqual(ceremony.details[0], { type: "notice", title: "Unplugged", body: ["Phones away."] });
  const roles = ceremony.details[2];
  assert.ok(roles.type === "list" && roles.style === "roles");
  assert.deepEqual(
    roles.items.map((item) => item.label),
    ["Best Man", "Ring Bearer"],
  );
  // A role already in the wedding party is replaced (picking up the paw), not repeated, and moves to where it's listed.
  const [withNala] = parseProgram("### C\n5:00 pm\n\n{wedding-party}\n\n- Ring Bearer: Nala {paw}\n", {
    weddingParty: weddingPartyRoles([
      { name: "Andrew", title: "Best Man" },
      { name: "Nala", title: "Ring Bearer" },
      { name: "Cole", title: "Ring Bearer Minder" },
    ]),
  });
  const merged = withNala.details[0];
  assert.ok(merged.type === "list");
  assert.deepEqual(
    merged.items.map((item) => [item.label, item.names, item.paw]),
    [
      ["Best Man", ["Andrew"], false],
      ["Ring Bearer Minder", ["Cole"], false],
      ["Ring Bearer", ["Nala"], true],
    ],
  );
  const [columns] = parseProgram("### C\n5:00 pm\n\nLeft\n- Ann — Aunt\n\nRight\n- Bob — Uncle\n");
  assert.deepEqual(
    columns.details.map((detail) => (detail.type === "list" ? detail.caption : null)),
    ["Left", "Right"],
  );
  assert.deepEqual(parseProgram("### C\n5:00 pm\n\n[Meet the wedding party](/#wedding-party)\n")[0].details, [
    { type: "link", label: "Meet the wedding party", href: "/#wedding-party" },
  ]);
  // Without a wedding party to fill it, the directive drops out.
  assert.deepEqual(parseProgram("### C\n5:00 pm\n\n{wedding-party}\n")[0].details, []);
  assert.deepEqual(parseProgramNotice("## Unplugged\n\nPhones away.\n"), { title: "Unplugged", body: ["Phones away."] });
});

test("unpluggedNoticeDue until 5:30 pm on the wedding day", () => {
  assert.equal(unpluggedNoticeDue(new Date("2026-11-29T12:00:00Z").getTime()), true); // weeks before
  assert.equal(unpluggedNoticeDue(new Date("2026-12-12T23:29:00Z").getTime()), true); // 5:29 pm
  assert.equal(unpluggedNoticeDue(new Date("2026-12-12T23:30:00Z").getTime()), false); // 5:30 pm
});

test("personalizeProgram swaps the entrées for each person's choice and dietary notes", () => {
  const menu = parseProgram(
    [
      "### Cocktail Hour",
      "5:30 pm",
      "",
      "- Caprese Skewers {veg} — Mozzarella",
      "",
      "### Dinner",
      "6:30 pm",
      "",
      "#### Entrée",
      "",
      "- Filet {beef} — Truffle mash",
      "- Whitefish {fish} — Farro",
      "- Gnocchi {veg} — Spinach",
    ].join("\n"),
  );
  const [cocktails, dinner] = menu;
  assert.equal(cocktails.details[0].type === "list" && cocktails.details[0].items[0].meal, undefined);
  const entrees = dinner.details[1];
  assert.ok(entrees.type === "list");
  assert.deepEqual(entrees.items.map((item) => item.meal), ["beef", "fish", "vegetarian"]);
  assert.equal(entrees.items[0].names[0], "Filet");

  // Logged out or nothing chosen: the full menu.
  assert.deepEqual(personalizeProgram(menu, []), menu);
  assert.deepEqual(personalizeProgram(menu, [{ name: "Sean", meal: null, dietaryNotes: " " }]), menu);

  const personal = personalizeProgram(menu, [
    { name: "Sean Gransee", meal: "fish", dietaryNotes: "" },
    { name: "Lexi\nLorimer", meal: "fish", dietaryNotes: "No shellfish,\nplease.\n\nThanks" },
    { name: "Guest 3", meal: null, dietaryNotes: "Gluten free" },
  ]);
  assert.deepEqual(personal[0], cocktails);
  const selections = personal[1].details[1];
  assert.ok(selections.type === "selections");
  assert.deepEqual(
    selections.items.map((person) => [person.name, person.dish?.names[0] ?? null, person.dietaryNotes]),
    [
      ["Sean Gransee", "Whitefish", ""],
      ["Lexi Lorimer", "Whitefish", "No shellfish, please. Thanks"],
      ["Guest 3", null, "Gluten free"],
    ],
  );

  // A party of one: their choice, no name.
  const alone = personalizeProgram(menu, [{ name: null, meal: "beef", dietaryNotes: "" }])[1].details[1];
  assert.ok(alone.type === "selections");
  assert.deepEqual(
    alone.items.map((person) => [person.name, person.dish?.names[0] ?? null]),
    [[null, "Filet"]],
  );
});
