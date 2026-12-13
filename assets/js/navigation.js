// Keep the footer (and FuXiao's live SVG and animation clock) mounted between
// pages with the same layout. Other routes still use regular browser navigation.
(() => {
  const paths = new Set(document.currentScript.dataset.paths.trim().split(/\s+/));
  const regions = ["#navbar > .container", "[role=main]", "footer > .container", "meta[name=description]", "link[rel=canonical]"];
  const cache = new Map();
  let current = location.pathname;
  let navigationId = 0;

  function snapshot(doc) {
    const parts = regions.map((selector) => doc.querySelector(selector));
    if (parts.some((part) => !part) || parts[1].querySelector("script")) return null;
    return { title: doc.title, parts: parts.map((part) => part.cloneNode(true)) };
  }

  const initial = snapshot(document);
  if (!initial || !paths.has(current)) return;
  cache.set(current, Promise.resolve(initial));

  function load(path) {
    if (!cache.has(path)) {
      const request = fetch(path, { mode: "same-origin" })
        .then(async (response) => {
          if (!response.ok || response.redirected) return null;
          return snapshot(new DOMParser().parseFromString(await response.text(), "text/html"));
        })
        .catch(() => null);
      cache.set(path, request);
      request.then((page) => {
        if (!page) cache.delete(path);
      });
    }
    return cache.get(path);
  }

  function destination(target) {
    const link = target.closest("a[href]");
    if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    if (link.getAttribute("href").startsWith("#")) return;
    const url = new URL(link.href);
    if (url.origin === location.origin && !url.search && !url.hash && paths.has(url.pathname)) return url.pathname;
  }

  async function visit(path, push) {
    const id = ++navigationId;
    const page = await load(path);
    if (id !== navigationId) return; // A newer click or history traversal won.
    if (!page) return push ? location.assign(path) : location.reload();

    if (push) history.pushState(null, "", path);
    current = path;
    document.title = page.title;
    const parts = page.parts.map((part) => part.cloneNode(true));
    // Keep the existing theme button and its listener when updating the menu.
    const toggle = document.getElementById("light-toggle");
    if (toggle) parts[0].querySelector("#light-toggle")?.replaceWith(toggle);
    regions.forEach((selector, index) => document.querySelector(selector).replaceWith(parts[index]));

    const main = document.querySelector("[role=main]");
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
    if (push) window.scrollTo({ top: 0, behavior: "instant" });
    document.dispatchEvent(new Event("site:page"));
  }

  function prefetch(link) {
    const path = destination(link);
    if (path) load(path);
  }

  if (!navigator.connection?.saveData) {
    document.querySelectorAll("#navbar a.nav-link, .fuxiao-bed").forEach(prefetch);
    document.addEventListener("pointerover", (event) => prefetch(event.target));
    document.addEventListener("focusin", (event) => prefetch(event.target));
  }
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const path = destination(event.target);
    if (!path) return;
    event.preventDefault();
    if (path === current && !location.hash) {
      navigationId++;
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    visit(path, true);
  });
  window.addEventListener("popstate", () => {
    navigationId++;
    if (location.pathname !== current && paths.has(location.pathname)) visit(location.pathname, false);
  });
})();
