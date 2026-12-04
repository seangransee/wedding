import assert from "node:assert/strict";
import test from "node:test";
import {
  clampAreaRect,
  compareSeatingTables,
  findOpenAreaSpot,
  currentSeats,
  findOpenTableSpot,
  fullnessStyle,
  isTableCapacity,
  makeSeatingCsv,
  minimumRoomSize,
  rectSeatSpots,
  tableSize,
  partyMatchesSearch,
  partySeats,
  resizeAreaRect,
  searchTokens,
  seatingUnits,
  shortPersonLabel,
  planChipName,
  splitPersonName,
  unitMatchesSearch,
  tableFullTitle,
  type SeatingParty,
  type SeatingTable,
  nextVersionName,
  canonicalSeatingVersion,
  normalizeVersionName,
  isUuid,
} from "./seating.ts";

function table(overrides: Partial<SeatingTable> & Pick<SeatingTable, "id">): SeatingTable {
  return {
    kind: "round",
    number: "",
    name: "",
    capacity: 12,
    x: 146,
    y: 146,
    width: 220,
    height: 220,
    createdAt: 0,
    ...overrides,
  };
}

function party(overrides: Partial<SeatingParty> & Pick<SeatingParty, "id" | "name">): SeatingParty {
  return {
    status: "yes",
    guestCount: 2,
    attendingCount: 2,
    attendees: [],
    sortOrder: overrides.id,
    tableId: null,
    assignedAt: null,
    split: false,
    people: [],
    ...overrides,
  };
}

test("counts confirmed headcount for yes, the whole invitation for maybes, and nobody for no", () => {
  assert.equal(partySeats({ status: "yes", guestCount: 4, attendingCount: 3 }), 3);
  assert.equal(partySeats({ status: "deciding", guestCount: 4, attendingCount: null }), 4);
  assert.equal(partySeats({ status: "none", guestCount: 2, attendingCount: null }), 2);
  assert.equal(partySeats({ status: "no", guestCount: 2, attendingCount: null }), 0);
});

test("colors tables as empty, filling, full, or over", () => {
  assert.equal(fullnessStyle(0, 12).tone, "empty");
  assert.equal(fullnessStyle(0, 12).label, "Empty");
  assert.equal(fullnessStyle(9, 12).label, "3 open");
  assert.equal(fullnessStyle(12, 12).tone, "full");
  assert.equal(fullnessStyle(14, 12).tone, "over");
  assert.equal(fullnessStyle(14, 12).label, "2 over");
  assert.equal(fullnessStyle(2, 2).tone, "full");
  assert.equal(fullnessStyle(1, 2).label, "1 open");
});

test("gives 10, 11, and 12 people visibly different colors", () => {
  const backgrounds = new Set([10, 11, 12].map((count) => fullnessStyle(count, 12).background));
  assert.equal(backgrounds.size, 3);
});

test("colors 11-seat tables like 12-seat ones near full", () => {
  assert.equal(fullnessStyle(11, 11).tone, "full");
  assert.equal(fullnessStyle(12, 11).label, "1 over");
  assert.equal(fullnessStyle(10, 11).background, fullnessStyle(11, 12).background);
  assert.equal(fullnessStyle(9, 11).background, fullnessStyle(10, 12).background);
});

test("accepts seats per table from 2 to 20", () => {
  assert.equal(isTableCapacity(11), true);
  assert.equal(isTableCapacity(2), true);
  assert.equal(isTableCapacity(20), true);
  assert.equal(isTableCapacity(1), false);
  assert.equal(isTableCapacity(21), false);
  assert.equal(isTableCapacity(11.5), false);
  assert.equal(isTableCapacity("11"), false);
});

test("sorts the sweetheart table first, then table numbers naturally, then unnumbered tables", () => {
  const tables = [
    table({ id: "c", number: "10" }),
    table({ id: "d", createdAt: 2 }),
    table({ id: "b", number: "2" }),
    table({ id: "e", createdAt: 1, name: "Kids" }),
    table({ id: "a", kind: "sweetheart", capacity: 2, name: "Sweetheart table" }),
  ];

  assert.deepEqual(
    tables.sort(compareSeatingTables).map((entry) => entry.id),
    ["a", "b", "c", "e", "d"],
  );
});

test("titles tables from their number and name", () => {
  assert.equal(tableFullTitle(table({ id: "a", number: "7", name: "College friends" })), "Table 7 · College friends");
  assert.equal(tableFullTitle(table({ id: "b", number: "7" })), "Table 7");
  assert.equal(tableFullTitle(table({ id: "c", name: "Kids" })), "Kids");
  assert.equal(tableFullTitle(table({ id: "d" })), "New table");
});

