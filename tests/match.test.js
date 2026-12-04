const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const matchSrc = fs.readFileSync(path.join(root, "assets/match.js"), "utf8");
const context = { window: {}, console };
vm.createContext(context);
vm.runInContext(matchSrc, context);
const { cardMatches } = context.window.BIBMatch;

const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const fixes = JSON.parse(index.match(/window\.FIXES = (\[.*?\]);/s)[1]);
const cards = [];
const cardRe = /<article class="card" data-rooms="([^"]+)">\s*<a class="card-link" href="fixes\/([^"]+)\.html">/g;
let m;
while ((m = cardRe.exec(index))) {
  cards.push({ rooms: m[1], slug: m[2] });
}
if (cards.length !== 29) throw new Error("expected 29 cards, got " + cards.length);

function blob(card) {
  const base = (fixes.find((f) => f.slug === card.slug) || {}).text || "";
  let extra = " " + card.rooms;
  if (card.rooms.indexOf("HVAC") !== -1) extra += " heating and air heating cooling air conditioning";
  if (/gfci/i.test(base)) extra += " safety outlet outlets electrical";
  return base + extra;
}
const library = cards.map((card) => ({ ...card, text: blob(card) }));

function slugs(query, room) {
  const hits = library.filter((card) => {
    const result = cardMatches(query, card.text, room || "", card.rooms);
    return result.ok && !result.close;
  });
  const close = library.filter((card) => cardMatches(query, card.text, room || "", card.rooms).ok);
  const exact = hits.map((card) => card.slug);
  return { exact, any: close.map((card) => card.slug) };
}

function assertIncludes(list, slug, label) {
  if (!list.includes(slug)) {
    console.error("FAIL", label, "missing", slug, "got", list);
    process.exitCode = 1;
  }
}
function assertExcludes(list, slug, label) {
  if (list.includes(slug)) {
    console.error("FAIL", label, "unexpected", slug, "got", list);
    process.exitCode = 1;
  }
}
function assertEqual(actual, expected, label) {
  const a = actual.slice().sort().join(",");
  const e = expected.slice().sort().join(",");
  if (a !== e) {
    console.error("FAIL", label, "\n  got ", actual, "\n  want", expected);
    process.exitCode = 1;
  }
}

const all = slugs("").any;
if (all.length !== 29) {
  console.error("empty query", all.length);
  process.exitCode = 1;
}

const toilet = slugs("toilet").exact;
assertIncludes(toilet, "is-your-toilet-running", "toilet");
assertExcludes(toilet, "check-your-furnace-filter", "toilet");

const tolet = slugs("tolet").any;
assertIncludes(tolet, "is-your-toilet-running", "tolet fuzzy");
if (slugs("tolet").exact.length !== 0) {
  console.error("FAIL tolet should not be an exact match");
  process.exitCode = 1;
}

assertIncludes(slugs("fix my toilet").exact, "is-your-toilet-running", "stopwords");
assertIncludes(slugs("TOILET").exact, "is-your-toilet-running", "case");
assertIncludes(slugs("toilets").exact, "is-your-toilet-running", "plural");
assertIncludes(slugs("running toilet").exact, "is-your-toilet-running", "two words");

const heating = slugs("heating").exact;
["check-your-furnace-filter", "ceiling-fan-winter-direction", "space-heater-safety", "stop-window-condensation", "fix-a-drafty-door"].forEach((slug) => {
  assertIncludes(heating, slug, "heating");
});
assertExcludes(heating, "is-your-toilet-running", "heating");

assertIncludes(slugs("HVAC").exact, "check-your-furnace-filter", "hvac");
assertIncludes(slugs("gfci").exact, "test-gfci-outlets", "gfci");
assertIncludes(slugs("safety outlet").exact, "test-gfci-outlets", "safety outlet");
assertIncludes(slugs("furnace filter").exact, "check-your-furnace-filter", "furnace filter");
assertIncludes(slugs("furnce").any, "check-your-furnace-filter", "furnce");
assertIncludes(slugs("wet windows").exact, "stop-window-condensation", "wet windows");
assertIncludes(slugs("christmas").exact, "real-christmas-tree-safety", "christmas");
assertIncludes(slugs("christmas").exact, "holiday-lights-safety", "christmas lights");
assertIncludes(slugs("gutters").exact, "clear-gutters-and-downspouts", "gutters");
assertIncludes(slugs("washer hose").exact, "check-washing-machine-hoses", "washer hose");
assertIncludes(slugs("ice").exact, "wash-the-ice-bin", "ice");
assertExcludes(slugs("ice").exact, "dont-pour-grease-down-the-sink", "ice narrow");
assertIncludes(slugs("bathroom fan").exact, "run-the-bathroom-fan", "bathroom fan");
assertIncludes(slugs("door").exact, "fix-a-drafty-door", "door");
assertExcludes(slugs("door").any, "disconnect-garden-hoses", "door not outdoor");

const room = slugs("toilet", "Plumbing").exact;
assertEqual(room, ["is-your-toilet-running"], "room and query");
assertEqual(slugs("toilet", "Kitchen").any, [], "wrong room");
assertEqual(slugs("zzzzqqqq").any, [], "nonsense");
assertEqual(slugs("   ").any, all, "whitespace");

if (process.exitCode) {
  console.error("search tests failed");
} else {
  console.log("search tests passed");
}
