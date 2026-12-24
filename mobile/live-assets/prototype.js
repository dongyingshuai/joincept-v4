const paths = {
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
  refresh: '<path d="M20 5v5h-5m5 0a8 8 0 1 0-1.6 7.1"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/><path d="M8 7h8m-8 4h6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
  bell: '<path d="M10 21h4m-8-7V9a6 6 0 0 1 12 0v5l2 3H4l2-3Z"/>',
  image: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-5 3 3 3-4 5 5"/>',
  history: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4V4Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  heart: '<path d="M20.8 8.6c0 4.1-8.8 9.1-8.8 9.1s-8.8-5-8.8-9.1a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/>',
  comment: '<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 9 9 0 0 1-3.2-.6L5 20l1.3-4A7.5 7.5 0 1 1 20 11.5Z"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  hash: '<path d="M5 9h14M4 15h14M11 4 8 20m8-16-3 16"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
  settings: '<path d="m10 3-.6 2.3-1.5.9-2.3-.7-2 3.4 1.7 1.7v1.8l-1.7 1.7 2 3.4 2.3-.7 1.5.9.6 2.3h4l.6-2.3 1.5-.9 2.3.7 2-3.4-1.7-1.7v-1.8l1.7-1.7-2-3.4-2.3.7-1.5-.9L14 3Z"/><circle cx="12" cy="11.5" r="3"/>',
  scope: '<path d="M12 3v4m0 10v4M3 12h4m10 0h4"/><circle cx="12" cy="12" r="6"/>'
};

const icon = (key) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[key] + '</svg>';
document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = icon(node.dataset.icon); });

const selected = new URLSearchParams(location.search);
const requestedLayout = selected.get('layout');
const layout = ['messages','profile','search','compose'].includes(document.body.dataset.page) ? 'board-grid' :
  ['board', 'board-grid'].includes(requestedLayout) ? requestedLayout : 'stream';
const cardGrid = layout === 'board-grid';
const discoveryDemo = cardGrid && selected.get('recommend') === '1';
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
const catalogPapers = searchContent ? journalCatalog.read() : [];
const requestedPaper = selected.get('paper');
let catalogPaper = catalogPapers.find(paper => paper.id === requestedPaper);
const libraryJournal = paperLibrary ? selected.get('journal') || '' : '';
const libraryIssue = libraryJournal ? selected.get('issue') || '' : '';
const libraryYear = libraryJournal ? selected.get('year') || '' : '';
const archiveJournal = paperLibrary ? archiveByName.get(libraryJournal) : null;
const paperPreview = Boolean(catalogPaper || (archiveJournal && libraryYear && libraryIssue && requestedPaper));
const paperOrigin = paperPreview ? selected.get('fromPost') : null;
const publicProfileId = searchContent && !paperPreview ? selected.get('profile') : null;
const fromSearch = postDetail && selected.get('from') === 'search';
const profileTabs = { research: 'researchOutput', posts: 'myPosts', saved: 'saved', liked: 'likedPosts', history: 'postHistory' };
let previewIdentity = profileCenter && ['community', 'academic'].includes(selected.get('preview')) ? selected.get('preview') : '';
const requestedProfileSection = selected.get('section');
let profileSection = requestedProfileSection === 'settings' || Object.hasOwn(profileTabs, requestedProfileSection) ? requestedProfileSection : '';
const messageCategories = { group: 'groupMessages', direct: 'directMessages', activity: 'discussionUpdates' };
const messageCategory = Object.keys(messageCategories).includes(selected.get('inbox')) ? selected.get('inbox') : 'direct';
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
restoreDemoState();
const currentActions = () => actions[session.identity];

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

const avatar = (letter, key, photo) => '<span class="avatar avatar-' + key + '" aria-hidden="true">' +
  (photo ? '<img src="' + photo + '" alt="">' : escapeHtml(letter)) + '</span>';

function postAuthor(post) {
  if (!post.identity) return people[post.id];
  const profile = profileFor(post.identity);
  return [profile.name, profile.letter, profile.avatar, post.identity];
}

function postTopicLabel(post) {
  return post.topic ? t(post.discipline) + ' · ' + t(post.topic) : t(post.discipline);
}

function author(post) {
  const [name, letter, key, role] = postAuthor(post);
  const profile = cardGrid ? profileFor(role) : null;
  const displayName = profile?.avatar === key ? profile.name : name;
  const time = post.createdAt ? new Date(post.createdAt) : null;
  const timeText = time ? new Intl.DateTimeFormat(languages[languageIndex], { month: 'short', day: 'numeric' }).format(time) : date;
  const datetime = time ? time.toISOString() : '2026-11-21';
  return '<div class="author">' + avatar(letter, key, profile?.avatar === key ? profile.avatarImage : null) + '<div><strong lang="zh-Hans">' + escapeHtml(displayName) + '</strong><span>' +
    t(role) + '</span></div><time datetime="' + datetime + '">' + timeText + '</time></div>';
}

function likeCount(post, liked) {
  return (cardGrid ? post.likes : 0) + Number(liked);
}