test("puts new tables in the first open grid spot and grows the room when it is full", () => {
  const room = { width: 1400, height: 1000 };

  assert.deepEqual(findOpenTableSpot(room, []), { x: 146, y: 146, room });
  assert.deepEqual(findOpenTableSpot(room, [{ kind: "round", x: 146, y: 146 }]), { x: 414, y: 146, room });

  const smallRoom = { width: 480, height: 360 };
  const spot = findOpenTableSpot(smallRoom, [{ kind: "round", x: 146, y: 146 }]);
  assert.equal(spot.x, 146);
  assert.ok(spot.y > 146 + 220, "new row goes below the existing table");
  assert.ok(spot.room.height >= spot.y + 110, "room grows to fit the new table");
});

test("never lets the room shrink past its tables", () => {
  assert.deepEqual(minimumRoomSize([]), { width: 480, height: 360 });
  assert.deepEqual(minimumRoomSize([{ kind: "round", x: 1218, y: 700 }]), { width: 1352, height: 834 });
});

test("keeps the room big enough for floor areas", () => {
  assert.deepEqual(minimumRoomSize([], [{ x: 900, y: 600, width: 500, height: 420 }]), { width: 1400, height: 1020 });
});

test("resizes floor areas from any edge or corner within the room", () => {
  const room = { width: 1400, height: 1000 };
  const stage = { x: 400, y: 100, width: 300, height: 200 };

  assert.deepEqual(resizeAreaRect(stage, "se", 100, 50, room), { x: 400, y: 100, width: 400, height: 250 });
  assert.deepEqual(resizeAreaRect(stage, "nw", -50, -20, room), { x: 350, y: 80, width: 350, height: 220 });
  assert.deepEqual(resizeAreaRect(stage, "e", 5000, 0, room), { x: 400, y: 100, width: 1000, height: 200 });
  assert.deepEqual(resizeAreaRect(stage, "n", 0, -500, room), { x: 400, y: 0, width: 300, height: 300 });
  // Never shrinks below the minimum size, and the opposite edge stays put.
  assert.deepEqual(resizeAreaRect(stage, "w", 1000, 0, room), { x: 660, y: 100, width: 40, height: 200 });
});

test("keeps floor areas inside the room", () => {
  const room = { width: 1400, height: 1000 };

  assert.deepEqual(clampAreaRect({ x: 1300, y: -40, width: 300, height: 200 }, room), {
    x: 1100,
    y: 0,
    width: 300,
    height: 200,
  });
  const first = findOpenAreaSpot(room, []);
  assert.deepEqual(first, { x: 490, y: 360, width: 420, height: 280 });
  const second = findOpenAreaSpot(room, [first], [{ kind: "round", x: 146, y: 146 }]);
  const overlaps = second.x < first.x + first.width + 24 && first.x < second.x + second.width + 24 &&
    second.y < first.y + first.height + 24 && first.y < second.y + second.height + 24;
  assert.equal(overlaps, false, "a new area doesn't cover an existing one");
});

test("labels seats with short names", () => {
  const holloways = party({ id: 1, name: "Jordan and Peyton Holloway + kids", guestCount: 4, attendingCount: 4 });
  const named = party({
    id: 2,
    name: "Sample Couple",
    attendees: [{ name: "Alex Sample", mealType: null, dietaryNotes: "" }],
  });

  assert.equal(shortPersonLabel(holloways, 2), "Holloway 2");
  assert.equal(shortPersonLabel(named, 1), "Alex S.");
  assert.equal(shortPersonLabel(party({ id: 3, name: "Logan Castillo", guestCount: 1, attendingCount: 1 }), 1), "Logan Castillo");
});

test("drops exact seats that no longer apply", () => {
  const tables = [table({ id: "t1" }), table({ id: "t2" })];
  const parties = [
    party({ id: 1, name: "A", tableId: "t1", attendingCount: 1, guestCount: 2 }),
    party({ id: 2, name: "B", tableId: "t2" }),
  ];
  const seats = [
    { tableId: "t1", seatNumber: 1, partyId: 1, position: 1 },
    { tableId: "t1", seatNumber: 2, partyId: 1, position: 2 }, // beyond the confirmed headcount
    { tableId: "t1", seatNumber: 3, partyId: 2, position: 1 }, // party moved to t2
    { tableId: "t2", seatNumber: 13, partyId: 2, position: 1 }, // past the table's capacity
  ];

  assert.deepEqual(currentSeats(seats, parties, tables), [seats[0]]);
});

