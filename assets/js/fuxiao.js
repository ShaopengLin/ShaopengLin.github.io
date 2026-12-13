(() => {
  const bed = document.getElementById("fuxiao");
  const pet = bed.querySelector(".fx-pet");
  const pupils = bed.querySelector(".fx-pupils");
  const footer = document.querySelector("footer.fixed-bottom");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const idleDelay = 2500;
  const speed = 170; // CSS pixels per second in either direction
  const storageKey = "fuxiao:state";

  let homeX, bedTop, unit, scale, floor, x;
  let cursor = null;
  let idleUntil = 0;
  let frame, lastTime, idleTimer, leaveTimer;

  function sleep() {
    clearTimeout(leaveTimer);
    clearTimeout(idleTimer);
    cancelAnimationFrame(frame);
    frame = null;
    idleUntil = 0;
    cursor = null;
    x = homeX;
    bed.classList.remove("is-awake", "is-moving", "faces-left");
    pet.removeAttribute("transform");
  }

  function measure() {
    if (footer) document.body.style.setProperty("--fx-clearance", footer.offsetHeight + 10 + "px");
    const rect = bed.getBoundingClientRect();
    homeX = rect.left + rect.width / 2;
    bedTop = rect.top;
    unit = rect.width / 160;
    scale = Math.max(0.55, unit * 0.9);
    floor = (footer ? footer.getBoundingClientRect().top : window.innerHeight) - 6;
    // Each paw travels 26 drawing units while planted, half a full stride.
    const stride = (52 * scale) / speed;
    pet.style.setProperty("--fx-stride", stride + "s");
    pet.style.setProperty("--fx-half-step", -stride / 2 + "s");
    if (!bed.classList.contains("is-awake")) return sleep();
    x = Math.max(homeX, Math.min(x, window.innerWidth - 80 * scale));
    // Paint the restored position immediately, before the first animation frame.
    clearTimeout(idleTimer);
    cancelAnimationFrame(frame);
    lastTime = performance.now();
    move(lastTime);
  }

  function move(time) {
    frame = null;
    const edge = Math.max(homeX, window.innerWidth - 80 * scale);
    const outsideBed = homeX + 80 * (unit + scale);
    const target = cursor ? Math.min(edge, Math.max(outsideBed, cursor.x)) : homeX;
    const dx = target - x;
    const elapsed = Math.min(50, Math.max(0, time - lastTime));
    lastTime = time;
    const step = (speed * elapsed) / 1000;
    const moving = Math.abs(dx) > step;
    x = moving ? x + Math.sign(dx) * step : target;
    if (!moving && !cursor) return sleep();

    // Only change height when stepping out of or into the cushion.
    const progress = Math.min(1, (x - homeX) / (outsideBed - homeX));
    const feet = 96 * unit + (floor - bedTop - 96 * unit) * progress;
    const offset = 80 + (x - homeX) / unit;
    pet.setAttribute("transform", `translate(${offset} ${feet / unit}) scale(${scale / unit}) translate(-80 -96)`);
    bed.classList.toggle("is-moving", moving);

    // Walk forward even when the pointer is over the bed. Turn to watch it on arrival.
    const lookX = (cursor?.x ?? homeX) - x;
    if (moving) bed.classList.toggle("faces-left", dx < 0);
    else if (Math.abs(lookX) > 10) bed.classList.toggle("faces-left", lookX < 0);
    const facing = bed.classList.contains("faces-left") ? -1 : 1;
    const gazeX = lookX - facing * 21 * scale;
    const gazeY = (cursor?.y ?? bedTop) - (bedTop + feet - 46 * scale);
    const distance = Math.max(1, Math.hypot(gazeX, gazeY));
    pupils.setAttribute("transform", `translate(${(2.5 * gazeX) / distance} ${(2.5 * gazeY) / distance})`);
    pet.style.setProperty("--fx-tilt", (facing * 14 * gazeY) / distance + "deg");

    // Even a single move to the far edge should let her finish the walk.
    if (moving) {
      idleUntil = 0;
      frame = requestAnimationFrame(move);
    } else {
      if (!idleUntil) idleUntil = Date.now() + idleDelay;
      idleTimer = setTimeout(returnToBed, Math.max(0, idleUntil - Date.now()));
    }
  }

  function startMoving() {
    clearTimeout(leaveTimer);
    clearTimeout(idleTimer);
    idleUntil = 0;
    if (frame != null) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(move);
  }

  function returnToBed() {
    if (!cursor) return;
    cursor = null;
    startMoving();
  }

  // Navigation can blur the old page just before pagehide. Give it time to save
  // the current destination before treating the blur as a pointer departure.
  function scheduleReturn() {
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(returnToBed, 100);
  }

  function saveState() {
    try {
      const left = bed.classList.contains("faces-left");
      const state = bed.classList.contains("is-awake") ? { x, cursor, left, idleUntil } : null;
      sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Storage may be disabled. The pet still works within each page.
    }
  }

  function restoreState() {
    let state;
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved === null) return measure();
      sessionStorage.removeItem(storageKey);
      state = JSON.parse(saved);
    } catch {
      // Ignore blocked storage or an unreadable snapshot.
    }
    clearTimeout(leaveTimer);
    if (!reducedMotion.matches && Number.isFinite(state?.x) && Number.isFinite(state.idleUntil)) {
      x = state.x;
      cursor = state.cursor;
      idleUntil = state.idleUntil;
      bed.classList.add("is-awake");
      bed.classList.toggle("faces-left", state.left);
    } else {
      sleep();
    }
    measure();
  }

  window.addEventListener("pointermove", (event) => {
    if (reducedMotion.matches || event.pointerType === "touch") return;
    cursor = { x: event.clientX, y: event.clientY };
    bed.classList.add("is-awake");
    startMoving();
  });

  document.documentElement.addEventListener("pointerleave", scheduleReturn);
  window.addEventListener("blur", scheduleReturn);
  window.addEventListener("pagehide", saveState);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) restoreState();
  });
  // A cached page can resume just before the departing page's write arrives.
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey && event.newValue && event.storageArea === sessionStorage) restoreState();
  });
  reducedMotion.addEventListener("change", sleep);
  window.addEventListener("resize", measure);
  if (footer) new ResizeObserver(measure).observe(footer);
  restoreState();
})();
