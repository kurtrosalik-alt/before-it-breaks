/* Forgiving search used by the fix library. No network calls. */
(function (root) {
  var ALIASES = {
    hvac: ["heating", "cooling", "furnace", "conditioning"],
    heating: ["hvac", "furnace", "heat", "heater"],
    heat: ["heating", "heater", "furnace", "hvac"],
    heater: ["heating", "heat"],
    cooling: ["hvac", "conditioning"],
    furnace: ["hvac", "heating", "filter"],
    filter: ["furnace", "hood"],
    gfci: ["outlet", "outlets"],
    outlet: ["gfci", "outlets"],
    outlets: ["gfci", "outlet"],
    plug: ["outlet", "gfci"],
    electrical: ["gfci", "outlet"],
    fridge: ["refrigerator", "freezer", "ice"],
    refrigerator: ["fridge", "freezer", "ice"],
    freezer: ["fridge", "ice"],
    ice: ["freezer", "fridge"],
    spigot: ["faucet"],
    faucet: ["spigot"],
    bib: ["faucet", "spigot"],
    commode: ["toilet"],
    toilet: ["commode", "flapper"],
    flapper: ["toilet"],
    stove: ["range", "hood"],
    range: ["hood", "stove"],
    hood: ["range"],
    grease: ["oil", "fat"],
    oil: ["grease", "fat"],
    fat: ["grease", "oil"],
    christmas: ["holiday", "tree"],
    holiday: ["christmas", "lights"],
    xmas: ["christmas", "holiday"],
    tree: ["christmas"],
    washer: ["washing", "laundry"],
    washing: ["washer", "laundry"],
    laundry: ["washer", "washing"],
    gutter: ["gutters", "downspout"],
    gutters: ["gutter", "downspout", "leaves"],
    downspout: ["gutter", "gutters"],
    leaves: ["gutter", "gutters"],
    draft: ["drafty", "weatherstrip"],
    drafty: ["draft", "door"],
    door: ["draft", "drafty"],
    window: ["windows", "condensation"],
    windows: ["window", "condensation"],
    condensation: ["window", "windows", "humidity"],
    humidity: ["condensation", "window"],
    moisture: ["condensation", "window"],
    wet: ["condensation", "window"],
    leak: ["leaks", "leaking", "drip"],
    leaks: ["leak", "leaking", "drip"],
    leaking: ["leak", "leaks"],
    drip: ["leak", "leaking"],
    alarm: ["alarms", "detector"],
    alarms: ["alarm", "detector"],
    detector: ["alarm", "smoke"],
    smoke: ["alarm", "detector"],
    fire: ["extinguisher"],
    extinguisher: ["fire"],
    disposal: ["disposer", "garbage"],
    garbage: ["disposal"],
    disposer: ["disposal"],
    pipe: ["pipes"],
    pipes: ["pipe"],
    freeze: ["frozen", "freezing", "winter"],
    frozen: ["freeze", "freezing"],
    freezing: ["freeze", "frozen"],
    winter: ["freeze"],
    fan: ["ceiling"],
    ceiling: ["fan"],
    shutoff: ["valve"],
    valve: ["shutoff"],
    shut: ["shutoff", "valve"],
    co: ["monoxide"],
    monoxide: ["carbon"],
    carbon: ["monoxide"],
    mold: ["mould"],
    mould: ["mold"],
    colour: ["color"],
    color: ["colour"]
  };

  var STOP = {
    a: 1, an: 1, the: 1, to: 1, for: 1, my: 1, your: 1, our: 1, of: 1, in: 1, on: 1,
    and: 1, or: 1, is: 1, it: 1, do: 1, how: 1, i: 1, me: 1, with: 1, this: 1, that: 1,
    please: 1, fix: 1, repair: 1, help: 1, need: 1, find: 1, show: 1, what: 1, why: 1,
    can: 1, you: 1, about: 1, off: 1, turn: 1, just: 1, the: 1
  };

  function normalize(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/'/g, "")
      .replace(/&amp;|&/g, " and ")
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function formsOf(w) {
    var out = [w];
    if (w.length > 4 && w.endsWith("ies")) out.push(w.slice(0, -3) + "y");
    if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) out.push(w.slice(0, -1));
    if (w.length > 4 && w.endsWith("es")) out.push(w.slice(0, -2));
    return out;
  }

  function sharesForm(token, textWords) {
    var wants = formsOf(token);
    for (var i = 0; i < textWords.length; i++) {
      var has = formsOf(textWords[i]);
      for (var a = 0; a < wants.length; a++) {
        if (has.indexOf(wants[a]) !== -1) return true;
      }
    }
    return false;
  }

  function editDistance(a, b) {
    if (a === b) return 0;
    var la = a.length;
    var lb = b.length;
    if (Math.abs(la - lb) > 2) return 9;
    var prev = new Array(lb + 1);
    var curr = new Array(lb + 1);
    var j;
    for (j = 0; j <= lb; j++) prev[j] = j;
    for (var i = 1; i <= la; i++) {
      curr[0] = i;
      for (j = 1; j <= lb; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        var del = prev[j] + 1;
        var ins = curr[j - 1] + 1;
        var sub = prev[j - 1] + cost;
        curr[j] = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub);
      }
      var swap = prev;
      prev = curr;
      curr = swap;
    }
    return prev[lb];
  }

  function contentWords(query) {
    var all = normalize(query).split(" ").filter(Boolean);
    var kept = all.filter(function (w) { return !STOP[w]; });
    return kept.length ? kept : all;
  }

  function wordHit(word, textWords) {
    if (sharesForm(word, textWords)) return "exact";
    var aliases = [];
    formsOf(word).forEach(function (form) {
      if (ALIASES[form]) aliases = aliases.concat(ALIASES[form]);
    });
    for (var i = 0; i < aliases.length; i++) {
      if (sharesForm(aliases[i], textWords)) return "alias";
    }
    var q = formsOf(word)[0];
    var limit = q.length >= 9 ? 2 : (q.length >= 5 ? 1 : 0);
    if (!limit) return null;
    for (i = 0; i < textWords.length; i++) {
      var candidates = formsOf(textWords[i]);
      for (var c = 0; c < candidates.length; c++) {
        var tw = candidates[c];
        if (Math.abs(tw.length - q.length) > limit) continue;
        if (editDistance(q, tw) <= limit) return "fuzzy";
      }
    }
    return null;
  }

  function cardMatches(query, text, roomFilter, cardRooms) {
    var rooms = normalize(cardRooms).split(" ").filter(Boolean);
    var want = normalize(roomFilter);
    if (want && rooms.indexOf(want) === -1) return { ok: false, close: false };
    var words = contentWords(query);
    if (!words.length) return { ok: true, close: false };
    var textWords = normalize(text).split(" ").filter(Boolean);
    var close = false;
    for (var i = 0; i < words.length; i++) {
      var hit = wordHit(words[i], textWords);
      if (!hit) return { ok: false, close: false };
      if (hit === "fuzzy") close = true;
    }
    return { ok: true, close: close };
  }

  root.BIBMatch = {
    normalize: normalize,
    cardMatches: cardMatches,
    contentWords: contentWords,
    editDistance: editDistance
  };
})(typeof window !== "undefined" ? window : globalThis);
