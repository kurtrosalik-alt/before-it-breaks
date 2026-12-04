/* Filters the fix list in the browser. Nothing is sent to a server. */
(function () {
  var grid = document.getElementById("grid");
  if (!grid || !window.BIBMatch) return;

  var q = document.getElementById("q");
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip-row .chip"));
  var count = document.getElementById("count");
  var countLive = document.getElementById("count-live");
  var empty = document.getElementById("empty");
  var emptyMsg = document.getElementById("empty-msg");
  var room = "";
  var text = {};
  var timer = 0;
  var lastLive = "";
  var ROOM_NAMES = {
    HVAC: "heating and air",
    Kitchen: "kitchen",
    Cleaning: "cleaning",
    Plumbing: "plumbing",
    Seasonal: "seasonal",
    Safety: "safety"
  };
  var ROOM_FROM_QUERY = {
    kitchen: "Kitchen",
    cleaning: "Cleaning",
    hvac: "HVAC",
    plumbing: "Plumbing",
    seasonal: "Seasonal",
    safety: "Safety",
    "heating and air": "HVAC",
    heating: "HVAC"
  };

  (window.FIXES || []).forEach(function (fix) { text[fix.slug] = fix.text; });

  function slugOf(card) {
    var href = card.querySelector("a").getAttribute("href");
    return href.replace(/^(\.\.\/)?fixes\//, "").replace(/\.html$/, "");
  }

  function blobOf(card) {
    var slug = slugOf(card);
    var base = text[slug] || "";
    var rooms = card.getAttribute("data-rooms") || "";
    var extra = " " + rooms;
    if (rooms.indexOf("HVAC") !== -1) extra += " heating and air heating cooling air conditioning";
    if (/gfci/i.test(base)) extra += " safety outlet outlets electrical";
    return base + extra;
  }

  var blobs = cards.map(blobOf);

  function roomLabel(value) {
    return ROOM_NAMES[value] || String(value || "").toLowerCase();
  }

  function writeUrl() {
    var params = new URLSearchParams();
    var query = q.value.trim();
    if (query) params.set("q", query);
    if (room) params.set("room", room);
    var next = params.toString();
    var url = location.pathname + (next ? "?" + next : "");
    if (url !== location.pathname + location.search) history.replaceState(null, "", url);
    try { sessionStorage.setItem("bib-list", next ? "?" + next : ""); } catch (e) {}
    window.dispatchEvent(new CustomEvent("bib-filters"));
  }

  function apply() {
    var query = q.value;
    var trimmed = query.trim();
    var results = cards.map(function (card, index) {
      return window.BIBMatch.cardMatches(query, blobs[index], room, card.getAttribute("data-rooms") || "");
    });
    var anyExact = results.some(function (result) { return result.ok && !result.close; });
    var shown = 0;
    results.forEach(function (result, index) {
      var show = result.ok && (anyExact ? !result.close : true);
      cards[index].hidden = !show;
      if (show) shown += 1;
    });

    chips.forEach(function (chip) {
      var on = (chip.getAttribute("data-room") || "") === room;
      chip.classList.toggle("is-on", on);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
    });

    var noun = shown === 1 ? "fix" : "fixes";
    var label = roomLabel(room);
    var message;
    if (trimmed && room) message = "Showing " + shown + " " + label + " " + noun + " for " + trimmed + ".";
    else if (room) message = "Showing " + shown + " " + label + " " + noun + ".";
    else if (trimmed) message = "Showing " + shown + " " + noun + " for " + trimmed + ".";
    else message = "Showing " + shown + " fixes.";

    var usedClose = !anyExact && results.some(function (result) { return result.ok && result.close; });
    if (trimmed && usedClose && shown > 0) {
      message = room
        ? "No exact match for " + trimmed + ". Showing the closest " + label + " " + noun + "."
        : "No exact match for " + trimmed + ". Showing the closest " + noun + ".";
    }
    count.textContent = message;
    var liveKey = shown + "|" + (room || "") + "|" + (usedClose ? "close" : "exact");
    if (countLive && liveKey !== lastLive) {
      countLive.textContent = usedClose && trimmed
        ? message
        : "Showing " + shown + " " + (room ? label + " " : "") + noun + ".";
      lastLive = liveKey;
    }
    empty.hidden = shown !== 0;
    if (shown === 0 && emptyMsg) {
      emptyMsg.textContent = trimmed
        ? "Nothing matches “" + trimmed + "”."
        : "Nothing is filed under that room.";
    }
    writeUrl();
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      room = chip.getAttribute("data-room") || "";
      clearTimeout(timer);
      apply();
    });
  });

  var row = document.querySelector(".chip-row");
  if (row) {
    row.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      var index = chips.indexOf(document.activeElement);
      if (index < 0) return;
      event.preventDefault();
      var next = event.key === "ArrowRight" ? (index + 1) % chips.length : (index - 1 + chips.length) % chips.length;
      chips[next].focus();
    });
  }

  q.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(apply, 200);
  });
  q.form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearTimeout(timer);
    apply();
    count.focus();
  });

  var clearEmpty = document.getElementById("clear-empty");
  if (clearEmpty) {
    clearEmpty.addEventListener("click", function () {
      window.dispatchEvent(new CustomEvent("bib-clear-all"));
      q.focus();
    });
  }

  window.addEventListener("bib-clear-all", function () {
    room = "";
    q.value = "";
    clearTimeout(timer);
    apply();
  });

  var params = new URLSearchParams(location.search);
  var requested = params.get("room") || "";
  if (requested) {
    var mapped = ROOM_FROM_QUERY[requested.toLowerCase()];
    room = mapped || requested;
  }
  if (params.get("q")) q.value = params.get("q");
  apply();
})();
