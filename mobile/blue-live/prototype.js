function normalizeSearchText(value) {
  return value.normalize('NFKC').toLowerCase().trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/, '');
}

function searchScore(title, context, terms) {
  const name = normalizeSearchText(title);
  const text = normalizeSearchText(context);
  let score = 0;
  for (const term of terms) {
    if (name.includes(term)) score += 3;
    else if (text.includes(term)) score += 1;
    else return 0;
  }
  return score;
}

function mountPreviewPage(liveDiscovery, {prepared=false, runIdentityChange} = {}) {
const lifecycle = new AbortController();
const viewSignal = lifecycle.signal;

const iconPaths = {
  forward: '<path d="m14 4 7 6-7 6v-4c-5.2 0-8.2 1.9-11 6 .7-7.8 4.5-11.2 11-11.2Z"/>',
  trash: '<path d="M4 7h16m-11-3h6m3 3-1 13H7L6 7m4 4v5m4-5v5"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
  refresh: '<path d="M20 5v5h-5m5 0a8 8 0 1 0-1.6 7.1"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M8 7h8m-8 4h6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
  bell: '<path d="M10 21h4m-8-7V9a6 6 0 0 1 12 0v5l2 3H4l2-3Z"/>',
  image: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-5 3 3 3-4 5 5"/>',
  expand: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  history: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4V4Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 13.5a4.25 4.25 0 0 0 7 0M9 9.5h.01m5.99 0h.01"/>',
  more: '<circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  heart: '<path d="M20.8 8.6c0 4.1-8.8 9.1-8.8 9.1s-8.8-5-8.8-9.1a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/>',
  comment: '<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 9 9 0 0 1-3.2-.6L5 20l1.3-4A7.5 7.5 0 1 1 20 11.5Z"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  hash: '<path d="M5 9h14M4 15h14M11 4 8 20m8-16-3 16"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
  userPlus: '<circle cx="9" cy="7" r="3.5"/><path d="M2.5 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2m3-11v6m-3-3h6"/>',
  settings: '<path d="m10 3-.6 2.3-1.5.9-2.3-.7-2 3.4 1.7 1.7v1.8l-1.7 1.7 2 3.4 2.3-.7 1.5.9.6 2.3h4l.6-2.3 1.5-.9 2.3.7 2-3.4-1.7-1.7v-1.8l1.7-1.7-2-3.4-2.3.7-1.5-.9L14 3Z"/><circle cx="12" cy="11.5" r="3"/>',
  scope: '<path d="M12 3v4m0 10v4M3 12h4m10 0h4"/><circle cx="12" cy="12" r="6"/>'
};

const icon = (key) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + iconPaths[key] + '</svg>';
document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = icon(node.dataset.icon); });

const selected = new URLSearchParams(location.search);
const requestedLayout = selected.get('layout');
const serverDiscovery = typeof liveDiscovery !== 'undefined';
const layout = serverDiscovery ? 'board-grid' : ['messages','profile','search','compose'].includes(document.body.dataset.page) ? 'board-grid' :
  ['board', 'board-grid'].includes(requestedLayout) ? requestedLayout : 'stream';
const cardGrid = layout === 'board-grid';
const discoveryDemo = !serverDiscovery && cardGrid && selected.get('recommend') === '1';
const board = layout !== 'stream';
document.body.dataset.layout = board ? 'board' : 'stream';
if (cardGrid) document.body.dataset.cardGrid = 'true';
const languageSelect = document.querySelector('#language');
let languageIndex = Math.max(0, languages.indexOf(selected.get('lang')));
const t = (key) => phrases[key][languageIndex];
const sampleCount = (key, count) => t(key).replace('{count}', new Intl.NumberFormat(languages[languageIndex]).format(count));
let posts;
let date;
const paperTitle = 'Measuring Seasonal Change in Urban Green Space';
const doi = '10.55555/academic-test-design';
const demoPaperId = 'sample';
const paperLocationLimit = 80;
const feed = document.querySelector('#feed');
const feedUtility = document.querySelector('.feed-utility');
const refreshFeed = document.querySelector('[data-refresh-feed]');
const backTop = document.querySelector('[data-back-top]');
const postDetail = document.querySelector('#post-detail');
const composePage = document.querySelector('#compose-page');
const messageCenter = document.querySelector('#message-center');
const profileCenter = document.querySelector('#profile-center');
const searchContent = document.querySelector('#search-content');
const paperLibrary = Boolean(searchContent && selected.get('library') === 'papers');
const searchForm = document.querySelector('[data-search-form]');
const desktopSearchPanel = document.querySelector('#desktop-search-panel');
const searchTypes = { all: 'searchAll', posts: 'myPosts', papers: 'papers', users: 'searchUsers' };
const requestedSearchType = selected.get('type');
const searchType = Object.hasOwn(searchTypes, requestedSearchType) ? requestedSearchType : 'all';
const peopleSearch = serverDiscovery && searchType === 'users' && selected.get('people') === '1';
const catalogPapers = searchContent ? journalCatalog.read() : [];
const requestedPaper = selected.get('paper');
const backendPaper = serverDiscovery && /^[a-f0-9-]{36}$/.test(requestedPaper ?? '') ? requestedPaper : null;
let catalogPaper = catalogPapers.find(paper => paper.id === requestedPaper);
let linkedCatalogId = null;
let catalogRequest = null;
const libraryJournal = paperLibrary ? selected.get('journal') || '' : '';
const libraryIssue = libraryJournal ? selected.get('issue') || '' : '';
const libraryYear = libraryJournal ? selected.get('year') || '' : '';
const archiveJournal = paperLibrary ? archiveByName.get(libraryJournal) : null;
const paperPreview = Boolean(backendPaper || catalogPaper || (archiveJournal && libraryYear && libraryIssue && requestedPaper));
const paperOrigin = paperPreview ? selected.get('fromPost') : null;
const publicProfileId = searchContent && !paperPreview ? selected.get('profile') : null;
const profileOrigin = publicProfileId ? selected.get('profileFromPost') : null;
const profileFromGroup = publicProfileId && /^[a-f0-9-]{36}$/.test(selected.get('profileFromGroup') ?? '') ? selected.get('profileFromGroup') : null;
const profileConnections = publicProfileId && ['following','followers'].includes(selected.get('connections')) ? selected.get('connections') : '';
const connectionsFromMe = profileConnections && selected.get('fromMe');
const publicProfileTab = selected.get('profileTab') === 'research' ? 'research' : 'posts';
let profileQuery = (selected.get('profileQ') || '').trim().slice(0,128);
const activitySections = new Set(['saved','liked','history']);
const activityKind = selected.get('activity') === 'paper' ? 'paper' : 'post';
const profileCopy = {
  ipRegion:['IP 属地','IP 屬地','IP region'],
  openCover:['查看封面大图','查看封面大圖','View cover image'],
  search:['搜索此人的帖子和论文','搜尋此人的貼文和論文','Search this profile’s posts and papers'],
  searchPosts:['搜索此人的帖子','搜尋此人的貼文','Search this profile’s posts'],
  noMatches:['没有找到匹配的内容','沒有找到符合的內容','No matching results'],
  empty:['这里还没有记录','這裡還沒有紀錄','No activity yet'],
  comments:['写评论','寫評論','Write a comment'],
  commentPlaceholder:['写下你的评论…','寫下你的評論…','Write a comment…'],
  commentSent:['评论已发布','評論已發布','Comment posted'],
  commentLoadError:['评论已发布，刷新后可查看。','評論已發布，重新整理後可查看。','Comment posted. Reload to see it.'],
  interactionLoading:['正在连接讨论区…','正在連接討論區…','Connecting to the discussion…'],
  interactionMissing:['这条题录暂时无法连接讨论区。','這筆題錄暫時無法連接討論區。','This record is temporarily unavailable for discussion.'],
};
const profileText = key => profileCopy[key][languageIndex];
const profileFromFeed = Boolean(publicProfileId && selected.get('profileFromFeed') === '1');
const profileFromFollowers = Boolean(publicProfileId && selected.get('profileFromFollowers') === '1');
const contactReturn = selected.get('profileFromContact');
const profileFromContact = publicProfileId && ['1','settings'].includes(contactReturn) ? contactReturn : '';
const fromSearch = postDetail && selected.get('from') === 'search';
const profileTabs = { research: 'researchOutput', posts: 'myPosts', saved: 'saved', liked: 'likedPosts', history: 'postHistory' };
function profileTabLabel(section, label) {
  return (['saved','liked','history'].includes(section) ? icon('lock') : '') + t(label);
}
let previewIdentity = profileCenter && ['community', 'academic'].includes(selected.get('preview')) ? selected.get('preview') : '';
const requestedProfileSection = selected.get('section');
let profileSection = ['edit','settings'].includes(requestedProfileSection) ? 'edit'
  : Object.hasOwn(profileTabs,requestedProfileSection) ? requestedProfileSection : '';
const followersCopy = {
  title:['新增关注','新增關注','New followers'],
  action:['关注了你','關注了你','followed you'],
  empty:['还没有新的关注','還沒有新的關注','No new followers yet'],
  back:['返回新增关注','返回新增關注','Back to new followers'],
  more:['查看更多','查看更多','Show more'],
  retry:['重新加载','重新載入','Try again'],
  failed:['关注消息加载失败','關注訊息載入失敗','Could not load follower notifications'],
};
const inboxLikes = {
  title:['点赞','點讚','Likes'],
  comment:['赞了你的评论','按讚了你的留言','liked your comment'],
  reply:['赞了你的回复','按讚了你的回覆','liked your reply'],
  action:['赞了你的帖子','按讚了你的貼文','liked your post'],
  empty:['还没有收到点赞','尚未收到任何讚','No likes yet'],
  unavailable:['暂时无法加载点赞，请刷新后重试。','暫時無法載入點讚，請重新整理後再試。','Could not load likes. Refresh to try again.'],
};
const messageCategories = serverDiscovery ? ['messages','activity','likes','followers'] : ['messages','activity'];
const messageCategory = messageCategories.includes(selected.get('inbox')) ? selected.get('inbox') : 'messages';
const filter = document.querySelector('.filter-status');
const dialog = document.querySelector('#dialog');
const dialogContent = document.querySelector('#dialog-content');
const status = document.querySelector('#status');
const session = { tab: ['following', 'latest'].includes(selected.get('feed')) ? selected.get('feed') : 'recommended', topic: '', query: '', identity: 'community' };
const topics = ['ecology', 'methods', 'openData'];
const quickDisciplines = ['life', 'physics', 'ai', 'chemical'];
const disciplineGroups = {
  disciplineNatural: ['mathematics', 'physics', 'chemistry', 'earth', 'astronomy'],
  disciplineHealth: ['life', 'medicine', 'agriculture', 'psychology'],
  disciplineEngineering: ['computing', 'ai', 'electronics', 'mechanical', 'materials', 'chemical', 'civil', 'energy'],
  disciplineHumanities: ['social', 'economics', 'law', 'education', 'humanities', 'arts'],
  disciplineCross: ['interdisciplinary']
};
const disciplines = Object.values(disciplineGroups).flat();
const requestedSearchField = selected.get('field');
const searchField = searchType !== 'users' && disciplines.includes(requestedSearchField) ? requestedSearchField : '';
const disciplineTabs = document.querySelector('#disciplines');
const disciplineTrigger = document.querySelector('.discipline-picker-trigger');
session.discipline = cardGrid && disciplines.includes(selected.get('discipline')) ? selected.get('discipline') : '';
const discoveryActions = ['reads', 'paperViews', 'paperReads', 'paperDiscussions', 'paperSaves', 'follows'];
const actions = Object.fromEntries(['community', 'academic'].map(identity => [identity, {
  ...Object.fromEntries(['like', 'save', 'views', 'searches', ...discoveryActions].map(key => [key, new Set()])),
  recommendationOffset: 0
}]));
const profileEdits = {};
let registeredProfiles = null;
let registrationBlocked = false;
let previewPosts = [];
const previewTitleLimit = 120;
const previewBodyLimit = 1600;
const previewImageCount = 18;
const previewSourceLimit = 12_000_000;
const previewImageBudget = 96 * 1024;
const previewImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const profileImageFields = {
  avatarImage: { name:'profileAvatar', change:'changeAvatar', maxSide:512 },
  coverImage: { name:'profileCover', change:'changeCover', maxSide:1600 }
};
const composeImages = [];
const affiliationLimit = 100;
const positionLimit = 60;
const profileDefaults = {
  community: { name: '城市观测记', number: '3671950284', letter: '城', avatar: 'field', bio: 'profileCommunityBio', cover: 'cover-community.webp' },
  academic: { name: '林知遥', number: '8047261539', letter: '林', avatar: 'lin', bio: 'profileAcademicBio', affiliation: '', position: '', cover: 'cover-academic.webp' }
};

function profileFor(identity) {
  const profile = profileDefaults[identity];
  if (serverDiscovery) {
    const owner = liveDiscovery.active.context?.options.find(option => option.kind === identity.toUpperCase());
    const details = liveDiscovery.active.ownProfile;
    const own = details?.identityId === owner?.id ? details : null;
    const bio = own?.profile?.bio;
    return {
      ...profile, cover:'', number:own?.profile?.number ?? '', name:owner?.name ?? profile.name,
      bio:bio == null || bio === '众音本地预览的演示资料。' ? t(profile.bio) : bio,
      affiliation:own?.profile?.institution ?? '', position:own?.profile?.position ?? '',
      field:own?.profile?.field ?? '', orcid:own?.profile?.orcid ?? '',
      avatarImage:owner?.avatarId ? '/preview-api/media/' + owner.avatarId : '',
      coverImage:own?.coverImage ?? '',
    };
  }
  if (registeredProfiles) {
    const current = { ...profile, ...registeredProfiles[identity], ...profileEdits[identity] };
    return { ...current, avatar: 'registered-' + identity, letter: Array.from(current.name.trim())[0] ?? profile.letter };
  }
  return { ...profile, bio: t(profile.bio), ...profileEdits[identity] };
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, mark => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;', "'":'&#39;'}[mark]));
}

function previewStateKey() {
  return sessionStorage.getItem('joincept-active-registration') || 'joincept-prototype-state';
}

function restoreDemoState() {
  try {
    const key = previewStateKey();
    const state = JSON.parse(sessionStorage.getItem(key));
    if (key !== 'joincept-prototype-state' && state?.demoRealNameVerified !== true) {
      registrationBlocked = true;
      document.body.hidden = true;
      location.replace('register-preview.html?' + new URLSearchParams({lang:languages[languageIndex], resume:'1'}));
      return;
    }
    if (!state) return;
    const registered = state.registeredProfiles;
    registeredProfiles = null;
    const identities = ['community', 'academic'];
    if (identities.every(identity => {
      const profile = registered?.[identity];
      return profile && typeof profile.name === 'string' && profile.name.trim() &&
        typeof profile.number === 'string' && /^\d{10}$/.test(profile.number);
    }) && registered.community.number !== registered.academic.number) {
      registeredProfiles = Object.fromEntries(identities.map(identity => {
        const { name, number, affiliation, position } = registered[identity];
        return [identity, {
          name: name.trim().slice(0,36), number, bio:'',
          affiliation: identity === 'academic' && typeof affiliation === 'string' ? affiliation.trim().slice(0, affiliationLimit) : '',
          position: identity === 'academic' && typeof position === 'string' ? position.trim().slice(0, positionLimit) : ''
        }];
      }));
    }
    session.identity = state.identity === 'academic' ? 'academic' : 'community';
    previewPosts = Array.isArray(state.previewPosts) ? state.previewPosts.filter(post =>
      post && /^preview-[a-f0-9-]{36}$/.test(post.id) && Object.hasOwn(profileDefaults, post.identity) &&
      disciplines.includes(post.discipline) && typeof post.title === 'string' && typeof post.body === 'string' &&
      post.title.length <= previewTitleLimit && post.body.length <= previewBodyLimit &&
      typeof post.createdAt === 'string' && Number.isFinite(Date.parse(post.createdAt)))
      .map(({id, identity, discipline, title, body, createdAt, image, images, paperId, paperLocation}) => ({
        id, identity, discipline, title, body, createdAt,
        ...(paperId === demoPaperId && {
          paperId, paperLocation: typeof paperLocation === 'string' ? paperLocation.trim().slice(0, paperLocationLimit) : ''
        }),
        images: Array.isArray(images) ? images.filter(value => isPreviewImage(value)).slice(0, previewImageCount) :
          isPreviewImage(image) ? [image] : []
      })) : [];
    for (const identity of identities) {
      delete profileEdits[identity];
      const profile = state.profiles?.[identity];
      if (typeof profile?.name === 'string' && typeof profile?.bio === 'string') {
        profileEdits[identity] = { name: profile.name, bio: profile.bio };
        for (const field of Object.keys(profileImageFields)) {
          if (isPreviewImage(profile[field], previewImageBudget)) profileEdits[identity][field] = profile[field];
        }
        if (identity === 'academic') {
          if (typeof profile.affiliation === 'string') profileEdits[identity].affiliation = profile.affiliation.trim().slice(0, affiliationLimit);
          if (typeof profile.position === 'string') profileEdits[identity].position = profile.position.trim().slice(0, positionLimit);
        }
      }
      for (const action of ['like', 'save', 'views']) actions[identity][action] = new Set(state[identity]?.[action]);
      for (const action of discoveryActions) {
        const values = state[identity]?.[action];
        actions[identity][action] = new Set(Array.isArray(values) ?
          values.filter(value => typeof value === 'string' && value.length <= 256).slice(-120) : []);
      }
      const offset = state[identity]?.recommendationOffset;
      actions[identity].recommendationOffset = Number.isSafeInteger(offset) && offset >= 0 ? offset : 0;
      const searches = state[identity]?.searches;
      actions[identity].searches = new Set(Array.isArray(searches) ?
        searches.filter(query => typeof query === 'string' && query.length <= 128).slice(-8) : []);
    }
  } catch {
    // The static preview also works with browser storage disabled.
  } finally {
    if (previewIdentity) session.identity = previewIdentity;
  }
}
function saveDemoState() {
  if (registrationBlocked) return false;
  try {
    sessionStorage.setItem(previewStateKey(), JSON.stringify({
      identity: session.identity,
      registeredProfiles,
      ...(registeredProfiles && { demoRealNameVerified:true }),
      profiles: profileEdits,
      previewPosts,
      ...Object.fromEntries(Object.entries(actions).map(([identity, activity]) => [identity,
        Object.fromEntries(Object.entries(activity).map(([type, value]) => [type, value instanceof Set ? [...value] : value]))
      ]))
    }));
    return true;
  } catch {
    // Existing preview interactions can remain in memory for the current page.
    return false;
  }
}
if (!serverDiscovery) restoreDemoState();
const currentActions = () => serverDiscovery ? {
  ...actions[session.identity], like:liveDiscovery.active.likes, save:liveDiscovery.active.saves,
  follows:liveDiscovery.active.following, paperSaves:liveDiscovery.active.paperSaves,
} : actions[session.identity];

const people = {
  field: ['城市观测记', '城', 'field', 'community'],
  question: ['梁清禾', '梁', 'liang', 'academic'],
  paper: ['周越', '周', 'zhou', 'academic'],
  chart: ['林知遥', '林', 'lin', 'academic'],
  note: ['实验室窗边', '实', 'window', 'community'],
  'field-log': ['田野手记', '田', 'field-log', 'community'],
  calibration: ['林知遥', '林', 'lin', 'academic'],
  protocol: ['实验室窗边', '实', 'window', 'community'],
  pump: ['周越', '周', 'zhou', 'academic'],
  diagram: ['流程边记', '流', 'window', 'community']
};

const picturedAvatars = new Set(['field','liang','lin','reply']);
const avatar = (letter, key, photo) => '<span class="avatar avatar-' + key + '" aria-hidden="true">' +
  (photo ? '<img src="' + escapeHtml(photo) + '" alt="">' : picturedAvatars.has(key) ? '' : escapeHtml(letter)) + '</span>';

const postKey = post => post.fixture ?? post.id;

function publicAvatarKey(person) {
  const sample = serverDiscovery && liveDiscovery.active.fixtures?.authorFixtures?.[person.id];
  return people[sample]?.[2] ?? profileDefaults[person.kind?.toLowerCase()]?.avatar ?? 'initial';
}

function contactAvatar(person) {
  const image = person.avatarId
    ? '/preview-api/media/' + encodeURIComponent(person.avatarId)
    : null;
  return avatar(Array.from(person.name || '·')[0], publicAvatarKey(person), image);
}

function postAuthor(post) {
  if (post.serverAuthor) {
    const name = post.serverAuthor.name ?? '—';
    const sample = people[postKey(post)];
    return [name, Array.from(name)[0], sample?.[2] ?? 'reply', post.serverAuthor.kind.toLowerCase()];
  }
  if (!post.identity) return people[post.id];
  const profile = profileFor(post.identity);
  return [profile.name, profile.letter, profile.avatar, post.identity];
}

function postTopicLabel(post) {
  return post.topic ? t(post.discipline) + ' · ' + t(post.topic) : t(post.discipline);
}

function postTopicLinks(post) {
  const entry = (param,key) => {
    const params = new URLSearchParams({layout:'board-grid',lang:languages[languageIndex],[param]:key});
    return '<a href="index.html?' + escapeHtml(params.toString()) + '">' + escapeHtml(t(key)) + '</a>';
  };
  return entry('discipline',post.discipline) + (post.topic ? ' <span aria-hidden="true">·</span> ' + entry('topic',post.topic) : '');
}

function author(post) {
  const [name, letter, key, role] = postAuthor(post);
  const profile = cardGrid ? profileFor(role) : null;
  const displayName = !serverDiscovery && profile?.avatar === key ? profile.name : name;
  const time = post.createdAt ? new Date(post.createdAt) : null;
  const timeText = time ? new Intl.DateTimeFormat(languages[languageIndex], { month: 'short', day: 'numeric' }).format(time) : date;
  const datetime = time ? time.toISOString() : '2026-11-21';
  const link = serverDiscovery
    ? '<a class="author author-profile-link" href="' + publicProfileURL(postProfileId(post), postDetail ? post.id : '', Boolean(feed)) + '">'
    : '<div class="author">';
  return link + avatar(letter, key, post.serverAuthor?.avatarId ? '/preview-api/media/' + post.serverAuthor.avatarId : profile?.avatar === key ? profile.avatarImage : null) +
    '<div><strong lang="zh-Hans">' + escapeHtml(displayName) + '</strong><span class="author-identity" data-role="' + escapeHtml(role) + '">' +
    t(role) + '</span></div><time datetime="' + datetime + '">' + timeText + '</time>' + (serverDiscovery ? '</a>' : '</div>');
}

function likeCount(post, liked) {
  return post.serverAuthor ? post.likes : (cardGrid ? post.likes : 0) + Number(liked);
}

const shareCopy = {
  forward:['转发','轉發','Forward'], post:['帖子','貼文','Post'], paper:['论文','論文','Paper'],
  comment:['评论','留言','Comment'], copy:['复制链接','複製連結','Copy link'],
  system:['系统分享','系統分享','Share via…'], copied:['链接已复制','連結已複製','Link copied'],
  contact:['选择联系人','選擇聯絡人','Choose a recipient'], search:['搜索用户','搜尋使用者','Search people'],
  recentEmpty:['搜索用户名来选择联系人','搜尋使用者名稱來選擇聯絡人','Search by name to choose a recipient'],
  sent:['已转发','已轉發','Forwarded'], manual:['长按复制链接','長按複製連結','Select and copy the link'],
};
const shareText = key => shareCopy[key][languageIndex];

function forwardButton(kind,id,commentId = '') {
  const label = shareText('forward') + ' · ' + shareText(commentId ? 'comment' : kind);
  return '<button type="button" data-forward="' + kind + '" data-id="' + escapeHtml(id) +
    '" data-anchor="' + escapeHtml(commentId) + '" title="' + label + '" aria-label="' + label + '">' + icon('forward') + '</button>';
}

function openForward(button) {
  const {forward:kind,id,anchor} = button.dataset;
  const paper = kind === 'paper';
  const url = new URL(paper ? 'search.html' : 'post.html',location.href);
  url.searchParams.set(paper ? 'paper' : 'id',id);
  if (paper) url.searchParams.set('type','papers');
  if (anchor) { url.searchParams.set('comment',anchor); url.hash = 'comment-' + anchor; }
  const title = button.closest('.post-comment,.paper-comment')?.querySelector('.comment-text,p')?.textContent ||
    button.closest('article,li')?.querySelector('h1,h2,.profile-post-title strong')?.textContent || postDetail?.querySelector('.post-reading h1')?.textContent || shareText(anchor ? 'comment' : kind);
  const heading = shareText('forward') + ' · ' + shareText(anchor ? 'comment' : kind);
  dialogView(heading,'<div class="forward-panel"><p class="forward-preview"></p><div class="forward-options">' +
    '<button type="button" data-copy>' + shareText('copy') + '</button>' +
    (navigator.share ? '<button type="button" data-system>' + shareText('system') + '</button>' : '') +
    '</div><label>' + shareText('contact') + '<input type="search" placeholder="' + shareText('search') + '"></label>' +
    '<div class="forward-contacts"></div><p role="status"></p><button type="button" class="primary" data-send disabled>' +
    shareText('forward') + '</button></div>');
  const panel = dialogContent.querySelector('.forward-panel');
  const list = panel.querySelector('.forward-contacts');
  const input = panel.querySelector('input');
  const send = panel.querySelector('[data-send]');
  const feedback = panel.querySelector('[role=status]');
  const ctx = liveDiscovery.active.context;
  const current = () => panel.isConnected && dialog.open && ctx === liveDiscovery.active.context && !viewSignal.aborted;
  panel.querySelector('.forward-preview').textContent = title;
  panel.querySelector('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(url.href); feedback.textContent = shareText('copied'); }
    catch {
      feedback.textContent = shareText('manual');
      const field = document.createElement('input');
      field.readOnly = true; field.value = url.href; feedback.append(field); field.select();
    }
  };
  const system = panel.querySelector('[data-system]');
  if (system) system.onclick = async () => {
    try { await navigator.share({title,url:url.href}); }
    catch (error) { if (error.name !== 'AbortError') feedback.textContent = previewSocialLabels.tryAgain[languageIndex]; }
  };
  let recipient, requestKey, version = 0;
  async function contacts() {
    const versionAtStart = ++version;
    const q = input.value.trim();
    recipient = null; send.disabled = true; list.replaceChildren();
    try {
      const rows = q ? (await liveDiscovery.searchPeople(q,1)).items :
        (await liveDiscovery.socialRead('messages')).items.map(row=>row.person);
      if (!current() || versionAtStart !== version) return;
      for (const person of rows.filter(person=>!isOwnPreviewProfile(person.id))) {
        const choice = document.createElement('button');
        choice.type = 'button'; choice.setAttribute('aria-pressed','false');
        choice.innerHTML = contactAvatar(person) + '<span>' + escapeHtml(person.name) + '</span>';
        choice.onclick = () => {
          list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
          choice.setAttribute('aria-pressed','true'); recipient = person.id; requestKey = crypto.randomUUID(); send.disabled = false;
        };
        list.append(choice);
      }
      feedback.textContent = list.childElementCount ? '' : q ? t('searchNoResults') : shareText('recentEmpty');
    } catch { if (current() && versionAtStart === version) feedback.textContent = previewSocialLabels.tryAgain[languageIndex]; }
  }
  input.oninput = contacts;
  void contacts();
  send.onclick = async () => {
    if (!recipient || send.disabled || !current()) return;
    send.disabled = true; input.disabled = true; list.inert = true;
    try {
      await liveDiscovery.socialWrite('messages/send',{id:recipient,requestKey,
        body:'【' + shareText(anchor ? 'comment' : kind) + '】' + title.trim().slice(0,180) + '\n' + url.href});
      if (current()) { send.textContent = shareText('sent'); feedback.textContent = shareText('sent'); }
    } catch (error) {
      if (current()) {
        feedback.textContent = (previewSocialLabels[error.code] || previewSocialLabels.tryAgain)[languageIndex];
        send.disabled = false; input.disabled = false; list.inert = false;
      }
    }
  };
}

function commentActions(item,kind,id) {
  return '<span class="comment-actions"><button type="button" data-comment-like="' + item.id + '" data-kind="' + kind +
    '" aria-pressed="' + Boolean(item.liked) + '" aria-label="' + sampleCount('likeCount',item.likeCount || 0) + '">' +
    icon('heart') + '<span>' + (item.likeCount || 0) + '</span></button>' + forwardButton(kind,id,item.id) + '</span>';
}

async function likeComment(button) {
  const {commentLike:id,kind} = button.dataset;
  const records = kind === 'post' ? liveDiscovery.active.detail?.comments : liveDiscovery.active.paperComments;
  const item = records?.find(row=>row.id === id);
  if (!item || button.disabled) return;
  button.disabled = true;
  try {
    const result = await liveDiscovery.socialWrite('comments/like',{id,kind,active:!item.liked});
    item.liked = result.active; item.likeCount = result.likeCount;
    button.setAttribute('aria-pressed',String(result.active));
    button.setAttribute('aria-label',sampleCount('likeCount',result.likeCount));
    button.querySelector('span').textContent = result.likeCount;
  } catch { if (button.isConnected) status.textContent = previewSocialLabels.tryAgain[languageIndex]; }
  finally { button.disabled = false; }
}

