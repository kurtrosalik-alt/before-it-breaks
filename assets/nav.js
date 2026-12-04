/* Home, Back, text size, and the search box. Shared by every page. */
(function () {
  var back = document.getElementById("go-back");
  var page = document.body.getAttribute("data-page") || "";
  var textButtons = document.querySelectorAll(".text-size button");
  var status = document.getElementById("text-size-status");
  var q = document.getElementById("q");
  var clearBtn = document.getElementById("clear-search");
  var printBtn = document.getElementById("print-steps");
  var announced = false;

  function syncPad() {
    var bar = document.querySelector(".sticky-tools");
    if (!bar) return;
    document.documentElement.style.scrollPaddingTop = (bar.offsetHeight + 16) + "px";
  }
  syncPad();
  window.addEventListener("resize", syncPad);

  function currentSize() {
    return document.documentElement.getAttribute("data-text") || "medium";
  }

  function sizeName(size) {
    if (size === "large") return "large";
    if (size === "larger") return "larger";
    return "medium";
  }

  function applySize(size, speak) {
    if (size === "medium") document.documentElement.removeAttribute("data-text");
    else document.documentElement.setAttribute("data-text", size);
    try { localStorage.setItem("bib-text", size); } catch (e) {}
    textButtons.forEach(function (button) {
      var on = button.getAttribute("data-text") === size;
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (speak && status) {
      status.textContent = "Text size is " + sizeName(size) + ".";
    }
    syncPad();
  }

  applySize(currentSize(), false);
  announced = true;
  textButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      applySize(button.getAttribute("data-text"), announced);
    });
  });

  if (printBtn) {
    printBtn.addEventListener("click", function () { window.print(); });
  }

  function syncClear() {
    if (!clearBtn || !q) return;
    clearBtn.hidden = q.value.length === 0;
  }

  if (q && clearBtn) {
    q.addEventListener("input", syncClear);
    window.addEventListener("bib-filters", syncClear);
    q.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && q.value) {
        event.preventDefault();
        clearBtn.click();
      }
    });
    clearBtn.addEventListener("click", function () {
      q.value = "";
      syncClear();
      q.focus();
      q.dispatchEvent(new Event("input", { bubbles: true }));
    });
    syncClear();
  }

  function savedSearch() {
    try {
      var saved = sessionStorage.getItem("bib-list") || "";
      if (saved && saved.charAt(0) !== "?") return "";
      return saved;
    } catch (e) {
      return "";
    }
  }

  if (!back) return;

  if (page === "home") {
    function filtersActive() {
      var params = new URLSearchParams(location.search);
      return !!((q && q.value.trim()) || params.get("q") || params.get("room"));
    }
    function paintBack() {
      var active = filtersActive();
      back.classList.toggle("is-disabled", !active);
      back.setAttribute("aria-disabled", active ? "false" : "true");
      back.setAttribute("aria-label", active ? "Back to all fixes" : "Back. You are already seeing every fix.");
    }
    paintBack();
    window.addEventListener("bib-filters", paintBack);
    if (q) q.addEventListener("input", paintBack);
    back.addEventListener("click", function (event) {
      event.preventDefault();
      if (back.getAttribute("aria-disabled") === "true") return;
      window.dispatchEvent(new CustomEvent("bib-clear-all"));
    });
    return;
  }

  var saved = savedSearch();
  document.querySelectorAll("#go-back, .back-to-list").forEach(function (link) {
    var base = link.getAttribute("href").split("?")[0];
    link.setAttribute("href", base + saved);
  });
})();
