// Set the preview shell before the parser reaches the navigation.
(() => {
  const params = new URLSearchParams(location.search);
  const { dataset } = document.body;
  const language = params.get('lang');
  if (['zh-Hans', 'zh-Hant', 'en'].includes(language)) document.documentElement.lang = language;
  const requested = params.get('layout');
  const live = Boolean(document.querySelector('script[src="live-discovery.js"]'));
  const knownBoardPage = ['search', 'messages', 'profile', 'compose'].includes(dataset.page);

  if (live || knownBoardPage || requested === 'board-grid') {
    dataset.cardGrid = 'true';
    dataset.layout = 'board';
  } else if (requested === 'board') {
    dataset.layout = 'board';
  }

  if (dataset.page === 'search' && params.get('library') === 'papers' && !params.has('paper') && !params.has('profile')) {
    dataset.paperLibrary = '';
  }

  if (live && dataset.page === 'messages' && /^[a-f0-9-]{36}$/i.test(params.get('contact') || '') &&
      !params.has('view') && (!params.has('inbox') || params.get('inbox') === 'messages')) {
    dataset.directChat = '';
  }

  if (!dataset.cardGrid) return;
  document.body.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link?.closest('.global-nav, .bottom-nav')) return;
    let url = new URL(link.href);
    if (url.hash === '#main') return;
    if (link.hasAttribute('data-paper-search') && url.hash === '#related') {
      url = new URL('search.html?type=papers&library=papers', location.href);
    }
    if (!url.searchParams.has('lang')) url.searchParams.set('lang', document.documentElement.lang);
    if (!url.searchParams.has('layout')) url.searchParams.set('layout', 'board-grid');
    link.href = url;
  });
})();