test("matches search tokens against party and place-card names", () => {
  const sample = party({
    id: 1,
    name: "Sean and Lexi",
    attendees: [{ name: "Sean Gransee", mealType: null, dietaryNotes: "" }],
  });

  assert.equal(partyMatchesSearch(sample, searchTokens("lexi")), true);
  assert.equal(partyMatchesSearch(sample, searchTokens("  gransee  sean ")), true);
  assert.equal(partyMatchesSearch(sample, searchTokens("lexi smith")), false);
  assert.equal(partyMatchesSearch(sample, searchTokens("")), true);
});

test("exports one CSV row per person, seated people by seat, without declined guests", () => {
  const tables = [
    table({ id: "t7", number: "7", name: "College friends" }),
    table({ id: "t1", number: "1" }),
  ];
  const parties = [
    party({
      id: 1,
      name: "Sample Couple",
      tableId: "t7",
      assignedAt: 1,
      attendees: [
        { name: "Alex Sample", mealType: "vegetarian", dietaryNotes: "No mushrooms" },
        { name: "Jordan Sample", mealType: "beef", dietaryNotes: "" },
      ],
    }),
    party({ id: 2, name: "Logan Castillo", status: "deciding", guestCount: 1, attendingCount: null, tableId: "t1" }),
    party({ id: 3, name: "Declined Pair", status: "no", attendingCount: null, tableId: "t1" }),
    party({
      id: 4,
      name: "Unseated Friend",
      guestCount: 1,
      attendingCount: 1,
      attendees: [{ name: "=HYPERLINK(\"x\")", mealType: "fish", dietaryNotes: "" }],
    }),
  ];
  const seats = [{ tableId: "t7", seatNumber: 3, partyId: 1, position: 2 }];

  const rows = makeSeatingCsv({ room: { width: 1400, height: 1000 }, tables, buckets: [], parties, seats }).split("\r\n");

  assert.deepEqual(rows, [
    '"Table number","Table name","Seat","Guest","Invitation","RSVP","Meal","Dietary notes"',
    '"1","","","Logan Castillo","Logan Castillo","Maybe","",""',
    '"7","College friends","3","Jordan Sample","Sample Couple","Confirmed","Beef",""',
    '"7","College friends","","Alex Sample","Sample Couple","Confirmed","Vegetarian","No mushrooms"',
    '"","Not seated","","\'=HYPERLINK(""x"")","Unseated Friend","Confirmed","Fish",""',
  ]);
});

test("splits a party into one unit per person, named by place-card first name", () => {
  const family = party({
    id: 5,
    name: "The Rivera Family",
    guestCount: 4,
    attendingCount: 3,
    split: true,
    people: [
      { position: 1, tableId: "t1", assignedAt: 10 },
      { position: 3, tableId: "t2", assignedAt: 20 },
    ],
    attendees: [
      { name: "Maria Rivera", mealType: "fish", dietaryNotes: "" },
      { name: "Alex Rivera", mealType: null, dietaryNotes: "" },
      { name: "Alex Chen", mealType: null, dietaryNotes: "" },
    ],
  });

  const units = seatingUnits([family, party({ id: 6, name: "Whole Pair", tableId: "t1" })]);

  assert.deepEqual(
    units.map((unit) => [unit.id, unit.name, unit.tableId, partySeats(unit)]),
    [
      ["5:1", "Maria", "t1", 1],
      ["5:2", "Alex R.", null, 1],
      ["5:3", "Alex C.", "t2", 1],
      ["6", "Whole Pair", "t1", 2],
    ],
  );
  assert.equal(unitMatchesSearch(units[0], searchTokens("maria")), true);
  assert.equal(unitMatchesSearch(units[0], searchTokens("rivera family")), true);
  assert.equal(unitMatchesSearch(units[0], searchTokens("chen")), false);
});

test("names unnamed split people after the party and keeps dropped-out people only while seated", () => {
  const holloways = party({ id: 1, name: "Jordan and Peyton Holloway + kids", status: "deciding", guestCount: 3, attendingCount: null });
  assert.equal(splitPersonName(holloways, 2), "Holloway 2");

  const shrunk = party({
    id: 2,
    name: "Shrinking Party",
    guestCount: 3,
    attendingCount: 1,
    split: true,
    people: [
      { position: 1, tableId: "t1", assignedAt: 1 },
      { position: 3, tableId: "t2", assignedAt: 1 },
    ],
  });

  assert.deepEqual(
    seatingUnits([shrunk]).map((unit) => [unit.id, unit.status, partySeats(unit)]),
    [
      ["2:1", "yes", 1],
      ["2:3", "no", 0],
    ],
  );
});