function commands(post) {
  const replies = post.replyCount ?? (postKey(post) === 'question' ? 1 : 0);
  const commentsLabel = replies || cardGrid ? sampleCount('commentCount', replies) : t('comments');
  const commentsText = cardGrid && !postDetail ? new Intl.NumberFormat(languages[languageIndex]).format(replies) :
    postDetail && serverDiscovery ? String(replies) : replies || cardGrid ? sampleCount(replies === 1 ? 'replyCountText' : 'replyCountPlural', replies) : '';
  const replyLink = '<a class="reply-entry" href="' + (postDetail ? '#discussion' : previewURL('post.html', post.id, 'discussion')) +
    '" aria-label="' + commentsLabel + '" data-comment-counter>' + icon('comment') + '<span>' + commentsText + '</span></a>';
  const liked = serverDiscovery && postDetail ? Boolean(liveDiscovery.active.detail?.liked) : currentActions().like.has(post.id);
  const count = likeCount(post, liked);
  const likeButton = '<button data-toggle="like" data-id="' + post.id + '" aria-pressed="' + liked + '" aria-label="' +
    (cardGrid ? sampleCount('likeCount', count) : t('like')) + '">' + icon('heart') + '<span>' +
    (cardGrid || liked ? new Intl.NumberFormat(languages[languageIndex]).format(count) : '') + '</span></button>';

  const saved = serverDiscovery && postDetail ? Boolean(liveDiscovery.active.detail?.saved) : currentActions().save.has(post.id);
  return '<div class="post-actions">' + (serverDiscovery && postDetail ? '<button class="post-write" data-compose-comment>' + icon('comment') + profileText('comments') + '</button>' : '') + likeButton + replyLink +
    '<button data-toggle="save" data-id="' + post.id + '" aria-pressed="' + saved + '" aria-label="' + t('save') + ' · ' + (post.saveCount ?? 0) + '">' +
    icon('bookmark') + '<span>' + (post.saveCount ?? 0) + '</span></button>' + '</div>';
}

function reply() {
  return '<div class="reply">' + avatar('格', 'reply') + '<div><div class="reply-by"><strong lang="zh-Hans">格物手记</strong><span>' + t('replyLabel') + '</span></div><p>' + t('replyBody') + '</p></div></div>';
}

const postImages = {
  field: { file: 'field-cover.webp', width: 1120, height: 747, alt: 'photoAlt', caption: 'fieldCaption', zoom: 'zoomPhoto', title: 'photo' },
  question: { file: 'sampling-log-portrait.webp', width: 600, height: 750, alt: 'samplingLogAlt', caption: 'fieldLogCaption', zoom: 'zoomFieldLog', title: 'fieldLogPhoto' },
  'field-log': { file: 'field-log.webp', width: 900, height: 600, alt: 'fieldLogAlt', caption: 'fieldLogCaption', zoom: 'zoomFieldLog', title: 'fieldLogPhoto' },
  chart: { file: 'observation-chart.png', width: 1200, height: 360, alt: 'chartAlt', caption: 'chart', zoom: 'zoomChart', title: 'chart' }
};

function postImage(post) {
  const photo = postImages[postKey(post)];
  if (!serverDiscovery) return photo;
  if (!post.imageId) return null;
  return { ...(photo ?? postImages.field), file:'/preview-api/media/' + post.imageId };
}

function picture(image, loading = '') {
  return '<img src="' + image.file + '" width="' + image.width + '" height="' + image.height +
    '" alt="' + t(image.alt) + '"' + loading + '>';
}

function isPreviewImage(value, budget = 1_000_000) {
  return typeof value === 'string' && value.length <= Math.ceil(budget / 3) * 4 + 30 &&
    /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/]+={0,2}$/i.test(value);
}

function previewImageTag(image, lazy = false) {
  return '<img src="' + image + '" alt="' + t('composeImageAlt') + '"' + (lazy ? ' loading="lazy"' : '') + '>';
}

function previewCover(images, showCount = true) {
  return '<div class="preview-cover">' + previewImageTag(images[0]) +
    (showCount && images.length > 1 ? '<span class="preview-image-count">' + sampleCount('previewImageCount', images.length) + '</span>' : '') + '</div>';
}

function galleryControls(count) {
  const prev = ['上一张','上一張','Previous photo'][languageIndex];
  const next = ['下一张','下一張','Next photo'][languageIndex];
  return '<div class="gallery-pager"><button type="button" data-step="-1" aria-label="' + prev + '" disabled>' + icon('chevron') +
    '</button><span class="gallery-count" aria-live="polite">1 / ' + count + '</span><button type="button" data-step="1" aria-label="' +
    next + '">' + icon('chevron') + '</button></div>';
}

function wireGallery(container,initial = 0) {
  const track = container.querySelector('.preview-post-gallery');
  const pager = container.querySelector('.gallery-pager');
  if (!pager) return;
  const count = track.children.length;
  const prev = pager.querySelector('[data-step="-1"]');
  const next = pager.querySelector('[data-step="1"]');
  const label = pager.querySelector('.gallery-count');
  let index = 0;
  function sync() {
    if (!track.clientWidth) return;
    index = Math.min(count - 1,Math.max(0,Math.round(track.scrollLeft / track.clientWidth)));
    label.textContent = (index + 1) + ' / ' + count;
    prev.disabled = index === 0;
    next.disabled = index === count - 1;
  }
  function advance(step) {
    const target = Math.min(count - 1,Math.max(0,index + step));
    track.scrollTo({left:target * track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
  let drag = null;
  let suppressClick = false;
  track.addEventListener('dragstart',event => event.preventDefault());
  track.addEventListener('pointerdown',event => {
    suppressClick = false;
    if (event.pointerType === 'mouse' && event.button === 0) {
      drag = {x:event.clientX,start:track.scrollLeft,active:false,id:event.pointerId};
    }
  });
  track.addEventListener('pointermove',event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!event.buttons) { drag = null; return; }
    const delta = event.clientX - drag.x;
    if (!drag.active) {
      if (Math.abs(delta) < 6) return;
      drag.active = true;
      track.classList.add('is-dragging');
      track.setPointerCapture(event.pointerId);
    }
    track.scrollLeft = drag.start - delta;
  });
  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const {active,start} = drag;
    drag = null;
    if (!active) return;
    suppressClick = true;
    const delta = track.scrollLeft - start;
    const offset = Math.abs(delta) > track.clientWidth * .16 ? Math.sign(delta) : 0;
    const page = Math.round(start / track.clientWidth) + offset;
    track.classList.remove('is-dragging');
    track.scrollTo({left:page * track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
  track.addEventListener('pointerup',finishDrag);
  track.addEventListener('lostpointercapture',finishDrag);
  track.addEventListener('pointercancel',finishDrag);
  track.addEventListener('click',event => {
    if (suppressClick && event.detail) { event.preventDefault(); event.stopPropagation(); suppressClick = false; }
  },true);
  track.addEventListener('scroll',sync,{passive:true});
  pager.addEventListener('click',event => {
    const button = event.target.closest('[data-step]');
    if (button) advance(Number(button.dataset.step));
  });
  container.addEventListener('keydown',event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault(); advance(event.key === 'ArrowLeft' ? -1 : 1);
  });
  track.scrollTo({left:initial * track.clientWidth,behavior:'instant'});
  sync();
  return () => index;
}

function openGallery(button) {
  const original = button.closest('.gallery-frame');
  const images = original ? [...original.querySelectorAll('.photo img')] : [button.querySelector('img')];
  const index = Math.max(0,images.indexOf(button.querySelector('img')));
  const slides = images.map(img => '<figure><img src="' + escapeHtml(img.currentSrc || img.src) +
    '" alt="' + escapeHtml(img.alt) + '"></figure>').join('');
  dialogView(images[index].alt || t('photo'),'<div class="post-image-full gallery-frame"><div class="preview-post-gallery">' + slides +
    '</div>' + (images.length > 1 ? galleryControls(images.length) : '') + '</div>');
  const current = wireGallery(dialogContent.querySelector('.gallery-frame'),index);
  if (current && original) {
    dialog.addEventListener('close',() => {
      const track = original.querySelector('.preview-post-gallery');
      const page = current();
      track.scrollTo({left:page * track.clientWidth,behavior:'instant'});
      original.querySelectorAll('.photo')[page].focus({preventScroll:true});
    },{once:true});
  }
}

function hasPaperReference(post) {
  return serverDiscovery ? Boolean(post.paperId) : post.id === 'paper' || post.paperId === demoPaperId;
}

function paperCitationContent(location, showLabel = true, title = paperTitle, identifier = doi) {
  return icon('book') + '<span>' + (showLabel ? '<small>' + t('linkedPaper') + '</small>' : '') + '<strong lang="en">' + escapeHtml(title) +
    '</strong>' + (identifier ? '<small class="citation-doi">' + escapeHtml(identifier) + '</small>' : '') +
    (location ? '<small class="citation-location">' + t('paperLocation') + ' · ' + escapeHtml(location) + '</small>' : '') + '</span>';
}

function postMedia(post) {
  let citation = '';
  if (hasPaperReference(post)) {
    const route = searchURL('', 'all', serverDiscovery ? post.paperId : true) + '&amp;fromPost=' + encodeURIComponent(post.id);
    if (cardGrid && !postDetail) {
      citation = '<a class="feed-paper-link" href="' + route +
        '" aria-label="' + t('linkedPaper') + ' · ' + escapeHtml(post.paperTitle ?? paperTitle) + '">' + icon('book') + t('linkedPaper') + '</a>';
    } else {
      const content = paperCitationContent(post.paperLocation,true,post.paperTitle ?? paperTitle,serverDiscovery ? post.paperDoi ?? '' : doi) + icon('arrow');
      citation = cardGrid
        ? '<a class="paper-reference" href="' + route + '">' + content + '</a>'
        : '<button class="paper-reference" data-open="paper">' + content + '</button>';
    }
  }
  if (post.images?.length) {
    const media = postDetail ? '<div class="gallery-frame"><div class="preview-post-gallery">' + post.images.map((image, index) =>
      '<figure class="preview-post-media"><button type="button" class="photo" data-uploaded-image="' + index +
      '" aria-label="' + sampleCount('zoomUploadedPhoto', index + 1) + '">' + previewImageTag(image, index > 0) +
      '</button></figure>').join('') + '</div>' + (post.images.length > 1 ? galleryControls(post.images.length) : '') + '</div>' :
      '<figure class="preview-post-media"><a href="' + previewURL('post.html', post.id) + '">' +
      previewCover(post.images,!feed) + '</a></figure>';
    return { citation, media };
  }
  const image = postKey(post) === 'question' && !cardGrid ? null : postImage(post);
  if (!image) return { media: '', citation };

  const img = picture(image, postKey(post) === 'field' ? ' fetchpriority="high"' : ' loading="lazy"');
  const mediaLink = cardGrid && !postDetail
    ? '<a class="photo" href="' + previewURL('post.html', post.id) + '" aria-label="' + t('openPost') + ' · ' + escapeHtml(post.title) + '">' + img + '</a>'
    : '<button class="photo" data-image="' + post.id + '" aria-label="' + t(image.zoom) + '">' + img + '</button>';
  const media = '<figure class="' + (post.wide ? 'chart-media' : 'field-media') + (postKey(post) === 'question' ? ' mobile-discovery-cover' : '') + '">' + mediaLink +
    (cardGrid && !postDetail ? '' : '<figcaption>' + t(image.caption) + '</figcaption>') + '</figure>';
  return { media, citation };
}

function postCard(post) {
  const { media, citation } = postMedia(post);
  const discipline = cardGrid ? '<button class="post-discipline" data-discipline-filter="' + post.discipline + '">' + t(post.discipline) + '</button>' : '';
  const quickFollow = serverDiscovery && feed && !isOwnPreviewProfile(postProfileId(post))
    ? discoveryButton('follows',postProfileId(post),'followPreview','unfollowPreview',postAuthor(post)[0]) : '';
  const topic = '<div class="post-topic">' + discipline +
    (post.topic ? '<button data-topic="' + post.topic + '">' + t(post.topic) + '</button>' : '') +
    (cardGrid ? citation : '') + '</div>';
  const title = postKey(post) === 'field'
    ? post.title.replace(/怎[样樣]|布置[样樣]方/g, term => '<span class="title-unit">' + term + '</span>')
    : escapeHtml(post.title);
  const heading = '<h2><a href="' + previewURL('post.html', post.id) + '">' + title + '</a></h2>';
  const text = cardGrid ? heading + topic :
    topic + heading + '<p class="summary">' + mentionText(post.body) + '</p>' + citation;
  const copy = '<div class="post-text">' + text + '</div>';
  const leadWithMedia = post.images?.length || (board && (postKey(post) === 'field' || postKey(post) === 'field-log'));
  const articleAuthor = '<div class="byline">' + author(post) + (cardGrid ? quickFollow : '') + '</div>';
  const photoAfterCopy = !leadWithMedia && postKey(post) === 'field' ? media : '';
  const standardCard = (leadWithMedia ? media + copy + articleAuthor : articleAuthor + copy + photoAfterCopy) +
    (postKey(post) === 'chart' ? media : '');
  const actions = commands(post);
  const card = cardGrid
    ? (media && !post.wide ? media + copy : copy + media) + '<div class="feed-card-footer">' + articleAuthor + actions + '</div>'
    : standardCard + actions;
  return '<article class="post post-' + postKey(post) + (post.wide ? ' post-wide' : '') + '" data-discipline="' + post.discipline + '" id="' + (post.id === 'paper' ? 'related' : 'post-' + post.id) + '">' +
    card + '</article>';
}

function viewParams() {
  return new URLSearchParams([
    ['lang', languages[languageIndex]], ['layout', board ? layout : ''], ['recommend', discoveryDemo ? '1' : ''],
    ['feed', session.tab === 'recommended' ? '' : session.tab], ['discipline', session.discipline], ['topic', session.topic], ['q', searchContent || fromSearch ? '' : session.query]
  ].filter(([, value]) => value));
}

function previewURL(file, id, hash) {
  const params = viewParams();
  if (id) {
    params.set('id',id);
    for (const key of ['from','comment']) if (selected.has(key)) params.set(key,selected.get(key));
  }
  return file + '?' + params + (hash ? '#' + hash : '');
}

function publicProfileURL(id, postId, fromFeed) {
  const params = searchContent ? new URLSearchParams({lang:languages[languageIndex],q:session.query,type:searchType}) : viewParams();
  params.set('profile',id);
  if (postId) params.set('profileFromPost',postId);
  if (fromFeed) params.set('profileFromFeed','1');
  return 'search.html?' + params;
}

function socialURL(options = {}) {
  const params = viewParams();
  params.delete('q');
  for (const [key,value] of Object.entries(options)) if (value) params.set(key,value);
  return 'messages.html?' + params;
}

function updateURL() {
  const url = new URL(location.href);
  const params = viewParams();
  if (searchContent || fromSearch) {
    if (session.query) params.set('q', session.query);
    if (searchType !== 'all') params.set('type', searchType);
    if (searchField) params.set('field', searchField);
    if (paperLibrary) {
      params.set('library', 'papers');
      if (libraryJournal) params.set('journal', libraryJournal);
      if (libraryIssue) params.set('issue', libraryIssue);
      if (libraryYear) params.set('year', libraryYear);
      for (const key of ['page','fromCatalogSearch','searchJournal','searchYear']) {
        if (selected.has(key)) params.set(key, selected.get(key));
      }
    }
    if (searchContent && paperPreview) {
      params.set('paper', requestedPaper);
      if (paperOrigin) params.set('fromPost', paperOrigin);
    }
    if (peopleSearch) params.set('people','1');
    if (publicProfileId) params.set('profile', publicProfileId);
    if (profileConnections) params.set('connections',profileConnections);
    if (connectionsFromMe) params.set('fromMe',connectionsFromMe);
    if (selected.has('profileTab') && publicProfileId) params.set('profileTab',publicProfileTab);
    if (profileQuery && publicProfileId) params.set('profileQ',profileQuery);
    if (profileFromGroup) {
      params.set('profileFromGroup',profileFromGroup);
      if (selected.has('profileFromGroupInfo')) params.set('profileFromGroupInfo','1');
    }
    if (profileFromContact) params.set('profileFromContact',profileFromContact);
    if (profileOrigin) params.set('profileFromPost',profileOrigin);
    if (profileFromFeed) params.set('profileFromFeed','1');
    if (profileFromFollowers) params.set('profileFromFollowers','1');
    if (fromSearch) params.set('from', 'search');
  }
  const id = postDetail && selected.get('id');
  if (id) params.set('id', id);
  if (messageCenter) {
    params.set('inbox', messageCategory);
    for (const key of ['view','group','create','edit','info','groupPanel','contact','chat','mine','q']) {
      if (selected.has(key)) params.set(key,selected.get(key));
    }
  }
  if (profileCenter && profileSection) params.set('section', profileSection);
  if (profileCenter && activitySections.has(profileSection) && activityKind === 'paper') params.set('activity','paper');
  if (previewIdentity) params.set('preview', previewIdentity);
  url.search = params.toString();
  history.replaceState(history.state, '', url);
  window.dispatchEvent(new Event('preview:route-state'));
}

function recordPostView() {
  if (!postDetail || !cardGrid) return;
  const id = selected.get('id');
  if (serverDiscovery) {
    if (liveDiscovery.active.detail?.post.id === id && document.visibilityState === 'visible') recordLiveVisit('POST_OPEN',id);
    return;
  }
  if (!posts.some(post => post.id === id)) return;
  const views = currentActions().views;
  views.delete(id);
  views.add(id);
  saveDemoState();
}

let newestThreadsFirst = false;
const discussionCopy = {
  latest:['最新','最新','Newest'], earliest:['最早','最早','Oldest'],
  sort:['评论排序','留言排序','Comment order'],
  prompt:['参与讨论…','參與討論…','Join the discussion…'],
  author:['作者','作者','Author'],
  more:['展开其余 {n} 条回复','展開其餘 {n} 則回覆','Show {n} more replies'],
  less:['收起回复','收起回覆','Hide extra replies'],
  older:['加载更多评论','載入更多留言','Load more comments'],
};
const commentLabel = key => discussionCopy[key][languageIndex];

function renderPost() {
  const post = serverDiscovery ? normalizedPost(liveDiscovery.active.detail?.post) : posts.find(entry => entry.id === selected.get('id'));
  if (!post) {
    postDetail.innerHTML = '<h1>' + t('postMissing') + '</h1>';
    document.title = t('postMissing') + ' · Joincept';
    return;
  }
  const { media, citation } = postMedia(post);
  document.title = post.title + ' · Joincept';
  const replies = serverDiscovery ? renderLiveComments(liveDiscovery.active.detail.comments) :
    postKey(post) === 'question' ? reply() : '<p class="empty-replies">' + t('emptyComments') + '</p>';
  const contextAuthor = document.querySelector('.post-context-author');
  if (contextAuthor) {
    const id = postProfileId(post);
    const follow = serverDiscovery && !isOwnPreviewProfile(id)
      ? discoveryButton('follows',id,'followPreview','alreadyFollowing',null,liveDiscovery.active.detail.authorFollowing) : '';
    const ownLabel = serverDiscovery && isOwnPreviewProfile(id)
      ? '<span class="own-post-label">' + ['我的帖子','我的貼文','My post'][languageIndex] + '</span>' : '';
    contextAuthor.innerHTML = author(post) + (follow || ownLabel) + (serverDiscovery ? forwardButton('post',post.id) : '');
    contextAuthor.hidden = false;
  }
  const viewer = profileFor(session.identity);
  const controls = serverDiscovery ? '<button type="button" data-comment-sort aria-label="' +
    commentLabel('sort') + ' · ' + commentLabel(newestThreadsFirst ? 'latest' : 'earliest') + '">' +
    '<span>' + commentLabel(newestThreadsFirst ? 'latest' : 'earliest') + '</span>' + icon('chevron') + '</button>' : '';
  const entry = serverDiscovery ? '<button class="discussion-prompt" data-compose-comment>' +
    avatar(viewer.letter,viewer.avatar,viewer.avatarImage) + '<span>' + commentLabel('prompt') + '</span>' + icon('comment') + '</button>' : '';
  postDetail.innerHTML = '<article class="post-detail"><header>' + author(post) + (serverDiscovery ? forwardButton('post',post.id) : '') + '</header>' + media +
    '<div class="post-reading"><h1>' + escapeHtml(post.title) + '</h1><p class="detail-body">' + mentionText(post.body) +
    '</p><div class="detail-topic">' + (cardGrid ? postTopicLinks(post) : t(post.topic)) + '</div>' + citation + (post.createdAt ? '<time class="post-published" datetime="' + escapeHtml(post.createdAt) + '">' +
      ['发布于','發佈於','Published'][languageIndex] + ' ' + new Intl.DateTimeFormat(languages[languageIndex],{
        year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false,
      }).format(new Date(post.createdAt)) + '</time>' : '') + '</div>' + commands(post) + '</article>' +
    '<section id="discussion" class="discussion" aria-labelledby="discussion-heading" tabindex="-1"><div class="discussion-heading"><h2 id="discussion-heading">' +
    inboxExampleLabels.comments[languageIndex] + ' <small>' + (post.replyCount ?? 0) + '</small></h2>' + controls + '</div>' + entry +
    '<div class="discussion-records">' + replies + '</div></section>';
  stopDiscoveryDwell();
  const gallery = postDetail.querySelector('.gallery-frame');
  if (gallery) wireGallery(gallery);
  stopDiscoveryDwell = watchDiscovery(postDetail.querySelector('.detail-body'), 'reads', post.id, 7000);
}

const messageSamples = {
  community: {
    group: { name: 'fieldGroup', title: 'fieldGroupUpdate', body: 'fieldGroupBody', letter: '城', icon: 'field' },
    direct: { sender: '格物手记', title: 'communityDm', body: 'communityDmBody', letter: '格', icon: 'reply' }
  },
  academic: {
    group: { name: 'methodsGroup', title: 'methodGroupUpdate', body: 'methodGroupBody', letter: '研', icon: 'zhou' },
    direct: { sender: '周越', title: 'academicDm', body: 'academicDmBody', letter: '周', icon: 'zhou' }
  }
};

const inboxExampleLabels = {
  comment:['评论了你的帖子','留言回應了你的貼文','commented on your post'],
  reply:['回复了你的评论','回覆了你的留言','replied to your comment'],
  backActivity:['返回评论与回复','返回留言與回覆','Back to comments & replies'],
  backLikes:['返回点赞','返回點讚','Back to likes'],
  respond:['回复','回覆','Reply'],
  comments:['评论','留言','Comments'],
  missing:['这条评论已不可见','這則留言已無法查看','This comment is no longer available'],
};

function inboxPostURL(postId,origin,commentId) {
  const params = viewParams();
  params.set('id',postId);
  params.set('from',origin);
  if (commentId) params.set('comment',commentId);
  return 'post.html?' + params + (commentId ? '#comment-' + commentId : '');
}

function inboxExampleList(likes) {
  const examples = liveDiscovery.active.fixtures.inboxExamples[session.identity];
  const fixtures = Object.entries(liveDiscovery.active.fixtures.posts);
  let rows = examples.map(example => {
    const postId = fixtures.find(([,key]) => key === example.post)?.[0];
    const post = [...demoPosts,...extraGridPosts].find(item => item.id === example.post);
    if (!postId || !post) return '';
    const [name,letter,portrait] = people[example.person];
    const title = escapeHtml(post.titles[languageIndex]);
    const href = escapeHtml(inboxPostURL(postId,likes ? 'likes' : 'activity',likes ? null : example.id));
    const action = (likes ? inboxLikes.action : inboxExampleLabels[example.action])[languageIndex];
    const summary = avatar(letter,portrait) + '<span><strong>' + name + ' ' + action + '</strong><span>' +
      (likes ? title : example.text[languageIndex]) + '</span></span>';
    return '<li><a class="message-row" href="' + href + '">' + summary + icon('arrow') + '</a></li>';
  }).join('');
  if (likes) {
    rows = liveDiscovery.active.fixtures.commentLikeExamples.map(row => {
      const [name,letter,portrait] = people[row.person];
      return receivedLikeRow(row,name,avatar(letter,portrait));
    }).join('') + rows;
  }
  return '<section><h2 class="inbox-example-heading">' + t('demoShort') + '</h2><ul class="message-likes">' + rows + '</ul></section>';
}

let socialPaint = 0;
function renderMessages() {
  const paint = ++socialPaint;
  const main = messageCenter.closest('main');
  main.classList.remove('private-inbox-search','group-chat-view');
  document.body.toggleAttribute('data-direct-chat',serverDiscovery && messageCategory === 'messages' &&
    !selected.has('view') && /^[a-f0-9-]{36}$/i.test(selected.get('contact') || ''));
  const subview = serverDiscovery && messageCategory === 'messages' &&
    (selected.get('view') === 'groups' || selected.has('contact'));
  main.classList.toggle('social-subview',subview);
  main.classList.toggle('message-inbox',serverDiscovery && !subview);
  document.title = t('messages') + ' · Joincept';
  const tabs = document.querySelector('.message-tabs');
  tabs.innerHTML = messageCategories.map(id => {
    const text = id === 'followers' ? followersCopy.title[languageIndex] :
      id === 'likes' ? inboxLikes.title[languageIndex] : t(id === 'messages' ? 'messages' : 'discussionUpdates');
    const caption = serverDiscovery && id === 'messages' ?
      '<span class="inbox-tab-desktop">' + text + '</span><span class="inbox-tab-mobile">' + previewSocialLabels.threads[languageIndex] + '</span>' :
      '<span>' + text + '</span>';
    return '<a href="' + previewURL('messages.html') + '&amp;inbox=' + id + '"' +
      (messageCategory === id ? ' aria-current="page"' : '') + '>' + caption + '</a>';
  }).join('');
  if (serverDiscovery && !tabs.parentElement.matches('.message-content-tools')) {
    const tools = document.createElement('div');
    tools.className = 'message-content-tools';
    const actions = document.createElement('div');
    actions.className = 'message-inbox-actions';
    actions.append(document.querySelector('.top .search-entry'));
    tabs.before(tools);
    tools.append(tabs,actions);
  }
  if (serverDiscovery) {
    const actions = tabs.parentElement.querySelector('.message-inbox-actions');
    actions.querySelector('.search-entry').setAttribute('aria-label',privateSearchText('messageQuery'));
    actions.querySelector('.message-group-menu')?.remove();
    if (!main.classList.contains('social-subview')) {
      const menu = document.createElement('details');
      menu.className = 'message-group-menu';
      menu.innerHTML = '<summary class="icon-button" aria-label="' + previewSocialLabels.groupActions[languageIndex] +
        '"><span class="message-group-symbol">' + icon('plus') + '</span></summary><ul>' +
        previewGroupEntries(socialURL,peopleSearchURL(),languageIndex).map(item =>
          '<li><a href="' + escapeHtml(item.href) + '">' + icon(item.icon) + '<span>' + item.text + '</span></a></li>').join('') + '</ul>';
      actions.append(menu);
    }
  }
  if (serverDiscovery && messageCategory === 'messages') {
    renderPreviewSocial({
      container:messageCenter, service:liveDiscovery, selected, url:socialURL, translate:t, avatarFor:contactAvatar,
      profileLink:(id,group,info) => publicProfileURL(id) + (group ? '&profileFromGroup=' + encodeURIComponent(group) + (info ? '&profileFromGroupInfo=1' : '') : ''),
      icon, languageIndex, signal:viewSignal,
      alive:()=>paint===socialPaint && !viewSignal.aborted && !messageCenter.closest('main').classList.contains('private-inbox-search'),
    });
    return;
  }

  if (messageCategory === 'followers') {
    renderNewFollowers(messageCenter);
    return;
  }
  if (messageCategory === 'likes') {
    renderReceivedLikes();
    return;
  }
  if (serverDiscovery && messageCategory === 'activity') {
    messageCenter.innerHTML = inboxExampleList(false);
    liveDiscovery.socialRead('messages/activity').then(({results}) => {
      if (viewSignal.aborted || paint !== socialPaint || !results.length) return;
      const rows = results.map(row => {
        const action = row.postMention ? ['在帖子中提到了你','在貼文中提到了你','mentioned you in a post'][languageIndex] : row.mentioned ? ['在评论中提到了你','在留言中提到了你','mentioned you in a comment'][languageIndex] :
          row.paperId && !row.parentId ? ['评论了你的论文','留言回應了你的論文','commented on your paper'][languageIndex] :
          inboxExampleLabels[row.parentId ? 'reply' : 'comment'][languageIndex];
        const href = row.paperId ? searchURL('', 'papers',row.paperId) + '&from=activity&comment=' + encodeURIComponent(row.id) + '#comment-' + encodeURIComponent(row.id) :
          inboxPostURL(row.postId,'activity',row.postMention ? null : row.id);
        return '<li><a class="message-row" href="' + escapeHtml(href) + '">' +
          contactAvatar(row.person) + '<span><strong>' + escapeHtml(row.person.name) + ' ' + action +
          '</strong><span>' + mentionText(row.body,false) + '</span></span>' + icon('arrow') + '</a></li>';
      }).join('');
      messageCenter.insertAdjacentHTML('afterbegin','<ul class="message-likes">' + rows + '</ul>');
    }).catch(() => {
      if (!viewSignal.aborted && paint === socialPaint) status.textContent = previewSocialLabels.tryAgain[languageIndex];
    });
    return;
  }
  if (registeredProfiles) {
    messageCenter.innerHTML = '<p class="message-empty">' + t('newInboxEmpty') + '</p>';
    return;
  }

  if (messageCategory === 'activity') {
    messageCenter.innerHTML = session.identity === 'community'
      ? '<a class="message-row" href="' + previewURL('post.html', 'question', 'discussion') + '">' +
        avatar('格', 'reply') + '<span><strong>' + t('messageReplyUpdate') + '</strong><span>' +
        t('messageReplyAction') + '</span></span>' + icon('arrow') + '</a>'
      : '<p class="message-empty">' + t('noDiscussionUpdates') + '</p>';
    return;
  }

  const threads = ['direct', 'group'].map(type => {
    const message = messageSamples[session.identity][type];
    const name = message.sender
      ? '<strong lang="zh-Hans">' + message.sender + '</strong>'
      : '<strong>' + t(message.name) + '</strong>';
    return '<details class="message-thread" data-thread-type="' + type + '"><summary class="message-row">' +
      avatar(message.letter, message.icon) + '<span><span class="message-thread-title">' + name +
      '<small class="message-thread-type">' + t(type === 'direct' ? 'directMessages' : 'groupMessages') +
      '</small></span><span>' + t(message.title) + '</span></span>' + icon('chevron') +
      '</summary><p class="message-body">' + t(message.body) + '</p></details>';
  });
  messageCenter.innerHTML = '<div class="message-thread-list">' + threads.join('') + '</div>' +
    '<details class="group-directory"><summary>' + t('groupDirectory') + '</summary><ul>' +
    [['fieldGroup', 'fieldGroupNote'], ['methodsGroup', 'methodsGroupNote']].map(([label, note]) =>
      '<li><strong>' + t(label) + '</strong><p>' + t(note) + '</p></li>').join('') + '</ul></details>';
}

function receivedLikeRow(row,name,face) {
  const href = row.paperId ? 'search.html?' + new URLSearchParams({
    paper:row.paperId,type:'papers',from:'likes',comment:row.commentId,lang:languages[languageIndex],
  }) + '#comment-' + row.commentId : inboxPostURL(row.postId,'likes',row.commentId);
  const action = inboxLikes[row.parentId ? 'reply' : row.commentId ? 'comment' : 'action'][languageIndex];
  const excerpt = row.commentId ? row.body || commentText('view') : row.title;
  const time = row.createdAt ? '<time datetime="' + escapeHtml(row.createdAt) + '">' +
    new Intl.DateTimeFormat(languages[languageIndex],{month:'short',day:'numeric'}).format(new Date(row.createdAt)) + '</time>' : '';
  return '<li><a class="message-row" href="' + escapeHtml(href) + '">' + face + '<span><strong>' +
    escapeHtml(name) + ' ' + action + '</strong><span>' + escapeHtml(excerpt) + '</span></span>' + (time || icon('arrow')) + '</a></li>';
}

function renderNewFollowers(output) {
  output.innerHTML = '<ul class="message-likes"></ul><p class="message-empty" role="status"></p>' +
    '<button type="button" class="social-button connection-more" hidden></button>';
  const [list,status,button] = output.children;
  let before;
  async function load() {
    button.disabled = true;
    status.hidden = true;
    output.setAttribute('aria-busy','true');
    try {
      const page = await liveDiscovery.socialRead('messages/followers',before ? {before} : {});
      if (viewSignal.aborted || !list.isConnected) return;
      list.insertAdjacentHTML('beforeend',page.results.map(({person,createdAt}) => {
        const href = publicProfileURL(person.id) + '&profileFromFollowers=1';
        return '<li><a class="message-row" href="' + escapeHtml(href) + '">' + contactAvatar(person) +
          '<span><strong>' + escapeHtml(person.name) + '</strong><span>' + followersCopy.action[languageIndex] +
          '</span></span><time datetime="' + escapeHtml(createdAt) + '">' + commentTimestamp(createdAt) + '</time></a></li>';
      }).join(''));
      before = page.next;
      status.textContent = followersCopy.empty[languageIndex];
      status.hidden = Boolean(list.childElementCount);
      button.hidden = !before;
      button.textContent = followersCopy.more[languageIndex];
    } catch {
      if (viewSignal.aborted || !list.isConnected) return;
      status.textContent = followersCopy.failed[languageIndex];
      status.hidden = false;
      button.textContent = followersCopy.retry[languageIndex];
      button.hidden = false;
    } finally {
      button.disabled = false;
      output.removeAttribute('aria-busy');
    }
  }
  button.addEventListener('click',load);
  void load();
}

function renderReceivedLikes() {
  const rows = liveDiscovery?.active.receivedLikes;
  const examples = inboxExampleList(true);
  if (!rows?.length) {
    messageCenter.innerHTML = (rows ? '' : '<p class="message-empty">' + inboxLikes.unavailable[languageIndex] + '</p>') + examples;
    return;
  }
  messageCenter.innerHTML = '<ul class="message-likes">' + rows.map(row =>
    receivedLikeRow(row,row.person.name,contactAvatar(row.person))).join('') + '</ul>' + examples;
}

function profilePostList(items, emptyMessage) {
  if (!items.length) return '<p class="profile-empty">' + t(emptyMessage) + '</p>';
  return '<ul class="profile-posts">' + items.map(post => {
    const image = postImage(post);
    const thumbnail = post.images?.length ? '<span class="profile-thumbnail">' + previewImageTag(post.images[0]) + '</span>' :
      image ? '<span class="profile-thumbnail">' + picture(image, ' loading="lazy"') + '</span>' : '';
    return '<li><a href="' + previewURL('post.html', post.id) + '">' + thumbnail +
      '<span class="profile-post-title"><small>' + postTopicLabel(post) +
      '</small><strong>' + escapeHtml(post.title) + '</strong>' +
      (image ? '' : '<span class="profile-post-excerpt">' + mentionText(post.body,false) + '</span>') + '</span></a></li>';
  }).join('') + '</ul>';
}

function profileImagePreview(profile, field, photo) {
  return field === 'avatarImage' ? avatar(profile.letter, profile.avatar, photo) :
    profileCover(photo || profile.cover);
}

function profileImageControls(profile) {
  return '<div class="profile-image-grid">' + Object.entries(profileImageFields).map(([field, info]) =>
    '<section class="profile-image-field" data-profile-image="' + field + '"><h2>' + t(info.name) + '</h2>' +
    '<div class="profile-image-preview">' + profileImagePreview(profile, field, profile[field]) + '</div>' +
    '<div class="profile-image-actions"><input type="file" hidden accept="' + previewImageTypes.join(',') + '" aria-label="' + t(info.change) + '">' +
    '<button type="button" data-pick-image>' + t(info.change) + '</button>' +
    '<button type="button" data-reset-image>' + t('profileImageReset') + '</button></div>' +
    '<p class="profile-image-feedback" role="status"></p></section>').join('') + '</div>' +
    '<p class="profile-image-help">' + t('profileImageHelp') + '</p>';
}

function wireProfileForm(form, profile, identity) {
  const media = Object.fromEntries(Object.keys(profileImageFields).map(field => [field, profile[field] || '']));
  const submit = form.querySelector('[type="submit"]');
  const feedback = form.querySelector('.profile-feedback');
  let pending = 0;
  for (const area of form.querySelectorAll('[data-profile-image]')) {
    const field = area.dataset.profileImage;
    const input = area.querySelector('input[type="file"]');
    const pick = area.querySelector('[data-pick-image]');
    const reset = area.querySelector('[data-reset-image]');
    const message = area.querySelector('.profile-image-feedback');
    function updateImage() {
      area.querySelector('.profile-image-preview').innerHTML = profileImagePreview(profile, field, media[field]);
      reset.hidden = !media[field];
    }
    updateImage();
    pick.addEventListener('click', () => input.click());
    reset.addEventListener('click', () => {
      media[field] = '';
      message.textContent = '';
      updateImage();
      pick.focus();
    });
    input.addEventListener('change', async () => {
      const [file] = input.files;
      if (!file) return;
      input.value = '';
      pending++;
      submit.disabled = pick.disabled = reset.disabled = true;
      message.textContent = t('profileImageProcessing');
      try {
        media[field] = await preparePreviewImage(file, {maxSide:profileImageFields[field].maxSide, reencode:true});
        message.textContent = '';
        updateImage();
      } catch {
        message.textContent = t('composeInvalidImage');
      } finally {
        pending--;
        submit.disabled = pending > 0;
        pick.disabled = reset.disabled = false;
      }
    });
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || submit.disabled || identity !== session.identity) return;
    const data = new FormData(form);
    const name = String(data.get('displayName')).trim().slice(0,36);
    if (!name) {
      feedback.textContent = t('nameRequired');
      form.querySelector('#profile-name').focus();
      return;
    }
    if (serverDiscovery && name.length < 2) {
      feedback.textContent = t('profileNameTooShort');
      form.querySelector('#profile-name').focus();
      return;
    }
    const edits = { name, bio:String(data.get('bio')).trim().slice(0,160), ...media };
    if (identity === 'academic') {
      edits.affiliation = String(data.get('affiliation') ?? '').trim().slice(0,affiliationLimit);
      edits.position = String(data.get('academicPosition') ?? '').trim().slice(0,positionLimit);
    }
    submit.disabled = true;
    feedback.textContent = t('profileSaving');
    try {
      if (serverDiscovery) {
        const save = async () => {
          const fields = new FormData();
          fields.set('name', edits.name);
          fields.set('bio', edits.bio);
          if (identity === 'academic') {
            fields.set('institution', edits.affiliation);
            fields.set('position', edits.position);
            fields.set('field', profile.field);
            fields.set('orcid', profile.orcid);
          }
          for (const [field, upload, remove] of [['avatarImage','avatar','removeAvatar'], ['coverImage','cover','removeCover']]) {
            if (edits[field] === (profile[field] || '')) continue;
            if (edits[field]) fields.set(upload, await (await fetch(edits[field])).blob(), upload);
            else fields.set(remove, 'on');
          }
          await liveDiscovery.saveProfile(fields);
        };
        await (runIdentityChange ? runIdentityChange(save) : save());
      } else {
        const previous = profileEdits[identity];
        profileEdits[identity] = edits;
        if (!saveDemoState()) {
          profileEdits[identity] = previous;
          throw new Error('Could not save preview profile');
        }
      }
    } catch {
      feedback.textContent = t(serverDiscovery ? 'profileLiveSaveError' : 'profileSaveError');
      submit.disabled = false;
      return;
    }
    if (viewSignal.aborted) return;
    profileSection = '';
    updateURL();
    renderIdentity();
    renderProfile();
    window.scrollTo({top:0,behavior:'instant'});
    document.querySelector('#main').focus({preventScroll:true});
    status.textContent = t('profileSaved');
  });
}

