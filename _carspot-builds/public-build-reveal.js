const root = document.getElementById('root');
const requestedLanguage = new URLSearchParams(location.search).get('lang');
let loading;
let retryTimer;

function offerRetry(parent) {
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'public-build-action';
  retry.textContent = parent.closest('[data-retry-label]')?.dataset.retryLabel || 'Erneut versuchen';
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

// The same photo stack stays mounted while React prepares the grid.
// Leave the animation and image scheduling to the viewer.
function syncPage() {
  const page = root.querySelector('.community-builds-page');
  if (page) {
    clearTimeout(startupTimer);
    syncLanguage(page.closest('[lang]').lang);
  }
  const next = page?.querySelector('.community-build-loading-group');
  if (next === loading) return;
  clearTimeout(retryTimer);
  loading = next;
  if (loading) retryTimer = setTimeout(() => offerRetry(loading), 20000);
}

new MutationObserver(syncPage).observe(root, { subtree: true, childList: true });
syncPage();