function commands(post) {
  const replies = post.id === 'question' ? 1 : 0;
  const commentsLabel = replies || cardGrid ? sampleCount('commentCount', replies) : t('comments');
  const commentsText = cardGrid && !postDetail ? new Intl.NumberFormat(languages[languageIndex]).format(replies) :
    replies || cardGrid ? sampleCount(replies === 1 ? 'replyCountText' : 'replyCountPlural', replies) : '';
  const replyLink = '<a class="reply-entry" href="' + (postDetail ? '#discussion' : previewURL('post.html', post.id, 'discussion')) +
    '" aria-label="' + commentsLabel + '">' + icon('comment') + '<span>' + commentsText + '</span></a>';
  const liked = currentActions().like.has(post.id);
  const count = likeCount(post, liked);
  const likeButton = '<button data-toggle="like" data-id="' + post.id + '" aria-pressed="' + liked + '" aria-label="' +
    (cardGrid ? sampleCount('likeCount', count) : t('like')) + '">' + icon('heart') + '<span>' +
    (cardGrid || liked ? new Intl.NumberFormat(languages[languageIndex]).format(count) : '') + '</span></button>';

  if (cardGrid && !postDetail) return '<div class="post-actions">' + likeButton + replyLink + '</div>';

  const saved = currentActions().save.has(post.id);
  return '<div class="post-actions">' + likeButton + replyLink +
    '<button data-toggle="save" data-id="' + post.id + '" aria-pressed="' + saved + '" aria-label="' + t('save') + '">' +
    icon('bookmark') + '</button></div>';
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

function previewCover(images) {
  return '<div class="preview-cover">' + previewImageTag(images[0]) +
    (images.length > 1 ? '<span class="preview-image-count">' + sampleCount('previewImageCount', images.length) + '</span>' : '') + '</div>';
}

function hasPaperReference(post) {
  return post.id === 'paper' || post.paperId === demoPaperId;
}

function paperCitationContent(location, showLabel = true) {
  return icon('book') + '<span>' + (showLabel ? '<small>' + t('linkedPaper') + '</small>' : '') + '<strong lang="en">' + paperTitle +
    '</strong><small class="citation-doi">' + doi + '</small>' +
    (location ? '<small class="citation-location">' + t('paperLocation') + ' · ' + escapeHtml(location) + '</small>' : '') + '</span>';
}

function postMedia(post) {
  let citation = '';
  if (hasPaperReference(post)) {
    if (cardGrid && !postDetail) {
      citation = '<a class="feed-paper-link" href="' + searchURL('', 'all', true) + '&amp;fromPost=' + encodeURIComponent(post.id) +
        '" aria-label="' + t('linkedPaper') + ' · ' + escapeHtml(paperTitle) + '">' + icon('book') + t('linkedPaper') + '</a>';
    } else {
      const content = paperCitationContent(post.paperLocation) + icon('arrow');
      citation = cardGrid
        ? '<a class="paper-reference" href="' + searchURL('', 'all', true) + '&amp;fromPost=' + encodeURIComponent(post.id) + '">' + content + '</a>'
        : '<button class="paper-reference" data-open="paper">' + content + '</button>';
    }
  }
  if (post.images?.length) {
    const media = postDetail ? '<div class="preview-post-gallery">' + post.images.map((image, index) =>
      '<figure class="preview-post-media"><button type="button" class="photo" data-uploaded-image="' + index +
      '" aria-label="' + sampleCount('zoomUploadedPhoto', index + 1) + '">' + previewImageTag(image, index > 0) +
      '</button></figure>').join('') + '</div>' :
      '<figure class="preview-post-media"><a href="' + previewURL('post.html', post.id) + '">' +
      previewCover(post.images) + '</a></figure>';
    return { citation, media };
  }
  const image = post.id === 'question' && !cardGrid ? null : postImages[post.id];
  if (!image) return { media: '', citation };

  const img = picture(image, post.id === 'field' ? ' fetchpriority="high"' : ' loading="lazy"');
  const mediaLink = cardGrid && !postDetail
    ? '<a class="photo" href="' + previewURL('post.html', post.id) + '" aria-label="' + t('openPost') + ' · ' + escapeHtml(post.title) + '">' + img + '</a>'
    : '<button class="photo" data-image="' + post.id + '" aria-label="' + t(image.zoom) + '">' + img + '</button>';
  const media = '<figure class="' + (post.wide ? 'chart-media' : 'field-media') + (post.id === 'question' ? ' mobile-discovery-cover' : '') + '">' + mediaLink +
    (cardGrid && !postDetail ? '' : '<figcaption>' + t(image.caption) + '</figcaption>') + '</figure>';
  return { media, citation };
}

function postCard(post) {
  const { media, citation } = postMedia(post);
  const discipline = cardGrid ? '<button class="post-discipline" data-discipline-filter="' + post.discipline + '">' + t(post.discipline) + '</button>' : '';
  const topic = '<div class="post-topic">' + discipline +
    (post.topic ? '<button data-topic="' + post.topic + '">' + t(post.topic) + '</button>' : '') +
    (cardGrid ? citation : '') + '</div>';
  const title = post.id === 'field'
    ? post.title.replace(/怎[样樣]|布置[样樣]方/g, term => '<span class="title-unit">' + term + '</span>')
    : escapeHtml(post.title);
  const heading = '<h2><a href="' + previewURL('post.html', post.id) + '">' + title + '</a></h2>';
  const text = cardGrid ? heading + topic :
    topic + heading + '<p class="summary">' + escapeHtml(post.body) + '</p>' + citation;
  const copy = '<div class="post-text">' + text + '</div>';
  const leadWithMedia = post.images?.length || (board && (post.id === 'field' || post.id === 'field-log'));
  const articleAuthor = '<div class="byline">' + author(post) + '</div>';
  const photoAfterCopy = !leadWithMedia && post.id === 'field' ? media : '';
  const standardCard = (leadWithMedia ? media + copy + articleAuthor : articleAuthor + copy + photoAfterCopy) +
    (post.id === 'chart' ? media : '');
  const actions = commands(post);
  const card = cardGrid
    ? (media && !post.wide ? media + copy : copy + media) + '<div class="feed-card-footer">' + articleAuthor + actions + '</div>'
    : standardCard + actions;
  return '<article class="post post-' + post.id + (post.wide ? ' post-wide' : '') + '" data-discipline="' + post.discipline + '" id="' + (post.id === 'paper' ? 'related' : 'post-' + post.id) + '">' +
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
  if (id) params.set('id', id);
  return file + '?' + params + (hash ? '#' + hash : '');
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
    if (publicProfileId) params.set('profile', publicProfileId);
    if (fromSearch) params.set('from', 'search');
  }
  const id = postDetail && selected.get('id');
  if (id) params.set('id', id);
  if (messageCenter) params.set('inbox', messageCategory);
  if (profileCenter && profileSection) params.set('section', profileSection);
  if (previewIdentity) params.set('preview', previewIdentity);
  url.search = params.toString();
  history.replaceState(null, '', url);
}