function profileCover(cover) {
  return cover ? '<img class="profile-cover" src="' + escapeHtml(cover) + '" width="1200" height="800" alt="">' :
    '<div class="profile-cover profile-cover-default" aria-hidden="true"></div>';
}

function profileHeader(profile, role, {metrics = [], connectionLink, actions = '', demo = false, unverified = false} = {}) {
  const cover = profile.coverImage || profile.cover;
  const banner = cover ? '<button class="profile-cover-frame" type="button" data-profile-cover aria-haspopup="dialog" aria-label="' +
    profileText('openCover') + '">' + profileCover(cover) + '<span class="profile-cover-expand">' + icon('expand') + '</span></button>' :
    '<div class="profile-cover-frame">' + profileCover(cover) + '</div>';
  const affiliation = [profile.affiliation,profile.position].filter(Boolean).join(' · ');
  const formatter = new Intl.NumberFormat(languages[languageIndex]);
  const colon = languageIndex === 2 ? ':' : '：';
  const identifiers = '<dl class="profile-identifiers">' +
    (profile.number ? '<dt>' + t('profileNumber') + colon + '</dt><dd><bdi>' + escapeHtml(profile.number) + '</bdi></dd>' : '') +
    '<dt>' + profileText('ipRegion') + colon + '</dt><dd>—</dd></dl>';
  return '<header class="profile-header">' + banner +
    '<div class="profile-intro"><div class="profile-overview"><div class="profile-handle">' +
    avatar(profile.letter, profile.avatar ?? profile.key ?? 'initial', profile.avatarImage) +
    '<div class="profile-identity-meta"><div class="profile-identity-line"><span class="profile-identity" data-profile-identity="' +
    role + '">' + t(role) + '</span>' +
    (demo ? '<span class="profile-mobile-demo">' + t('demoShort') + '</span>' : '') + '</div>' +
    identifiers +
    '</div></div><div class="profile-name-row"><div><h2>' + escapeHtml(profile.name) + '</h2>' +
    (affiliation ? '<p class="profile-affiliation">' + escapeHtml(affiliation) + '</p>' : '') +
    (unverified ? '<p class="profile-affiliation">' + t('unverifiedAcademicDetails') + '</p>' : '') +
    '</div>' + (actions ? '<div class="profile-name-actions">' + actions + '</div>' : '') + '</div></div>' +
    (profile.bio ? '<p class="profile-bio">' + escapeHtml(profile.bio) + '</p>' : '') +
    (profile.field ? '<div class="research-focus"><strong>' + t('researchFocus') + '</strong><span>' + escapeHtml(profile.field) + '</span></div>' : '') +
    (metrics.length ? '<div class="profile-metrics" data-live-metrics>' + metrics.map(([key,label,value]) => {
      const content = '<strong data-metric-count>' + (value == null ? '—' : formatter.format(value)) + '</strong><span>' + label + '</span>';
      const link = connectionLink && ['following','followers'].includes(key) ? connectionLink(key) : '';
      return '<div data-profile-metric="' + key + '">' + (link ? '<a href="' + escapeHtml(link) + '">' + content + '</a>' : content) + '</div>';
    }).join('') + '</div>' : '') +
    '</div></header>';
}

function renderProfile() {
  const profile = profileFor(session.identity);
  const ownPosts = posts.filter(post => serverDiscovery
    ? post.serverAuthor.id === liveDiscovery.active.context.current.id
    : postAuthor(post)[2] === profile.avatar);
  const academic = session.identity === 'academic';
  const defaultSection = academic ? 'research' : 'posts';
  const section = !profileSection || (!academic && profileSection === 'research') ? defaultSection : profileSection;
  const headline = t(section === 'edit' ? 'editProfile' : 'me');
  const profileURL = previewURL('me.html') + (previewIdentity ? '&amp;preview=' + previewIdentity : '');
  const received = ownPosts.reduce((total, post) => total + post.likes, 0);
  const counts = serverDiscovery ? liveDiscovery.active.profileCounts : null;
  const metrics = [
    ...(serverDiscovery ? [
      ['following', t('following'), counts?.following],
      ['followers', ['粉丝','粉絲','Followers'][languageIndex], counts?.followers],
    ] : []),
    ['posts', t('myPosts'), counts?.posts ?? ownPosts.length],
    ['likes', t('receivedLikes'), counts?.likes ?? received],
  ];
  document.title = headline + ' · Joincept';
  document.querySelector('#profile-page-title').textContent = headline;
  const gear = document.querySelector('.profile-gear');
  const settingsParams = new URLSearchParams({lang:languages[languageIndex], layout:'board-grid'});
  if (Object.hasOwn(profileTabs,section)) settingsParams.set('from',section);
  gear.href = serverDiscovery ? 'settings.html?' + settingsParams : profileURL.replaceAll('&amp;', '&') + '&section=edit';
  const actions = '<a class="profile-edit" href="' + profileURL + '&amp;section=edit"><span class="primary">' + t('editProfile') + '</span></a>';
  const field = academic ? profile.field || (!registeredProfiles ? t('researchFocusFields') : '') : '';
  const header = profileHeader({...profile,field},session.identity,{
    metrics, actions, demo:serverDiscovery,
    connectionLink:serverDiscovery ? key=>publicProfileURL(liveDiscovery.active.context.current.id) +
      '&connections=' + key + '&fromMe=' + encodeURIComponent(section === 'edit' ? defaultSection : section) : undefined, unverified:academic && registeredProfiles,
  });
  const research = '<p class="profile-empty">' + t('noVerifiedPapers') + '</p>';
  const tabs = '<nav class="message-tabs profile-tabs" aria-label="' + t('profileSections') + '">' +
    Object.entries(profileTabs).filter(([id]) => academic || id !== 'research').map(([id, label]) =>
      '<a href="' + profileURL + '&amp;section=' + id + '"' +
      (section === id ? ' aria-current="page"' : '') + '>' +
      profileTabLabel(id,label) + '</a>').join('') + '</nav>';
  let contents;
  if (section === 'edit') {
    contents = '<form class="profile-form">' +
      '<div class="profile-form-heading"><span class="profile-identity" data-profile-identity="' + session.identity + '">' +
      t(session.identity) + '</span><a href="' + profileURL + '">' + t('profileBack') + '</a></div>' +
      '<p>' + t('profilePrivacy') + '</p>' +
      profileImageControls(profile) +
      '<label for="profile-name">' + t('profileName') + '</label><input id="profile-name" name="displayName" required maxlength="36" autocomplete="off" value="' + escapeHtml(profile.name) + '">' +
      (academic ? '<label for="profile-affiliation">' + t('profileAffiliation') + '</label>' +
        '<input id="profile-affiliation" name="affiliation" maxlength="' + affiliationLimit +
        '" autocomplete="organization" aria-describedby="profile-affiliation-help" value="' + escapeHtml(profile.affiliation) + '">' +
        '<label for="profile-position">' + t('profilePosition') + '</label>' +
        '<input id="profile-position" name="academicPosition" maxlength="' + positionLimit +
        '" autocomplete="organization-title" aria-describedby="profile-affiliation-help" value="' + escapeHtml(profile.position) + '">' +
        '<p id="profile-affiliation-help">' + t('profileAffiliationHelp') + '</p>' : '') +
      '<label for="profile-bio">' + t('profileBio') + '</label><textarea id="profile-bio" name="bio" maxlength="160" rows="4">' + escapeHtml(profile.bio) + '</textarea>' +
      '<button type="submit" class="primary">' + t('saveProfile') + '</button><p class="profile-feedback" role="status"></p></form>';
  } else if (serverDiscovery) {
    contents = (activitySections.has(section) ? profileActivityTabs(profileURL,section) : '') + '<div data-profile-records></div>';
  } else if (section === 'posts') {
    contents = profilePostList(ownPosts, 'noOwnPosts');
  } else if (section === 'research') {
    contents = research;
  } else if (section === 'history') {
    const viewedPosts = [...currentActions().views].reverse()
      .map(id => posts.find(post => post.id === id)).filter(Boolean);
    contents = '<p class="profile-private">' + t('privateHistory') + '</p>' +
      profilePostList(viewedPosts, 'emptyPostHistory');
  } else {
    const action = profileSection === 'saved' ? 'save' : 'like';
    const empty = profileSection === 'saved' ? 'emptySaved' : 'noLikedPosts';
    contents = '<p class="profile-private">' + t('privateActivity') + '</p>' +
      profilePostList(posts.filter(post => currentActions()[action].has(post.id)), empty);
  }
  const search = serverDiscovery
    ? '<button class="icon-button profile-content-search search-entry" type="button" data-open="search-dialog" aria-label="' +
      privateSearchText('me') + '" title="' + privateSearchText('me') + '">' + icon('search') + '</button>'
    : '';
  profileCenter.innerHTML = section === 'edit' ? contents : !serverDiscovery ? header + tabs + contents : header + '<div class="profile-content">' +
    '<div class="profile-content-tools">' + tabs + search + '</div>' + contents + '</div>';
  positionProfileActions();
  if (section === 'edit') wireProfileForm(profileCenter.querySelector('form'),profile,session.identity);
  else if (serverDiscovery) {
    const output = profileCenter.querySelector('[data-profile-records]');
    if (activitySections.has(section)) mountProfileActivity(output,section);
    else mountProfileRecords(output,liveDiscovery.active.context.current.id,section === 'research' ? 'paper' : 'post','');
  }
}

function searchURL(query = '', type = 'all', paper = false, field = '') {
  const params = new URLSearchParams({ lang: languages[languageIndex] });
  if (query) params.set('q', query);
  if (type !== 'all') params.set('type', type);
  if (field && type !== 'users') params.set('field', field);
  if (discoveryDemo) params.set('recommend', '1');
  if (paper) params.set('paper', paper === true ? demoPaperId : paper);
  return 'search.html?' + params;
}

function peopleSearchURL(query = '') {
  return searchURL(query,'users') + '&people=1';
}

function paperLibraryURL(query = '', detail = false, journal = '', issue = '', year = '', page = 1) {
  const params = new URLSearchParams({ library: 'papers' });
  if (journal) params.set('journal', journal);
  if (issue) params.set('issue', issue);
  if (year) params.set('year', year);
  if (page > 1) params.set('page', page);
  return searchURL(query, 'papers', detail) + '&' + params;
}

function searchPostURL(id) {
  const params = new URLSearchParams({
    layout: 'board-grid', lang: languages[languageIndex], id, from: 'search', q: session.query, type: searchType
  });
  if (searchField) params.set('field', searchField);
  if (discoveryDemo) params.set('recommend', '1');
  return 'post.html?' + params;
}

function recentSearches() {
  return serverDiscovery ? liveDiscovery.recentSearches() : currentActions().searches;
}

function saveRecentSearches(searches) {
  if (serverDiscovery) liveDiscovery.saveRecentSearches(searches);
  else saveDemoState();
}

function recordSearchQuery(query) {
  if (!query) return;
  const searches = recentSearches();
  const key = normalizeSearchText(query);
  for (const recent of searches) {
    if (normalizeSearchText(recent) === key) searches.delete(recent);
  }
  searches.add(query);
  if (searches.size > 8) searches.delete(searches.values().next().value);
  saveRecentSearches(searches);
}

function searchStart() {
  const recent = [...recentSearches()].reverse();
  const searchLink = (query, label, type, symbol) => '<a href="' + searchURL(query, type) +
    '" data-record-search>' + icon(symbol) + '<span>' + escapeHtml(label) + '</span></a>';
  const recentSection = recent.length ? '<section class="search-start-section search-recent"><div class="search-section-title"><h2>' +
    t('searchRecent') + '</h2><button type="button" data-clear-searches aria-label="' + t('searchClearRecentLabel') + '">' +
    t('searchClearRecent') + '</button></div><div class="search-recent-links">' +
    recent.map(query => searchLink(query, query, searchType, 'history')).join('') + '</div></section>' : '';
  const suggestions = ['searchExampleQuery', 'searchExampleMethod', 'searchExampleCity', 'searchExampleOpenData', 'searchExampleCalibration'];
  return recentSection + '<section class="search-start-section"><div class="search-section-title"><h2>' + t('searchSuggestions') +
    '</h2><span class="demo-label">' + t('demoShort') + '</span></div><div class="search-suggestion-links">' +
    suggestions.map(label => searchLink(t(label), t(label), searchType, 'hash')).join('') +
    searchLink(doi, t('searchDoiExample'), 'papers', 'book') + '</div></section>';
}

function markSearchTerms(terms) {
  if (!terms.length) return escapeHtml;
  const alternatives = [...terms].sort((a, b) => b.length - a.length)
    .map(term => term.replace(/[.*+?^{}$()|[\]\\]/g, '\\$&')).join('|');
  const matches = new RegExp('(' + alternatives + ')', 'giu');
  return text => text.split(matches).map((piece, index) =>
    index % 2 ? '<mark>' + escapeHtml(piece) + '</mark>' : escapeHtml(piece)).join('');
}

function searchPostRow(post, highlight) {
  const href = searchPostURL(post.id);
  const image = postImage(post);
  const thumbnail = post.images?.length || image ? '<a class="search-photo" href="' + href + '" tabindex="-1">' +
    (post.images?.length ? previewImageTag(post.images[0]) : picture(image, ' loading="lazy"')) + '</a>' : '';
  const likes = likeCount(post, currentActions().like.has(post.id));
  const replies = post.replyCount ?? (postKey(post) === 'question' ? 1 : 0);
  const counts = '<div class="search-stats"><span aria-label="' + sampleCount('likeCount', likes) + '">' + icon('heart') + likes + '</span>' +
    '<a href="' + href + '#discussion" aria-label="' + sampleCount('commentCount', replies) + '">' + icon('comment') + replies + '</a></div>';
  return '<li class="search-result search-post-row' + (postKey(post) === 'chart' ? ' search-chart' : '') + '">' +
    thumbnail + '<div class="search-post-content"><p class="search-result-topic">' + postTopicLabel(post) + '</p>' +
    '<h3><a href="' + href + '">' + highlight(post.title) + '</a></h3><p class="search-excerpt">' + mentionText(post.body,true,highlight) +
    '</p><div class="search-post-footer">' + author(post) + counts + '</div></div></li>';
}

function searchPaperRow(highlight, href, paper, showIssue = true) {
  return '<li class="search-result search-paper-row"><div class="search-paper-icon">' + icon('book') + '</div><div>' +
    '<h3><a href="' + href + '"><span>' + highlight(paper.title) + '</span>' + icon('arrow') + '</a></h3>' +
    '<p class="paper-authors list-authors" id="authors-' + escapeHtml(paper.id) + '">' + highlight(paper.authors.join(' · ')) + '</p>' +
    '<button type="button" class="authors-toggle" aria-expanded="false" aria-controls="authors-' + escapeHtml(paper.id) + '" hidden>' + ['更多作者','更多作者','More authors'][languageIndex] + '</button>' +
    (showIssue ? '<p class="search-result-topic">' + highlight(paper.journal) + ' · ' + escapeHtml(paperIssueLabel(paper)) + '</p>' : '') +
    (paper.doi ? '<p class="search-doi"><strong>DOI</strong> <span>' + highlight(paper.doi) + '</span></p>' : '') + '</div></li>';
}

function searchTabs(counts) {
  const formatter = new Intl.NumberFormat(languages[languageIndex]);
  return '<nav class="message-tabs search-tabs" aria-label="' + t('searchType') + '">' +
    Object.entries(searchTypes).map(([type, label]) =>
      '<a href="' + searchURL(session.query, type, false, searchField) + '"' + (searchType === type ? ' aria-current="page"' : '') +
      '>' + t(label) + (counts ? ' <span>' + formatter.format(counts[type]) + '</span>' : '') + '</a>').join('') +
    '<span class="search-demo-label">' + t('demoShort') + '</span></nav>';
}

function postProfileId(post) {
  if (post.serverAuthor) return post.serverAuthor.id;
  const [, letter, key, role] = postAuthor(post);
  return registeredProfiles && post.identity ? profileFor(role).number : key + '-' + letter;
}

function publicIdentityDirectory() {
  const directory = new Map();
  function addProfile(id, role, letter, key, profile) {
    const { name, number, affiliation, position, bio, avatarImage, coverImage, cover } = profile;
    directory.set(id, { id, role, letter, key, name, number, affiliation, position, bio, avatarImage, coverImage, cover, posts: [] });
  }
  if (registeredProfiles) {
    for (const role of Object.keys(registeredProfiles)) {
      const profile = profileFor(role);
      addProfile(profile.number, role, profile.letter, profile.avatar, profile);
    }
  }
  for (const post of posts) {
    const [name, letter, key, role] = postAuthor(post);
    const current = profileFor(role);
    const id = postProfileId(post);
    if (!directory.has(id)) {
      const sample = profileDefaults[role];
      const profile = current.avatar === key ? current :
        sample.avatar === key ? { ...sample, bio:t(sample.bio) } : { name };
      addProfile(id, role, letter, key, profile);
    }
    directory.get(id).posts.push(post);
  }
  return directory;
}

function searchUserRow(profile, highlight) {
  const url = (peopleSearch ? peopleSearchURL(session.query) : searchURL(session.query,searchType,false,searchField)) +
    '&profile=' + encodeURIComponent(profile.id);
  return '<li class="search-result search-user-row"><a href="' + escapeHtml(url) + '">' + avatar(profile.letter, profile.key, profile.avatarImage) +
    '<span><strong>' + highlight(profile.name) + '</strong><small>' + t(profile.role) +
    (profile.number ? '<span class="search-user-id">' + t('profileNumber') + ' <bdi>' + highlight(profile.number) + '</bdi></span>' : '') +
    (peopleSearch && profile.affiliation ? '<span>' + escapeHtml(profile.affiliation) + '</span>' : '') +
    '</small></span>' + icon('chevron') + '</a></li>';
}

function searchProfileDetail(profile) {
  if (!profile) return '<div class="search-start"><h2>' + t('publicProfileMissing') + '</h2></div>';
  const own = isOwnPreviewProfile(profile.id);
  if (serverDiscovery && typeof profile.isFollowing === 'boolean') {
    const following = liveDiscovery.active.following;
    if (profile.isFollowing) following.add(profile.id);
    else following.delete(profile.id);
  }
  const actions = (discoveryDemo || serverDiscovery) && !own
    ? '<div class="public-profile-actions">' + discoveryButton('follows',profile.id,'followPreview','unfollowPreview') +
      (serverDiscovery ? '<a class="social-button" href="' + escapeHtml(socialURL({contact:profile.id})) + '">' +
        previewSocialLabels.message[languageIndex] + '</a>' : '') + '</div>' : '';
  const counts = profile.metrics;
  const metrics = counts ? [
    ['following',t('following'),counts.following], ['followers',['粉丝','粉絲','Followers'][languageIndex],counts.followers],
    ['posts',t('myPosts'),counts.posts], ['likes',t('receivedLikes'),counts.likes],
  ] : [];
  const academic = profile.role === 'academic';
  const section = academic && publicProfileTab === 'research' ? 'research' : 'posts';
  const route = new URL(location.href);
  const tabs = '<nav class="message-tabs profile-tabs" aria-label="' + t('profileSections') + '">' +
    (academic ? ['research','posts'] : ['posts']).map(id => {
      route.searchParams.set('profileTab',id);
      return '<a data-public-profile-tab href="' + escapeHtml(route.pathname + route.search) + '"' + (id === section ? ' aria-current="page"' : '') +
        '>' + t(profileTabs[id]) + '</a>';
    }).join('') + '</nav>';
  const search = serverDiscovery ? '<button class="icon-button profile-content-search" type="button" data-public-profile-search aria-expanded="' +
    Boolean(profileQuery) + '" aria-controls="public-profile-query-form" aria-label="' + profileText(academic ? 'search' : 'searchPosts') +
    '">' + icon('search') + '</button>' : '';
  const content = serverDiscovery ? publicProfileSearchForm(academic) + '<div data-profile-records></div>' : profilePostList(profile.posts,'noOwnPosts');
  return '<article class="public-profile">' + profileHeader(profile,profile.role,{metrics,
      connectionLink:serverDiscovery && profile.canViewConnections ? key=>location.pathname + location.search + '&connections=' + key : undefined,
      unverified:academic && Boolean(profile.affiliation) && !profile.verifiedInstitution}) +
    actions + '<div class="profile-content"><div class="profile-content-tools">' + tabs + search + '</div>' + content + '</div></article>';
}

