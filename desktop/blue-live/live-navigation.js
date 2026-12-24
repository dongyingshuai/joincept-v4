function startLiveNavigation(mountPage, createService) {
  let active;
  let currentUrl = location.href;
  let pending;
  let identityChange;
  const scripts = new Map();
  const pageScriptNames = new Set([
    'journal-editions.js', 'journal-data/index.js', 'journal-archive.js',
    'journal-metrics.js', 'journal-catalog.js', 'paper-abstract.js', 'settings-preview.js',
  ]);

  function section(url) {
    if (url.origin !== location.origin) return null;
    if (url.pathname === '/' || url.pathname === '/index.html') return 'discover';
    if (url.pathname === '/settings.html' && url.searchParams.get('panel') !== 'signedOut') return 'settings';
    if (url.pathname === '/me.html') return 'me';
    if (url.pathname === '/messages.html') return 'messages';
    if (url.pathname === '/search.html' && url.searchParams.get('library') === 'papers' &&
        !url.searchParams.has('paper') && !url.searchParams.has('profile')) return 'papers';
    return null;
  }

  let service = createService();
  active = mountPage(service,{runIdentityChange});
  if (!section(new URL(currentUrl))) return active;
  document.body.dataset.liveNavigation = '';

  function keyFor(link) {
    return link.dataset.i18n || link.querySelector('[data-i18n]')?.dataset.i18n;
  }

  function destination(link, lang = document.documentElement.lang) {
    const paths = {
      discover:'/index.html',
      papers:'/search.html?library=papers&type=papers',
      messages:'/messages.html',
      me:'/me.html',
    };
    const path = paths[keyFor(link)];
    if (!path) return null;
    const url = new URL(path,location.origin);
    url.searchParams.set('layout','board-grid');
    url.searchParams.set('lang',lang);
    return url;
  }

  function updateNavigationLinks() {
    for (const link of document.querySelectorAll('.global-nav a,.bottom-nav a')) {
      const url = destination(link);
      if (url) link.href = url;
    }
  }

  function loadScript(src) {
    if (scripts.has(src)) return scripts.get(src);
    if (Array.from(document.head.querySelectorAll('script[src]')).some(script => script.src === src)) {
      return Promise.resolve();
    }
    const task = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.addEventListener('load', resolve, {once:true});
      script.addEventListener('error', () => {
        script.remove();
        scripts.delete(src);
        reject(new Error('Page script could not load'));
      }, {once:true});
      document.head.append(script);
    });
    scripts.set(src,task);
    return task;
  }

  let settingsStyle;
  function loadSettingsStyle() {
    if (settingsStyle) return settingsStyle;
    if (document.head.querySelector('link[href="settings-preview.css"]')) return Promise.resolve();
    settingsStyle = new Promise((resolve,reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'settings-preview.css';
      link.onload = resolve;
      link.onerror = () => {
        link.remove();
        settingsStyle = null;
        reject(new Error('Settings styles could not load'));
      };
      document.head.append(link);
    });
    return settingsStyle;
  }

  async function preparePage(url, signal) {
    const response = await fetch(url,{signal});
    if (!response.ok) throw new Error('Page could not load');
    if (response.redirected && new URL(response.url).searchParams.get('panel') === 'signedOut') {
      location.replace(response.url);
      throw new Error('Session ended');
    }
    const incoming = new DOMParser().parseFromString(await response.text(),'text/html');
    if (!incoming.querySelector('#main') || !incoming.querySelector('.top .tools')) throw new Error('Missing page content');
    if (section(url) === 'settings') await loadSettingsStyle();
    for (const script of incoming.head.querySelectorAll('script[src]')) {
      const src = new URL(script.getAttribute('src'),url);
      if (src.origin === url.origin && pageScriptNames.has(src.pathname.slice(1))) await loadScript(src.href);
    }
    return incoming;
  }

  function updateBody(incoming, page) {
    const body = document.body;
    const source = incoming.body;
    for (const key of ['page','paperLibrary','searchDetail','journalWall','directChat']) {
      delete body.dataset[key];
    }
    body.classList.toggle('settings-page',page === 'settings');
    if (source.dataset.page) body.dataset.page = source.dataset.page;
    if (page === 'papers') body.dataset.paperLibrary = '';

    const main = document.importNode(source.querySelector('#main'),true);
    document.querySelector('#main').replaceWith(main);
    const oldUtility = body.querySelector('.feed-utility');
    oldUtility?.remove();
    const newUtility = source.querySelector('.feed-utility');
    if (newUtility) main.after(document.importNode(newUtility,true));

    // The action area follows the active section. The header and both navigation nodes stay mounted.
    const tools = body.querySelector('.top .tools');
    const newTools = document.importNode(source.querySelector('.top .tools'),true);
    const shared = '.account, #language, .preview-language, .rail-utilities';
    for (const control of [...tools.children]) if (!control.matches(shared)) control.remove();
    for (const control of [...newTools.children].reverse()) if (!control.matches(shared)) tools.prepend(control);
    if (tools.querySelector('.account')) main.querySelector('.profile-page-actions .account')?.remove();
    else if (newTools.querySelector('.account')) tools.append(newTools.querySelector('.account'));
    tools.querySelectorAll('details[open]').forEach(menu => { menu.open = false; });
    tools.querySelectorAll(':popover-open').forEach(menu => menu.hidePopover());

    for (const nav of body.querySelectorAll('.global-nav,.bottom-nav')) {
      for (const link of nav.querySelectorAll('a')) {
        const selected = keyFor(link) === page;
        if (selected) link.setAttribute('aria-current','page');
        else link.removeAttribute('aria-current');
      }
    }
  }

  function cancel() {
    pending?.abort();
    pending = null;
    document.querySelector('#main')?.removeAttribute('aria-busy');
  }

  function runIdentityChange(task) {
    cancel();
    const previous = identityChange ?? Promise.resolve();
    const change = previous.catch(() => {}).then(task);
    identityChange = change;
    return change.finally(() => {
      if (identityChange === change) identityChange = null;
    });
  }

  function showLoadFailure() {
    const main = document.querySelector('#main');
    if (!main || main.querySelector('.preview-navigation-error')) return;
    const error = document.createElement('p');
    error.className = 'preview-navigation-error';
    error.setAttribute('role','status');
    error.textContent = {
      'zh-Hans':'页面暂时无法打开，请再次点击导航。',
      'zh-Hant':'頁面暫時無法開啟，請再次點選導覽。',
      en:'Could not open the page. Select the tab to try again.',
    }[document.documentElement.lang];
    main.prepend(error);
  }

  async function navigate(url, entry) {
    cancel();
    const page = section(url);
    if (url.href === currentUrl || (!entry && page === 'discover' && section(new URL(currentUrl)) === 'discover')) return;
    const request = new AbortController();
    pending = request;
    const signal = request.signal;
    const current = document.querySelector('#main');
    current.setAttribute('aria-busy','true');
    const next = page === 'settings' ? service : createService();
    try {
      await active.ready;
      if (identityChange) await identityChange;
      if (signal.aborted) return;
      const params = url.searchParams;
      const loading = AbortSignal.any([signal,AbortSignal.timeout(10000)]);
      const prepareData = page === 'settings' ? null : next.bootstrap({
        feed:page === 'discover',
        personal:page === 'me',
        receivedLikes:page === 'messages' && params.get('inbox') === 'likes',
        tab:['following','latest'].includes(params.get('feed')) ? params.get('feed') : 'recommended',
        discipline:params.get('discipline'),
        filtered:Boolean(params.get('discipline') || params.get('topic') || params.get('q')),
      }, {signal:loading});
      const [incoming] = await Promise.all([preparePage(url,loading),prepareData]);
      if (signal.aborted) return;
      active.rememberFeedPosition();
      if (!entry) {
        history.replaceState({...history.state,joinceptPage:true,scrollY},'',location.href);
        history.pushState({joinceptPage:true,scrollY:0},'',url);
      }
      active.dispose();
      const dialog = document.querySelector('#dialog');
      if (dialog?.open) dialog.close();
      updateBody(incoming,page);
      service = next;
      active = mountPage(next,{prepared:Boolean(next.active.context),resumeFeed:Boolean(entry),runIdentityChange});
      updateNavigationLinks();
      currentUrl = url.href;
      const nextMain = document.querySelector('#main');
      nextMain.focus({preventScroll:true});
      if (page !== 'discover') window.scrollTo({top:entry?.scrollY ?? 0,behavior:'instant'});
    } catch {
      if (!signal.aborted) {
        if (entry) history.replaceState({joinceptPage:true,scrollY},'',currentUrl);
        showLoadFailure();
      }
    } finally {
      if (pending === request) {
        pending = null;
        current.removeAttribute('aria-busy');
      }
    }
  }

  updateNavigationLinks();
  active.ready.then(updateNavigationLinks);
  history.scrollRestoration = 'manual';
  history.replaceState({...history.state,joinceptPage:true,scrollY},'',location.href);
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    let url;
    if (link.closest('.global-nav,.bottom-nav')) {
      url = destination(link);
    } else {
      url = new URL(link.href);
      const target = section(url);
      const source = section(new URL(location.href));
      const settingsLink = target && (target === 'settings' || source === 'settings');
      const catalogLink = link.closest('main') && target === 'papers' && source === 'papers';
      if (!settingsLink && !link.closest('.message-content-tools .message-tabs') && !catalogLink) return;
      if (catalogLink && (url.hash || url.href === location.href)) return;
    }
    if (!url) return;
    event.preventDefault();
    currentUrl = location.href;
    if (link.closest('.global-nav,.bottom-nav') && section(url) === 'discover' && section(new URL(currentUrl)) === 'discover') {
      cancel();
      const view = active;
      void Promise.resolve(identityChange).catch(() => {}).then(() => {
        if (view === active) return view.openDiscover();
      });
      return;
    }
    void navigate(url);
  });
  window.addEventListener('preview:route-state', () => {
    currentUrl = location.href;
    updateNavigationLinks();
  });
  window.addEventListener('popstate', event => {
    const url = new URL(location.href);
    const previous = new URL(currentUrl);
    if (section(url) === 'papers' && url.pathname === previous.pathname &&
        url.search === previous.search && url.hash !== previous.hash) {
      cancel();
      currentUrl = url.href;
      return;
    }
    if (!section(url)) {
      location.reload();
      return;
    }
    void navigate(url,event.state ?? {scrollY:0});
  });
  return active;
}
