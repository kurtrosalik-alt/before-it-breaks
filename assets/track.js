/* Counts taps on Amazon links (page and link only; no cookies, no personal data). */
(function () {
  function send(ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href*='amazon.']") : null;
    if (!a || !a.href) return;
    try {
      var data = JSON.stringify({ p: location.pathname, h: a.href });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/click", new Blob([data], { type: "text/plain" }));
    } catch (e) {}
  }
  document.addEventListener("click", send, true);
  document.addEventListener("auxclick", send, true);
})();