function publicProfileSearchForm(academic) {
  const hint = profileText(academic ? 'search' : 'searchPosts');
  return '<form id="public-profile-query-form" class="private-search-form profile-query-form" role="search"' +
    (profileQuery ? '' : ' hidden') + '><div class="private-search-field"><span class="private-search-icon private-search-leading" aria-hidden="true">' +
    icon('search') + '</span><label class="sr-only" for="public-profile-query">' + hint + '</label>' +
    '<input id="public-profile-query" name="q" type="search" enterkeyhint="search" autocomplete="off" maxlength="128" placeholder="' +
    hint + '" value="' + escapeHtml(profileQuery) + '"><button class="private-search-icon private-search-clear" type="button" data-profile-clear aria-label="' +
    privateSearchText('clearQuery') + '"' + (profileQuery ? '' : ' hidden') + '>' + icon('x') + '</button>' +
    '<button class="private-search-submit" type="submit">' + t('search') + '</button></div></form>';
}

function wirePublicProfile(profile) {
  const output = searchContent.querySelector('[data-profile-records]');
  const form = searchContent.querySelector('.profile-query-form');
  const trigger = searchContent.querySelector('[data-public-profile-search]');
  const input = form.elements.q;
  const clear = form.querySelector('[data-profile-clear]');
  const type = profile.role === 'academic' && publicProfileTab === 'research' ? 'paper' : 'post';
  let replaceResults;
  function refresh() {
    replaceResults?.abort();
    replaceResults = new AbortController();
    mountProfileRecords(output,profile.id,type,profileQuery,replaceResults.signal);
  }
  function submit() {
    profileQuery = input.value.trim();
    clear.hidden = !profileQuery;
    updateURL();
    for (const link of searchContent.querySelectorAll('[data-public-profile-tab]')) {
      const url = new URL(link.href);
      if (profileQuery) url.searchParams.set('profileQ',profileQuery);
      else url.searchParams.delete('profileQ');
      link.href = url.href;
    }
    refresh();
  }
  trigger.onclick = () => {
    form.hidden = !form.hidden;
    trigger.setAttribute('aria-expanded',String(!form.hidden));
    if (!form.hidden) input.focus();
    else if (profileQuery || input.value) {
      input.value = '';
      submit();
    }
  };
  form.onsubmit = event => { event.preventDefault(); submit(); };
  input.addEventListener('input',()=>{clear.hidden = !input.value;});
  clear.onclick = () => { input.value = ''; submit(); input.focus(); };
  refresh();
}

function profileActivityTabs(url,section) {
  return '<nav class="profile-activity-tabs" aria-label="' + t('profileSections') + '">' + ['post','paper'].map(kind =>
    '<a href="' + url + '&amp;section=' + section + '&amp;activity=' + kind + '"' +
    (activityKind === kind ? ' aria-current="page"' : '') + '>' + t(kind === 'post' ? 'myPosts' : 'papers') + '</a>').join('') + '</nav>';
}

function mountProfileActivity(output,scope) {
  mountRecordPages(output,async page => {
    const [result] = await liveDiscovery.privateSearch('me',{scope,kind:activityKind,q:'',page});
    return {items:result.items,next:result.more ? page + 1 : null};
  }, items => '<ul class="profile-activity-records">' + items.map(item => {
    const paper = item.kind === 'paper';
    const link = privateResultLink(item.title,item.detail,paper ? searchURL('','papers',item.id) :
      previewURL('post.html',item.id),icon(paper ? 'book' : 'comment'));
    return '<li>' + link + '<div class="profile-activity-stats">' + profileDate(item.date,paper) +
      '<span aria-label="' + sampleCount('likeCount',item.likeCount) + '">' + icon('heart') + item.likeCount + '</span>' +
      '<span aria-label="' + sampleCount('commentCount',item.replyCount) + '">' + icon('comment') + item.replyCount + '</span></div></li>';
  }).join('') + '</ul>', profileText('empty'));
}

function mountProfileRecords(output,id,kind,q,signal) {
  const empty = q ? profileText('noMatches') : t(kind === 'paper' ? 'noVerifiedPapers' : 'noOwnPosts');
  mountRecordPages(output,page=>liveDiscovery.profileContent(id,{kind,q,page}),
    items => kind === 'paper' ? '<ul class="profile-paper-list">' + items.map(profilePaperCard).join('') + '</ul>'
      : '<ul class="profile-posts">' + items.map(row=>profilePostCard(row)).join('') + '</ul>',empty,signal);
}

function mountRecordPages(output,request,markup,empty,signal) {
  function show(message) { output.innerHTML = '<p class="profile-empty" role="status">' + escapeHtml(message) + '</p>'; }
  async function load(page = 1) {
    output.querySelector('[data-profile-page]')?.remove();
    if (page === 1) output.setAttribute('aria-busy','true');
    try {
      const result = await request(page);
      if (viewSignal.aborted || signal?.aborted || !output.isConnected) return;
      if (result.items.length) {
        if (page === 1) output.innerHTML = markup(result.items);
        else {
          const template = document.createElement('template');
          template.innerHTML = markup(result.items);
          output.querySelector('ul').append(...template.content.firstElementChild.children);
        }
      } else if (page === 1) show(empty);
      if (result.next) pager(result.next,previewSocialLabels.more[languageIndex]);
    } catch {
      if (viewSignal.aborted || signal?.aborted || !output.isConnected) return;
      pager(page,previewSocialLabels.tryAgain[languageIndex]);
    } finally {
      if (!signal?.aborted) output.removeAttribute('aria-busy');
    }
  }
  function pager(page,text) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'social-button';
    button.dataset.profilePage = '';
    button.textContent = text;
    button.onclick = () => load(page);
    output.append(button);
  }
  output.replaceChildren();
  void load();
}

function profileDate(date, isPaper = false) {
  if (!date) return '';
  const parts = date.match(/^\d{4}(?:-\d{2}){0,2}/)?.[0];
  if (!parts) return '';
  if (isPaper) return '<time datetime="' + escapeHtml(parts) + '">' + escapeHtml(parts) + '</time>';
  const published = new Date(date);
  const elapsed = (Date.now() - published.getTime()) / 60000;
  const locale = languages[languageIndex];
  const absolute = new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(published);
  const relative = new Intl.RelativeTimeFormat(locale,{numeric:'auto'});
  const display = elapsed >= 0 && elapsed < 1440
    ? elapsed < 60 ? relative.format(-Math.floor(elapsed),'minute') : relative.format(-Math.floor(elapsed / 60),'hour')
    : new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(published);
  return '<time datetime="' + escapeHtml(date) + '" title="' + escapeHtml(absolute) + '">' + escapeHtml(display) + '</time>';
}

function contentActions(kind,source,discussion) {
  const {id,liked,saved} = source;
  const like = source.likeCount ?? 0;
  const replies = source.replyCount ?? 0;
  const paper = kind === 'paper';
  return '<div class="content-actions"><button type="button" data-toggle="' + (paper ? 'paperLike' : 'like') +
    '" data-id="' + id + '" aria-pressed="' + Boolean(liked) + '" aria-label="' +
    sampleCount('likeCount',like) + '">' + icon('heart') + '<span>' + like + '</span></button>' +
    '<a href="' + escapeHtml(discussion) + '" data-comment-counter aria-label="' + sampleCount('commentCount',replies) + '">' +
    icon('comment') + '<span>' + replies + '</span></a>' +
    '<button type="button" data-toggle="' + (paper ? 'paperSave' : 'save') + '" data-id="' + id +
    '" aria-label="' + t('save') + ' · ' + (source.saveCount ?? 0) + '" aria-pressed="' + Boolean(saved) + '">' + icon('bookmark') + '<span>' + (source.saveCount ?? 0) + '</span></button>' + forwardButton(kind,id) + '</div>';
}

function profilePostCard(row) {
  const post = normalizedPost(row);
  const image = postImage(post);
  const href = previewURL('post.html',row.id);
  return '<li class="profile-record-card"><a class="profile-record-link" href="' + escapeHtml(href) + '">' +
    (post.images?.length ? '<span class="profile-thumbnail">' + previewImageTag(post.images[0],true) + '</span>' :
      image ? '<span class="profile-thumbnail">' + picture(image,' loading="lazy"') + '</span>' : '') +
    '<span class="profile-post-title"><small>' + postTopicLabel(post) + '</small><strong>' + escapeHtml(post.title) + '</strong></span></a>' +
    '<div class="profile-record-footer">' + profileDate(row.createdAt) + contentActions('post',row,href+'#discussion') + '</div></li>';
}

function profilePaperCard(paper) {
  const href = searchURL('','papers',paper.id);
  return '<li class="profile-record-card profile-paper-card"><a class="profile-record-link" href="' + escapeHtml(href) + '">' +
    '<span class="profile-post-title"><small>' + escapeHtml(paper.journal || '') + '</small>' +
    '<strong>' + escapeHtml(paper.title) + '</strong><small class="profile-paper-authors">' +
    escapeHtml(paper.authors.map(author=>author.name).join(' · ')) + '</small></span></a>' +
    '<div class="profile-record-footer">' + profileDate(paper.publishedOn,true) + contentActions('paper',paper,href+'#paper-discussion') + '</div></li>';
}

function renderPeopleSearch() {
  if (!session.query) {
    searchContent.innerHTML = '';
    return;
  }
  const list = document.createElement('div');
  list.className = 'search-result-group people-search-results';
  searchContent.replaceChildren(list);
  const highlight = markSearchTerms(normalizeSearchText(session.query).split(/\s+/).filter(Boolean));
  const results = document.createElement('ul');
  results.className = 'search-user-list';
  list.append(results);
  async function load(page = 1) {
    list.querySelector('button')?.remove();
    try {
      const data = await liveDiscovery.searchPeople(session.query,page);
      if (!list.isConnected || viewSignal.aborted) return;
      results.insertAdjacentHTML('beforeend',data.items.map(person=> {
        const sample = posts.find(post=>post.serverAuthor?.id === person.id);
        return searchUserRow({...person,role:person.kind.toLowerCase(),affiliation:person.institution,letter:Array.from(person.name)[0],
          key:sample ? people[postKey(sample)]?.[2] ?? 'initial' : 'initial',
          avatarImage:person.avatarId ? '/preview-api/media/' + encodeURIComponent(person.avatarId) : ''},highlight);
      }).join(''));
      if (!results.children.length) list.insertAdjacentHTML('beforeend','<p class="profile-empty">' + t('searchNoResults') + '</p>');
      if (data.next) list.append(pager(data.next,previewSocialLabels.more[languageIndex]));
    } catch {
      if (list.isConnected && !viewSignal.aborted) list.append(pager(page,previewSocialLabels.tryAgain[languageIndex]));
    }
  }
  function pager(page,label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'social-button';
    button.textContent = label;
    button.onclick = () => load(page);
    return button;
  }
  void load();
}

function paperIssueLabel(paper) {
  if (!paper.issue) {
    if (paper.volume) return t('catalogVolumeOnly').replace('{number}', paper.volume);
    if (paper.month) return issueDate(paper.year + '-' + paper.month);
    return t('catalogPublicationYear');
  }
  const issue = t('catalogIssue').replace('{number}', paper.issue);
  return paper.volume ? t('catalogVolume').replace('{number}', paper.volume) + ' · ' + issue : issue;
}

function paperBreadcrumb(items) {
  return '<nav class="journal-breadcrumb" aria-label="' + t('catalogLocation') + '">' +
    items.map(([label, url]) => url ? '<a href="' + url + '">' + escapeHtml(label) + '</a>' :
      '<span aria-current="page">' + escapeHtml(label) + '</span>').join('<span aria-hidden="true">/</span>') + '</nav>';
}

function matchPapers(terms) {
  return catalogPapers.map(paper => ({
    paper, score: searchScore(paper.title, [paper.doi, paper.journal, paper.authors.join(' '),
      paper.id === demoPaperId ? phrases.searchPaperSubject.join(' ') : ''].filter(Boolean).join(' '), terms)
  })).filter(({score}) => score).sort((a, b) => b.score - a.score);
}

function issueDate(date) {
  const value = date.length === 7 ? date + '-01' : date;
  const options = date.length === 7 ? { year: 'numeric', month: 'long' } :
    { year: 'numeric', month: 'short', day: 'numeric' };
  const parsed = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(parsed.getTime())) return escapeHtml(date);
  return new Intl.DateTimeFormat(languages[languageIndex], {...options, timeZone: 'UTC'}).format(parsed);
}

function catalogCover(edition, lazy = false) {
  if (!edition?.cover) return '<span class="journal-cover-fallback">' + icon('book') + '<span>' + t('catalogMissingCover') + '</span></span>';
  const source = lazy ? 'data-journal-cover' : 'src';
  return '<img ' + source + '="' + edition.cover + '" alt="" width="420" height="555" decoding="async">';
}

function recentJournalCovers() {
  const covers = journalEditions.map(({name, editions}, index) => {
    const latest = editions[0];
    return '<li><a href="' + paperLibraryURL('', false, name) + '">' +
      '<span class="journal-cover-image">' + catalogCover(latest, index > 2) + '</span>' +
      '<span class="journal-cover-meta"><strong>' + escapeHtml(name) + '</strong>' +
      '<time datetime="' + latest.date + '">' + issueDate(latest.date) + '</time>' +
      '<small>' + escapeHtml(paperIssueLabel(latest)) + '</small></span></a></li>';
  }).join('');
  const referenceNames = new Set([...archiveByName.keys(), ...journalEditions.map(({name}) => name)]);
  const other = new Set(catalogPapers.map(paper => paper.journal).filter(name => !referenceNames.has(name)));
  const otherList = other.size ? '<details class="journal-other"><summary>' + t('catalogOther') +
    '</summary><ul class="journal-directory">' + [...other].map(name => '<li><a href="' + paperLibraryURL('', false, name) +
      '"><strong>' + escapeHtml(name) + '</strong>' + icon('arrow') + '</a></li>').join('') + '</ul></details>' : '';
  const counts = archiveCoverage();
  const coverage = '<div class="journal-coverage"><p>' +
    [sampleCount('catalogScopeJournals', counts.journals), sampleCount('catalogScopeIssues', counts.issues),
      sampleCount('catalogScopeWorks', counts.articles)].join(' · ') +
    '</p><a href="#journal-directory">' + t('catalogAll') + '</a></div>';
  return coverage + '<ul class="journal-cover-wall">' + covers + '</ul>' + journalCatalogDirectory() + otherList;
}

function loadJournalCovers() {
  const wall = document.querySelector('.journal-cover-wall');
  if (!wall) return;
  const deferred = Array.from(wall.querySelectorAll('img[data-journal-cover]'));
  const featured = Array.from(wall.querySelectorAll('img[src]'));
  async function loadRemaining() {
    let image;
    while ((image = deferred.shift())) {
      if (!image.isConnected) continue;
      image.src = image.dataset.journalCover;
      try {
        await image.decode();
      } catch {
        image.src = image.dataset.journalCover + '?retry=1';
        try { await image.decode(); } catch { image.remove(); }
      }
    }
  }
  Promise.allSettled(featured.map(image => image.decode())).then(() =>
    Promise.all([loadRemaining(), loadRemaining()]));
}

function journalCatalogDirectory() {
  const subjects = {
    general: ['catalogGeneral', [
      'Nature', 'Science', 'Nature Communications', 'PNAS', 'Science Advances',
      'PNAS Nexus', 'The Innovation', 'National Science Review', 'Science Bulletin'
    ]],
    life: ['catalogLife', [
      'Cell', 'Nature Methods', 'Nature Biotechnology', 'Nature Genetics', 'Nature Cell Biology',
      'Nature Microbiology', 'Neuron', 'Immunity', 'PLOS Biology', 'Molecular Cell'
    ]],
    medicine: ['catalogMedicine', [
      'The Lancet', 'NEJM', 'JAMA', 'Nature Medicine', 'BMJ',
      'The Lancet Oncology', 'Nature Biomedical Engineering', 'European Heart Journal', 'Annals of Internal Medicine'
    ]],
    physics: ['catalogPhysics', [
      'Physical Review Letters', 'Nature Physics', 'Nature Materials', 'Reviews of Modern Physics', 'Nature Photonics',
      'Physical Review X', 'Advanced Materials', 'Nature Nanotechnology', 'Nature Astronomy', 'Optica'
    ]],
    chemistry: ['catalogChemistry', [
      'Journal of the American Chemical Society', 'Angewandte Chemie International Edition', 'Nature Chemistry',
      'Chemical Reviews', 'Chemical Society Reviews', 'Chemical Engineering Journal', 'AIChE Journal',
      'Nature Catalysis', 'ACS Catalysis'
    ]],
    computing: ['catalogComputing', [
      'Nature Machine Intelligence', 'IEEE TPAMI', 'ACM Computing Surveys', 'IEEE Communications Surveys & Tutorials',
      'Communications of the ACM', 'Artificial Intelligence', 'Transactions of the Association for Computational Linguistics',
      'Nature Computational Science'
    ]],
    environment: ['catalogEnvironment', [
      'Environmental Science & Technology', 'Nature Climate Change', 'Nature Geoscience', 'Nature Ecology & Evolution',
      'Global Change Biology', 'Nature Energy', 'Nature Sustainability', 'Geophysical Research Letters',
      'Water Research', 'Nature Reviews Earth & Environment'
    ]],
    society: ['catalogSociety', [
      'Nature Human Behaviour', 'American Economic Review', 'Quarterly Journal of Economics', 'Econometrica',
      'Psychological Science', 'American Sociological Review', 'American Political Science Review',
      'Journal of Finance', 'Management Science'
    ]]
  };
  const groups = Object.entries(subjects).map(([field, [label, featured]]) => {
    const journals = journalArchiveIndex.filter(journal => journal.field === field);
    if (!journals.length) return '';
    const rows = journals.map(journal => {
      const years = Object.keys(journal.years);
      const range = years.length > 1 ? years[0] + '–' + years.at(-1) : years[0];
      const selection = featured.includes(journal.name) ? ' data-featured' : ' hidden';
      return '<li data-journal-issn="' + journal.issn + '"' + selection +
        '><a href="' + paperLibraryURL('', false, journal.name) + '"><strong>' + escapeHtml(journal.name) +
        '</strong><small>' + range + '</small>' + icon('arrow') + '</a></li>';
    }).join('');
    const browse = sampleCount('catalogBrowseSubject', journals.length);
    const button = '<button type="button" data-browse-subject aria-label="' +
      escapeHtml(t(label) + ' · ' + browse) + '">' + browse + ' ' + icon('arrow') + '</button>';
    return '<section data-journal-group="' + field + '"><h3>' + t(label) + '</h3><ul>' + rows + '</ul>' + button + '</section>';
  }).join('');
  const options = Object.entries(subjects).map(([field, [label]]) =>
    '<option value="' + field + '">' + t(label) + '</option>').join('');
  return '<section id="journal-directory" class="journal-catalog-directory"><h2>' + t('catalogAll') + '</h2>' +
    '<p class="journal-directory-scope">' + sampleCount('catalogDirectoryScope', journalArchiveIndex.length) + '</p>' +
    '<div class="journal-directory-filters"><input type="search" id="journal-name-filter" aria-label="' + t('catalogFilterJournal') +
    '" placeholder="' + t('catalogFilterJournal') + '" autocomplete="off"><select id="journal-field-filter" aria-label="' +
    t('catalogField') + '"><option value="">' + t('catalogAllFields') + '</option>' + options + '</select></div>' +
    '<div class="journal-directory-groups">' + groups + '</div><p class="journal-directory-empty" role="status" hidden>' +
    t('searchNoResults') + '</p></section>';
}

function wireJournalDirectory() {
  const directory = document.querySelector('#journal-directory');
  if (!directory) return;
  const name = directory.querySelector('input');
  const subject = directory.querySelector('select');
  const scope = directory.querySelector('.journal-directory-scope');
  const alternateNames = {
    Nature: '自然', Cell: '细胞 細胞', Science: '科学 科學', 'The Lancet': '柳叶刀 柳葉刀',
    NEJM: '新英格兰医学杂志 新英格蘭醫學雜誌 New England Journal of Medicine',
    PNAS: '美国国家科学院院刊 美國國家科學院院刊 Proceedings of the National Academy of Sciences',
    'Physical Review Letters': 'PRL 物理评论快报 物理評論快報',
    'IEEE TPAMI': 'IEEE Transactions on Pattern Analysis and Machine Intelligence',
    'IEEE TNNLS': 'IEEE Transactions on Neural Networks and Learning Systems'
  };
  function filter() {
    const query = normalizeSearchText(name.value);
    const curated = !query && !subject.value;
    scope.textContent = sampleCount(curated ? 'catalogDirectoryScope' : 'catalogSearchScope', journalArchiveIndex.length);
    let any = false;
    for (const section of directory.querySelectorAll('[data-journal-group]')) {
      let matches = false;
      for (const row of section.querySelectorAll('[data-journal-issn]')) {
        const title = row.querySelector('strong').textContent;
        const nameOrIssn = normalizeSearchText([title, row.dataset.journalIssn, alternateNames[title]].join(' '));
        row.hidden = (curated && !row.hasAttribute('data-featured')) ||
          !nameOrIssn.includes(query) || Boolean(subject.value && section.dataset.journalGroup !== subject.value);
        matches ||= !row.hidden;
      }
      section.querySelector('[data-browse-subject]').hidden = !curated;
      section.hidden = !matches;
      any ||= matches;
    }
    directory.querySelector('.journal-directory-empty').hidden = any;
  }
  name.addEventListener('input', filter);
  subject.addEventListener('change', filter);
  for (const button of directory.querySelectorAll('[data-browse-subject]')) {
    button.addEventListener('click', () => {
      subject.value = button.closest('[data-journal-group]').dataset.journalGroup;
      filter();
      subject.focus({preventScroll: true});
      directory.scrollIntoView({block: 'start'});
    });
  }
  filter();
}

function journalMetricsPanel(journal) {
  const metrics = journalMetricsByISSN[journal.issn.toUpperCase()] || {};
  const sourceNames = {
    'www.ablesci.com': t('catalogSourceAblesci'),
    'eresources.ku.edu.kw': t('catalogSourceKuwait'),
    'www.nature.com': 'Springer Nature',
    'shop.elsevier.com': 'Elsevier',
    'pubs.acs.org': 'ACS Publications',
    'academic.oup.com': 'Oxford Academic',
    'www.rsc.org': 'Royal Society of Chemistry'
  };
  const link = (url, label) => url ? '<a href="' + escapeHtml(url) +
    '" target="_blank" rel="noopener noreferrer">' + escapeHtml(label) + '</a>' : '';
  const card = (label, value, version, source) =>
    '<div><dt>' + t(label) + '</dt><dd>' + (value ?
      value + '<p class="metric-attribution"><span>' + t(version) + '</span>' +
        (source ? link(source, sourceNames[new URL(source).hostname] || t('catalogMetricSource')) : '') + '</p>' :
      '<span class="sr-only">' + t('catalogMetricMissing') + '</span>') + '</dd></div>';
  const cas = metrics.cas ? '<strong>' + sampleCount('catalogCasZone', metrics.cas.zone) + '</strong><span class="metric-category">' +
    t(metrics.cas.category) + '</span>' : '';
  const quartiles = metrics.quartiles || [];
  const quartileGroups = new Map();
  for (const [category, quartile] of quartiles) {
    const group = quartileGroups.get(quartile) || [];
    group.push(category);
    quartileGroups.set(quartile, group);
  }
  const jcr = Array.from(quartileGroups, ([quartile, categories]) => '<div class="metric-quartile"><strong>' +
    escapeHtml(quartile) + '</strong><span class="metric-category" lang="en">' +
    categories.map(escapeHtml).join(' · ') + '</span></div>').join('');
  return '<section class="journal-metrics" aria-labelledby="journal-metrics-title"><h2 id="journal-metrics-title">' +
    t('catalogMetricHeading') + '</h2><dl class="journal-metrics-grid">' +
    card('catalogCasMetric', cas, 'catalogCasVersion', metrics.cas?.source) +
    card('catalogJcrMetric', jcr, 'catalogJcrVersion', metrics.rankSource) +
    card('catalogJifMetric', metrics.jif ? '<strong>' + escapeHtml(metrics.jif) + '</strong>' : '',
      'catalogJcrVersion', metrics.impactSource) +
    card('catalogFiveYearMetric', metrics.fiveYear ? '<strong>' + escapeHtml(metrics.fiveYear) + '</strong>' : '',
      'catalogJcrVersion', metrics.impactSource) + '</dl><div class="journal-metric-notes">' +
    link('https://nssc.cas.cn/library/dtxx/202604/t20260409_8183275.html', t('catalogCasNotice')) +
    link('https://clarivate.com/news/clarivate-releases-journal-citation-reports-2026/', t('catalogJcrNotice')) + '</div></section>';
}

function journalArchive(papers, reference) {
  const order = new Intl.Collator(languages[languageIndex], {numeric: true});
  const years = [...new Set([...Object.keys(archiveJournal?.years || {}), ...papers.map(paper => paper.year || '')])]
    .sort((a, b) => order.compare(b, a));
  const year = libraryYear === 'undated' ? '' : years.includes(libraryYear) ? libraryYear : years[0];
  const yearNav = years.length > 1 ? '<nav class="journal-years" aria-label="' + t('catalogYear') + '">' +
    years.map(value => '<a href="' + paperLibraryURL('', false, libraryJournal, '', value || 'undated') +
      '"' + (value === year ? ' aria-current="page"' : '') + '>' + (value || t('catalogUndated')) + '</a>').join('') + '</nav>' : '';
  const groups = new Map();
  for (const [vol, issue, month, date, count] of archiveJournal?.years[year] || []) {
    const entry = archiveIssue(vol, issue, month, year);
    groups.set(journalCatalog.issueKey(entry), { entry, count, date, archived: true });
  }
  for (const paper of papers) {
    if ((paper.year || '') !== year) continue;
    const key = journalCatalog.issueKey(paper);
    if (!groups.has(key)) groups.set(key, { entry: paper, count: 0 });
    const group = groups.get(key);
    if (!group.archived) group.count++;
  }
  const editions = Array.from(groups).sort(([, {entry: a}], [, {entry: b}]) => {
    return order.compare(b.volume, a.volume) || order.compare(b.issue, a.issue) || order.compare(b.month || '', a.month || '');
  });
  const knownEditions = Object.values(archiveJournal?.years || {}).flat();
  const hasIssues = papers.some(paper => paper.issue) || knownEditions.some(([, issue]) => issue);
  const hasVolumes = papers.some(paper => paper.volume) || knownEditions.some(([volume]) => volume);
  const archiveGroups = [];
  const unassignedGroups = [];
  for (const group of editions) {
    const {entry} = group[1];
    const assigned = hasIssues ? entry.issue : hasVolumes ? entry.volume : true;
    (assigned ? archiveGroups : unassignedGroups).push(group);
  }
  const rows = (items, includeDates) => '<ul class="journal-directory">' + items.map(([key, {entry, count, date}]) => {
    const edition = reference?.editions.find(item => item.volume === entry.volume && item.issue === entry.issue &&
      item.date.startsWith(entry.year || '0000'));
    const url = paperLibraryURL('', false, libraryJournal, key, year || (years.length > 1 ? 'undated' : ''));
    const issueDateValue = includeDates ? edition?.date || (date?.length >= 7 ? date : '') : '';
    return '<li><a href="' + url + '"><span><strong>' + escapeHtml(paperIssueLabel(entry)) + '</strong><small>' +
      (issueDateValue ? '<time datetime="' + issueDateValue + '">' + issueDate(issueDateValue) + '</time> · ' : '') +
      sampleCount('catalogArticleCount', count) + '</small></span>' + icon('arrow') + '</a></li>';
  }).join('') + '</ul>';
  const groupHeading = hasIssues ? 'catalogIssueGroups' : hasVolumes ? 'catalogVolumeGroups' : 'catalogDateGroups';
  const list = '<section class="journal-formal-archive"><h3>' + t(groupHeading) + '</h3>' +
    (archiveGroups.length ? rows(archiveGroups, hasIssues) : '<p class="journal-empty">' +
      t(hasIssues ? 'catalogMissingFormalIssues' : 'catalogMissingIssue') + '</p>') + '</section>';
  const pending = unassignedGroups.length ? '<details class="journal-unassigned-archive"><summary>' +
    t('catalogPendingGroups') + ' <span>' +
    sampleCount('catalogArticleCount', unassignedGroups.reduce((total, [, group]) => total + group.count, 0)) +
    '</span></summary>' + rows(unassignedGroups, false) + '</details>' : '';
  const latest = reference?.editions[0];
  const cover = latest ? '<aside class="journal-archive-cover"><span class="journal-cover-image">' +
    catalogCover(latest) + '</span><div><span>' + t('catalogCovers') +
    '</span><time datetime="' + latest.date + '">' + issueDate(latest.date) + '</time>' +
    '<a href="' + latest.source + '" target="_blank" rel="noopener noreferrer">' + t('catalogSource') + '</a></div></aside>' : '';
  return '<div class="journal-archive' + (cover ? ' journal-archive-featured' : '') + '">' +
    cover + '<div class="journal-archive-list">' + yearNav + list + pending + '</div></div>';
}

