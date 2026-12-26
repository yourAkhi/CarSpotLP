(() => {
  const dialog = document.getElementById("store-modal");
  if (!dialog?.showModal) return;

  const actions = dialog.querySelector(".store-actions");
  const qr = dialog.querySelector(".store-qr img");
  const badges = document.querySelectorAll(".downloads a");
  const t = window.carspotI18n?.t ?? (key => key);
  let trigger;

  function open(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    trigger = event.currentTarget;
    const store = trigger.dataset.openStoreModal;
    actions.replaceChildren();
    for (const badge of badges) {
      if (store !== "all" && badge !== trigger) continue;
      const link = document.createElement("a");
      link.href = badge.href;
      link.append(badge.querySelector("img").cloneNode());
      actions.append(link);
    }
    qr.src = `assets/store-badges/qr-${store}.svg`;
    qr.alt = t(store === "all" ? "QR-Code zur CarSpot-Downloadseite"
      : store === "ios" ? "QR-Code zum App Store" : "QR-Code zu Google Play");
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  for (const link of document.querySelectorAll("[data-open-store-modal]")) {
    link.addEventListener("click", open);
  }
  dialog.querySelector(".store-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    // Der Browser kann den Fokus bereits zurückgegeben haben.
    if (document.activeElement === document.body) trigger?.focus({ preventScroll: true });
  });
})();
