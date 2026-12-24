function createLiveDiscovery() {
  const active = { context:null, fixtures:null, recent:[], rows:[], suggestions:null,
    likes:new Set(), saves:new Set(), following:new Set(), paperSaves:new Set(), detail:null,
    paper:null, paperComments:[], profile:null, ownProfile:null, profileCounts:null, receivedLikes:null };
  let feedRequest = 0;
  let bootstrapSignal;

  async function fetchData(path, body, keepalive = false) {
    const multipart = body instanceof FormData;
    const response = await fetch('/preview-api/' + path, {
      cache:'no-store', method:body ? 'POST' : 'GET', keepalive, signal:bootstrapSignal,
      headers:body && !multipart ? {'Content-Type':'application/json'} : undefined,
      body:multipart ? body : body && JSON.stringify(body),
    });
    if (!response.ok) {
      const error = new Error('Preview request failed');
      error.status = response.status;
      error.code = (await response.json().catch(() => null))?.error;
      throw error;
    }
    return response.json();
  }

  async function session() {
    const knownKey = 'joincept-preview:has-session';
    const signIn = () => {
      const params = new URLSearchParams({panel:'signedOut',reason:'session',
        lang:new URLSearchParams(location.search).get('lang') || 'zh-Hans'});
      location.replace('/settings.html?' + params);
    };
    async function readIdentity() {
      const identity = await fetchData('identity');
      try { localStorage.setItem(knownKey,'1'); } catch { /* Cookies still protect the session. */ }
      return identity;
    }
    async function openSession() {
      // Another tab may have completed its first visit while this one waited.
      try { return await readIdentity(); }
      catch (error) { if (error.status !== 401) throw error; }
      let known = false;
      try { known = localStorage.getItem(knownKey) === '1'; } catch { /* Storage may be disabled. */ }
      if (known) {
        signIn();
        throw new Error('Session expired');
      }
      try { await fetchData('session', {}); }
      catch (error) {
        if (error.code === 'signed_out') signIn();
        throw error;
      }
      return readIdentity();
    }
    try { return await readIdentity(); }
    catch (error) {
      if (error.status !== 401) throw error;
      return navigator.locks ? navigator.locks.request('joincept-preview-session',openSession) : openSession();
    }
  }

  function mutate(command, body, keepalive = false) {
    const ctx = active.context;
    if (body instanceof FormData) {
      body.set('expectedIdentity',ctx.current.id);
      body.set('expectedRevision',String(ctx.revision));
      return fetchData(command,body);
    }
    return fetchData(command, {...body,expectedIdentity:ctx.current.id,expectedRevision:ctx.revision},keepalive);
  }

  async function loadInteractions() {
    const id = active.context.current.id;
    const [posts, papers, following] = await Promise.all([
      Promise.all(active.recent.map(row=>fetchData('posts/' + row.id))),
      fetchData('papers?tab=saved'),
      fetchData('profiles/' + id + '/social?type=following'),
    ]);
    active.likes = new Set(posts.filter(item=>item.liked).map(item=>item.post.id));
    active.saves = new Set(posts.filter(item=>item.saved).map(item=>item.post.id));
    active.paperSaves = new Set(papers.map(item=>item.id));
    active.following = new Set(following.map(item=>item.id));
  }

  async function loadFeed(tab, suggested = true) {
    const index = ++feedRequest;
    const [rows, suggestions] = await Promise.all([
      fetchData('posts?tab=' + encodeURIComponent(tab)),
      tab === 'recommended' && suggested ? fetchData('discovery') : Promise.resolve(null),
    ]);
    if (index !== feedRequest) return false;
    active.rows = rows;
    active.suggestions = suggestions;
    return true;
  }

  async function loadPage(postId, paperId, profileId) {
    if (postId) {
      const anchor = new URLSearchParams(location.search).get('comment');
      active.detail = await fetchData('posts/' + postId + (anchor ? '?comment=' + encodeURIComponent(anchor) : '')).catch(error => {
        if (error.status !== 404) throw error;
        return null;
      });
    }
    if (active.detail && postId) {
      const author = await fetchData('profiles/' + active.detail.post.author.id + '?preview=1');
      active.detail.authorFollowing = author.isFollowing;
    }
    if (paperId) {
      await loadPaperDiscussion(paperId);
    }
    if (profileId) {
      active.profile = await fetchData('profiles/' + profileId + '?preview=1').catch(error => {
        if (error.status !== 404) throw error;
        return null;
      });

    }
  }

  async function loadOwnProfileCounts() {
    active.profileCounts = null;
    try {
      const counts = await fetchData('me/social-counts');
      if (counts.identityId === active.context.current.id && counts.revision === active.context.revision) {
        active.profileCounts = counts;
      }
    } catch (error) {
      if (error.name === 'AbortError') throw error;
    }
  }

  async function loadOwnProfile() {
    active.ownProfile = await identityData('me/profile');
  }

  async function saveProfile(data) {
    data.set('expectedIdentity', active.context.current.id);
    data.set('expectedRevision', String(active.context.revision));
    await fetchData('profiles/edit', data);
    active.context = await fetchData('identity');
    await loadOwnProfile();
  }

  async function loadReceivedLikes() {
    active.receivedLikes = null;
    try {
      active.receivedLikes = (await identityData('messages/likes')).results;
    } catch (error) {
      if (error.name === 'AbortError') throw error;
    }
  }

  async function bootstrap(context,{signal} = {}) {
    bootstrapSignal = signal;
    try {
      [active.context, active.fixtures, active.recent] = await Promise.all([
        session(),fetchData('fixtures'),fetchData('posts?tab=latest'),
      ]);
      await Promise.all([loadInteractions(), loadPage(context.post,context.paper,context.profile),
        ...(context.personal ? [loadOwnProfileCounts(), loadOwnProfile()] : []),
        context.receivedLikes ? loadReceivedLikes() : Promise.resolve(),
        context.feed ? loadFeed(context.tab,!context.filtered) : Promise.resolve()]);
    } finally {
      bootstrapSignal = undefined;
    }
  }

  async function switchTo(kind, page) {
    ++feedRequest;
    await mutate('identity/switch',{kind});
    active.context = await fetchData('identity');
    active.recent = await fetchData('posts?tab=latest');
    await Promise.all([loadInteractions(), loadPage(page.post,page.paper,page.profile),
      ...(page.personal ? [loadOwnProfileCounts(), loadOwnProfile()] : []),
      page.receivedLikes ? loadReceivedLikes() : Promise.resolve(),
      page.feed ? loadFeed(page.tab,!page.filtered) : Promise.resolve()]);
  }

  function visit(kind,id) {
    return mutate('discovery/visit', {id,kind}, true);
  }

  async function change(command,id,set,enable) {
    const result = await mutate(command,{id,active:enable});
    if (set) {
      if (result.active ?? enable) set.add(id);
      else set.delete(id);
    }
    return result;
  }

  function searchHistoryKey() {
    const identity = active.context?.current.id;
    return identity ? 'joincept-preview:recent-searches:' + identity : null;
  }

  function recentSearches() {
    const key = searchHistoryKey();
    if (!key) return new Set();
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(saved)) {
        return new Set(saved.filter(term => typeof term === 'string' && term.length <= 128).slice(-8));
      }
    } catch {
      // The search page remains usable when browser storage is unavailable.
    }
    return new Set();
  }

  function saveRecentSearches(searches) {
    const key = searchHistoryKey();
    if (!key) return;
    try {
      if (searches.size) localStorage.setItem(key, JSON.stringify([...searches]));
      else localStorage.removeItem(key);
    } catch {
      // Search can continue without history.
    }
  }

  function feedView(params) {
    const keys = ['feed','discipline','topic','q'];
    return new URLSearchParams(keys.filter(key => params.get(key)).map(key => [key,params.get(key)])).toString();
  }

  function feedPositionKey() {
    const identity = active.context?.current.id;
    return identity ? 'joincept-preview:feed-position:' + identity : null;
  }

  function feedPosition() {
    const key = feedPositionKey();
    if (!key) return null;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (typeof saved?.view === 'string' && Number.isFinite(saved.scrollY) &&
          Number.isFinite(saved.offset) && Array.isArray(saved.order)) return saved;
    } catch {
      // Reading the feed is still possible with storage disabled.
    }
    return null;
  }

  function saveFeedPosition(position) {
    const key = feedPositionKey();
    if (!key) return;
    try {
      sessionStorage.setItem(key,JSON.stringify(position));
    } catch {
      // The current feed remains usable without a saved reading position.
    }
  }

  function restoreFeedOrder(previous) {
    const position = new Map(previous.map((id,index) => [id,index]));
    const indexFor = row => position.get(row.id) ?? Infinity;
    active.rows = [...active.rows].sort((first,second) => indexFor(first) - indexFor(second));
  }

  async function identityData(path) {
    const response = await fetchData(path);
    if (response.identityId !== active.context.current.id || response.revision !== active.context.revision) {
      const error = new Error('Preview identity changed');
      error.status = 409;
      throw error;
    }
    return response;
  }

  async function privateSearch(area, input) {
    const path = area === 'messages' ? 'messages/search' : 'me/search';
    return (await identityData(path + '?' + new URLSearchParams(input))).results;
  }

  function socialRead(path, options = {}) {
    return identityData(path + '?' + new URLSearchParams({...options,preview:'1'}));
  }

  const catalogPaper = paper => fetchData('catalog-paper',{doi:paper.doi,journal:paper.journal,year:paper.year,key:paper.sourceKey});
  function publishPost(data) {
    data.set('expectedIdentity',active.context.current.id);
    data.set('expectedRevision',String(active.context.revision));
    return fetchData('posts/save',data);
  }

  const profileContent = (id, input) => fetchData('profiles/' + encodeURIComponent(id) + '/content?' + new URLSearchParams(input));

  async function loadPaperDiscussion(id) {
    const [paper, comments] = await Promise.all([
      fetchData('papers/' + id + '?preview=1'), fetchData('papers/' + id + '/discussion' + (new URLSearchParams(location.search).has('comment') ? '?comment=' + encodeURIComponent(new URLSearchParams(location.search).get('comment')) : '')),
    ]);
    active.paper = paper;
    active.paperComments = comments;
    return { count:paper.replyCount, comments };
  }

  async function loadOlderPostComments() {
    const detail = active.detail;
    if (!detail?.next) return false;
    const page = await fetchData('posts/' + detail.post.id + '?before=' + encodeURIComponent(detail.next));
    if (detail !== active.detail) return false;
    const unique = new Map([...detail.comments,...page.comments].map(item => [item.id,item]));
    detail.comments = [...unique.values()];
    detail.next = page.next;
    return true;
  }
  async function loadPostDiscussion(id,anchor) {
    const authorFollowing = active.detail?.post.id === id ? active.detail.authorFollowing : undefined;
    active.detail = await fetchData('posts/' + id + (anchor ? '?comment=' + encodeURIComponent(anchor) : ''));
    active.detail.authorFollowing = authorFollowing;
    return { count:active.detail.post.replyCount, comments:active.detail.comments };
  }
  const searchPeople = (q,page) => fetchData('search/users?' + new URLSearchParams({q,page}));
  return {active,bootstrap,loadFeed,switchTo,visit,change,saveProfile,publishPost,catalogPaper,profileContent,loadPaperDiscussion,loadPostDiscussion,loadOlderPostComments,recentSearches,saveRecentSearches,privateSearch,feedView,feedPosition,saveFeedPosition,restoreFeedOrder,searchPeople,socialRead,socialWrite:mutate};
}