function renderCatalogResults(container, matches, terms, paperInIssue, incomplete) {
  const pageSize = 40;
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(selected.get('page'))) || 1));
  const number = new Intl.NumberFormat(languages[languageIndex]);
  const pageURL = value => paperLibraryURL(session.query, false, libraryJournal, libraryIssue, libraryYear, value);
  const pagination = pages > 1 ? '<nav class="journal-pagination" aria-label="' + t('catalogPageLabel') + '">' +
    (page > 1 ? '<a href="' + pageURL(page - 1) + '">' + t('catalogPrevious') + '</a>' : '<span></span>') +
    '<span>' + t('catalogPageSummary').replace('{page}', number.format(page)).replace('{total}', number.format(pages)) + '</span>' +
    (page < pages ? '<a href="' + pageURL(page + 1) + '">' + t('catalogNext') + '</a>' : '<span></span>') + '</nav>' : '';
  const notice = incomplete ? '<p class="journal-empty" role="status">' + t('catalogLoadFailed') + ' <a href="' +
    pageURL(page) + '">' + t('catalogRetry') + '</a></p>' : '';
  const list = matches.length ? '<ul class="search-paper-list">' + matches.slice((page - 1) * pageSize, page * pageSize).map(paper => {
    const href = paperLibraryURL(session.query, paper.id, paper.journal, journalCatalog.issueKey(paper), paper.year, page);
    const context = new URLSearchParams();
    if (!paperInIssue) context.set('fromCatalogSearch','1');
    if (libraryJournal) context.set('searchJournal', libraryJournal);
    if (libraryYear) context.set('searchYear', libraryYear);
    return searchPaperRow(markSearchTerms(terms), href + (context.size ? '&' + context : ''), paper, !paperInIssue);
  }).join('') + '</ul>' : '<div class="search-start"><h3>' + t('searchNoResults') + '</h3><p>' +
    t(session.query ? 'paperLibraryEmpty' : 'catalogMissingIssue') +
    '</p><a href="' + paperLibraryURL() + '">' + t('catalogJournals') + '</a></div>';
  container.innerHTML = notice + list + pagination;
  observeAuthors(container);
}

function renderPaperLibrary() {
  const journalPapers = catalogPapers.filter(paper => !libraryJournal || paper.journal === libraryJournal);
  const scopedPapers = journalPapers.filter(paper => (!libraryIssue || journalCatalog.issueKey(paper) === libraryIssue) &&
    (!libraryYear || (paper.year || 'undated') === libraryYear));
  const indexedIssue = archiveJournal?.years[libraryYear]?.map(([vol, issue, month]) => archiveIssue(vol, issue, month, libraryYear))
    .find(edition => journalCatalog.issueKey(edition) === libraryIssue);
  const currentIssue = libraryIssue && (indexedIssue || scopedPapers[0]);
  const reference = journalEditions.find(({name}) => name === libraryJournal);
  const locations = [[t('paperLibraryTitle'), paperLibraryURL()]];
  if (libraryIssue) locations.push([libraryJournal, paperLibraryURL('', false, libraryJournal, '', libraryYear)]);
  const breadcrumb = libraryJournal ? paperBreadcrumb(locations) : '';
  const isHome = !libraryJournal && !session.query;
  const title = session.query ? t('paperLibraryResults') :
    currentIssue ? paperIssueLabel(currentIssue) : isHome ? t('catalogCovers') : t('catalogArchive');
  const note = isHome ? t('catalogSnapshots') :
    archiveJournal || reference || !libraryJournal ? t('catalogPublisherIndex') : t('demoMetadata');
  const heading = '<div class="paper-library-summary"><h2>' + escapeHtml(title) + '</h2><span>' + note + '</span></div>';
  const sectionStart = '<section class="search-result-group paper-library-list">' + breadcrumb + heading;
  if (!session.query && !libraryIssue) {
    const metrics = archiveJournal ? journalMetricsPanel(archiveJournal) : '';
    searchContent.innerHTML = '<section class="search-result-group paper-library-list">' + breadcrumb + metrics + heading +
      (isHome ? recentJournalCovers() : journalArchive(journalPapers, reference)) + '</section>';
    wireJournalDirectory();
    loadJournalCovers();
    return;
  }
  const query = session.query;
  const terms = normalizeSearchText(query).split(/\s+/).filter(Boolean);
  const local = query ? matchPapers(terms).filter(({paper}) => scopedPapers.includes(paper)) :
    scopedPapers.map(paper => ({paper, score: 1}));
  searchContent.innerHTML = sectionStart + '<div class="journal-records"></div></section>';
  const container = searchContent.querySelector('.journal-records');
  if (!indexedIssue && (!query || (!archiveJournal && libraryJournal))) {
    renderCatalogResults(container, local.map(({paper}) => paper), terms, currentIssue, false);
    return;
  }
  container.innerHTML = '<p class="journal-empty" role="status">' + t('catalogLoading') + '</p>';
  const request = query ? searchArchivedPapers(archiveJournal, libraryYear, terms, libraryIssue) :
    archivedIssuePapers(archiveJournal, libraryYear, libraryIssue).then(results => ({
      results: results.map(paper => ({paper, score: 1})), incomplete: false
    }));
  request.catch(() => ({results: [], incomplete: true})).then(({results, incomplete}) => {
    if (!container.isConnected) return;
    const records = new Map(results.map(result => [result.paper.doi || result.paper.id, result]));
    for (const result of local) {
      const key = result.paper.doi || result.paper.id;
      if (!records.has(key)) records.set(key, result);
    }
    const matches = [...records.values()].sort((a,b) => b.score - a.score || a.paper.title.localeCompare(b.paper.title));
    renderCatalogResults(container, matches.map(({paper}) => paper), terms, currentIssue, incomplete);
  });
}

function renderConnections(profile) {
  const labels = {
    following:t('following'), followers:['粉丝','粉絲','Followers'][languageIndex],
    private:['该用户已将关注和粉丝列表设为私密。','這位使用者已將關注和粉絲列表設為私密。','This person’s following and followers are private.'][languageIndex],
    empty:['暂无记录','暫無紀錄','No connections yet'][languageIndex],
    failed:['无法加载列表，请重试。','無法載入列表，請重試。','Could not load this list. Try again.'][languageIndex],
    more:['查看更多','查看更多','Show more'][languageIndex],
  };
  const tab = type => {
    const route = new URL(location.href);
    route.searchParams.set('connections',type);
    return '<a href="' + escapeHtml(route.pathname + route.search) + '"' +
      (profileConnections === type ? ' aria-current="page"' : '') + '>' + labels[type] + '</a>';
  };
  document.title = labels[profileConnections] + ' · Joincept';
  searchContent.innerHTML = '<section class="profile-connections"><h1>' + labels[profileConnections] + '</h1>' +
    (profile ? '<p class="connection-profile-name">' + escapeHtml(profile.name) + '</p>' : '') +
    '<nav class="message-tabs">' + tab('following') + tab('followers') + '</nav><div data-connections-list></div>' +
    '<p class="profile-empty" role="status"></p></section>';
  const pane = searchContent.querySelector('.profile-connections');
  const list = pane.querySelector('[data-connections-list]');
  const status = pane.querySelector('[role="status"]');
  function more(before, label) {
    const button = document.createElement('button');
    button.className = 'social-button connection-more';
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => { button.disabled = true; void load(before,button); };
    pane.append(button);
  }
  async function load(before, button) {
    status.textContent = '';
    try {
      const page = await liveDiscovery.socialRead('profiles/' + encodeURIComponent(publicProfileId) + '/social',
        {type:profileConnections,...(before && {before})});
      if (viewSignal.aborted || !pane.isConnected) return;
      button?.remove();
      list.insertAdjacentHTML('beforeend',page.items.map(person=>{
        const role = person.kind.toLowerCase();
        return '<a class="connection-row" href="' + escapeHtml(publicProfileURL(person.id)) + '">' +
          avatar(Array.from(person.name || '—')[0],'initial',person.avatarId ? '/preview-api/media/' + encodeURIComponent(person.avatarId) : undefined) +
          '<span><strong>' + escapeHtml(person.name) + '</strong><small class="profile-identity" data-profile-identity="' + role + '">' +
          t(role) + '</small></span>' + icon('chevron') + '</a>';
      }).join(''));
      if (!before && !page.items.length) status.textContent = labels.empty;
      if (page.next) more(page.next,labels.more);
    } catch (error) {
      if (!pane.isConnected || viewSignal.aborted) return;
      button?.remove();
      if (error.status === 403) {
        list.replaceChildren();
        status.textContent = labels.private;
      } else {
        status.textContent = labels.failed;
        more(before,labels.more);
      }
    }
  }
  void load();
}

function renderSearch() {
  searchCardObserver?.disconnect();
  const paperPost = posts.find(post => postKey(post) === 'paper');
  const detail = paperPreview || Boolean(publicProfileId);
  const libraryList = paperLibrary && !detail;
  searchForm.hidden = detail;
  const placeholder = peopleSearch ? previewSocialLabels.peoplePlaceholder[languageIndex] : t(libraryList ? 'paperLibraryPlaceholder' : 'searchPlaceholder');
  searchForm.elements.q.placeholder = placeholder;
  searchForm.querySelector('label').textContent = peopleSearch ? placeholder : t(libraryList ? 'paperLibraryPlaceholder' : 'searchLabel');
  searchForm.elements.q.value = session.query;
  searchForm.querySelector('[data-clear-query]').hidden = !session.query;
  document.body.toggleAttribute('data-search-detail', detail);
  document.body.toggleAttribute('data-paper-reading',paperPreview);
  document.querySelector('.search-page-heading .journal-breadcrumb')?.remove();
  document.body.toggleAttribute('data-paper-library', libraryList);
  document.body.toggleAttribute('data-journal-wall', libraryList && !libraryJournal && !session.query);
  const heading = peopleSearch && !detail ? previewSocialLabels.findPeople[languageIndex] : t(paperPreview ? 'searchPaperDetail' : publicProfileId ? 'publicProfileTitle' : libraryList ? 'paperLibraryTitle' : 'search');
  const title = libraryList && libraryJournal ? libraryJournal : heading;
  document.querySelector('#search-page-title').textContent = title;
  searchContent.closest('main').classList.toggle('public-profile-page',Boolean(publicProfileId));
  searchContent.closest('main').classList.toggle('people-search-page',peopleSearch && !detail);
  document.querySelector('.search-page-heading > .demo-label').hidden = Boolean(publicProfileId || peopleSearch || (paperPreview && catalogPaper?.published));
  document.title = (catalogPaper?.title || title) + ' · Joincept';
  const back = document.querySelector('[data-search-back]');
  const origin = paperOrigin && posts.find(post => post.id === paperOrigin && hasPaperReference(post));
  const backToCatalog = selected.has('fromCatalogSearch')
    ? paperLibraryURL(session.query, false, selected.get('searchJournal'), '', selected.get('searchYear'), selected.get('page'))
    : paperLibraryURL(session.query, false, libraryJournal, libraryIssue, libraryYear, selected.get('page'));
  back.href = profileFromFollowers ? socialURL({inbox:'followers'}) :
    profileFromContact ? socialURL({contact:publicProfileId,chat:profileFromContact === 'settings' ? 'settings' : ''}) :
    profileFromGroup ? socialURL({view:'groups',group:profileFromGroup,info:selected.get('profileFromGroupInfo')}) :
    profileOrigin ? previewURL('post.html',profileOrigin) : profileFromFeed ? previewURL('index.html') :
    peopleSearch ? (detail ? peopleSearchURL(session.query) : socialURL()) : origin ? previewURL('post.html', origin.id) : detail ?
    (paperLibrary ? backToCatalog : searchURL(session.query, searchType, false, searchField)) :
    libraryIssue ? paperLibraryURL('', false, libraryJournal, '', libraryYear) : libraryJournal || (paperLibrary && session.query) ?
      paperLibraryURL() : previewURL('index.html');
  back.querySelector('[data-search-back-label]').textContent =
    profileFromFollowers ? followersCopy.back[languageIndex] :
    profileFromContact ? previewSocialLabels[profileFromContact === 'settings' ? 'backDirectSettings' : 'backDirect'][languageIndex] :
    profileFromGroup ? previewSocialLabels.backChat[languageIndex] : peopleSearch && !detail ? previewSocialLabels.back[languageIndex] :
    t(origin || profileOrigin ? 'backToPost' : profileFromFeed ? 'backToFeed' : detail ? (paperLibrary ? 'paperLibraryBack' : 'searchBack') :
      libraryIssue ? 'catalogIssues' : libraryJournal || (paperLibrary && session.query) ? 'paperLibraryBack' : 'backToFeed');
  if (paperPreview && ['likes','activity'].includes(selected.get('from'))) {
    const inbox = selected.get('from');
    back.href = socialURL({inbox});
    back.querySelector('[data-search-back-label]').textContent = inboxExampleLabels[inbox === 'likes' ? 'backLikes' : 'backActivity'][languageIndex];
  }
  if (profileConnections && serverDiscovery) {
    const profileURL = new URL(location.href);
    profileURL.searchParams.delete('connections');
    profileURL.searchParams.delete('fromMe');
    back.href = connectionsFromMe
      ? previewURL('me.html') + '&section=' + encodeURIComponent(connectionsFromMe)
      : profileURL.pathname + profileURL.search;
    back.querySelector('[data-search-back-label]').textContent = t('profileBack');
    renderConnections(liveDiscovery.active.profile);
    return;
  }
  if (publicProfileId) {
    const actual = serverDiscovery ? liveDiscovery.active.profile : null;
    const key = actual ? publicAvatarKey(actual) : 'initial';
    const display = actual ? { ...actual, role:actual.kind.toLowerCase(), letter:Array.from(actual.name)[0], key,
      bio:actual.bio === '众音本地预览的演示资料。' && ['field','lin'].includes(key) ? t(profileDefaults[actual.kind.toLowerCase()].bio) : actual.bio,
      affiliation:actual.institution,
      avatarImage:actual.avatarId ? '/preview-api/media/' + encodeURIComponent(actual.avatarId) : undefined }
      : serverDiscovery ? null : publicIdentityDirectory().get(publicProfileId);
    searchContent.innerHTML = searchProfileDetail(display);
    if (serverDiscovery && display) wirePublicProfile(display);
    return;
  }
  if (paperPreview) {
    if (!catalogPaper) {
      searchContent.innerHTML = '<p class="journal-empty" role="status">' + t('catalogLoading') + '</p>';
      archivedIssuePapers(archiveJournal, libraryYear, libraryIssue).then(papers => {
        if (viewSignal.aborted) return;
        catalogPaper = papers.find(paper => paper.id === requestedPaper);
        if (catalogPaper) renderSearch();
        else searchContent.innerHTML = '<p class="journal-empty">' + t('catalogNotFound') + '</p>';
      }).catch(() => {
        if (viewSignal.aborted) return;
        searchContent.innerHTML = '<p class="journal-empty">' + t('catalogLoadFailed') + '</p>';
      });
      return;
    }
    const {title, authors, journal, doi} = catalogPaper;
    const abstractAvailable = catalogPaper.published && doi;
    const paperUrl = doi ? 'https://doi.org/' + doi.split('/').map(encodeURIComponent).join('/') : '';
    const serverPaper = backendPaper || linkedCatalogId;
    const relatedPosts = serverPaper ? posts.filter(post=>post.paperId === serverPaper) :
      catalogPaper.id === demoPaperId ? posts.filter(hasPaperReference) : [];
    const breadcrumb = paperBreadcrumb([[journal, paperLibraryURL('', false, journal)],
      [paperIssueLabel(catalogPaper), paperLibraryURL('', false, journal, journalCatalog.issueKey(catalogPaper), catalogPaper.year)]]);
    const byline = authors.length > 4
      ? '<details class="paper-authors author-list"><summary>' + escapeHtml(authors.slice(0,3).join(' · ')) +
        '<span>' + ['等 ' + authors.length + ' 位作者','等 ' + authors.length + ' 位作者',authors.length + ' authors'][languageIndex] +
        ' ' + icon('chevron') + '</span></summary><p>' + escapeHtml(authors.slice(3).join(' · ')) + '</p></details>'
      : '<p class="paper-authors">' + escapeHtml(authors.join(' · ')) + '</p>';
    document.querySelector('.search-page-heading').insertAdjacentHTML('beforeend',breadcrumb);
    searchContent.innerHTML = '<article class="search-paper-detail">' + breadcrumb + '<h1>' + escapeHtml(title) + '</h1>' + byline +
      (doi ? '<p class="search-doi">DOI <a href="' + paperUrl + '" target="_blank" rel="noopener noreferrer">' +
        escapeHtml(doi) + '</a></p>' : '') +
      (catalogPaper.published ? '' : '<p class="search-result-topic">' + t('demoMetadata') + '</p>') +
      (abstractAvailable ? '<section class="search-related paper-abstract" aria-label="' + t('paperOriginalAbstract') + '" hidden>' +
        '<div class="paper-abstract-content" hidden><h3 lang="en">Abstract</h3><p class="paper-abstract-preview" dir="auto"></p>' +
        '<details><summary><span class="paper-abstract-expand">' + t('paperAbstractExpand') + '</span>' +
        '<span class="paper-abstract-collapse">' + t('paperAbstractCollapse') + '</span>' + icon('chevron') + '</summary>' +
        '<div class="paper-abstract-text" dir="auto"></div><div class="paper-abstract-source">' +
        '<a data-abstract-paper target="_blank" rel="noopener noreferrer">' + t('paperAbstractOriginal') + '</a>' +
        '<a data-abstract-source target="_blank" rel="noopener noreferrer"></a>' +
        '<a data-abstract-licence target="_blank" rel="noopener noreferrer"></a></div></details></div>' +
        '<p class="paper-abstract-unavailable" hidden>' + t('paperAbstractUnavailable') +
        ' <a data-abstract-external data-publisher="' + t('paperAbstractPublisher') + '" target="_blank" rel="noopener noreferrer"></a></p>' +
        '</section>' : '') +
      (serverPaper ? contentActions('paper',liveDiscovery.active.paper,'#paper-discussion') :
        discoveryDemo ? discoveryButton('paperSaves',catalogPaper.id,'savePaperPreview','unsavePaperPreview') : '') +
      '<section class="search-related" id="paper-discussion"><h3>' + t('paperDiscussion') + '</h3>' +
        (serverPaper ? discussionForm('paper',serverPaper) : '') +
        '<div class="discussion-records">' + (serverPaper ? renderLiveComments(liveDiscovery.active.paperComments) :
          '<p data-paper-connection>' + (serverDiscovery ? profileText('interactionLoading') : t('emptyComments')) + '</p>') + '</div></section>' +
      (relatedPosts.length ? '<section class="search-related"><h3>' + t('searchRelatedPost') + '</h3><ul>' +
        relatedPosts.map(post => '<li><a href="' + previewURL('post.html', post.id) + '">' + escapeHtml(post.title) + '</a></li>').join('') +
        '</ul></section>' : '') + '</article>';
    if (serverPaper && selected.has('comment')) {
      const row = document.getElementById('comment-' + selected.get('comment'));
      if (row) { row.focus({preventScroll:true}); row.scrollIntoView({block:'center'}); }
      else searchContent.querySelector('#paper-discussion').insertAdjacentHTML('afterbegin','<p>' + inboxExampleLabels.missing[languageIndex] + '</p>');
    }
    if (abstractAvailable) renderPaperAbstract(searchContent.querySelector('.paper-abstract'), doi, paperUrl, journal);
    if (serverDiscovery && !serverPaper && !catalogRequest) {
      const notice = searchContent.querySelector('[data-paper-connection]');
      if (!catalogPaper.doi && !catalogPaper.sourceKey) notice.textContent = profileText('interactionMissing');
      else catalogRequest = liveDiscovery.catalogPaper(catalogPaper).then(async ({id}) => {
        await liveDiscovery.loadPaperDiscussion(id);
        if (viewSignal.aborted) return;
        linkedCatalogId = id;
        renderSearch();
      }).catch(() => {
        const status = searchContent.querySelector('[data-paper-connection]');
        if (status && !viewSignal.aborted) status.textContent = profileText('interactionMissing');
      });
    }
    if (discoveryDemo || serverPaper) {
      stopDiscoveryDwell();
      const id = serverPaper || catalogPaper.id;
      if (document.visibilityState === 'visible') {
        if (serverPaper) recordLiveVisit('PAPER_OPEN', id);
        else noteDiscovery('paperViews', id);
      }
      const stopReading = watchDiscovery(searchContent.querySelector('.search-paper-detail > h1'), 'paperReads', id, 7000);
      const stopDiscussion = watchDiscovery(searchContent.querySelector('#paper-discussion'), 'paperDiscussions', id, 6000);
      stopDiscoveryDwell = () => { stopReading(); stopDiscussion(); };
    }
    return;
  }
  if (libraryList) {
    renderPaperLibrary();
    return;
  }
  if (peopleSearch) {
    renderPeopleSearch();
    return;
  }
  if (!session.query) {
    searchContent.innerHTML = searchStart();
    return;
  }

  const query = normalizeSearchText(session.query);
  const terms = query.split(/\s+/).filter(Boolean);
  const paperTerms = [paperTitle, doi, ...phrases.searchPaperSubject].join(' ');
  const postMatches = terms.length ? posts.map(post => {
    const title = [post.title, ...post.titles].join(' ');
    const context = [post.body, ...post.bodies, ...phrases[post.discipline], ...(phrases[post.topic] || []), hasPaperReference(post) ? paperTerms : ''].join(' ');
    return { post, score: searchScore(title, context, terms) };
  }).filter(result => result.score).sort((a, b) => b.score - a.score) : [];
  const paperMatches = terms.length ? matchPapers(terms).map(({paper}) => paper) : [];
  const paperField = paper => paper.id === demoPaperId ? paperPost.discipline : paper.discipline;
  const availableFields = disciplines.filter(field => postMatches.some(({post}) => post.discipline === field) ||
    paperMatches.some(paper => paperField(paper) === field));
  const matchedPosts = postMatches.filter(({post}) => !searchField || post.discipline === searchField);
  const matchedPapers = paperMatches.filter(paper => !searchField || paperField(paper) === searchField);
  const matchedPaper = matchedPapers.length;
  const matchedUsers = terms.length ? [...publicIdentityDirectory().values()].map(profile => ({
    profile, score: profile.number === query ? 100 : searchScore(profile.name, profile.name, terms)
  })).filter(({score}) => score).sort((a, b) => b.score - a.score) : [];
  const counts = { all: matchedPosts.length + matchedPaper + (searchField ? 0 : matchedUsers.length),
    posts: matchedPosts.length, papers: matchedPaper, users: matchedUsers.length };
  const fieldNav = searchType !== 'users' && (availableFields.length > 1 || searchField) ? '<nav class="search-field-filters" aria-label="' + t('browseDisciplines') + '">' +
    ['', ...availableFields].map(field => '<a href="' + searchURL(session.query, searchType, false, field) + '"' +
      (searchField === field ? ' aria-current="page"' : '') + '>' + t(field || 'allDisciplines') + '</a>').join('') + '</nav>' : '';
  const libraryLink = searchType === 'all' || searchType === 'papers'
    ? '<p class="catalog-search-link"><a href="' + paperLibraryURL(session.query) + '">' +
      t('catalogBrowseAllResults') + '</a></p>' : '';
  const controls = searchTabs(counts) + fieldNav + libraryLink;
  if (!counts[searchType]) {
    searchContent.innerHTML = controls + '<div class="search-start"><h2>' + t('searchNoResults') +
      '</h2><p>' + t('searchRefine') + '</p>' +
      (searchType !== 'all' || searchField ? '<a href="' + searchURL(session.query) + '">' + t('searchAll') + '</a>' : '') + '</div>';
    return;
  }
  const highlight = markSearchTerms(terms);
  const showPaper = matchedPaper && (searchType === 'all' || searchType === 'papers');
  const showPosts = matchedPosts.length > 0 && (searchType === 'all' || searchType === 'posts');
  const showUsers = matchedUsers.length > 0 && (searchType === 'users' || (searchType === 'all' && !searchField));
  const showHeadings = Number(Boolean(showPaper)) + Number(showPosts) + Number(showUsers) > 1;
  const section = (label, rows, listClass) => '<section class="search-result-group">' +
    (showHeadings ? '<h2>' + t(label) + '</h2>' : '') + '<ul class="' + listClass + '">' + rows + '</ul></section>';
  searchContent.innerHTML = controls +
    (showUsers ? section('searchUsers', matchedUsers.map(({profile}) => searchUserRow(profile, highlight)).join(''), 'search-user-list') : '') +
    (showPaper ? section('papers', matchedPapers.map(paper =>
      searchPaperRow(highlight, searchURL(session.query, searchType, paper.id, searchField), paper)).join(''), 'search-paper-list') : '') +
    (showPosts ? section('myPosts', matchedPosts.map(({post}) => searchPostRow(post, highlight)).join(''), 'search-post-list') : '');
  observeAuthors(searchContent);
  observeSearchCards();
}

function renderPage() {
  document.querySelectorAll('.wordmark, [data-feed-link]').forEach(link => { link.href = previewURL('index.html'); });
  if (cardGrid) {
    document.querySelectorAll('a[href="#related"], [data-paper-search]').forEach(link => {
      link.dataset.paperSearch = '';
      link.href = paperLibraryURL();
      if (paperLibrary && !paperPreview) link.setAttribute('aria-current','page');
    });
  }
  if (feed && searchForm) {
    searchForm.hidden = !cardGrid;
    const launch = document.querySelector('[data-mobile-search]');
    launch.hidden = !cardGrid;
    launch.href = searchURL();
    document.querySelector('[data-legacy-home-search]').hidden = cardGrid;
    document.querySelector('[data-legacy-compose]').hidden = cardGrid;
    document.querySelector('.desktop-compose').hidden = !cardGrid;
    feedUtility.hidden = !cardGrid;
  }
  const inboxOrigin = selected.get('from');
  if (postDetail && ['likes','activity'].includes(inboxOrigin)) {
    const back = document.querySelector('.back-to-feed');
    back.href = socialURL({inbox:inboxOrigin});
    back.querySelector('[data-i18n]').textContent = inboxExampleLabels[inboxOrigin === 'likes' ? 'backLikes' : 'backActivity'][languageIndex];
  }
  if (fromSearch) {
    const back = document.querySelector('main [data-feed-link]');
    back.href = searchURL(session.query, searchType, false, searchField);
    back.querySelector('[data-i18n]').textContent = t('searchBack');
  }
  document.querySelectorAll('[data-legacy-message-nav]').forEach(button => { button.hidden = cardGrid; });
  document.querySelectorAll('[data-inbox-link]').forEach(link => {
    link.hidden = !cardGrid;
    link.href = previewURL('messages.html');
  });
  document.querySelectorAll('[data-me-link]').forEach(link => {
    link.hidden = !cardGrid;
    link.href = previewURL('me.html');
  });
  if (document.body.dataset.page === 'settings') renderPreviewSettings(liveDiscovery.active.context);
  else if (profileCenter) renderProfile();
  else if (messageCenter) renderMessages();
  else if (postDetail) renderPost();
  else if (searchContent) renderSearch();
  else if (composePage) renderComposer();
  else if (feed) renderFeed();
}

const phoneLayout = cardGrid && feed ? matchMedia('(max-width: 650px)') : null;
const fourColumns = phoneLayout ? matchMedia('(min-width: 1100px)') : null;
let packFrame = 0;
const cardObserver = phoneLayout && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
  if (packFrame) return;
  packFrame = requestAnimationFrame(() => {
    packFrame = 0;
    if (!viewSignal.aborted) packCards();
  });
}) : null;

function packCards() {
  if (!phoneLayout) return;

  const cards = Array.from(feed.children).filter(card => card.matches('.post'));
  if (!cards.length) {
    delete feed.dataset.packed;
    return;
  }

  packColumnCards(feed,cards,fourColumns.matches ? 4 : 2);
}

function packColumnCards(container,cards,columns) {
  const columnGap = parseFloat(getComputedStyle(container).columnGap);
  const gap = Math.round(columnGap);
  const width = container.getBoundingClientRect().width;
  const columnWidth = (width - columnGap * (columns-1)) / columns;
  const initialSizes = cards.map(card => card.getBoundingClientRect());
  const packed = container.hasAttribute('data-packed');
  const nextRow = Array(columns).fill(1);
  container.dataset.packed = 'true';
  cards.forEach((card, index) => {
    const earliest = Math.min(...nextRow);
    const lane = nextRow.indexOf(earliest);
    const start = earliest;
    card.style.setProperty('--card-column', lane + 1);
    const original = initialSizes[index];
    // Read the final height before placing the rest of the column or restoring scroll.
    const resized = Math.abs(original.width - columnWidth) > 0.5;
    const compacted = !packed && card.classList.contains('post-wide');
    const size = Math.ceil(resized || compacted ? card.getBoundingClientRect().height : original.height);
    card.style.setProperty('--card-row', start + ' / span ' + size);
    const end = start + size + gap;
    nextRow[lane] = end;
  });
}

const phoneSearch = searchContent ? matchMedia('(max-width: 650px)') : null;
const searchCardObserver = phoneSearch && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(packSearchCards) : null;

function packSearchCards() {
  const list = searchContent.querySelector('.search-post-list');
  if (!list) return;
  if (!phoneSearch.matches || list.children.length === 1) {
    delete list.dataset.packed;
    return;
  }
  packColumnCards(list, [...list.children], 2);
}

const authorsObserver = searchContent && new ResizeObserver(entries => {
  for (const {target} of entries) {
    const button = target.nextElementSibling;
    const limit = parseFloat(getComputedStyle(target).lineHeight) * 2;
    const overflow = target.scrollHeight > limit + 1;
    button.hidden = !overflow;
    if (!overflow) {
      target.classList.remove('is-expanded');
      button.setAttribute('aria-expanded','false');
      button.textContent = ['更多作者','更多作者','More authors'][languageIndex];
    }
  }
});
function observeAuthors(container) {
  authorsObserver?.disconnect();
  container.querySelectorAll('.list-authors').forEach(node=>authorsObserver?.observe(node));
}