test("keeps exact seats for split people only at their own table", () => {
  const tables = [table({ id: "t1" }), table({ id: "t2" })];
  const parties = [
    party({
      id: 1,
      name: "Split Pair",
      split: true,
      people: [
        { position: 1, tableId: "t1", assignedAt: 1 },
        { position: 2, tableId: "t2", assignedAt: 1 },
      ],
    }),
  ];
  const seats = [
    { tableId: "t1", seatNumber: 1, partyId: 1, position: 1 },
    { tableId: "t1", seatNumber: 2, partyId: 1, position: 2 }, // person 2 sits at t2 now
    { tableId: "t2", seatNumber: 4, partyId: 1, position: 2 },
  ];

  assert.deepEqual(currentSeats(seats, parties, tables), [seats[0], seats[2]]);
});

test("exports split people at their own tables", () => {
  const tables = [table({ id: "t1", number: "1" }), table({ id: "t2", number: "2" })];
  const parties = [
    party({
      id: 1,
      name: "Split Pair",
      split: true,
      people: [{ position: 2, tableId: "t2", assignedAt: 1 }],
      attendees: [
        { name: "Sam Lee", mealType: null, dietaryNotes: "" },
        { name: "Pat Lee", mealType: "beef", dietaryNotes: "" },
      ],
    }),
  ];

  const rows = makeSeatingCsv({ room: { width: 1400, height: 1000 }, tables, buckets: [], parties, seats: [] }).split("\r\n");

  assert.deepEqual(rows.slice(1), [
    '"2","","","Pat Lee","Split Pair","Confirmed","Beef",""',
    '"","Not seated","","Sam Lee","Split Pair","Confirmed","",""',
  ]);
});

test("exports bucket members as not seated, labeled with their bucket", () => {
  const buckets = [{ id: "b1", name: "Dad's family", x: -300, y: 0, bubble: false, createdAt: 1 }];
  const parties = [
    party({ id: 1, name: "In Bucket", guestCount: 1, attendingCount: 1, tableId: "b1" }),
    party({ id: 2, name: "Loose", guestCount: 1, attendingCount: 1 }),
  ];

  const rows = makeSeatingCsv({ room: { width: 1400, height: 1000 }, tables: [], buckets, parties, seats: [] }).split("\r\n");

  assert.deepEqual(rows.slice(1), [
    '"","Not seated","","Loose","Loose","Confirmed","",""',
    '"","Not seated: Dad\'s family","","In Bucket","In Bucket","Confirmed","",""',
  ]);
});

test("exports people in bubbles as plain not seated", () => {
  const buckets = [
    { id: "b1", name: "Dad's family", x: -300, y: 0, bubble: false, createdAt: 1 },
    { id: "b2", name: "", x: 500, y: 400, bubble: true, createdAt: 2 },
  ];
  const parties = [
    party({ id: 1, name: "In Bucket", guestCount: 1, attendingCount: 1, tableId: "b1" }),
    party({ id: 2, name: "In Bubble", guestCount: 1, attendingCount: 1, tableId: "b2" }),
  ];

  const rows = makeSeatingCsv({ room: { width: 1400, height: 1000 }, tables: [], buckets, parties, seats: [] }).split("\r\n");

  assert.deepEqual(rows.slice(1), [
    '"","Not seated","","In Bubble","In Bubble","Confirmed","",""',
    '"","Not seated: Dad\'s family","","In Bucket","In Bucket","Confirmed","",""',
  ]);
});

test("labels floor-plan chips with full place-card names once a party fills them in", () => {
  const [family, unnamed, partial, declined] = seatingUnits([
    party({
      id: 1,
      name: "The Rivera Family",
      guestCount: 4,
      attendingCount: 3,
      attendees: [
        { name: "Maria Rivera", mealType: "fish", dietaryNotes: "" },
        { name: " Alex Rivera ", mealType: null, dietaryNotes: "" },
        { name: "Sam Rivera", mealType: null, dietaryNotes: "" },
        { name: "Dropped Out", mealType: null, dietaryNotes: "" },
      ],
    }),
    party({ id: 2, name: "Jordan and Peyton Holloway" }),
    party({
      id: 3,
      name: "Casey Lee + guest",
      status: "deciding",
      guestCount: 2,
      attendingCount: null,
      attendees: [{ name: "Casey Lee", mealType: null, dietaryNotes: "" }],
    }),
    party({ id: 4, name: "Declined Pair", status: "no", attendingCount: null, attendees: [{ name: "Pat Doe", mealType: null, dietaryNotes: "" }] }),
  ]);

  assert.equal(planChipName(family), "Maria Rivera, Alex Rivera & Sam Rivera");
  assert.equal(planChipName(unnamed), "Jordan and Peyton Holloway");
  assert.equal(planChipName(partial), "Casey Lee +1");
  assert.equal(planChipName(declined), "Declined Pair");

  const split = seatingUnits([
    party({
      id: 5,
      name: "Jordan and Peyton Holloway",
      split: true,
      attendees: [{ name: "Jordan Holloway", mealType: null, dietaryNotes: "" }],
    }),
  ]);
  assert.deepEqual(split.map(planChipName), ["Jordan Holloway", "Holloway 2"]);
});