function recordPostView() {
  if (!postDetail || !cardGrid) return;
  const id = selected.get('id');
  if (!posts.some(post => post.id === id)) return;
  const views = currentActions().views;
  views.delete(id);
  views.add(id);
  saveDemoState();
}

function renderPost() {
  const post = posts.find(entry => entry.id === selected.get('id'));
  if (!post) {
    postDetail.innerHTML = '<h1>' + t('postMissing') + '</h1>';
    document.title = t('postMissing') + ' · Joincept';
    return;
  }
  const { media, citation } = postMedia(post);
  document.title = post.title + ' · Joincept';
  const replies = post.id === 'question' ? reply() : '<p class="empty-replies">' + t('emptyComments') + '</p>';
  postDetail.innerHTML = '<article class="post-detail"><header><div class="detail-topic">' + (cardGrid ? postTopicLabel(post) : t(post.topic)) +
    '</div><h1>' + escapeHtml(post.title) + '</h1>' + author(post) + '</header><p class="detail-body">' + escapeHtml(post.body) +
    '</p>' + media + citation + commands(post) + '</article>' +
    '<section id="discussion" class="discussion" aria-labelledby="discussion-heading" tabindex="-1"><h2 id="discussion-heading">' +
    t('discussion') + '</h2>' + replies + '</section>';
  stopDiscoveryDwell();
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

function renderMessages() {
  document.title = t('messages') + ' · Joincept';
  document.querySelector('.message-tabs').innerHTML = Object.entries(messageCategories).map(([id, label]) =>
    '<a href="' + previewURL('messages.html') + '&amp;inbox=' + id + '"' +
    (messageCategory === id ? ' aria-current="page"' : '') + '>' + t(label) + '</a>').join('');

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

  const message = messageSamples[session.identity][messageCategory];
  const name = message.sender
    ? '<strong lang="zh-Hans">' + message.sender + '</strong>'
    : '<strong>' + t(message.name) + '</strong>';
  messageCenter.innerHTML = '<details class="message-thread"><summary class="message-row">' +
    avatar(message.letter, message.icon) + '<span>' + name + '<span>' + t(message.title) + '</span></span>' +
    icon('chevron') + '</summary><p class="message-body">' + t(message.body) + '</p></details>' +
    (messageCategory === 'group' ? '<details class="group-directory"><summary>' + t('groupDirectory') +
      '</summary><ul>' + [['fieldGroup', 'fieldGroupNote'], ['methodsGroup', 'methodsGroupNote']].map(([label, note]) =>
        '<li><strong>' + t(label) + '</strong><p>' + t(note) + '</p></li>').join('') + '</ul></details>' : '');
}

function profilePostList(items, emptyMessage) {
  if (!items.length) return '<p class="profile-empty">' + t(emptyMessage) + '</p>';
  return '<ul class="profile-posts">' + items.map(post => {
    const image = postImages[post.id];
    const thumbnail = post.images?.length ? '<span class="profile-thumbnail">' + previewImageTag(post.images[0]) + '</span>' :
      image ? '<span class="profile-thumbnail">' + picture(image, ' loading="lazy"') + '</span>' : '';
    return '<li><a href="' + previewURL('post.html', post.id) + '">' + thumbnail +
      '<span class="profile-post-title"><small>' + postTopicLabel(post) +
      '</small><strong>' + escapeHtml(post.title) + '</strong>' +
      (image ? '' : '<span class="profile-post-excerpt">' + escapeHtml(post.body) + '</span>') + '</span></a></li>';
  }).join('') + '</ul>';
}

function profileImagePreview(profile, field, photo) {
  return field === 'avatarImage' ? avatar(profile.letter, profile.avatar, photo) :
    '<img class="profile-cover" src="' + (photo || profile.cover) + '" alt="">';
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
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (pending || identity !== session.identity) return;
    const data = new FormData(form);
    const name = String(data.get('displayName')).trim().slice(0,36);
    if (!name) {
      feedback.textContent = t('nameRequired');
      form.querySelector('#profile-name').focus();
      return;
    }
    const edits = { name, bio:String(data.get('bio')).trim().slice(0,160), ...media };
    if (identity === 'academic') {
      edits.affiliation = String(data.get('affiliation') ?? '').trim().slice(0,affiliationLimit);
      edits.position = String(data.get('academicPosition') ?? '').trim().slice(0,positionLimit);
    }
    const previous = profileEdits[identity];
    profileEdits[identity] = edits;
    if (!saveDemoState()) {
      profileEdits[identity] = previous;
      feedback.textContent = t('profileSaveError');
      return;
    }
    renderIdentity();
    renderProfile();
    document.querySelector('.profile-feedback').textContent = t('profileSaved');
    document.querySelector('.profile-form [type="submit"]').focus();
  });
}