function observeSearchCards() {
  const cards = searchContent.querySelectorAll('.search-post-row');
  for (const card of cards) searchCardObserver?.observe(card, { box: 'border-box' });
  packSearchCards();
}

phoneSearch?.addEventListener('change', packSearchCards, { signal: viewSignal });

function repackAtBreakpoint() {
  delete feed.dataset.packed;
  packCards();
}

phoneLayout?.addEventListener('change', repackAtBreakpoint, { signal: viewSignal });
fourColumns?.addEventListener('change', repackAtBreakpoint, { signal: viewSignal });

function showBackToTop() {
  const pageScroll = document.documentElement.scrollHeight - window.innerHeight;
  backTop.hidden = window.scrollY <= Math.min(120, pageScroll / 2);
}

function scrollToFeedTop() {
  document.querySelector('#main').focus({ preventScroll: true });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
}

function renderDisciplinePicker() {
  const option = id => '<button type="button" data-discipline-filter="' + id + '" aria-pressed="' +
    (id === (session.discipline || 'all')) + '">' + t(id === 'all' ? 'allDisciplines' : id) + '</button>';
  const groups = Object.entries(disciplineGroups).map(([label, fields]) => '<section class="discipline-group" data-group="' + label +
    '"><h3>' + t(label) + '</h3><div>' + fields.map(option).join('') + '</div></section>').join('');
  dialogView(t('selectDiscipline'), '<div class="discipline-picker"><label class="sr-only" for="discipline-query">' +
    t('disciplineSearch') + '</label><input id="discipline-query" type="search" autocomplete="off" placeholder="' +
    t('disciplineSearch') + '"><div class="discipline-picker-all">' + option('all') + '</div>' +
    groups + '<p class="discipline-picker-empty" role="status" hidden>' + t('noMatchingDiscipline') + '</p></div>');
  const picker = dialogContent.querySelector('.discipline-picker');
  const input = picker.querySelector('input');
  input.addEventListener('input', () => {
    const query = normalizeSearchText(input.value);
    let count = 0;
    for (const group of picker.querySelectorAll('.discipline-group')) {
      const matchesGroup = phrases[group.dataset.group].some(label => normalizeSearchText(label).includes(query));
      let visible = 0;
      for (const button of group.querySelectorAll('button')) {
        button.hidden = !matchesGroup && !phrases[button.dataset.disciplineFilter].some(label => normalizeSearchText(label).includes(query));
        if (!button.hidden) visible++;
      }
      group.hidden = visible === 0;
      count += visible;
    }
    picker.querySelector('.discipline-picker-all').hidden = Boolean(query);
    picker.querySelector('.discipline-picker-empty').hidden = count !== 0;
  });
  input.focus();
}

let stopDiscoveryDwell = () => {};

function noteDiscovery(kind, id) {
  const events = currentActions()[kind];
  if (events.has(id)) return;
  events.add(id);
  if (events.size > 120) events.delete(events.values().next().value);
  saveDemoState();
}

function watchDiscovery(element, kind, id, duration) {
  if ((!discoveryDemo && !serverDiscovery) || !element || typeof IntersectionObserver === 'undefined') return () => {};
  let timer;
  let visible = false;
  const update = () => {
    clearTimeout(timer);
    if (visible && document.visibilityState === 'visible') {
      timer = setTimeout(() => {
        if (serverDiscovery) recordLiveVisit({reads:'POST_READ',paperReads:'PAPER_READ',paperDiscussions:'PAPER_DISCUSSION'}[kind], id);
        else noteDiscovery(kind,id);
      },duration);
    }
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  observer.observe(element);
  document.addEventListener('visibilitychange', update);
  return () => {
    clearTimeout(timer);
    observer.disconnect();
    document.removeEventListener('visibilitychange', update);
  };
}

function isOwnPreviewProfile(id) {
  if (serverDiscovery) return liveDiscovery.active.context.options.some(option=>option.id === id);
  return Object.keys(profileDefaults).some(identity => {
    const profile = profileFor(identity);
    return id === profile.number || id === profile.avatar + '-' + profile.letter;
  });
}

function discoveryButton(kind, id, label, activeLabel, compactName, active = currentActions()[kind].has(id)) {
  const wording = t(active ? activeLabel : label);
  const compact = compactName != null;
  return '<button type="button" class="' + (compact ? 'author-follow' : 'discovery-demo-action') + '" data-discovery-action="' + kind +
    '" data-id="' + escapeHtml(id) + '" data-label="' + label + '" data-active-label="' + activeLabel +
    '" aria-pressed="' + active + '"' + (compact ? ' data-follow-name="' + escapeHtml(compactName) +
      '" aria-label="' + escapeHtml(wording + ' ' + compactName) + '" title="' + escapeHtml(wording) + '"' : '') + '>' +
    (compact ? icon(active ? 'check' : 'userPlus') : wording) + '</button>';
}

function previewInterest() {
  const activity = currentActions();
  const interest = new Map();
  const add = (key, value) => interest.set(key, Math.min(14, (interest.get(key) ?? 0) + value));
  for (const post of posts) {
    if (isOwnPreviewProfile(postProfileId(post))) continue;
    const weight = 0.8 * activity.views.has(post.id) + 2 * activity.reads.has(post.id) +
      3 * activity.like.has(post.id) + 6 * activity.save.has(post.id);
    if (!weight) continue;
    add(post.discipline, weight);
    if (post.topic) add(post.topic, weight * 0.7);
    add(postProfileId(post), weight * 0.5);
    if (hasPaperReference(post)) add(demoPaperId, weight);
  }
  for (const id of activity.follows) add(id, 5);
  const paperWeight = 0.7 * activity.paperViews.has(demoPaperId) + 2.4 * activity.paperReads.has(demoPaperId) +
    3 * activity.paperDiscussions.has(demoPaperId) + 7 * activity.paperSaves.has(demoPaperId);
  if (paperWeight) {
    add(demoPaperId, paperWeight);
    add('ecology', paperWeight * 0.7);
  }
  return interest;
}

function personalizePreviewPosts(items, interest) {
  if (!interest.size) return items;
  const score = key => interest.get(key) ?? 0;
  const ranked = items.map((post, index) => ({
    post,
    value: score(post.discipline) + score(post.topic) + score(postProfileId(post)) +
      (hasPaperReference(post) ? score(demoPaperId) : 0) - (currentActions().views.has(post.id) ? 7 : 0) - index / 15
  })).sort((first, second) => second.value - first.value);
  const ordered = [];
  while (ranked.length) {
    const explore = ordered.length % 5 === 4 ? ranked.findIndex(({value}) => value <= 0) : -1;
    ordered.push(ranked.splice(Math.max(0, explore), 1)[0].post);
  }
  return ordered;
}

function renderDiscoveryLinks(interest) {
  let section = document.querySelector('.discovery-demo-links');
  const related = [];
  const activity = currentActions();
  if (serverDiscovery) {
    const suggestions = liveDiscovery.active.suggestions;
    if (suggestions && !session.discipline && !session.topic && !session.query) {
      const visible = new Set(liveDiscovery.active.rows.map(row=>row.id));
      for (const post of suggestions.posts.filter(row=>!visible.has(row.id)).slice(0,3)) {
        related.push(['hash',previewURL('post.html',post.id),post.title]);
      }
      for (const paper of suggestions.papers) related.push(['book',searchURL('', 'papers', paper.id),paper.title]);
      for (const {name} of suggestions.topics) {
        const discipline = disciplines.find(key=>phrases[key].includes(name));
        if (discipline) {
          const params = viewParams();
          params.set('discipline',discipline);
          related.push(['hash','index.html?' + params,t(discipline)]);
        }
      }
      for (const person of suggestions.people) related.push(['user',searchURL() + '&profile=' + encodeURIComponent(person.id),person.name]);
    }
  } else {
  if (interest.has(demoPaperId) || interest.has('ecology') || interest.has('life')) {
    related.push(['book', searchURL('', 'papers', true), paperTitle]);
  }
  for (const topic of topics.filter(topic => interest.has(topic)).slice(0, 2)) {
    related.push(['hash', previewURL('index.html') + '&topic=' + topic, t(topic)]);
  }
  const suggestion = [...publicIdentityDirectory().values()].filter(profile =>
    !isOwnPreviewProfile(profile.id) && !activity.follows.has(profile.id) &&
    profile.posts.some(post => interest.has(post.discipline) || interest.has(post.topic)));
  for (const profile of suggestion.slice(0, 2)) {
    related.push(['user', searchURL() + '&profile=' + encodeURIComponent(profile.id), profile.name]);
  }
  }
  if (!related.length) {
    section?.remove();
    return;
  }
  if (!section) {
    section = document.createElement('section');
    section.className = 'discovery-demo-links';
    feed.after(section);
  }
  section.innerHTML = '<h2>' + t('discoverySuggestions') + '</h2><ul>' + related.map(([symbol, url, name]) =>
    '<li><a href="' + escapeHtml(url) + '">' + icon(symbol) + escapeHtml(name) + '</a></li>').join('') + '</ul>';
}

function matchesFeedFilters(post) {
  return (!session.discipline || session.discipline === post.discipline) &&
    (!session.topic || session.topic === post.topic) &&
    (!session.query || [post.body, ...post.titles, ...post.bodies, ...(phrases[post.topic] || []), ...phrases[post.discipline], hasPaperReference(post) ? paperTitle + ' ' + doi : ''].join(' ').toLowerCase().includes(session.query.toLowerCase()));
}

let renderedFeedView;

function renderFeed() {
  const offset = cardGrid && session.tab === 'recommended' ? currentActions().recommendationOffset % posts.length : 0;
  const orderedPosts = offset ? [...posts.slice(offset), ...posts.slice(0, offset)] : posts;
  const showRecommendations = discoveryDemo && session.tab === 'recommended' && !session.discipline && !session.topic && !session.query;
  const interest = showRecommendations ? previewInterest() : new Map();
  const candidates = serverDiscovery ? liveDiscovery.active.rows.map(normalizedPost) : session.tab === 'following' ? (discoveryDemo ? posts.filter(post => currentActions().follows.has(postProfileId(post))) : []) : orderedPosts;
  const list = personalizePreviewPosts(candidates, interest).filter(matchesFeedFilters);
  feed.classList.toggle('all-posts', board && list.length === posts.length);
  delete feed.dataset.packed;
  const emptyDiscipline = cardGrid && session.discipline && !session.query && session.tab !== 'following';
  const emptyFeed = '<div class="empty"><h2>' + t(session.tab === 'following' ? 'emptyFollowing' : emptyDiscipline ? 'noDisciplinePosts' : 'noMatches') +
    '</h2>' + (emptyDiscipline ? '<button data-discipline-filter="all">' + t('allDisciplines') + '</button>' :
      '<button data-tab="recommended">' + t('back') + '</button>') + '</div>';
  feed.innerHTML = list.length ? list.map(postCard).join('') : emptyFeed;
  if (serverDiscovery) renderedFeedView = liveDiscovery.feedView(viewParams());
  if (discoveryDemo || serverDiscovery) renderDiscoveryLinks(interest);
  if (cardObserver) {
    cardObserver.disconnect();
    for (const card of feed.querySelectorAll('.post')) cardObserver.observe(card, { box: 'border-box' });
  }
  packCards();
  document.querySelectorAll('.feed-tabs button').forEach(button => button.setAttribute('aria-pressed', button.dataset.tab === session.tab));
  document.querySelectorAll('[data-discipline-filter]').forEach(button =>
    button.setAttribute('aria-pressed', button.dataset.disciplineFilter === (session.discipline || 'all')));
  document.querySelectorAll('[data-topic]').forEach(button => button.setAttribute('aria-pressed', button.dataset.topic === session.topic));
  if (cardGrid) {
    const active = disciplineTabs.querySelector('[aria-pressed="true"]');
    const rail = disciplineTabs.getBoundingClientRect();
    const choice = active.getBoundingClientRect();
    const visibleEnd = rail.right - (phoneLayout.matches ? 16 : 0);
    if (choice.left < rail.left) disciplineTabs.scrollLeft += choice.left - rail.left;
    if (choice.right > visibleEnd) disciplineTabs.scrollLeft += choice.right - visibleEnd;
  }
  filter.hidden = !(session.topic || session.query);
  filter.textContent = session.topic ? t('topicPrefix') + t(session.topic) : session.query ? t('searchPrefix') + session.query : '';
  status.textContent = sampleCount('statusFeed', list.length);
  if (cardGrid && feedUtility) {
    refreshFeed.hidden = session.tab !== 'recommended' || Boolean(session.discipline || session.topic || session.query);
    showBackToTop();
  }
}

function dialogView(title, body) {
  document.querySelector('#dialog-title').textContent = title;
  dialogContent.innerHTML = body;
  if (!dialog.open) dialog.showModal();
}

function composerPaperField() {
  return '<section class="composer-paper" aria-labelledby="composer-paper-title">' +
    '<div class="composer-paper-heading"><h2 id="composer-paper-title">' + icon('book') +
    t('linkedPaper') + ' <small>' + t('optionalField') + '</small></h2>' +
    '<button type="button" class="composer-paper-toggle" aria-controls="composer-paper-picker" aria-expanded="false">' +
    icon('plus') + '<span>' + t('paperAdd') + '</span></button></div>' +
    '<input type="hidden" name="paperId"><div id="composer-paper-picker" hidden>' +
    '<input type="search" autocomplete="off" maxlength="160" aria-label="' + t('paperPickerPrompt') +
    '" placeholder="' + t('paperPickerPrompt') + '">' +
    '<button type="button" class="composer-paper-result" hidden>' + paperCitationContent('', false) + icon('plus') + '</button>' +
    '<p class="composer-paper-feedback" role="status"></p></div>' +
    '<div class="composer-paper-selection" hidden>' +
    '<div class="composer-paper-record">' + paperCitationContent('', false) +
    '<button type="button" class="composer-paper-remove">' + t('paperRemove') + '</button></div>' +
    '<label class="composer-paper-location"><span>' + t('paperLocation') + ' <small>' + t('optionalField') + '</small></span>' +
    '<input type="text" name="paperLocation" maxlength="' + paperLocationLimit + '" placeholder="' +
    t('paperLocationPlaceholder') + '"></label></div></section>';
}

function wireComposerPaper(form) {
  const { paperId, paperLocation } = form.elements;
  const toggle = form.querySelector('.composer-paper-toggle');
  const picker = form.querySelector('#composer-paper-picker');
  const search = picker.querySelector('input');
  const result = picker.querySelector('button');
  const feedback = picker.querySelector('[role="status"]');
  const selection = form.querySelector('.composer-paper-selection');

  function updateMatch() {
    const terms = normalizeSearchText(search.value).split(/\s+/).filter(Boolean);
    result.hidden = !terms.length || !searchScore(paperTitle, doi, terms);
    feedback.textContent = !terms.length ? t('paperPickerLibrary') : result.hidden ? t('paperPickerEmpty') : t('demoMetadata');
  }

  function showPicker(open) {
    const hasSelection = paperId.value === demoPaperId;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.innerHTML = icon(open ? 'x' : hasSelection ? 'refresh' : 'plus') +
      '<span>' + t(open ? 'paperClosePicker' : hasSelection ? 'paperChange' : 'paperAdd') + '</span>';
    picker.hidden = !open;
    if (open) {
      search.value = '';
      updateMatch();
      search.focus();
    } else {
      toggle.focus();
    }
  }

  toggle.addEventListener('click', () => showPicker(picker.hidden));
  search.addEventListener('input', updateMatch);
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      showPicker(false);
    } else if (event.target === search && event.key === 'Enter') {
      event.preventDefault();
      if (!result.hidden) result.click();
    }
  });
  result.addEventListener('click', () => {
    paperId.value = demoPaperId;
    selection.hidden = false;
    showPicker(false);
    renderComposerPreview(form);
  });
  form.querySelector('.composer-paper-remove').addEventListener('click', () => {
    paperId.value = '';
    paperLocation.value = '';
    selection.hidden = true;
    showPicker(false);
    renderComposerPreview(form);
  });
}

function renderComposer() {
  document.title = t('compose') + ' · Joincept';
  const oldForm = composePage.querySelector('form');
  const draft = oldForm ? new FormData(oldForm) : null;
  const identity = session.identity;
  const profile = profileFor(identity);
  const options = Object.entries(disciplineGroups).map(([group, fields]) =>
    '<optgroup label="' + escapeHtml(t(group)) + '">' + fields.map(id =>
      '<option value="' + id + '">' + t(id) + '</option>').join('') + '</optgroup>').join('');
  composePage.innerHTML = '<form class="preview-compose" data-identity="' + identity + '">' +
    '<div class="composer-writer"><div class="composer-identity">' + avatar(profile.letter, profile.avatar, profile.avatarImage) +
    '<div><span>' + t('postingAs') + '</span><strong>' + escapeHtml(profile.name) + '</strong></div>' +
    '<span class="profile-identity" data-profile-identity="' + identity + '">' + t(identity) + '</span></div>' +
    '<section class="composer-media-field" aria-labelledby="composer-picture-title"><div class="composer-media-heading">' +
    '<h2 class="composer-field-label" id="composer-picture-title">' + t('composeAttachment') + '</h2><span class="composer-photo-count" aria-live="polite"></span></div>' +
    '<div class="composer-attachment"><div class="composer-thumbs"></div>' +
    '<input hidden type="file" id="compose-image" accept="image/jpeg,image/png,image/webp" multiple tabindex="-1" aria-label="' +
    t('composeAddImage') + '"><button type="button" class="composer-add-image">' + icon('image') +
    '<span>' + t('composeAddImage') + '</span></button><p class="composer-image-error" role="status" hidden></p></div></section>' +
    '<div class="composer-title-field"><label class="composer-field-label" for="post-title">' + t('composeTitle') +
    '</label><input id="post-title" name="title" required maxlength="' + previewTitleLimit +
    '" autocomplete="off" placeholder="' + t('composeTitlePlaceholder') + '"></div>' +
    '<div class="composer-body-field"><label class="composer-field-label" for="draft">' + t('composeBody') +
    '</label>' +
    '<div class="comment-mentions" role="group" aria-label="' + ['提及用户','提及使用者','Mention someone'][languageIndex] + '" hidden></div>' +
    '<textarea id="draft" name="body" rows="5" required maxlength="' + previewBodyLimit +
    '" placeholder="' + t('draftPlaceholder') + '"></textarea></div>' +
    composerPaperField() +
    '<div class="composer-discipline"><label for="post-discipline">' + icon('hash') + t('composeDiscipline') + '</label>' +
    '<select id="post-discipline" name="discipline" required><option value="">' + t('selectDiscipline') + '</option>' + options + '</select></div>' +
    '<p class="preview-compose-error" role="status" hidden></p></div>' +
    '<footer class="composer-actions"><p>' + (serverDiscovery ? ['内容发布到本地预览。','內容發佈到本機預覽。','Published to the local preview.'][languageIndex] : t('previewPublishNote')) + '</p><button class="primary" type="submit">' +
    t('previewPublish') + '</button></footer></form>';
  const form = composePage.querySelector('form');
  if (draft) {
    for (const key of ['title','body','discipline','paperId','paperLocation']) form.elements[key].value = draft.get(key) || '';
    form.querySelector('.composer-paper-selection').hidden = !form.elements.paperId.value;
  }
  wireComposerPaper(form);
  const photoFile = form.querySelector('#compose-image');
  const photoBox = form.querySelector('.composer-thumbs');
  const addPhoto = form.querySelector('.composer-add-image');
  const submit = form.querySelector('button[type="submit"]');
  const imageError = form.querySelector('.composer-image-error');
  const count = form.querySelector('.composer-photo-count');
  let addingImages = false;

  function updatePhotos() {
    count.textContent = composeImages.length + ' / ' + previewImageCount;
    addPhoto.hidden = composeImages.length >= previewImageCount;
    photoBox.innerHTML = composeImages.map((image, index) => '<div class="composer-thumb">' + previewImageTag(image) +
      '<button type="button" class="icon-button composer-remove" aria-label="' + sampleCount('composeRemoveImage', index + 1) +
      '" data-remove-photo="' + index + '">' + icon('x') + '</button></div>').join('');
    renderComposerPreview(form);
  }

  photoBox.addEventListener('click', event => {
    const remove = event.target.closest('[data-remove-photo]');
    if (!remove || addingImages) return;
    composeImages.splice(Number(remove.dataset.removePhoto), 1);
    imageError.hidden = true;
    updatePhotos();
    addPhoto.focus();
  });
  addPhoto.addEventListener('click', () => photoFile.click());
  photoFile.addEventListener('change', async () => {
    const files = [...photoFile.files];
    if (!files.length || addingImages) return;
    photoFile.value = '';
    addingImages = true;
    addPhoto.disabled = true;
    submit.disabled = true;
    imageError.hidden = true;
    form.querySelector('.composer-attachment').setAttribute('aria-busy', 'true');
    let invalid = false;
    let tooMany = false;
    for (const file of files) {
      if (composeImages.length >= previewImageCount) {
        tooMany = true;
        break;
      }
      try {
        composeImages.push(await preparePreviewImage(file));
      } catch {
        invalid = true;
      }
    }
    const messages = [];
    if (invalid) messages.push(t('composeInvalidImage'));
    if (tooMany) messages.push(sampleCount('composeTooManyImages', previewImageCount));
    imageError.textContent = messages.join(' ');
    imageError.hidden = !messages.length;
    addingImages = false;
    addPhoto.disabled = false;
    submit.disabled = false;
    form.querySelector('.composer-attachment').removeAttribute('aria-busy');
    updatePhotos();
  });
  updatePhotos();
  form.addEventListener('input', () => renderComposerPreview(form));
  renderComposerPreview(form);
}

async function preparePreviewImage(file, { maxSide = 1600, reencode = false, budget = previewImageBudget } = {}) {
  if (file.size > previewSourceLimit || !previewImageTypes.includes(file.type)) throw new Error('image');
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const longest = Math.max(image.naturalWidth, image.naturalHeight);
    if (!reencode && file.size <= budget && longest <= maxSide) {
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => isPreviewImage(reader.result, budget) ? resolve(reader.result) : reject(new Error('image'));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    let scale = Math.min(1, maxSide / longest);
    for (let attempt = 0; attempt < 5; attempt++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/webp', .82);
      if (isPreviewImage(data, budget)) return data;
      scale *= .74;
    }
    throw new Error('image');
  } finally {
    URL.revokeObjectURL(source);
  }
}

function renderComposerPreview(form) {
  const preview = document.querySelector('#compose-preview');
  const { title, body, discipline, paperId, paperLocation } = form.elements;
  if (!title.value.trim() && !body.value.trim() && !composeImages.length && !paperId.value) {
    preview.innerHTML = '<p class="composer-preview-empty">' + t('composePreviewEmpty') + '</p>';
    return;
  }
  const profile = profileFor(form.dataset.identity);
  preview.innerHTML = '<article class="composer-preview-card">' +
    (composeImages.length ? previewCover(composeImages) : '') + '<div>' +
    (discipline.value ? '<span class="post-discipline">' + t(discipline.value) + '</span>' : '') +
    (title.value.trim() ? '<h3>' + escapeHtml(title.value.trim()) + '</h3>' : '') +
    (body.value.trim() ? '<p class="composer-preview-copy">' + mentionText(body.value.trim()) + '</p>' : '') +
    (paperId.value === demoPaperId ? '<div class="paper-reference">' + paperCitationContent(paperLocation.value.trim()) + '</div>' : '') +
    '<div class="author">' + avatar(profile.letter, profile.avatar, profile.avatarImage) + '<strong>' + escapeHtml(profile.name) + '</strong></div>' +
    '</div></article>';
}

async function publishPreviewPost(form) {
  const data = new FormData(form);
  const title = String(data.get('title') ?? '').trim().slice(0, previewTitleLimit);
  const body = String(data.get('body') ?? '').trim().slice(0, previewBodyLimit);
  const discipline = data.get('discipline');
  const paperId = data.get('paperId');
  const paperLocation = String(data.get('paperLocation') ?? '').trim().slice(0, paperLocationLimit);
  const error = form.querySelector('.preview-compose-error');
  if (!title || !body || !disciplines.includes(discipline)) {
    error.textContent = t('previewPublishMissing');
    error.hidden = false;
    return;
  }
  if (serverDiscovery) {
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    try {
      const payload = new FormData();
      const values = {title,body,topic:phrases[discipline][0],kind:paperId ? 'PAPER' : 'NOTE',
        ...(paperId === demoPaperId && {doi,paperLocation})};
      for (const [key,value] of Object.entries(values)) payload.set(key,value);
      for (const [index,image] of composeImages.entries()) {
        payload.set(index ? 'image' + index : 'image',await (await fetch(image)).blob(),'photo-' + index);
      }
      const post = await liveDiscovery.publishPost(payload);
      location.replace(previewURL('post.html',post.id));
    } catch {
      error.textContent = previewSocialLabels.tryAgain[languageIndex];
      error.hidden = false;
      button.disabled = false;
    }
    return;
  }
  previewPosts.unshift({
    id: 'preview-' + crypto.randomUUID(), identity: form.dataset.identity, discipline, title, body,
    createdAt: new Date().toISOString(), images: [...composeImages],
    ...(paperId === demoPaperId && { paperId, paperLocation })
  });
  if (!saveDemoState()) {
    previewPosts.shift();
    error.textContent = t('previewPublishUnavailable');
    error.hidden = false;
    return;
  }
  session.tab = 'latest';
  session.discipline = '';
  session.topic = '';
  session.query = '';
  location.replace(previewURL('index.html'));
}

const privateSearchLabels = {
  messages:['搜索消息','搜尋訊息','Search messages'],
  me:['搜索我的内容','搜尋我的內容','Search my activity'],
  messageQuery:['搜索联系人、消息和通知','搜尋聯絡人、訊息和通知','Search contacts, messages and updates'],
  cancel:['取消','取消','Cancel'],
  clearQuery:['清除搜索词','清除搜尋詞','Clear search query'],
  recent:['最近搜过','最近搜尋','Recently searched'],
  clearRecents:['清空最近搜过的联系人','清除最近搜尋的聯絡人','Clear recent contacts'],
  messageHint:['输入联系人名称或聊天关键词，也可以搜群组和回复通知。','輸入聯絡人名稱或聊天關鍵字，也可以搜尋群組和回覆通知。','Enter a name or a message keyword to search chats and notifications.'],
  myQuery:['搜索我的帖子、收藏和浏览记录','搜尋我的貼文、收藏和瀏覽記錄','Search my posts and activity'],
  academicQuery:['搜索我的论文、帖子和收藏','搜尋我的論文、貼文和收藏','Search my papers, posts and saves'],
  range:['搜索范围','搜尋範圍','Search scope'],
  people:['会话联系人','會話聯絡人','Conversation contacts'],
  matching:['消息记录','訊息記錄','Messages'],
  notifications:['讨论与群组通知','討論與群組通知','Discussion and group notifications'],
  empty:['当前范围内没有匹配结果','目前範圍內沒有相符結果','No matches in this scope'],
  working:['搜索中…','搜尋中…','Searching…'],
  failure:['暂时无法搜索，请重试','暫時無法搜尋，請重試','Search unavailable. Try again.'],
  changed:['当前身份已切换，请刷新后再搜索','目前身分已切換，請重新整理後再搜尋','Your identity changed. Reload before searching.'],
  next:['下一页','下一頁','Next page'],
  previous:['上一页','上一頁','Previous page'],
  noMessages:['没有可显示的消息','沒有可顯示的訊息','No messages to show'],
};
const privateSearchText = key => privateSearchLabels[key][languageIndex];

function renderPrivateSection(title, items) {
  if (!items.length) return '';
  return '<section class="private-search-section">' + (title ? '<h2>' + escapeHtml(title) + '</h2>' : '') + '<ul>' +
    items.map(item => '<li>' + item + '</li>').join('') + '</ul></section>';
}

function privateResultTitle(title, detail = '') {
  return '<span class="private-result-copy"><strong>' + escapeHtml(title || '—') + '</strong>' +
    (detail ? '<small>' + escapeHtml(detail) + '</small>' : '') + '</span>';
}

function privateResultLink(title, detail, href, lead) {
  return '<a class="private-result" href="' + escapeHtml(href) + '"><span class="private-result-icon" aria-hidden="true">' +
    lead + '</span>' + privateResultTitle(title,detail) + '<span class="private-result-arrow">' + icon('chevron') + '</span></a>';
}

