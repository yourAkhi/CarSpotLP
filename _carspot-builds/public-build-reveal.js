// Keep the app's localized loading screen visible across the garage request,
// the detail preload and the first layout with the build's actual media.
const root = document.getElementById('root');
const requestedLanguage = new URLSearchParams(location.search).get('lang');
let screen;
let loadingPage;
let preparingPane;
let revealTimer;
let retryTimer;

function offerRetry(parent) {
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'public-build-action';
  retry.textContent = 'Erneut versuchen';
  retry.addEventListener('click', () => location.reload());
  parent.append(retry);
}

// A failed entry module cannot render the app's own connection error.
const startupTimer = setTimeout(() => {
  if (root.childElementCount) return;
  const failure = document.createElement('main');
  failure.className = 'public-build-failed';
  failure.setAttribute('role', 'alert');
  failure.textContent = 'Die Garage konnte nicht geladen werden.';
  offerRetry(failure);
  root.append(failure);
}, 15000);

function syncLanguage(language) {
  const explicit = requestedLanguage === language;
  if (language === 'de' && !explicit) return;
  // Keep the override on reload after the router switches to another build.
  if (explicit && !new URLSearchParams(location.search).has('lang')) {
    const url = new URL(location.href);
    url.searchParams.set('lang', language);
    history.replaceState(history.state, '', url);
  }
  for (const link of document.querySelectorAll('footer a, .web-garage a[href^="/id/"]')) {
    if (!explicit && !link.closest('footer')) continue;
    const url = new URL(link.href);
    if (url.searchParams.get('lang') === language) continue;
    url.searchParams.set('lang', language);
    link.href = url.href;
  }
}

function cancelPreparation() {
  clearTimeout(revealTimer);
  preparingPane = undefined;
}

function reveal() {
  cancelPreparation();
  clearTimeout(retryTimer);
  screen?.remove();
  screen = loadingPage = undefined;
  root.inert = false;
}

async function prepare(pane) {
  cancelPreparation();
  preparingPane = pane;
  // The app already preloaded the photos. Bound the final layout wait even
  // if a font or an individual image never finishes decoding.
  revealTimer = setTimeout(reveal, 2000);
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
      if (image.decode) pending.push(image.decode());
    }
    if (!pending.length && document.fonts?.status !== 'loading') {
      reveal();
      return;
    }
    // Broken images and fonts can use their normal browser or app fallbacks.
    await Promise.allSettled([...pending, document.fonts?.ready]);
    await new Promise(requestAnimationFrame);
  }
}

function syncLoadingScreen() {
  const page = root.querySelector('.community-builds-page');
  if (screen && page !== loadingPage) reveal();
  if (!page) return;
  clearTimeout(startupTimer);
  const garage = page.closest('[lang]');
  syncLanguage(garage.lang);

  const loader = page.querySelector('.public-build-loading');
  if (loader) {
    cancelPreparation();
    if (!screen) {
      loadingPage = page;
      screen = loader.cloneNode(true);
      screen.lang = garage.lang;
      screen.dir = garage.dir;
      document.body.append(screen);
      root.inert = true;
      // Let slow downloads finish, but give the visitor a way out if the
      // garage request, photo signing or the detail module stalls.
      retryTimer = setTimeout(() => offerRetry(screen.querySelector('.public-build-loading__group')), 20000);
    }
    return;
  }
  if (!screen) return;
  clearTimeout(retryTimer);
  const pane = page.querySelector('.community-build-detail-pane');
  if (!pane || pane.querySelector('[role="alert"]')) reveal();
  else if (pane !== preparingPane) {
    prepare(pane).catch(() => {
      if (pane === preparingPane) reveal();
    });
  }
}

new MutationObserver(syncLoadingScreen).observe(root, { subtree: true, childList: true });
syncLoadingScreen();
