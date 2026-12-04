// Keep the app's localized loading screen visible across the garage request,
// the detail preload and the first layout with the build's actual media.
const root = document.getElementById('root');
let screen;
let loadingPage;
let preparingPane;

function reveal() {
  screen?.remove();
  screen = loadingPage = preparingPane = undefined;
  root.inert = false;
}

async function prepare(pane) {
  preparingPane = pane;
  const decoded = new Map();
  while (preparingPane === pane && pane.isConnected) {
    // Layout starts the fonts used by this build, including the header.
    pane.getBoundingClientRect();
    const pending = [];
    for (const image of pane.querySelectorAll('img[src]')) {
      if (!image.getClientRects().length) continue;
      const source = image.currentSrc || image.src;
      if (decoded.get(image) === source) continue;
      decoded.set(image, source);
      image.loading = 'eager';
      pending.push(image.decode());
    }
    if (!pending.length && document.fonts.status === 'loaded') {
      reveal();
      return;
    }
    // Broken images and fonts can use their normal browser or app fallbacks.
    await Promise.allSettled([...pending, document.fonts.ready]);
    await new Promise(requestAnimationFrame);
  }
}

function syncLoadingScreen() {
  const page = root.querySelector('.community-builds-page[data-detail]');
  if (screen && page !== loadingPage) reveal();
  if (!page) return;

  const loader = page.querySelector('.public-build-loading');
  if (loader) {
    preparingPane = undefined;
    if (!screen) {
      loadingPage = page;
      screen = loader.cloneNode(true);
      const garage = page.closest('[lang]');
      screen.lang = garage.lang;
      screen.dir = garage.dir;
      document.body.append(screen);
      root.inert = true;
    }
    return;
  }
  if (!screen) return;
  const pane = page.querySelector('.community-build-detail-pane');
  if (!pane || pane.querySelector('[role="alert"]')) reveal();
  else if (pane !== preparingPane) void prepare(pane);
}

new MutationObserver(syncLoadingScreen).observe(root, { subtree: true, childList: true });
syncLoadingScreen();