function openPrivateSearch(area, trigger) {
  const inbox = area === 'messages';
  const labels = { all:'searchAll', papers:'researchOutput', posts:'myPosts', saved:'saved', liked:'likedPosts', history:'postHistory' };
  const scopeNames = Object.keys(labels).filter(key => session.identity === 'academic' || key !== 'papers');
  const hint = privateSearchText(inbox ? 'messageQuery' : session.identity === 'academic' ? 'academicQuery' : 'myQuery');
  const main = document.querySelector('#main');
  const profileContent = inbox ? null : profileCenter.querySelector('.profile-content');
  const existing = main.querySelector('.private-search');
  if (existing) {
    existing.querySelector('input').focus();
    return;
  }
  if (!inbox && !profileContent) return;

  const top = window.scrollY;
  const panel = document.createElement('section');
  panel.className = 'private-search';
  panel.setAttribute('aria-label', privateSearchText(area));
  panel.innerHTML = '<form class="private-search-form" role="search" aria-label="' + privateSearchText(area) + '">' +
    '<div class="private-search-field"><span class="private-search-icon private-search-leading" aria-hidden="true">' + icon('search') + '</span>' +
    '<label class="sr-only" for="private-query">' + escapeHtml(hint) + '</label>' +
    '<input id="private-query" type="search" name="q" maxlength="128" autocomplete="off" enterkeyhint="search" placeholder="' + escapeHtml(hint) + '">' +
    '<button class="private-search-icon private-search-clear" type="button" aria-label="' + privateSearchText('clearQuery') + '" hidden>' + icon('x') + '</button>' +
    '<button class="private-search-submit" type="submit">' + t('search') + '</button>' +
    '</div><button class="private-search-cancel" type="button">' + privateSearchText('cancel') + '</button></form>' +
    (inbox ? '' : '<div class="private-search-scopes" role="group" aria-label="' + privateSearchText('range') + '">' +
      scopeNames.map(key => '<button type="button" data-scope="' + key + '" aria-pressed="' + (key === 'all') + '">' + profileTabLabel(key,labels[key]) + '</button>').join('') + '</div>') +
    '<div class="private-search-output" aria-live="polite"></div>';

  if (inbox) {
    main.classList.add('private-inbox-search');
    messageCenter.replaceChildren(panel);
    window.scrollTo({top:0,behavior:'instant'});
  } else {
    profileContent.hidden = true;
    profileContent.before(panel);
  }

  const form = panel.querySelector('form');
  const query = form.elements.q;
  const clear = panel.querySelector('.private-search-clear');
  const scopes = panel.querySelector('.private-search-scopes');
  const output = panel.querySelector('.private-search-output');
  const recentKey = 'joincept-preview:message-contact-search:' + liveDiscovery.active.context.current.id;
  const date = new Intl.DateTimeFormat(languages[languageIndex], {month:'short',day:'numeric'});
  let recentContacts = [];
  let scope = 'all';
  let request = 0;
  let page = 1;
  let timer;

  function endSearch() {
    window.clearTimeout(timer);
    panel.remove();
    if (inbox) renderMessages();
    else profileContent.hidden = false;
    window.scrollTo({top,behavior:'instant'});
    trigger?.focus({preventScroll:true});
  }

  function contactRow(person) {
    return '<details class="private-search-contact" data-contact="' + escapeHtml(person.id) + '"><summary class="private-result">' +
      contactAvatar(person) + privateResultTitle(person.name) + icon('chevron') +
      '</summary><div class="private-conversation"></div></details>';
  }

  function saveRecents(contacts) {
    recentContacts = contacts;
    try { sessionStorage.setItem(recentKey, JSON.stringify(contacts)); } catch {}
  }

  function renderBlank() {
    if (!inbox) {
      output.replaceChildren();
      return;
    }
    if (!recentContacts.length) {
      output.innerHTML = '<p class="private-search-note">' + privateSearchText('messageHint') + '</p>';
      return;
    }
    output.innerHTML = '<div class="private-recents-head"><h2>' + privateSearchText('recent') + '</h2><button type="button" class="private-search-icon" data-clear-recents aria-label="' +
      privateSearchText('clearRecents') + '">' + icon('trash') + '</button></div><ul class="private-recent-contacts">' +
      recentContacts.map(person => '<li><button type="button" data-recent-contact="' + escapeHtml(person.id) + '">' +
        contactAvatar(person) + '<span>' + escapeHtml(person.name) + '</span></button></li>').join('') + '</ul>';
  }

  function formattedTime(value) {
    return value ? '<time datetime="' + escapeHtml(value) + '">' + date.format(new Date(value)) + '</time>' : '';
  }

  function messageResults(results) {
    const contacts = results.people.map(contactRow);
    const matches = results.messages.map(row => {
      const excerpt = row.body.length > 145 ? row.body.slice(0,145) + '…' : row.body;
      return '<details class="private-message-match"><summary class="private-result">' + contactAvatar(row.person) +
        privateResultTitle(row.person.name,excerpt) + formattedTime(row.createdAt) +
        '</summary><p class="private-message-body">' + escapeHtml(row.body) + '</p></details>';
    });
    const notices = results.notifications.map(row => {
      const title = row.title || privateSearchText('notifications');
      if (row.postId) return privateResultLink(title,row.detail,previewURL('post.html',row.postId,'discussion'),icon('comment'));
      if (row.paperId) return privateResultLink(title,row.detail,searchURL('', 'papers', row.paperId) + '#paper-discussion',icon('book'));
      return '<div class="private-result">' + privateResultTitle(title,row.detail) + '</div>';
    });
    return renderPrivateSection(privateSearchText('people'),contacts) +
      renderPrivateSection(privateSearchText('matching'),matches) +
      renderPrivateSection(privateSearchText('notifications'),notices);
  }

  function personalResult(item) {
    const paper = item.kind === 'paper';
    const target = paper ? searchURL('', 'papers', item.id) : previewURL('post.html', item.id);
    const post = !paper && posts.find(row => row.id === item.id);
    const image = post && postImage(post);
    const lead = image ? picture(image, ' loading="lazy"') : icon(paper ? 'book' : 'comment');
    return privateResultLink(item.title,item.detail,target,lead);
  }

  function wireConversations(contacts) {
    for (const details of output.querySelectorAll('[data-contact]')) {
      details.addEventListener('toggle', async () => {
        if (!details.open || details.dataset.loaded) return;
        details.dataset.loaded = 'true';
        const container = details.querySelector('.private-conversation');
        const person = contacts.find(row=>row.id === details.dataset.contact);
        container.textContent = privateSearchText('working');
        try {
          const history = await liveDiscovery.privateSearch('messages', {contact:details.dataset.contact});
          if (!details.isConnected || viewSignal.aborted) return;
          if (history.messages.length && person) {
            saveRecents([person,...recentContacts.filter(row => row.id !== person.id)].slice(0,6));
          }
          const lines = history.messages.map(message => '<div class="private-conversation-line">' +
            formattedTime(message.createdAt) + '<p class="private-message-body">' +
            escapeHtml(message.body) + '</p></div>').join('') || '<p>' + privateSearchText('noMessages') + '</p>';
          container.innerHTML = lines + '<a class="social-button" href="' +
            socialURL({contact:details.dataset.contact}) + '">' + previewSocialLabels.message[languageIndex] + '</a>';
        } catch (error) {
          delete details.dataset.loaded;
          container.textContent = privateSearchText(error.status === 409 ? 'changed' : 'failure');
        }
      });
    }
  }

  async function search() {
    window.clearTimeout(timer);
    const version = ++request;
    const q = query.value.trim();
    if (!q) {
      output.removeAttribute('aria-busy');
      renderBlank();
      return;
    }
    output.setAttribute('aria-busy','true');
    try {
      const results = await liveDiscovery.privateSearch(area,{q,scope,page});
      if (version !== request || !panel.isConnected || viewSignal.aborted) return;
      const content = inbox ? messageResults(results) : results.map(group => {
        const heading = scope === 'all' ? t(labels[group.scope]) : '';
        if (!activitySections.has(group.scope)) return renderPrivateSection(heading,group.items.map(personalResult));
        return ['post','paper'].map(kind => renderPrivateSection(
          [heading,t(kind === 'paper' ? 'papers' : 'myPosts')].filter(Boolean).join(' · '),
          group.items.filter(item=>item.kind === kind).map(personalResult)
        )).join('');
      }).join('');
      const more = inbox ? results.more : results.some(group => group.more);
      output.innerHTML = (content || '<p class="private-search-note">' + privateSearchText('empty') + '</p>') +
        ((page > 1 || more) ? '<div class="private-search-pagination">' +
          (page > 1 ? '<button type="button" data-page-step="-1">' + privateSearchText('previous') + '</button>' : '') +
          (more ? '<button type="button" data-page-step="1">' + privateSearchText('next') + '</button>' : '') + '</div>' : '');
      if (inbox) wireConversations(results.people);
    } catch (error) {
      if (version === request && panel.isConnected) output.innerHTML = '<p class="private-search-note">' +
        privateSearchText(error.status === 409 ? 'changed' : 'failure') + '</p>';
    } finally {
      if (version === request) output.removeAttribute('aria-busy');
    }
  }

  function onQueryChange(event) {
    clear.hidden = !query.value;
    window.clearTimeout(timer);
    ++request;
    output.replaceChildren();
    if (event?.isComposing) return;
    page = 1;
    if (!query.value.trim()) void search();
    else {
      output.setAttribute('aria-busy','true');
      timer = window.setTimeout(() => { if (panel.isConnected) void search(); },200);
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    page = 1;
    void search();
  });
  query.addEventListener('input',onQueryChange);
  query.addEventListener('compositionend',onQueryChange);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      endSearch();
    }
  });
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.matches('.private-search-cancel')) endSearch();
    else if (button === clear) {
      query.value = '';
      onQueryChange();
      query.focus();
    } else if (button.dataset.scope) {
      scope = button.dataset.scope;
      for (const tab of scopes.querySelectorAll('button')) tab.setAttribute('aria-pressed',tab === button);
      page = 1;
      void search();
    } else if (button.hasAttribute('data-clear-recents')) {
      saveRecents([]);
      renderBlank();
      query.focus();
    } else if (button.dataset.recentContact) {
      const person = recentContacts.find(row=>row.id === button.dataset.recentContact);
      if (!person) return;
      query.value = person.name;
      clear.hidden = false;
      output.innerHTML = renderPrivateSection(privateSearchText('people'),[contactRow(person)]);
      wireConversations([person]);
      output.querySelector('details').open = true;
      output.querySelector('summary').focus();
    } else if (button.dataset.pageStep) {
      page += Number(button.dataset.pageStep);
      void search();
    }
  });
  if (inbox) {
    try {
      recentContacts = JSON.parse(sessionStorage.getItem(recentKey) || '[]').filter(person =>
        typeof person.id === 'string' && typeof person.name === 'string').slice(0,6);
    } catch {}
  }
  renderBlank();
  query.focus({preventScroll:true});
  if (!inbox && form.getBoundingClientRect().bottom > window.innerHeight - 85) {
    form.scrollIntoView({block:'nearest',behavior:'instant'});
  }
}

function openView(view, trigger) {
  const identity = t(session.identity) + ' · ' + (cardGrid ? profileFor(session.identity).name : session.identity === 'community' ? '城市观测记' : '林知遥');
  if (view === 'compose' && cardGrid) {
    location.href = previewURL('compose.html');
  } else if (view === 'compose') {
    dialogView(t('compose'), '<p class="compose-identity">' + t('postingAs') + ' <strong>' + escapeHtml(identity) + '</strong></p><label for="draft">' + t('body') + '</label><textarea id="draft" rows="5" placeholder="' + t('draftPlaceholder') + '"></textarea><p class="dialog-note">' + t('draftNote') + '</p>');
  } else if (view === 'paper') {
    dialogView(t('linkedPaper'), '<p class="dialog-note">' + t('demoMetadata') + '</p><h3 lang="en">' + paperTitle + '</h3><p class="doi">' + doi + '</p>');
  } else if (view === 'discipline-picker') {
    renderDisciplinePicker();
  } else if (view === 'search-dialog') {
    if (serverDiscovery && (messageCenter || profileCenter)) {
      openPrivateSearch(messageCenter ? 'messages' : 'me',trigger);
      return;
    }
    if (cardGrid) {
      location.href = searchURL();
      return;
    }
    dialogView(t('search'), '<form class="dialog-search" role="search"><label for="dialog-query">' + t('searchObject') + '</label><input type="search" id="dialog-query" name="q" placeholder="' + t('searchPlaceholder') + '" autocomplete="off"><button class="primary" type="submit">' + t('search') + '</button></form>');
    dialogContent.querySelector('input').value = session.query;
    dialogContent.querySelector('input').focus();
  } else {
    dialogView(view === 'groups' ? t('groups') : t('messages'), '<p>' + t('stub') + '</p>');
  }
}

function updateIdentityAvatar(holder, profile) {
  const current = holder.querySelector('.avatar');
  const next = document.createRange().createContextualFragment(avatar(profile.letter, profile.avatar, profile.avatarImage)).firstElementChild;
  if (!current.isEqualNode(next)) current.replaceWith(next);
}

function renderIdentity() {
  const account = document.querySelector('.account');
  if (!account) return;
  const summary = account.querySelector('summary');
  const label = profileCenter && !serverDiscovery ? 'switchIdentity'
    : session.identity === 'community' ? 'shortCommunity' : 'shortAcademic';
  account.querySelector('.active-identity').textContent = t(label);
  if (serverDiscovery) {
    account.dataset.activeIdentity = session.identity;
    summary.setAttribute('aria-label', t('switchIdentity') + ' · ' + t(session.identity));
    summary.title = t('switchIdentity');
  } else {
    summary.setAttribute('aria-label', t(profileCenter ? 'switchIdentity' : session.identity));
  }
  const active = profileFor(session.identity);
  updateIdentityAvatar(summary,active);
  account.querySelectorAll('.identity-menu button[data-identity]').forEach(option => {
    option.setAttribute('aria-pressed', option.dataset.identity === session.identity);
    if (serverDiscovery && !option.querySelector('.identity-menu-check')) {
      option.insertAdjacentHTML('beforeend', '<span class="identity-menu-check" aria-hidden="true">' + icon('check') + '</span>');
    }
    if (cardGrid) {
      const profile = profileFor(option.dataset.identity);
      updateIdentityAvatar(option,profile);
      option.querySelector('[lang="zh-Hans"]').textContent = profile.name;
    }
  });
}

const languageMenu = serverDiscovery && languageSelect?.closest('.top .tools')
  ? installLanguageMenu()
  : null;

function installLanguageMenu() {
  let picker = languageSelect.parentElement.querySelector('.preview-language');
  if (!picker) {
    picker = document.createElement('details');
    picker.className = 'preview-language';
    const choices = Array.from(languageSelect.options, option =>
      '<li><button type="button" data-language-option="' + option.value + '" lang="' + option.lang + '">' +
      escapeHtml(option.textContent) + icon('check') + '</button></li>').join('');
    const activeOption = languageSelect.options[languageIndex];
    picker.innerHTML = '<summary><span>' + escapeHtml(activeOption.textContent) + '</span>' +
      icon('chevron') + '</summary><ul>' + choices + '</ul>';
    languageSelect.after(picker);
  }
  picker.addEventListener('focusout', event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false;
  }, {signal:viewSignal});
  picker.addEventListener('click', event => {
    if (!picker.open && event.target.closest('summary')) {
      document.querySelector('.top .account[open]')?.removeAttribute('open');
    }
    const choice = event.target.closest('[data-language-option]');
    if (!choice) return;
    picker.open = false;
    languageSelect.value = choice.dataset.languageOption;
    languageSelect.dispatchEvent(new Event('change', {bubbles:true}));
    picker.querySelector('summary').focus({preventScroll:true});
  }, {signal:viewSignal});
  document.addEventListener('pointerdown', event => {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
    const account = document.querySelector('.top .account[open]');
    if (account && !account.contains(event.target)) account.open = false;
  }, {signal:viewSignal});
  return picker;
}

function renderLocale() {
  if (registrationBlocked || (serverDiscovery && !liveDiscovery.active.context)) return;
  if (serverDiscovery) session.identity = liveDiscovery.active.context.current.kind.toLowerCase();
  const lang = languages[languageIndex];
  document.documentElement.lang = lang;
  if (!document.body.classList.contains('settings-page')) document.title = t('pageTitle');
  if (languageSelect) languageSelect.value = lang;
  if (languageMenu) {
    const summary = languageMenu.querySelector('summary');
    const option = languageSelect.selectedOptions[0];
    summary.querySelector('span').textContent = option.textContent;
    summary.setAttribute('aria-label', t('language') + ' · ' + option.textContent);
    for (const choice of languageMenu.querySelectorAll('[data-language-option]')) {
      choice.setAttribute('aria-pressed', choice.dataset.languageOption === lang);
    }
  }
  if (feed) document.querySelector('#page-heading').textContent = t(board ? 'boardTitle' : 'streamTitle');
  for (const node of document.querySelectorAll('[data-i18n], [data-aria], [data-placeholder], [data-title]')) {
    if (node.dataset.i18n) node.textContent = t(node.dataset.i18n);
    if (node.dataset.aria) node.setAttribute('aria-label', t(node.dataset.aria));
    if (node.dataset.placeholder) node.placeholder = t(node.dataset.placeholder);
    if (node.dataset.title) node.title = t(node.dataset.title);
  }
  date = new Intl.DateTimeFormat(lang, { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date('2026-11-21T12:00:00Z'));
  const [field, question, paper, chart, note] = demoPosts;
  const [fieldLogPost, calibration, protocol, pump, diagram] = extraGridPosts;
  const orderedPosts = cardGrid ? [field, question, note, calibration, fieldLogPost, protocol, paper, chart, pump, diagram] : demoPosts;
  posts = orderedPosts.map(post => ({
    ...post,
    title: cardGrid && post.id === 'note' ? t('aiNoteTitle') : cardGrid && post.id === 'protocol' ? t('aiProtocolTitle') : post.titles[languageIndex],
    body: cardGrid && post.id === 'paper' ? t('longPaperBody') : cardGrid && post.id === 'note' ? t('aiNoteBody') : post.bodies[languageIndex]
  }));
  if (serverDiscovery) posts = liveDiscovery.active.recent.map(normalizedPost);
  else if (cardGrid) posts.unshift(...previewPosts.map(post => ({ ...post, likes: 0, titles: [post.title], bodies: [post.body] })));
  if (feed && cardGrid) {
    document.querySelector('#inline-topics').hidden = true;
    disciplineTabs.closest('.discipline-tray').hidden = false;
    const otherDisciplines = disciplines.filter(id => !quickDisciplines.includes(id));
    disciplineTabs.innerHTML = ['all', ...quickDisciplines, ...otherDisciplines].map(id => {
      const label = t(id === 'all' ? 'allDisciplines' : id);
      return '<button type="button" data-discipline-filter="' + id + '"' +
        (otherDisciplines.includes(id) ? ' data-catalog-discipline' : '') + '>' + label + '</button>';
    }).join('');
  } else if (feed) {
    document.querySelector('#inline-topics').innerHTML = topics.map(topic =>
      '<button data-topic="' + topic + '">' + t(topic) + '</button>').join('');
  }
  renderIdentity();
  renderPage();
}

function livePage() {
  return {
    post:postDetail ? selected.get('id') : null, paper:backendPaper, profile:publicProfileId,
    personal:Boolean(profileCenter),
    receivedLikes:Boolean(messageCenter) && messageCategory === 'likes',
    feed:Boolean(feed), tab:session.tab, filtered:Boolean(session.discipline || session.topic || session.query),
  };
}

function normalizedPost(row) {
  if (!row) return null;
  const fixture = liveDiscovery.active.fixtures.posts[row.id];
  const sample = [...demoPosts,...extraGridPosts].find(post=>post.id === fixture);
  const discipline = sample?.discipline ?? disciplines.find(key=>phrases[key].includes(row.topic)) ?? 'interdisciplinary';
  return {
    id:row.id, fixture, discipline, title:row.title, body:row.body,
    titles:[row.title], bodies:[row.body], createdAt:row.createdAt, imageId:row.imageId, paperLocation:row.paperLocation,
    images:row.imageIds?.map(id=>'/preview-api/media/' + encodeURIComponent(id)),
    topic:sample?.topic ?? '', serverAuthor:row.author, likes:row.likeCount, saveCount:row.saveCount, replyCount:row.replyCount,
    wide:sample?.wide ?? row.kind === 'PAPER', paperId:row.paper?.id, paperTitle:row.paper?.title, paperDoi:row.paper?.doi, kind:sample?.kind,
  };
}

function applyLiveContext() {
  session.identity = liveDiscovery.active.context.current.kind.toLowerCase();
  const paper = liveDiscovery.active.paper;
  if (backendPaper && paper) catalogPaper = {
    id:paper.id, title:paper.title, authors:paper.authors.map(author=>author.name),
    journal:paper.journal ?? '', doi:paper.doi, year:paper.publishedOn?.slice(0,4), published:paper.source === 'LOCAL_CATALOG' || paper.source === 'Crossref',
  };
}

const commentCopy = {
  attach:['添加图片','加入圖片','Add image'], remove:['移除图片','移除圖片','Remove image'],
  view:['查看评论图片','查看留言圖片','View comment image'], emoji:['表情','表情','Emoji'],
  imageError:['请选择 JPG、PNG 或 WebP 图片。','請選擇 JPG、PNG 或 WebP 圖片。','Choose a JPG, PNG or WebP image.'],
  paperText:['论文评论支持文字和图片，请移除表情后发送。','論文留言支援文字和圖片，請移除表情後傳送。','Remove emoji before posting a paper comment.'],
  empty:['写点内容或添加一张图片。','寫點內容或加入一張圖片。','Write a comment or attach an image.'],
};
const commentText = key => commentCopy[key][languageIndex];
if (serverDiscovery) installCommentMentions(liveDiscovery,viewSignal,contactAvatar,() => languageIndex);

function mentionText(value, links = true, plainText = escapeHtml) {
  const pattern = /(?<![a-zA-Z0-9_])@(?:([^@\r\n（）]{1,70})（(J[0-9A-F]{13})）|(J[0-9A-F]{13})(?![a-zA-Z0-9_]))/gi;
  let html = '', end = 0;
  for (const match of value.matchAll(pattern)) {
    html += plainText(value.slice(end,match.index));
    const number = (match[2] || match[3]).toUpperCase();
    const label = escapeHtml('@' + (match[1] || number));
    const url = '/mention-profile?' + new URLSearchParams({number,lang:languages[languageIndex]});
    html += links ? '<a class="inline-mention" href="' + escapeHtml(url) + '">' + label + '</a>' :
      '<span class="inline-mention">' + label + '</span>';
    end = match.index + match[0].length;
  }
  return html + plainText(value.slice(end));
}

function discussionForm(kind,id) {
  const emoji = kind === 'post' ? '<button type="button" data-comment-emoji aria-expanded="false" aria-label="' +
    commentText('emoji') + '">' + icon('smile') + '</button>' : '';
  return '<form class="content-discussion-form" data-discussion-kind="' + kind + '" data-id="' + id + '">' +
    '<label class="sr-only" for="content-comment">' + profileText('comments') + '</label>' +
    '<div class="comment-mentions" role="group" aria-label="' + ['提及用户','提及使用者','Mention someone'][languageIndex] + '" hidden></div>' +
    '<textarea id="content-comment" name="body" placeholder="' + profileText('commentPlaceholder') + '" maxlength="2500" rows="2"></textarea>' +
    '<div class="comment-image-preview" hidden><img alt=""><button type="button" data-remove-comment-image aria-label="' +
    commentText('remove') + '">' + icon('x') + '</button></div><div class="comment-tools">' + emoji +
    '<button type="button" data-pick-comment-image aria-label="' + commentText('attach') + '">' + icon('image') + '</button>' +
    '<input hidden type="file" name="image" accept="image/jpeg,image/png,image/webp"></div>' +
    '<button class="social-primary" type="submit">' + previewSocialLabels.send[languageIndex] + '</button>' +
    (kind === 'post' ? '<div class="comment-emoji-tray" hidden>' + ['🙂','👍','❤️','👏','🙌','🤔'].map(value =>
      '<button type="button" data-insert-emoji="' + value + '">' + value + '</button>').join('') + '</div>' : '') +
    '<p class="social-feedback" role="status"></p></form>';
}

function clearCommentImage(form) {
  form.elements.image.value = '';
  const preview = form.querySelector('.comment-image-preview');
  preview.hidden = true;
  preview.querySelector('img').removeAttribute('src');
  delete form.dataset.requestKey;
}

document.addEventListener('change', async event => {
  const picker = event.target;
  if (!picker.matches('.content-discussion-form input[type=file]')) return;
  const form = picker.form;
  const file = picker.files[0];
  if (!file) return clearCommentImage(form);
  const preview = form.querySelector('.comment-image-preview');
  const submit = form.querySelector('[type=submit]');
  const feedback = form.querySelector('.social-feedback');
  submit.disabled = true;
  preview.hidden = true;
  feedback.textContent = '';
  delete form.dataset.requestKey;
  try {
    const image = await preparePreviewImage(file,{budget:1_500_000});
    if (picker.files[0] !== file) return;
    preview.querySelector('img').src = image;
    preview.hidden = false;
  } catch {
    if (picker.files[0] !== file) return;
    clearCommentImage(form);
    feedback.textContent = commentText('imageError');
  } finally {
    if (!picker.files[0] || picker.files[0] === file) submit.disabled = false;
  }
}, {signal:viewSignal});

function commentImage(comment) {
  return comment.image ? '<button type="button" class="comment-photo" data-comment-photo aria-label="' +
    commentText('view') + '"><img loading="lazy" alt="' + commentText('view') + '" src="/preview-api/media/' +
    encodeURIComponent(comment.image.id) + '"></button>' : '';
}

async function submitContentComment(form) {
  const input = form.elements.body;
  const body = input.value.trim();
  const submit = form.querySelector('[type=submit]');
  if (submit.disabled) return;
  const feedback = form.querySelector('[role="status"]');
  const {discussionKind:kind,id} = form.dataset;
  const paper = kind === 'paper';
  const image = form.querySelector('.comment-image-preview img').getAttribute('src');
  if (!body && !image) { feedback.textContent = commentText('empty'); return; }
  if (paper && /\p{Emoji_Presentation}|\p{Emoji}\uFE0F|[☺☹♥❤\u20e3]/u.test(body)) {
    feedback.textContent = commentText('paperText'); input.focus(); return;
  }
  const section = paper ? form.parentElement : document.getElementById('discussion');
  const revision = liveDiscovery.active.context.revision;
  const current = () => !viewSignal.aborted && form.isConnected && liveDiscovery.active.context.revision === revision;
  const requestKey = form.dataset.pendingBody === body && form.dataset.requestKey || crypto.randomUUID();
  form.dataset.pendingBody = body;
  form.dataset.requestKey = requestKey;
  submit.disabled = true;
  input.readOnly = true;
  feedback.textContent = '';
  let sent = false;
  try {
    const fields = {id,body,requestKey,...(form.dataset.parentId && {parentId:form.dataset.parentId}),...(paper && {category:'QUESTION'})};
    let payload = fields;
    if (image) {
      payload = new FormData();
      for (const [name,value] of Object.entries(fields)) payload.set(name,value);
      payload.set('image',await (await fetch(image)).blob(),'comment-photo');
    }
    if (!current()) return;
    const posted = await liveDiscovery.socialWrite(paper ? 'papers/comment' : 'posts/comment',payload);
    sent = true;
    if (!current()) return;
    input.value = '';
    delete form.dataset.pendingBody;
    clearCommentImage(form);
    const result = await (paper ? liveDiscovery.loadPaperDiscussion(id) : liveDiscovery.loadPostDiscussion(id,posted.id));
    if (!current()) return;
    section.querySelector('.discussion-records').innerHTML = renderLiveComments(result.comments);
    const count = section.parentElement.querySelector('[data-comment-counter]') ??
      section.previousElementSibling?.querySelector('[data-comment-counter]');
    if (count) {
      count.setAttribute('aria-label',sampleCount('commentCount',result.count));
      count.querySelector('span').textContent = result.count;
    }
    if (!paper) {
      section.querySelector('h2 small').textContent = result.count;
      dialog.close();
      focusPostComment(posted.id);
    }
    status.textContent = feedback.textContent = profileText('commentSent');
  } catch {
    if (current()) feedback.textContent = sent ? profileText('commentLoadError') : previewSocialLabels.tryAgain[languageIndex];
  } finally {
    submit.disabled = false;
    input.readOnly = false;
  }
}

function commentTimestamp(value,now = new Date()) {
  const date = new Date(value);
  const locale = languages[languageIndex];
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate()-1);
  const day = date.toDateString();
  if (day === now.toDateString() || day === yesterday.toDateString()) {
    const time = new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);
    return (day === yesterday.toDateString() ? ['昨天 ','昨天 ','Yesterday '][languageIndex] : '') + time;
  }
  return new Intl.DateTimeFormat(locale,{
    ...(date.getFullYear() !== now.getFullYear() && {year:'numeric'}), month:'short',day:'numeric',
  }).format(date);
}

const provinces = {
  BJ:'北京|北京|Beijing',TJ:'天津|天津|Tianjin',HE:'河北|河北|Hebei',SX:'山西|山西|Shanxi',NM:'内蒙古|內蒙古|Inner Mongolia',
  LN:'辽宁|遼寧|Liaoning',JL:'吉林|吉林|Jilin',HL:'黑龙江|黑龍江|Heilongjiang',SH:'上海|上海|Shanghai',
  JS:'江苏|江蘇|Jiangsu',ZJ:'浙江|浙江|Zhejiang',AH:'安徽|安徽|Anhui',FJ:'福建|福建|Fujian',JX:'江西|江西|Jiangxi',
  SD:'山东|山東|Shandong',HA:'河南|河南|Henan',HB:'湖北|湖北|Hubei',HN:'湖南|湖南|Hunan',GD:'广东|廣東|Guangdong',
  GX:'广西|廣西|Guangxi',HI:'海南|海南|Hainan',CQ:'重庆|重慶|Chongqing',SC:'四川|四川|Sichuan',GZ:'贵州|貴州|Guizhou',
  YN:'云南|雲南|Yunnan',XZ:'西藏|西藏|Tibet',SN:'陕西|陝西|Shaanxi',GS:'甘肃|甘肅|Gansu',QH:'青海|青海|Qinghai',
  NX:'宁夏|寧夏|Ningxia',XJ:'新疆|新疆|Xinjiang',HK:'香港|香港|Hong Kong',MO:'澳门|澳門|Macao',TW:'台湾|臺灣|Taiwan',
};
function commentMeta(item) {
  const region = item.ipRegion;
  let place = ['未记录','未記錄','Not recorded'][languageIndex];
  if (region === 'LOCAL') place = ['本机','本機','Local device'][languageIndex];
  else if (region) {
    const [country,subdivision] = region.split('-');
    place = country === 'CN' && provinces[subdivision] ? provinces[subdivision].split('|')[languageIndex] :
      new Intl.DisplayNames([languages[languageIndex]],{type:'region'}).of(country);
  }
  return '<time datetime="' + escapeHtml(item.createdAt) + '">' + commentTimestamp(item.createdAt) + '</time>' +
    '<span class="comment-region">' + ['IP 属地','IP 屬地','IP region'][languageIndex] + ' · ' + escapeHtml(place) + '</span>';
}

