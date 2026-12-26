(() => {
  const languages = [
    ["de", "Deutsch", "de"], ["en", "English", "gb"], ["tr", "Türkçe", "tr"],
    ["es", "Español", "es"], ["fr", "Français", "fr"], ["it", "Italiano", "it"],
    ["pt", "Português", "pt"], ["ar", "العربية", "sa"]
  ];
  const supported = code => languages.some(([id]) => id === code);
  const header = document.querySelector(".container > header");
  if (!header || !window.carspotTexts) return;

  const storageKey = "carspot_site_language";
  const urlLanguage = new URL(location.href).searchParams.get("lang");
  let stored;
  try { stored = localStorage.getItem(storageKey); } catch { /* Privater Modus */ }
  let language = supported(urlLanguage) ? urlLanguage : supported(stored) ? stored : "de";

  function t(key) {
    if (language === "de") return key;
    return window.carspotTexts[key]?.[language] ?? key;
  }
  window.carspotI18n = { t };

  // Die deutschen Vorlagen bleiben ohne Skript nutzbar. Nur übersetzbare
  // Textknoten merken, damit Links, SVGs und Event-Handler erhalten bleiben.
  const bindings = [];
  function bind(node, attribute) {
    const source = attribute ? node.getAttribute(attribute) : node.nodeValue;
    const key = source.trim().replace(/\s+/g, " ").replace(/\u00ad/g, "");
    if (!Object.hasOwn(window.carspotTexts, key)) return;
    bindings.push(() => {
      const value = language === "de" ? source : source.replace(source.trim(), () => t(key));
      if (attribute) node.setAttribute(attribute, value);
      else node.nodeValue = value;
    });
  }

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.nodeValue.trim() && !node.parentElement.closest("script, svg, .scenes")) bind(node);
  }
  bind(document.querySelector("title").firstChild);
  for (const attr of ["aria-label", "aria-roledescription", "alt", "content"]) {
    const selector = attr === "content" ? 'meta[name="description"],meta[property^="og:"]' : `[${attr}]`;
    for (const node of document.querySelectorAll(selector)) {
      if (!node.closest(".scene, .scene-toggle")) bind(node, attr);
    }
  }

  const picker = document.createElement("div");
  picker.className = "language-picker";
  picker.dir = "ltr";
  picker.innerHTML = `
    <button type="button" class="language-trigger" aria-haspopup="menu" aria-expanded="false" aria-controls="language-menu">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a14.5 14.5 0 0 1 0 20 14.5 14.5 0 0 1 0-20Z"/></svg>
      <span></span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
    </button>
    <div id="language-menu" role="menu" hidden></div>`;
  const backdrop = document.createElement("div");
  backdrop.className = "language-backdrop";
  backdrop.hidden = true;
  header.append(backdrop, picker);
  const trigger = picker.querySelector("button");
  const menu = picker.querySelector("#language-menu");
  const options = languages.map(([code, label, flag]) => {
    const item = document.createElement("button");
    item.type = "button";
    item.tabIndex = -1;
    item.setAttribute("role", "menuitemradio");
    item.lang = code;
    item.innerHTML = `<img src="assets/flags/${flag}.svg" width="28" height="21" alt="">
      <span dir="auto">${label}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>`;
    item.addEventListener("click", () => {
      language = code;
      try { localStorage.setItem(storageKey, code); } catch { /* Links behalten die Auswahl. */ }
      const url = new URL(location.href);
      if (code === "de") url.searchParams.delete("lang");
      else url.searchParams.set("lang", code);
      if (url.protocol !== "file:") history.replaceState(history.state, "", url);
      apply();
      close();
    });
    menu.append(item);
    return item;
  });

  function apply() {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    const current = languages.findIndex(([code]) => code === language);
    trigger.querySelector("span").textContent = language.toUpperCase();
    trigger.setAttribute("aria-label", t("Sprache wählen"));
    trigger.setAttribute("aria-description", languages[current][1]);
    menu.setAttribute("aria-label", t("Sprache wählen"));
    options.forEach((item, index) => item.setAttribute("aria-checked", String(index === current)));
    bindings.forEach(update => update());
    const intro = document.querySelector(".intro");
    if (intro) {
      const description = intro.textContent + " " + t("Hol dir CarSpot für iOS und Android.");
      document.querySelector('meta[name="description"]').content = description;
      document.querySelector('meta[property="og:description"]').content = description;
      document.querySelector('meta[property="og:title"]').content =
        "CarSpot – " + t("Weniger suchen.") + " " + t("Mehr shooten.");
      for (const badge of document.querySelectorAll(".downloads img")) {
        const name = badge.closest("a").dataset.openStoreModal === "ios" ? "app-store" : "google-play";
        badge.src = `assets/store-badges/${name}-${language}.svg`;
      }
    }
    // Ein explizites ?lang=de muss auch auf der Zielseite die gespeicherte Sprache übersteuern.
    const keepLanguage = language !== "de" || new URL(location.href).searchParams.get("lang") === "de";
    for (const link of document.querySelectorAll("header a[href], footer a[href], .cookie-banner a[href], .release-link")) {
      const href = link.getAttribute("href");
      if (!/^\/?[\w-]+\.html(?:[?#]|$)/.test(href)) continue;
      const [path, hash] = href.split("#");
      const [page, search] = path.split("?");
      const query = new URLSearchParams(search);
      if (keepLanguage) query.set("lang", language);
      else query.delete("lang");
      link.setAttribute("href", page + (query.toString() ? "?" + query : "") + (hash ? "#" + hash : ""));
    }
    document.dispatchEvent(new CustomEvent("carspot:languagechange", { detail: language }));
  }

  function fitMenu() {
    const top = trigger.getBoundingClientRect().bottom + 8;
    menu.style.maxHeight = `calc(100dvh - ${top + 12}px - var(--cs-safe-bottom))`;
  }

  function close(focus = true) {
    menu.hidden = backdrop.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    window.removeEventListener("resize", fitMenu);
    if (focus) trigger.focus({ preventScroll: true });
  }
  function open() {
    menu.hidden = backdrop.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    fitMenu();
    window.addEventListener("resize", fitMenu);
    menu.querySelector('[aria-checked="true"]').focus();
  }
  trigger.addEventListener("click", () => menu.hidden ? open() : close());
  backdrop.addEventListener("click", () => close());
  picker.addEventListener("focusout", event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) close(false);
  });
  picker.addEventListener("keydown", event => {
    if (event.key === "Tab" && !menu.hidden) {
      close();
      return;
    }
    if (event.key === "Escape" && !menu.hidden) {
      event.preventDefault();
      close();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (menu.hidden) return open();
    const i = options.indexOf(document.activeElement);
    const count = options.length;
    const next = { ArrowDown: (i + 1) % count, ArrowUp: (i + count - 1) % count, Home: 0, End: count - 1 };
    options[next[event.key]].focus();
  });

  apply();
})();
