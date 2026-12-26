(() => {
  const gallery = document.querySelector(".scenes");
  if (!gallery) return;
  const toggle = gallery.querySelector(".scene-toggle");
  const status = gallery.querySelector('[role="status"]');
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const t = window.carspotI18n?.t ?? (key => key);
  let image = gallery.querySelector(".scene");
  const dialog = document.querySelector("#store-modal");
  const interval = 2500;
  // Motive aus CarSpot/src/auth/authBackgrounds.ts.
  const scenes = [
    ["01", image.alt],
    ["42", "Yoshi mit Kamera und Tasche vor einem Bergpanorama"],
    ["02", "Schwarzes Coupé vor einer beleuchteten Brücke"],
    ["37", "Yoshi mit Sonnenbrille am offenen Autofenster"],
    ["07", "Sonnenstrahlen über einem Coupé auf einer nassen Waldstraße"],
    ["11", "Yoshi winkt im CarSpot-Hoodie vor der Skyline"],
    ["08", "Coupé vor der roten Lichtspur einer Gebäudefassade"],
    ["15", "Yoshi im Neonlicht einer regennassen Straße"],
    ["09", "Coupé an einer stürmischen Küste mit Leuchtturm"],
    ["32", "Yoshi mit Kamera am Wasser in der Abenddämmerung"],
    ["21", "Schwarzes Coupé auf einer Passstraße"],
    ["48", "Yoshi beobachtet ein fallendes Herbstblatt"],
    ["23", "Drei Sportwagen auf einer kurvigen Küstenstraße"],
    ["31", "Yoshi schaut durch ein verregnetes Fenster auf die Stadt"],
    ["24", "Luftaufnahme eines Coupés in einer Kurve an der Adria"],
    ["44", "Yoshi im Zug vor einer verschneiten Landschaft"],
    ["26", "Coupé im Licht eines Tunnels"],
    ["41", "Yoshi am Bahnsteig vor einem vorbeifahrenden Zug"],
    ["06", "Schwarzes Coupé in einer Rennstreckenkurve von oben"],
    ["10", "Scheinwerfer und Felge im goldenen Abendlicht"],
    ["30", "Regentropfen im roten Licht eines Rücklichts"],
  ];
  let current = 0;
  let requested = 0;
  let playing = !reduced.matches;
  let inView = true;
  let advanceTimer, preloadTimer, prepared;

  function canAdvance() {
    return playing && inView && !document.hidden && !dialog?.open;
  }

  function loadPhoto(index) {
    if (prepared?.index === index) return prepared.photo;
    const photo = new Image();
    photo.className = "scene";
    const [id, alt] = scenes[index];
    photo.alt = alt;
    photo.draggable = false;
    photo.src = `assets/scenes/auth-bg-${id}.webp`;
    return photo;
  }

  function stopTimers() {
    clearTimeout(advanceTimer);
    clearTimeout(preloadTimer);
  }

  async function waitForPhoto(photo) {
    let timeout;
    try {
      const ready = photo.decode ? photo.decode() : new Promise((resolve, reject) => {
        if (photo.complete) return photo.naturalWidth ? resolve() : reject();
        photo.onload = resolve;
        photo.onerror = reject;
      });
      await Promise.race([ready, new Promise((_, reject) => {
        timeout = setTimeout(reject, 10000);
      })]);
    } finally {
      clearTimeout(timeout);
      photo.onload = photo.onerror = null;
    }
  }

  function schedule() {
    stopTimers();
    toggle.setAttribute("aria-label", t(playing ? "Bildwechsel pausieren" : "Bildwechsel starten"));
    if (!canAdvance()) return;
    // Nach dem Übergang nur das nächste Motiv vorladen.
    preloadTimer = setTimeout(() => {
      const index = (requested + 1) % scenes.length;
      prepared = { index, photo: loadPhoto(index) };
    }, 1000);
    advanceTimer = setTimeout(() => step(1, true), interval);
  }

  async function step(direction, automatic = false) {
    stopTimers();
    requested = (requested + direction + scenes.length) % scenes.length;
    const index = requested;
    const photo = loadPhoto(index);
    prepared = undefined;
    try {
      await waitForPhoto(photo);
    } catch {
      if (index !== requested) return;
      // Beim nächsten Schritt das fehlerhafte Bild überspringen, auch bei manueller Bedienung.
      if (!automatic) status.textContent = t("Das Foto konnte nicht geladen werden.");
      schedule();
      return;
    }
    if (index !== requested) return;
    if (automatic && !canAdvance()) {
      requested = current;
      return;
    }
    schedule();
    photo.alt = t(scenes[index][1]);
    if (!automatic) {
      const progress = t("Foto {index} von {total}.").replace("{index}", index + 1).replace("{total}", scenes.length);
      status.textContent = progress + " " + photo.alt;
    }
    if (index === current) return;
    current = index;
    const old = image;
    old.alt = "";
    image = photo;
    old.before(image);
    if (!reduced.matches && old.animate) {
      const duration = parseFloat(getComputedStyle(gallery).getPropertyValue("--cs-photo-motion"));
      const options = { duration, easing: "ease-out" };
      image.animate({ transform: [`translateX(${direction * 4}%) scale(1.09)`, "none"] }, options);
      await old.animate({ opacity: [1, 0] }, options).finished;
    }
    old.remove();
  }

  image.alt = t(scenes[current][1]);
  document.addEventListener("carspot:languagechange", () => {
    image.alt = t(scenes[current][1]);
    status.textContent = "";
    schedule();
  });
  toggle.hidden = false;
  let start, swiped = false;
  toggle.addEventListener("click", event => {
    if (swiped && event.detail) return;
    playing = !playing;
    schedule();
  });
  toggle.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  });
  reduced.addEventListener("change", () => {
    playing = !reduced.matches;
    schedule();
  });
  document.addEventListener("visibilitychange", schedule);
  if (dialog) new MutationObserver(schedule).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(gallery);
  schedule();

  gallery.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    swiped = false;
    start = event.clientX;
  });
  gallery.addEventListener("pointercancel", () => { start = undefined; });
  gallery.addEventListener("pointerup", event => {
    if (start === undefined || !event.isPrimary) return;
    const distance = event.clientX - start;
    start = undefined;
    swiped = Math.abs(distance) > 48;
    if (swiped) step(Math.sign(-distance));
  });
})();