function renderLiveComments(comments) {
  if (!comments.length) return '<p class="empty-replies">' + ['还没有评论','還沒有留言','No comments yet'][languageIndex] + '</p>';
  if (postDetail) return renderPostThreads(comments);
  return comments.map(comment=>'<div class="reply paper-comment" tabindex="-1" id="comment-' + comment.id + '"><div><div class="reply-by"><strong>' +
    escapeHtml(comment.author?.name ?? '—') + '</strong></div><p>' + mentionText(comment.body) + '</p>' + commentImage(comment) + '<footer class="paper-comment-meta">' + commentMeta(comment) + commentActions(comment,'paper',liveDiscovery.active.paper.id) + '</footer></div></div>').join('');
}

function renderPostThreads(comments) {
  const ordered = [...comments].sort((a,b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const byId = new Map(ordered.map(item => [item.id,item]));
  const children = new Map();
  const roots = [];
  for (const item of ordered) {
    const parent = byId.get(item.parentId || item.parentLinkId);
    if (!parent) { roots.push(item); continue; }
    if (!children.has(parent.id)) children.set(parent.id,[]);
    children.get(parent.id).push(item);
  }
  function row(item, rootId) {
    const parent = byId.get(item.parentId || item.parentLinkId);
    const isAuthor = item.author.id === liveDiscovery.active.detail.post.author.id;
    const recipient = parent && parent.id !== rootId ? '<span class="reply-recipient">' +
      inboxExampleLabels.respond[languageIndex] + ' @' + escapeHtml(parent.author.name ?? '—') + '</span> ' : '';
    const previous = item.parentLinkId && !parent ? '<a class="comment-parent" href="' + escapeHtml(parentCommentURL(item.parentLinkId)) +
      '">' + ['查看上级评论','查看上層留言','View parent comment'][languageIndex] + '</a>' : '';
    return '<article class="post-comment" id="comment-' + item.id + '" tabindex="-1">' + contactAvatar(item.author) +
      '<div><header><strong>' + escapeHtml(item.author.name ?? '—') + '</strong>' +
      (isAuthor ? '<small>' + commentLabel('author') + '</small>' : '') + '</header>' + previous +
      (item.body.includes('@') ? '<div class="comment-text" data-reply-text="' + item.id + '">' + recipient + mentionText(item.body) + '</div>' :
        '<button class="comment-text" data-reply-id="' + item.id + '">' + recipient + escapeHtml(item.body) + '</button>') + commentImage(item) +
      '<footer><span class="comment-details">' + commentMeta(item) + '</span><button data-reply-id="' + item.id + '">' + icon('comment') + inboxExampleLabels.respond[languageIndex] + '</button>' + commentActions(item,'post',liveDiscovery.active.detail.post.id) + '</footer></div></article>';
  }
  if (newestThreadsFirst) roots.reverse();
  const groups = roots.map(root => {
    const replies = [];
    const pending = [...(children.get(root.id) || [])].reverse();
    while (pending.length) {
      const next = pending.pop();
      replies.push(row(next,root.id));
      for (const child of [...(children.get(next.id) || [])].reverse()) pending.push(child);
    }
    const extra = replies.length > 1 ? '<div class="more-replies"><div hidden id="replies-' + root.id + '">' +
      replies.slice(1).join('') + '</div><button type="button" data-thread-toggle aria-expanded="false" aria-controls="replies-' +
      root.id + '"><span>' + commentLabel('more').replace('{n}',String(replies.length-1)) + '</span><span>' +
      commentLabel('less') + '</span></button></div>' : '';
    return '<section class="post-thread">' + row(root,root.id) + (replies.length ?
      '<div class="thread-replies">' + replies[0] + extra + '</div>' : '') + '</section>';
  });
  if (liveDiscovery.active.detail.next) groups.push('<button class="older-comments" data-older-comments>' + commentLabel('older') + '</button>');
  return groups.join('');
}

function parentCommentURL(id) {
  const url = new URL(location.href);
  url.searchParams.set('comment',id);
  url.hash = 'comment-' + id;
  return url.href;
}

function setRepliesOpen(group,open) {
  group.firstElementChild.hidden = !open;
  group.lastElementChild.setAttribute('aria-expanded',String(open));
}

function focusPostComment(id) {
  const row = document.getElementById('comment-' + id);
  const target = row ?? document.getElementById('discussion');
  if (!target) return;
  document.querySelector('.post-comment.is-target')?.classList.remove('is-target');
  if (row) {
    const group = row.closest('.more-replies');
    if (group) setRepliesOpen(group,true);
    row.classList.add('is-target');
  }
  else if (!target.querySelector('.missing-comment')) {
    const note = document.createElement('p');
    note.className = 'missing-comment';
    note.textContent = inboxExampleLabels.missing[languageIndex];
    target.querySelector('h2').after(note);
  }
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'center',behavior:'instant'});
}

function openPostComposer(parentId) {
  const detail = liveDiscovery.active.detail;
  const parent = parentId && detail.comments.find(comment => comment.id === parentId);
  const title = parent ? inboxExampleLabels.respond[languageIndex] + ' @' + (parent.author.name ?? '—') : profileText('comments');
  dialogView(title,(parent ? '<blockquote class="reply-context">' + escapeHtml(parent.body) + '</blockquote>' : '') +
    discussionForm('post',detail.post.id));
  const form = dialogContent.querySelector('form');
  if (parent) form.dataset.parentId = parent.id;
  form.elements.body.focus();
}

function showLiveError() {
  if (viewSignal.aborted) return;
  if (document.body.dataset.page === 'settings') {
    renderPreviewSettings();
    return;
  }
  const container = postDetail ?? searchContent ?? feed ?? document.querySelector('#main');
  if (!container) return;
  const message = document.createElement('p');
  message.className = 'discovery-live-error';
  message.setAttribute('role','status');
  message.textContent = ['连接本地推荐服务失败，请刷新重试。','連接本地推薦服務失敗，請重新整理。','Cannot connect to the local recommendation service. Reload to try again.'][languageIndex];
  container.querySelector('.discovery-live-error')?.remove();
  container.prepend(message);
}

function recordLiveVisit(kind,id) {
  if (!kind || !liveDiscovery.active.context) return;
  const revision = liveDiscovery.active.context.revision;
  liveDiscovery.visit(kind,id).catch(error => {
    if (error.status !== 409 && liveDiscovery.active.context?.revision === revision) showLiveError();
  });
}

async function syncLiveFeed(refresh = false) {
  if (!feed || !liveDiscovery.active.context) return false;
  const tab = session.tab;
  const displayed = refresh && tab === 'recommended'
    ? [...feed.querySelectorAll('.post[id^="post-"]')].map(card=>card.id.slice('post-'.length))
    : [];
  const loaded = await liveDiscovery.loadFeed(tab, !livePage().filtered);
  if (!loaded || viewSignal.aborted) return false;
  if (displayed.length) {
    const rows = liveDiscovery.active.rows;
    const candidates = rows.filter(row=>matchesFeedFilters(normalizedPost(row)));
    const previous = candidates.findIndex(row=>row.id === displayed[0]);
    // Prefer newly available recommendations. Otherwise advance within the returned list.
    if (previous >= 0 && candidates.length > 1 && candidates.every(row=>displayed.includes(row.id))) {
      const advance = Math.min(3,candidates.length-1);
      const next = rows.indexOf(candidates[(previous+advance) % candidates.length]);
      liveDiscovery.active.rows = [...rows.slice(next),...rows.slice(0,next)];
    }
  }
  renderPage();
  return true;
}

async function refreshMobileFeed() {
  if (!serverDiscovery || !phoneLayout?.matches || !feed) return;
  try {
    await ready;
    if (viewSignal.aborted || !await syncLiveFeed(true)) return;
    scrollToFeedTop();
    status.textContent = ['帖子已刷新。','已重新整理貼文。','Posts refreshed.'][languageIndex];
  } catch {
    showLiveError();
  }
}

function setContentLikeCount(button,count) {
  button.querySelector('span').textContent = new Intl.NumberFormat(languages[languageIndex]).format(count);
  button.setAttribute('aria-label',sampleCount('likeCount',count));
}

async function handleLiveAction(button) {
  if (button.disabled || !liveDiscovery.active.context) return;
  const data = button.dataset;
  if (data.identity && (!button.matches('.account[open] .identity-menu button[data-identity]') ||
      !liveDiscovery.active.context.options.some(option => option.kind === data.identity.toUpperCase()) ||
      data.identity === liveDiscovery.active.context.current.kind.toLowerCase())) return;
  const linked = data.discoveryAction === 'follows'
    ? [...document.querySelectorAll('[data-discovery-action="follows"]')].filter(item=>item.dataset.id === data.id) : [button];
  linked.forEach(item=>{item.disabled = true;});
  try {
    if (data.identity) {
      rememberFeedPosition();
      stopDiscoveryDwell();
      const switchIdentity = () => liveDiscovery.switchTo(data.identity.toUpperCase(),livePage());
      document.body.inert = true;
      try {
        await (runIdentityChange ? runIdentityChange(switchIdentity) : switchIdentity());
      } catch {
        // The write may have succeeded even if the response or the subsequent reads failed.
        location.reload();
        return;
      }
      document.body.inert = false;
      if (viewSignal.aborted) return;
      applyLiveContext();
      const position = prepareFeedReturn();
      renderLocale();
      restoreFeedViewport(position);
      const account = document.querySelector('.account');
      account.open = false;
      account.querySelector('summary').focus({preventScroll:true});
      recordPostView();
      return;
    }
    const sets = liveDiscovery.active;
    const options = {
      like:['posts/like',sets.likes], save:['posts/bookmark',sets.saves],
      paperLike:['papers/like'], paperSave:['papers/bookmark',sets.paperSaves],
      follows:['profiles/follow',sets.following], paperSaves:['papers/bookmark',sets.paperSaves],
    };
    const [command, items] = options[data.toggle ?? data.discoveryAction];
    const desired = button.getAttribute('aria-pressed') !== 'true';
    const result = await liveDiscovery.change(command,data.id,items,desired);
    const enabled = result.active ?? desired;
    if (viewSignal.aborted) return;
    button.setAttribute('aria-pressed',enabled);
    if (data.toggle === 'save' || data.toggle === 'paperSave') {
      const source = data.toggle === 'paperSave' ? sets.paper :
        sets.detail?.post.id === data.id ? sets.detail.post : sets.rows.find(row=>row.id === data.id);
      if (source?.id === data.id) source.saveCount = result.saveCount;
      for (const item of document.querySelectorAll('[data-toggle="' + data.toggle + '"]')) {
        if (item.dataset.id !== data.id) continue;
        item.setAttribute('aria-pressed',enabled);
        item.querySelector('span').textContent = result.saveCount;
        item.setAttribute('aria-label',t('save') + ' · ' + result.saveCount);
      }
    }
    if (data.toggle === 'paperLike' || data.toggle === 'paperSave') {
      if (sets.paper?.id === data.id) {
        if (data.toggle === 'paperLike') {
          sets.paper.liked = enabled;
          sets.paper.likeCount = result.likeCount;
        } else sets.paper.saved = enabled;
      }
      if (data.toggle === 'paperLike') setContentLikeCount(button,result.likeCount);
    } else if (data.toggle === 'like') {
      if (sets.detail?.post.id === data.id) sets.detail.liked = enabled;
      const row = sets.detail?.post.id === data.id ? sets.detail.post : sets.rows.find(row=>row.id === data.id);
      if (row) row.likeCount = result.likeCount;
      setContentLikeCount(button,result.likeCount);
    } else if (data.toggle === 'save' && sets.detail?.post.id === data.id) {
      sets.detail.saved = enabled;
    } else if (data.discoveryAction === 'follows') {
      if (sets.detail?.post.author.id === data.id) sets.detail.authorFollowing = enabled;
      if (sets.profile?.id === data.id && sets.profile.metrics) {
        sets.profile.isFollowing = enabled;
        const metrics = sets.profile.metrics;
        metrics.followers = Math.max(0,metrics.followers + (enabled ? 1 : -1));
        const count = searchContent?.querySelector('[data-profile-metric="followers"] [data-metric-count]');
        if (count) count.textContent = new Intl.NumberFormat(languages[languageIndex]).format(metrics.followers);
      }
      for (const item of linked) {
        const wording = t(enabled ? item.dataset.activeLabel : item.dataset.label);
        item.setAttribute('aria-pressed',enabled);
        if ('followName' in item.dataset) {
          item.title = wording;
          item.setAttribute('aria-label',wording + ' ' + item.dataset.followName);
          item.innerHTML = icon(enabled ? 'check' : 'userPlus');
        } else item.textContent = wording;
      }
    } else if (data.discoveryAction) {
      button.textContent = t(enabled ? data.activeLabel : data.label);
    }
    status.textContent = ['like','paperLike'].includes(data.toggle) ? t(enabled ? 'liked' : 'unliked')
      : data.discoveryAction === 'follows' ? t(enabled ? 'followPreview' : 'unfollowPreview')
      : t(enabled ? 'bookmarked' : 'unbookmarked');
  } finally {
    linked.forEach(item=>{item.disabled = false;});
  }
}


const topicParam = selected.get('topic');
session.topic = topics.find(topic => topicParam === topic || phrases[topic].includes(topicParam)) || '';
session.query = (selected.get('q') || '').trim().slice(0, 128);
function rememberFeedPosition() {
  if (!serverDiscovery || !feed || renderedFeedView === undefined) return;
  const inset = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0;
  const cards = [...feed.querySelectorAll('.post')].map(card => ({id:card.id, rect:card.getBoundingClientRect()}));
  const visible = cards.filter(({rect}) => rect.bottom > inset && rect.top < window.innerHeight);
  const anchor = visible.sort((first,second) =>
    Math.abs(first.rect.top - inset) - Math.abs(second.rect.top - inset))[0];
  liveDiscovery.saveFeedPosition({
    view:renderedFeedView,
    scrollY:Math.max(0,scrollY),
    anchor:anchor?.id ?? '',
    offset:anchor?.rect.top ?? 0,
    order:liveDiscovery.active.rows.map(row => row.id),
  });
}

function prepareFeedReturn() {
  if (!serverDiscovery || !feed) return null;
  const position = liveDiscovery.feedPosition();
  if (!position || position.view !== liveDiscovery.feedView(viewParams())) return null;
  liveDiscovery.restoreFeedOrder(position.order);
  return position;
}

function restoreFeedViewport(position) {
  if (!serverDiscovery || !feed) return;
  const anchor = position?.anchor ? document.getElementById(position.anchor) : null;
  const top = anchor && feed.contains(anchor) && position.scrollY > 0
    ? scrollY + anchor.getBoundingClientRect().top - position.offset
    : position?.scrollY ?? 0;
  window.scrollTo({top:Math.max(0,top),behavior:'instant'});
  showBackToTop();
}

const profileLayout = serverDiscovery && profileCenter ? {
  actions:document.querySelector('.profile-page-actions'),
  gear:document.querySelector('.profile-gear'),
  narrow:matchMedia('(max-width: 650px)'),
} : null;

function positionProfileActions() {
  if (!profileLayout) return;
  const {actions,gear,narrow} = profileLayout;
  const destination = narrow.matches ? profileCenter.querySelector('.profile-name-actions') ?? actions : actions;
  destination.append(gear);
}

if (profileLayout) {
  const account = profileLayout.actions.querySelector('.account');
  if (account) document.querySelector('.top .tools').append(account);
  profileLayout.narrow.addEventListener('change',positionProfileActions,{signal:viewSignal});
}

let launchingFeed = feed && selected.get('entry') === 'launch' && !prepared;
function showReadyPage() {
  if (viewSignal.aborted) return;
  if (serverDiscovery) applyLiveContext();
  const position = launchingFeed ? null : prepareFeedReturn();
  launchingFeed = false;
  renderLocale();
  restoreFeedViewport(position);
  recordPostView();
}

let ready;
if (prepared || !serverDiscovery) {
  showReadyPage();
  ready = Promise.resolve();
} else {
  ready = liveDiscovery.bootstrap(livePage()).then(showReadyPage).catch(showLiveError);
}

if (cardGrid && backTop) addEventListener('scroll', showBackToTop, { passive:true, signal:viewSignal });
if (serverDiscovery && feed) addEventListener('pagehide',rememberFeedPosition,{signal:viewSignal});
if (postDetail && (selected.get('comment') || location.hash === '#discussion')) {
  ready.then(() => {
    if (viewSignal.aborted) return;
    if (selected.get('comment')) focusPostComment(selected.get('comment'));
    else document.querySelector('#discussion')?.scrollIntoView();
  });
}
addEventListener('pageshow', event => {
  if (!event.persisted) return;
  if (desktopSearchPanel) desktopSearchPanel.hidden = true;
  if (serverDiscovery) {
    ready = liveDiscovery.bootstrap(livePage()).then(showReadyPage).catch(showLiveError);
  } else {
    restoreDemoState();
    showReadyPage();
  }
}, {signal:viewSignal});
languageSelect?.addEventListener('change', () => {
  languageIndex = languages.indexOf(languageSelect.value);
  document.querySelector('.account')?.removeAttribute('open');
  if (document.body.dataset.page === 'settings') {
    const url = new URL(location.href);
    url.searchParams.set('lang',languageSelect.value);
    history.replaceState(history.state,'',url);
    selected.set('lang',languageSelect.value);
    renderLocale();
    window.dispatchEvent(new Event('preview:route-state'));
    return;
  }
  renderLocale();
  updateURL();
}, {signal:viewSignal});

if (serverDiscovery && messageCenter) {
  document.addEventListener('pointerdown', event => {
    const menu = document.querySelector('.message-group-menu[open]');
    if (menu && !menu.contains(event.target)) menu.open = false;
  }, {signal:viewSignal});
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = document.querySelector('.message-group-menu[open]');
    if (!menu) return;
    event.preventDefault();
    menu.open = false;
    menu.querySelector('summary').focus({preventScroll:true});
  }, {signal:viewSignal});
}

if (cardGrid && desktopSearchPanel) {
  const narrowSearch = matchMedia('(max-width: 650px)');
  const input = searchForm.elements.q;
  const openPanel = () => {
    if (narrowSearch.matches || !desktopSearchPanel.hidden) return;
    desktopSearchPanel.innerHTML = searchStart();
    desktopSearchPanel.hidden = false;
  };
  const closePanel = () => { desktopSearchPanel.hidden = true; };
  input.addEventListener('focus', openPanel);
  input.addEventListener('click', openPanel);
  searchForm.addEventListener('focusout', event => {
    if (event.relatedTarget && !searchForm.contains(event.relatedTarget)) closePanel();
  });
  document.addEventListener('pointerdown', event => {
    if (!searchForm.contains(event.target)) closePanel();
  }, {signal:viewSignal});
  narrowSearch.addEventListener('change', closePanel, {signal:viewSignal});
}

if (searchContent) {
  searchForm.elements.q.addEventListener('input', () => {
    searchForm.querySelector('[data-clear-query]').hidden = !searchForm.elements.q.value;
  });
}

document.addEventListener('click', event => {
  const replyText = event.target.closest('[data-reply-text]');
  if (replyText && !event.target.closest('a')) { openPostComposer(replyText.dataset.replyText); return; }
  const button = event.target.closest('button');
  if (!button) {
    const queryLink = event.target.closest('[data-record-search]');
    if (queryLink && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      recordSearchQuery(new URL(queryLink.href).searchParams.get('q'));
    }
    const paperLink = event.target.closest('a[href="#related"]');
    if (paperLink && !document.querySelector('#related')) {
      event.preventDefault();
      openView('paper');
    }
    return;
  }
  const data = button.dataset;
  if (button.matches('.authors-toggle')) {
    const expanded = button.previousElementSibling.classList.toggle('is-expanded');
    button.setAttribute('aria-expanded',String(expanded));
    button.textContent = (expanded ? ['收起','收起','Show less'] : ['更多作者','更多作者','More authors'])[languageIndex];
    return;
  }
  if (data.forward) { openForward(button); return; }
  if (data.commentLike) { void likeComment(button); return; }
  if ('commentPhoto' in data) {
    dialogView(commentText('view'),'<div class="post-image-full"><img src="' + escapeHtml(button.querySelector('img').src) + '" alt="' + commentText('view') + '"></div>');
    return;
  }
  if (button.form?.matches('.content-discussion-form') && button.type === 'button') {
    const form = button.form;
    if (form.querySelector('[type=submit]').disabled) return;
    if ('pickCommentImage' in data) form.elements.image.click();
    if ('removeCommentImage' in data) clearCommentImage(form);
    if ('commentEmoji' in data) {
      const tray = form.querySelector('.comment-emoji-tray');
      tray.hidden = !tray.hidden;
      button.setAttribute('aria-expanded',String(!tray.hidden));
    }
    if (data.insertEmoji) {
      const input = form.elements.body;
      if (input.value.length - (input.selectionEnd-input.selectionStart) + data.insertEmoji.length <= input.maxLength) {
        input.setRangeText(data.insertEmoji,input.selectionStart,input.selectionEnd,'end');
      }
      input.focus();
    }
    return;
  }
  if ('threadToggle' in data) {
    setRepliesOpen(button.parentElement,button.getAttribute('aria-expanded') !== 'true');
    return;
  }
  if ('commentSort' in data) {
    newestThreadsFirst = !newestThreadsFirst;
    const label = commentLabel(newestThreadsFirst ? 'latest' : 'earliest');
    button.querySelector('span').textContent = label;
    button.setAttribute('aria-label',commentLabel('sort') + ' · ' + label);
    const records = document.querySelector('#discussion .discussion-records');
    const groups = Array.from(records.children).filter(node => node.matches('.post-thread'));
    records.prepend(...groups.reverse());
    return;
  }
  if ('olderComments' in data) {
    button.disabled = true;
    liveDiscovery.loadOlderPostComments().then(changed => {
      if (changed && button.isConnected) {
        const openIds = [...postDetail.querySelectorAll('.more-replies:has([aria-expanded="true"])')].map(group => group.closest('.post-thread').querySelector('article').id);
        button.parentElement.innerHTML = renderPostThreads(liveDiscovery.active.detail.comments);
        for (const id of openIds) {
          const group = document.getElementById(id)?.parentElement.querySelector('.more-replies');
          if (group) setRepliesOpen(group,true);
        }
      }
    }).catch(() => { status.textContent = previewSocialLabels.tryAgain[languageIndex]; }).finally(() => { button.disabled = false; });
    return;
  }
  if (postDetail && ('composeComment' in data || data.replyId)) {
    openPostComposer(data.replyId);
    return;
  }
  if ('profileCover' in data) {
    const source = escapeHtml(button.querySelector('img').getAttribute('src'));
    const title = t('profileCover');
    dialogView(title, '<div class="post-image-full"><img src="' + source + '" alt="' + title + '"></div>');
    return;
  }
  if ('refreshFeed' in data && serverDiscovery) {
    syncLiveFeed().then(() => {
      if (!viewSignal.aborted) scrollToFeedTop();
    }).catch(showLiveError);
    return;
  }
  if ('refreshFeed' in data) {
    currentActions().recommendationOffset = (currentActions().recommendationOffset + 3) % posts.length;
    saveDemoState();
    renderFeed();
    scrollToFeedTop();
    status.textContent = t('recommendationsRefreshed');
    return;
  }
  if ('backTop' in data) {
    scrollToFeedTop();
    return;
  }
  if ('clearQuery' in data) {
    session.query = '';
    renderSearch();
    updateURL();
    searchForm.elements.q.focus();
  }
  if ('clearSearches' in data) {
    const searches = recentSearches();
    searches.clear();
    saveRecentSearches(searches);
    if (searchContent) renderSearch();
    else desktopSearchPanel.innerHTML = searchStart();
    searchForm.elements.q.focus();
  }
  if ('close' in data) dialog.close();
  if (data.open) openView(data.open,button);
  if (data.tab || data.topic || data.disciplineFilter) {
    const selectedAgain = data.tab === session.tab || data.disciplineFilter === (session.discipline || 'all');
    if (serverDiscovery && phoneLayout?.matches && selectedAgain) {
      if (button.closest('.discipline-picker')) {
        dialog.close();
        disciplineTrigger.focus();
      }
      void refreshMobileFeed();
      return;
    }
    session.query = '';
    if (data.tab) {
      session.tab = data.tab;
      session.topic = '';
    } else if (data.disciplineFilter) {
      session.discipline = data.disciplineFilter === 'all' ? '' : data.disciplineFilter;
      session.topic = '';
    } else {
      session.tab = 'recommended';
      session.topic = session.topic === data.topic ? '' : data.topic;
    }
    const wasInFeed = feed.contains(button);
    const fromDisciplinePicker = Boolean(button.closest('.discipline-picker'));
    if (fromDisciplinePicker) dialog.close();
    if (serverDiscovery) syncLiveFeed().catch(showLiveError);
    else renderPage();
    updateURL();
    if (fromDisciplinePicker) disciplineTrigger.focus();
    if (wasInFeed) {
      const selectedFilter = data.disciplineFilter ? disciplineTabs : document.querySelector('.feed-tabs');
      selectedFilter.querySelector('[aria-pressed="true"]').focus();
    }
  }
  if (serverDiscovery && (data.toggle || data.discoveryAction || data.identity)) {
    handleLiveAction(button).catch(showLiveError);
    return;
  }
  if (discoveryDemo && ['follows', 'paperSaves'].includes(data.discoveryAction)) {
    const selectedItems = currentActions()[data.discoveryAction];
    const active = !selectedItems.has(data.id);
    if (active) noteDiscovery(data.discoveryAction, data.id);
    else {
      selectedItems.delete(data.id);
      saveDemoState();
    }
    button.setAttribute('aria-pressed', active);
    button.textContent = t(active ? data.activeLabel : data.label);
  }
  if (data.toggle) {
    const set = currentActions()[data.toggle];
    if (set.has(data.id)) set.delete(data.id);
    else set.add(data.id);
    saveDemoState();
    button.setAttribute('aria-pressed', set.has(data.id));
    if (data.toggle === 'like') {
      const liked = set.has(data.id);
      const count = likeCount(posts.find(post => post.id === data.id), liked);
      button.querySelector('span').textContent = cardGrid || liked ? new Intl.NumberFormat(languages[languageIndex]).format(count) : '';
      if (cardGrid) button.setAttribute('aria-label', sampleCount('likeCount', count));
    }
    status.textContent = data.toggle === 'like' ? t(set.has(data.id) ? 'liked' : 'unliked') : t(set.has(data.id) ? 'bookmarked' : 'unbookmarked');
  }
  if (data.identity) {
    if (profileCenter && session.identity !== data.identity) profileSection = '';
    session.identity = data.identity;
    if (previewIdentity) previewIdentity = data.identity;
    if (profileCenter) updateURL();
    saveDemoState();
    const account = document.querySelector('.account');
    renderIdentity();
    account.open = false;
    renderPage();
    account.querySelector('summary').focus();
    status.textContent = t('identityStatus') + t(session.identity);
  }
  if (data.image || 'uploadedImage' in data) openGallery(button);
}, {signal:viewSignal});

document.addEventListener('submit', event => {
  if (event.target.matches('.content-discussion-form')) {
    event.preventDefault();
    void submitContentComment(event.target);
    return;
  }
  if (event.target.matches('.preview-compose')) {
    event.preventDefault();
    publishPreviewPost(event.target);
    return;
  }
  if (event.target.matches('[data-search-form]')) {
    event.preventDefault();
    const query = String(new FormData(event.target).get('q')).trim().slice(0, 128);
    recordSearchQuery(query);
    location.href = peopleSearch ? peopleSearchURL(query) : paperLibrary
      ? paperLibraryURL(query,false,libraryJournal,libraryIssue,libraryYear) : searchURL(query,searchContent ? searchType : 'all');
    return;
  }
  if (!event.target.matches('.dialog-search')) return;
  event.preventDefault();
  session.query = String(new FormData(event.target).get('q')).trim().slice(0, 128);
  session.topic = '';
  session.tab = 'recommended';
  if (postDetail || messageCenter || profileCenter) {
    location.href = previewURL('index.html');
    return;
  }
  if (dialog.open) dialog.close();
  renderPage();
  updateURL();
  document.querySelector('#main').focus();
}, {signal:viewSignal});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && languageMenu?.open) {
    event.preventDefault();
    languageMenu.open = false;
    languageMenu.querySelector('summary').focus({preventScroll:true});
    return;
  }
  if (event.key === 'Escape' && desktopSearchPanel && !desktopSearchPanel.hidden) {
    event.preventDefault();
    searchForm.elements.q.focus();
    desktopSearchPanel.hidden = true;
    return;
  }
  const account = document.querySelector('.account');
  if (event.key === 'Escape' && account?.open && account.contains(document.activeElement)) {
    account.open = false;
    account.querySelector('summary').focus();
  }
}, {signal:viewSignal});

dialog?.addEventListener('close', () => {
  if (!dialog.open) dialogContent.replaceChildren();
}, {signal:viewSignal});

return {
  get ready() { return ready; },
  feedPosition:() => liveDiscovery?.feedPosition(),
  rememberFeedPosition,
  refreshMobileFeed,
  dispose() {
    lifecycle.abort();
    stopDiscoveryDwell();
    cardObserver?.disconnect();
    cancelAnimationFrame(packFrame);
    searchCardObserver?.disconnect();
    authorsObserver?.disconnect();
  },
};
}

if (typeof createLiveDiscovery === 'function') {
  startLiveNavigation(mountPreviewPage,createLiveDiscovery);
} else {
  mountPreviewPage();
}
