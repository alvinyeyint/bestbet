import { settleBet } from "./settlement";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

function run() {
  // 1X2
  assert(
    settleBet({
      market: "MATCH_RESULT",
      selection: "HOME",
      line: null,
      homeScore: 2,
      awayScore: 1,
    }) === "WON",
    "1X2 home win",
  );
  assert(
    settleBet({
      market: "MATCH_RESULT",
      selection: "DRAW",
      line: null,
      homeScore: 1,
      awayScore: 1,
    }) === "WON",
    "1X2 draw",
  );
  assert(
    settleBet({
      market: "MATCH_RESULT",
      selection: "AWAY",
      line: null,
      homeScore: 2,
      awayScore: 1,
    }) === "LOST",
    "1X2 away lose",
  );

  // AH whole
  assert(
    settleBet({
      market: "ASIAN_HANDICAP",
      selection: "HOME",
      line: -1,
      homeScore: 2,
      awayScore: 1,
    }) === "PUSH",
    "AH -1 push",
  );
  assert(
    settleBet({
      market: "ASIAN_HANDICAP",
      selection: "HOME",
      line: -0.5,
      homeScore: 2,
      awayScore: 1,
    }) === "WON",
    "AH -0.5 win",
  );

  // O/U
  assert(
    settleBet({
      market: "OVER_UNDER",
      selection: "OVER",
      line: 2.5,
      homeScore: 2,
      awayScore: 1,
    }) === "WON",
    "OU over 2.5",
  );
  assert(
    settleBet({
      market: "OVER_UNDER",
      selection: "UNDER",
      line: 2.5,
      homeScore: 1,
      awayScore: 1,
    }) === "WON",
    "OU under 2.5",
  );
  assert(
    settleBet({
      market: "OVER_UNDER",
      selection: "OVER",
      line: 2,
      homeScore: 1,
      awayScore: 1,
    }) === "PUSH",
    "OU push on 2.0",
  );

  // Cancelled
  assert(
    settleBet({
      market: "MATCH_RESULT",
      selection: "HOME",
      line: null,
      homeScore: 0,
      awayScore: 0,
      matchCancelled: true,
    }) === "VOID",
    "cancelled void",
  );

  console.log("All settlement tests passed.");
}

run();