test("rectangular tables keep their own size and seat count", () => {
  const rect = table({ id: "r", kind: "rect", capacity: 10, width: 400, height: 120, x: 500, y: 300 });

  assert.deepEqual(tableSize(rect), { width: 400, height: 120 });
  assert.deepEqual(tableSize({ kind: "rect" }), { width: 320, height: 110 });
  assert.deepEqual(tableSize({ kind: "round", width: 999, height: 999 }), { width: 220, height: 220 });
  assert.deepEqual(minimumRoomSize([{ ...rect, x: 1300 }]), { width: 1524, height: 384 });
  assert.deepEqual(resizeAreaRect({ x: 300, y: 240, width: 400, height: 120 }, "n", 0, 500, { width: 1400, height: 1000 }, 60), {
    x: 300,
    y: 300,
    width: 400,
    height: 60,
  });

  const spot = findOpenTableSpot({ width: 1400, height: 1000 }, [], "rect");
  assert.deepEqual(spot, { x: 196, y: 91, room: { width: 1400, height: 1000 } });
});

test("seats long tables along their long sides and square tables on all four", () => {
  const banquet = rectSeatSpots(8, 320, 110);
  assert.deepEqual(banquet.map((spot) => spot.side), ["top", "top", "top", "top", "bottom", "bottom", "bottom", "bottom"]);
  assert.deepEqual(banquet.slice(0, 4).map((spot) => spot.along), [0.125, 0.375, 0.625, 0.875]);
  // Clockwise: the bottom side runs right to left.
  assert.deepEqual(banquet.slice(4).map((spot) => spot.along), [0.875, 0.625, 0.375, 0.125]);

  const odd = rectSeatSpots(7, 110, 320);
  assert.deepEqual(odd.map((spot) => spot.side), ["right", "right", "right", "right", "left", "left", "left"]);

  const square = rectSeatSpots(10, 200, 200);
  assert.equal(square.length, 10);
  for (const side of ["top", "right", "bottom", "left"] as const) {
    assert.ok(square.filter((spot) => spot.side === side).length >= 2, `${side} gets seats`);
  }
});

test("nextVersionName counts past existing versions and numbered names", () => {
  const version = (name: string) => ({ id: name, name, canonical: false });
  assert.equal(nextVersionName([version("Version 1")]), "Version 2");
  assert.equal(nextVersionName([version("Version 1"), version("Plan B")]), "Version 3");
  assert.equal(nextVersionName([version("Version 7"), version("Plan B")]), "Version 8");
  assert.equal(normalizeVersionName("  Plan   B  "), "Plan B");
  assert.equal(normalizeVersionName("x".repeat(60)).length, 40);
});

test("the canonical version is the marked one, else the oldest", () => {
  const version = (name: string, canonical = false) => ({ id: name, name, canonical });
  assert.equal(canonicalSeatingVersion([version("A"), version("B", true), version("C")])?.name, "B");
  assert.equal(canonicalSeatingVersion([version("A"), version("B")])?.name, "A");
  assert.equal(canonicalSeatingVersion([]), undefined);
});

test("accepts the md5-derived ids that copied floor plan versions use", () => {
  assert.equal(isUuid("00000000-0000-4000-8000-000000000001"), true);
  assert.equal(isUuid(crypto.randomUUID()), true);
  // md5(...)::uuid from duplicateSeatingVersion: arbitrary version/variant digits.
  assert.equal(isUuid("d41d8cd9-8f00-b204-e980-0998ecf8427e"), true);
  assert.equal(isUuid("D41D8CD9-8F00-B204-E980-0998ECF8427E"), true);
  assert.equal(isUuid("d41d8cd98f00b204e9800998ecf8427e"), false);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isUuid(42), false);
});