function renderProfile() {
  const profile = profileFor(session.identity);
  const ownPosts = posts.filter(post => postAuthor(post)[2] === profile.avatar);
  const academic = session.identity === 'academic';
  const academicDetails = academic ? [profile.affiliation, profile.position].filter(Boolean).join(' · ') : '';
  const defaultSection = academic ? 'research' : 'posts';
  const section = !profileSection || (!academic && profileSection === 'research') ? defaultSection : profileSection;
  const headline = t(section === 'settings' ? 'editProfile' : 'me');
  const profileURL = previewURL('me.html') + (previewIdentity ? '&amp;preview=' + previewIdentity : '');
  const formatter = new Intl.NumberFormat(languages[languageIndex]);
  const received = ownPosts.reduce((total, post) => total + post.likes, 0);
  document.title = headline + ' · Joincept';
  document.querySelector('#profile-page-title').textContent = headline;
  const gear = document.querySelector('.profile-gear');
  gear.href = profileURL.replaceAll('&amp;', '&') + '&section=settings';
  if (section === 'settings') gear.setAttribute('aria-current', 'page');
  else gear.removeAttribute('aria-current');
  const header = '<header class="profile-header">' +
    '<img class="profile-cover" src="' + (profile.coverImage || profile.cover) + '" width="1200" height="800" alt="">' +
    '<div class="profile-intro"><div class="profile-handle">' + avatar(profile.letter, profile.avatar, profile.avatarImage) +
    '<div class="profile-identity-meta"><span class="profile-identity" data-profile-identity="' +
    session.identity + '">' + t(session.identity) + '</span>' +
    '<p class="profile-number">' + t('profileNumber') + ' <bdi>' + escapeHtml(profile.number) + '</bdi></p>' +
    '</div></div>' +
    '<div class="profile-name-row"><div><h2>' + escapeHtml(profile.name) + '</h2>' +
    (academicDetails ? '<p class="profile-affiliation">' + escapeHtml(academicDetails) + '</p>' : '') +
    (academic && registeredProfiles ? '<p class="profile-affiliation">' + t('unverifiedAcademicDetails') + '</p>' : '') +
    '</div><a class="profile-edit" href="' + profileURL + '&amp;section=settings"><span class="primary">' +
    t('editProfile') + '</span></a></div>' +
    '<p class="profile-bio">' + escapeHtml(profile.bio) + '</p>' +
    '<dl class="profile-metrics"><div><dt>' + t('myPosts') + '</dt><dd>' + formatter.format(ownPosts.length) +
    '</dd></div><div><dt>' + t('receivedLikes') + '</dt><dd>' + formatter.format(received) + '</dd></div></dl>' +
    (academic && !registeredProfiles ? '<div class="research-focus"><strong>' + t('researchFocus') + '</strong><span>' + t('researchFocusFields') + '</span></div>' : '') +
    '</div></header>';
  const research = '<p class="profile-empty">' + t('noVerifiedPapers') + '</p>';
  const tabs = '<nav class="message-tabs profile-tabs" aria-label="' + t('profileSections') + '">' +
    Object.entries(profileTabs).filter(([id]) => academic || id !== 'research').map(([id, label]) =>
      '<a href="' + profileURL + '&amp;section=' + id + '"' +
      (section === id ? ' aria-current="page"' : '') + '>' +
      (['saved', 'liked', 'history'].includes(id) ? icon('lock') : '') + t(label) + '</a>').join('') + '</nav>';
  let contents;
  if (section === 'settings') {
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
  profileCenter.innerHTML = section === 'settings' ? contents : header + tabs + contents;
  if (section === 'settings') wireProfileForm(profileCenter.querySelector('form'),profile,session.identity);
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

function recordSearchQuery(query) {
  if (!query) return;
  const searches = currentActions().searches;
  const key = normalizeSearchText(query);
  for (const recent of searches) {
    if (normalizeSearchText(recent) === key) searches.delete(recent);
  }
  searches.add(query);
  if (searches.size > 8) searches.delete(searches.values().next().value);
  saveDemoState();
}

function searchStart() {
  const recent = [...currentActions().searches].reverse();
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
  const image = postImages[post.id];
  const thumbnail = post.images?.length || image ? '<a class="search-photo" href="' + href + '" tabindex="-1">' +
    (post.images?.length ? previewImageTag(post.images[0]) : picture(image, ' loading="lazy"')) + '</a>' : '';
  const likes = likeCount(post, currentActions().like.has(post.id));
  const replies = post.id === 'question' ? 1 : 0;
  const counts = '<div class="search-stats"><span aria-label="' + sampleCount('likeCount', likes) + '">' + icon('heart') + likes + '</span>' +
    '<a href="' + href + '#discussion" aria-label="' + sampleCount('commentCount', replies) + '">' + icon('comment') + replies + '</a></div>';
  return '<li class="search-result search-post-row' + (post.id === 'chart' ? ' search-chart' : '') + '">' +
    thumbnail + '<div class="search-post-content"><p class="search-result-topic">' + postTopicLabel(post) + '</p>' +
    '<h3><a href="' + href + '">' + highlight(post.title) + '</a></h3><p class="search-excerpt">' + highlight(post.body) +
    '</p><div class="search-post-footer">' + author(post) + counts + '</div></div></li>';
}

function searchPaperRow(highlight, href, paper, showIssue = true) {
  return '<li class="search-result search-paper-row"><div class="search-paper-icon">' + icon('book') + '</div><div>' +
    '<h3><a href="' + href + '"><span>' + highlight(paper.title) + '</span>' + icon('arrow') + '</a></h3>' +
    '<p class="paper-authors">' + highlight(paper.authors.join(' · ')) + '</p>' +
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
  const url = searchURL(session.query, searchType, false, searchField) + '&amp;profile=' + encodeURIComponent(profile.id);
  return '<li class="search-result search-user-row"><a href="' + url + '">' + avatar(profile.letter, profile.key, profile.avatarImage) +
    '<span><strong>' + highlight(profile.name) + '</strong><small>' + t(profile.role) +
    (profile.number ? '<span class="search-user-id">' + t('profileNumber') + ' <bdi>' + highlight(profile.number) + '</bdi></span>' : '') +
    '</small></span>' + icon('chevron') + '</a></li>';
}

function searchProfileDetail(profile) {
  if (!profile) return '<div class="search-start"><h2>' + t('publicProfileMissing') + '</h2></div>';
  const affiliation = [profile.affiliation, profile.position].filter(Boolean).join(' · ');
  const cover = profile.coverImage || profile.cover;
  return '<article class="search-public-profile">' + (cover ? '<img class="search-public-cover" src="' + cover + '" alt="">' : '') +
    '<header>' + avatar(profile.letter, profile.key, profile.avatarImage) + '<div><h2>' +
    escapeHtml(profile.name) + '</h2><p><span class="profile-identity" data-profile-identity="' + profile.role + '">' +
    t(profile.role) + '</span>' + (profile.number ? '<span class="search-user-id">' + t('profileNumber') +
    ' <bdi>' + escapeHtml(profile.number) + '</bdi></span>' : '') + '</p>' +
    (affiliation ? '<p>' + escapeHtml(affiliation) + '</p>' : '') +
    (profile.key === 'registered-academic' ? '<p>' + t('unverifiedAcademicDetails') + '</p>' : '') + '</div></header>' +
    (profile.bio ? '<p class="search-public-bio">' + escapeHtml(profile.bio) + '</p>' : '') +
    (discoveryDemo && !isOwnPreviewProfile(profile.id) ? discoveryButton('follows', profile.id, 'followPreview', 'unfollowPreview') : '') +
    '<section><h3>' + t('myPosts') + '</h3>' + profilePostList(profile.posts, 'noOwnPosts') + '</section></article>';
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

function renderSearch() {
  searchCardObserver?.disconnect();
  const paperPost = posts.find(post => post.id === 'paper');
  const detail = paperPreview || Boolean(publicProfileId);
  const libraryList = paperLibrary && !detail;
  searchForm.hidden = detail;
  searchForm.elements.q.placeholder = t(libraryList ? 'paperLibraryPlaceholder' : 'searchPlaceholder');
  searchForm.querySelector('label').textContent = t(libraryList ? 'paperLibraryPlaceholder' : 'searchLabel');
  searchForm.elements.q.value = session.query;
  searchForm.querySelector('[data-clear-query]').hidden = !session.query;
  document.body.toggleAttribute('data-search-detail', detail);
  document.body.toggleAttribute('data-paper-library', libraryList);
  document.body.toggleAttribute('data-journal-wall', libraryList && !libraryJournal && !session.query);
  const heading = t(paperPreview ? 'searchPaperDetail' : publicProfileId ? 'publicProfileTitle' : libraryList ? 'paperLibraryTitle' : 'search');
  const title = libraryList && libraryJournal ? libraryJournal : heading;
  document.querySelector('#search-page-title').textContent = title;
  document.querySelector('.search-page-heading > .demo-label').hidden = paperPreview && Boolean(catalogPaper?.published);
  document.title = (catalogPaper?.title || title) + ' · Joincept';
  const back = document.querySelector('[data-search-back]');
  const origin = paperOrigin && posts.find(post => post.id === paperOrigin && hasPaperReference(post));
  const backToCatalog = selected.has('fromCatalogSearch')
    ? paperLibraryURL(session.query, false, selected.get('searchJournal'), '', selected.get('searchYear'), selected.get('page'))
    : paperLibraryURL(session.query, false, libraryJournal, libraryIssue, libraryYear, selected.get('page'));
  back.href = origin ? previewURL('post.html', origin.id) : detail ?
    (paperLibrary ? backToCatalog : searchURL(session.query, searchType, false, searchField)) :
    libraryIssue ? paperLibraryURL('', false, libraryJournal, '', libraryYear) : libraryJournal || (paperLibrary && session.query) ?
      paperLibraryURL() : previewURL('index.html');
  back.querySelector('[data-search-back-label]').textContent =
    t(origin ? 'backToPost' : detail ? (paperLibrary ? 'paperLibraryBack' : 'searchBack') :
      libraryIssue ? 'catalogIssues' : libraryJournal || (paperLibrary && session.query) ? 'paperLibraryBack' : 'backToFeed');
  if (publicProfileId) {
    searchContent.innerHTML = searchProfileDetail(publicIdentityDirectory().get(publicProfileId));
    return;
  }
  if (paperPreview) {
    if (!catalogPaper) {
      searchContent.innerHTML = '<p class="journal-empty" role="status">' + t('catalogLoading') + '</p>';
      archivedIssuePapers(archiveJournal, libraryYear, libraryIssue).then(papers => {
        catalogPaper = papers.find(paper => paper.id === requestedPaper);
        if (catalogPaper) renderSearch();
        else searchContent.innerHTML = '<p class="journal-empty">' + t('catalogNotFound') + '</p>';
      }).catch(() => {
        searchContent.innerHTML = '<p class="journal-empty">' + t('catalogLoadFailed') + '</p>';
      });
      return;
    }
    const {title, authors, journal, doi} = catalogPaper;
    const abstractAvailable = catalogPaper.published && doi;
    const paperUrl = doi ? 'https://doi.org/' + doi.split('/').map(encodeURIComponent).join('/') : '';
    const relatedPosts = catalogPaper.id === demoPaperId ? posts.filter(hasPaperReference) : [];
    const breadcrumb = paperBreadcrumb([[journal, paperLibraryURL('', false, journal)],
      [paperIssueLabel(catalogPaper), paperLibraryURL('', false, journal, journalCatalog.issueKey(catalogPaper), catalogPaper.year)]]);
    searchContent.innerHTML = '<article class="search-paper-detail">' + breadcrumb + '<h2>' + escapeHtml(title) + '</h2>' +
      '<p class="paper-authors">' + escapeHtml(authors.join(' · ')) + '</p>' +
      (doi ? '<p class="search-doi">DOI <a href="' + paperUrl + '" target="_blank" rel="noopener noreferrer">' +
        escapeHtml(doi) + '</a></p>' : '') +
      '<p class="search-result-topic">' + t(catalogPaper.published ? 'catalogPublishedMetadata' : 'demoMetadata') + '</p>' +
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
      (discoveryDemo ? discoveryButton('paperSaves', catalogPaper.id, 'savePaperPreview', 'unsavePaperPreview') : '') +
      '<section class="search-related" id="paper-discussion"><h3>' + t('paperDiscussion') + '</h3><p>' + t('emptyComments') + '</p></section>' +
      (relatedPosts.length ? '<section class="search-related"><h3>' + t('searchRelatedPost') + '</h3><ul>' +
        relatedPosts.map(post => '<li><a href="' + previewURL('post.html', post.id) + '">' + escapeHtml(post.title) + '</a></li>').join('') +
        '</ul></section>' : '') + '</article>';
    if (abstractAvailable) renderPaperAbstract(searchContent.querySelector('.paper-abstract'), doi, paperUrl, journal);
    if (discoveryDemo) {
      stopDiscoveryDwell();
      const id = catalogPaper.id;
      if (document.visibilityState === 'visible') noteDiscovery('paperViews', id);
      const stopReading = watchDiscovery(searchContent.querySelector('.search-paper-detail > h2'), 'paperReads', id, 7000);
      const stopDiscussion = watchDiscovery(searchContent.querySelector('#paper-discussion'), 'paperDiscussions', id, 6000);
      stopDiscoveryDwell = () => { stopReading(); stopDiscussion(); };
    }
    return;
  }
  if (libraryList) {
    renderPaperLibrary();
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
  if (profileCenter) renderProfile();
  else if (messageCenter) renderMessages();
  else if (postDetail) renderPost();
  else if (searchContent) renderSearch();
  else if (composePage) renderComposer();
  else renderFeed();
}

const phoneLayout = cardGrid && feed ? matchMedia('(max-width: 650px)') : null;
const fourColumns = phoneLayout ? matchMedia('(min-width: 1100px)') : null;
const cardObserver = phoneLayout && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(packCards) : null;

function packCards() {
  if (!phoneLayout) return;

  const cards = Array.from(feed.children).filter(card => card.matches('.post'));
  if (!cards.length) {
    delete feed.dataset.packed;
    return;
  }

  packColumnCards(feed, cards, fourColumns.matches ? 4 : 2,
    card => phoneLayout.matches && card.classList.contains('post-wide'));
}

function packColumnCards(container, cards, columns, isWide) {
  const gap = Math.round(parseFloat(getComputedStyle(container).columnGap));
  const sizes = cards.map(card => Math.ceil(card.getBoundingClientRect().height));
  const nextRow = Array(columns).fill(1);
  cards.forEach((card, index) => {
    const wide = isWide(card);
    const lane = nextRow.indexOf(Math.min(...nextRow));
    const start = wide ? Math.max(...nextRow) : nextRow[lane];
    const end = start + sizes[index] + gap;
    card.style.setProperty('--card-column', wide ? '1 / -1' : lane + 1);
    card.style.setProperty('--card-row', start + ' / span ' + sizes[index]);
    if (wide) nextRow.fill(end);
    else nextRow[lane] = end;
  });
  container.dataset.packed = 'true';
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
  packColumnCards(list, [...list.children], 2, card => card.classList.contains('search-chart'));
}

function observeSearchCards() {
  const cards = searchContent.querySelectorAll('.search-post-row');
  for (const card of cards) searchCardObserver?.observe(card, { box: 'border-box' });
  packSearchCards();
}

phoneSearch?.addEventListener('change', packSearchCards);

function repackAtBreakpoint() {
  delete feed.dataset.packed;
  packCards();
}

phoneLayout?.addEventListener('change', repackAtBreakpoint);
fourColumns?.addEventListener('change', repackAtBreakpoint);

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
  if (!discoveryDemo || !element || typeof IntersectionObserver === 'undefined') return () => {};
  let timer;
  let visible = false;
  const update = () => {
    clearTimeout(timer);
    if (visible && document.visibilityState === 'visible') timer = setTimeout(() => noteDiscovery(kind, id), duration);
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
  return Object.keys(profileDefaults).some(identity => {
    const profile = profileFor(identity);
    return id === profile.number || id === profile.avatar + '-' + profile.letter;
  });
}

function discoveryButton(kind, id, label, activeLabel) {
  const active = currentActions()[kind].has(id);
  return '<button type="button" class="discovery-demo-action" data-discovery-action="' + kind +
    '" data-id="' + escapeHtml(id) + '" data-label="' + label + '" data-active-label="' + activeLabel +
    '" aria-pressed="' + active + '">' + t(active ? activeLabel : label) + '</button>';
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

function renderFeed() {
  const offset = cardGrid && session.tab === 'recommended' ? currentActions().recommendationOffset % posts.length : 0;
  const orderedPosts = offset ? [...posts.slice(offset), ...posts.slice(0, offset)] : posts;
  const showRecommendations = discoveryDemo && session.tab === 'recommended' && !session.discipline && !session.topic && !session.query;
  const interest = showRecommendations ? previewInterest() : new Map();
  const candidates = session.tab === 'following' ? (discoveryDemo ? posts.filter(post => currentActions().follows.has(postProfileId(post))) : []) : orderedPosts;
  const list = personalizePreviewPosts(candidates, interest).filter(post =>
    (!session.discipline || session.discipline === post.discipline) &&
    (!session.topic || session.topic === post.topic) &&
    (!session.query || [post.body, ...post.titles, ...post.bodies, ...(phrases[post.topic] || []), ...phrases[post.discipline], hasPaperReference(post) ? paperTitle + ' ' + doi : ''].join(' ').toLowerCase().includes(session.query.toLowerCase())));
  feed.classList.toggle('all-posts', board && list.length === posts.length);
  delete feed.dataset.packed;
  const emptyDiscipline = cardGrid && session.discipline && !session.query && session.tab !== 'following';
  const emptyFeed = '<div class="empty"><h2>' + t(session.tab === 'following' ? 'emptyFollowing' : emptyDiscipline ? 'noDisciplinePosts' : 'noMatches') +
    '</h2>' + (emptyDiscipline ? '<button data-discipline-filter="all">' + t('allDisciplines') + '</button>' :
      '<button data-tab="recommended">' + t('back') + '</button>') + '</div>';
  feed.innerHTML = list.length ? list.map(postCard).join('') : emptyFeed;
  if (discoveryDemo) renderDiscoveryLinks(interest);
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
  if (composePage.querySelector('form')) return;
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
    '</label><textarea id="draft" name="body" rows="5" required maxlength="' + previewBodyLimit +
    '" placeholder="' + t('draftPlaceholder') + '"></textarea></div>' +
    composerPaperField() +
    '<div class="composer-discipline"><label for="post-discipline">' + icon('hash') + t('composeDiscipline') + '</label>' +
    '<select id="post-discipline" name="discipline" required><option value="">' + t('selectDiscipline') + '</option>' + options + '</select></div>' +
    '<p class="preview-compose-error" role="status" hidden></p></div>' +
    '<footer class="composer-actions"><p>' + t('previewPublishNote') + '</p><button class="primary" type="submit">' +
    t('previewPublish') + '</button></footer></form>';
  const form = composePage.querySelector('form');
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

async function preparePreviewImage(file, { maxSide = 1600, reencode = false } = {}) {
  if (file.size > previewSourceLimit || !previewImageTypes.includes(file.type)) throw new Error('image');
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const longest = Math.max(image.naturalWidth, image.naturalHeight);
    if (!reencode && file.size <= previewImageBudget && longest <= maxSide) {
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => isPreviewImage(reader.result, previewImageBudget) ? resolve(reader.result) : reject(new Error('image'));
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
      if (isPreviewImage(data, previewImageBudget)) return data;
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
    (body.value.trim() ? '<p class="composer-preview-copy">' + escapeHtml(body.value.trim()) + '</p>' : '') +
    (paperId.value === demoPaperId ? '<div class="paper-reference">' + paperCitationContent(paperLocation.value.trim()) + '</div>' : '') +
    '<div class="author">' + avatar(profile.letter, profile.avatar, profile.avatarImage) + '<strong>' + escapeHtml(profile.name) + '</strong></div>' +
    '</div></article>';
}

function publishPreviewPost(form) {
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

function openView(view) {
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

function renderIdentity() {
  const account = document.querySelector('.account');
  if (!account) return;
  const label = profileCenter ? 'switchIdentity' : session.identity === 'community' ? 'shortCommunity' : 'shortAcademic';
  account.querySelector('.active-identity').textContent = t(label);
  account.querySelector('summary').setAttribute('aria-label', t(profileCenter ? 'switchIdentity' : session.identity));
  const active = profileFor(session.identity);
  account.querySelector('summary .avatar').outerHTML = avatar(active.letter, active.avatar, active.avatarImage);
  document.querySelectorAll('.identity-menu button[data-identity]').forEach(option => {
    option.setAttribute('aria-pressed', option.dataset.identity === session.identity);
    if (cardGrid) {
      const profile = profileFor(option.dataset.identity);
      option.querySelector('.avatar').outerHTML = avatar(profile.letter, profile.avatar, profile.avatarImage);
      option.querySelector('[lang="zh-Hans"]').textContent = profile.name;
    }
  });
}

function renderLocale() {
  if (registrationBlocked) return;
  const lang = languages[languageIndex];
  document.documentElement.lang = lang;
  document.title = t('pageTitle');
  if (languageSelect) languageSelect.value = lang;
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
  if (cardGrid) posts.unshift(...previewPosts.map(post => ({ ...post, likes: 0, titles: [post.title], bodies: [post.body] })));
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

const topicParam = selected.get('topic');
session.topic = topics.find(topic => topicParam === topic || phrases[topic].includes(topicParam)) || '';
session.query = (selected.get('q') || '').trim().slice(0, 128);
renderLocale();
if (cardGrid && backTop) addEventListener('scroll', showBackToTop, { passive: true });
recordPostView();
if (postDetail && location.hash === '#discussion') {
  requestAnimationFrame(() => document.querySelector('#discussion')?.scrollIntoView());
}
addEventListener('pageshow', event => {
  if (event.persisted) {
    if (desktopSearchPanel) desktopSearchPanel.hidden = true;
    restoreDemoState();
    renderLocale();
    recordPostView();
  }
});
languageSelect?.addEventListener('change', () => {
  languageIndex = languages.indexOf(languageSelect.value);
  document.querySelector('.account').open = false;
  renderLocale();
  updateURL();
});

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
  });
  narrowSearch.addEventListener('change', closePanel);
}

if (searchContent) {
  searchForm.elements.q.addEventListener('input', () => {
    searchForm.querySelector('[data-clear-query]').hidden = !searchForm.elements.q.value;
  });
}

document.addEventListener('click', event => {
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
    currentActions().searches.clear();
    saveDemoState();
    if (searchContent) renderSearch();
    else desktopSearchPanel.innerHTML = searchStart();
    searchForm.elements.q.focus();
  }
  if ('close' in data) dialog.close();
  if (data.open) openView(data.open);
  if (data.tab || data.topic || data.disciplineFilter) {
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
    renderPage();
    updateURL();
    if (fromDisciplinePicker) disciplineTrigger.focus();
    if (wasInFeed) {
      const selectedFilter = data.disciplineFilter ? disciplineTabs : document.querySelector('.feed-tabs');
      selectedFilter.querySelector('[aria-pressed="true"]').focus();
    }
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
  if (data.image) {
    const image = postImages[data.image];
    dialogView(t(image.title), '<div class="post-image-full">' + picture(image) + '</div>');
  }
  if ('uploadedImage' in data) {
    const image = button.querySelector('img').getAttribute('src');
    const number = Number(data.uploadedImage) + 1;
    dialogView(sampleCount('uploadedPhotoNumber', number), '<div class="post-image-full">' + previewImageTag(image) + '</div>');
  }
});

document.addEventListener('submit', event => {
  if (event.target.matches('.preview-compose')) {
    event.preventDefault();
    publishPreviewPost(event.target);
    return;
  }
  if (event.target.matches('[data-search-form]')) {
    event.preventDefault();
    const query = String(new FormData(event.target).get('q')).trim().slice(0, 128);
    recordSearchQuery(query);
    location.href = paperLibrary ? paperLibraryURL(query, false, libraryJournal, libraryIssue, libraryYear) : searchURL(query, searchContent ? searchType : 'all');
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
});

document.addEventListener('keydown', event => {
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
});

dialog?.addEventListener('close', () => {
  if (!dialog.open) dialogContent.replaceChildren();
});
