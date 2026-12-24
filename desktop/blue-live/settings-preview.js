function renderPreviewSettings(context) {
  const query = new URLSearchParams(location.search);
  const languageNames = {'zh-Hans':'简体中文', 'zh-Hant':'繁體中文', en:'English'};
  const language = Object.hasOwn(languageNames,query.get('lang')) ? query.get('lang') : 'zh-Hans';
  const panels = ['account','privacy','directPolicy','language','recommendations','notifications','searchHistory','help','about','signedOut'];
  const panel = panels.includes(query.get('panel')) ? query.get('panel') : '';
  const profileSections = ['research','posts','saved','liked','history'];
  const previousSection = profileSections.includes(query.get('from')) ? query.get('from') : '';
  const fromMore = query.get('from') === 'more';
  const locale = {
    'zh-Hans': {
      logout:'退出账号', logoutConfirm:'确认退出账号？', cancel:'取消', logoutFailed:'暂时无法退出，请重试。',
      signedOut:'登录众音', signedOutNote:'你已退出账号。', startPreview:'开启新的本地试用', startFailed:'暂时无法开启试用，请重试。',
      title:'设置', backHome:'返回发现页', backProfile:'返回我的主页', backSettings:'返回设置', accountGroup:'账号',
      connectionPrivacy:'关注与粉丝列表仅自己可见', connectionPrivacyHint:'此设置仅适用于当前身份。',
      preferences:'使用偏好', account:'账号与身份', privacy:'隐私与可见范围',
      language:'界面语言', about:'关于我们', currentIdentity:'当前身份',
      recommendations:'推荐偏好', searchHistory:'最近搜索', help:'使用帮助', dataGroup:'浏览数据', supportGroup:'帮助与关于',
      personalize:'个性化推荐', recommendationNotes:'这项设置只影响当前身份的「推荐」。关闭后，推荐帖子会按发布时间排序。',
      notifications:'通知设置', messageNotices:'消息', commentNotices:'评论与回复', likeNotices:'点赞', messageNoticeHint:'私信和群消息',
      notificationNotes:'开关只影响当前身份的站内提醒。关闭后，仍可在「消息」页查看记录。',
      directPolicy:'私信权限', directPolicyTitle:'谁可以向我发起私信', policyNotes:'每个身份单独设置。对方发来第一条私信后，需要等你回复才能继续发送。',
      ANYONE:'所有人（含陌生人）', FOLLOWERS:'关注我的人', MUTUAL:'仅互关用户',
      historyNotes:'这里可以清除当前身份在此浏览器里的最近搜索。', clearSearches:'清除最近搜索', historyEmpty:'没有最近搜索',
      historyCount:'{count} 条最近搜索', cleared:'最近搜索已清除。', saveFailed:'暂时无法保存，请重试。',
      helpNotes:['在「我」页右上角可切换身份。进入对应身份的「编辑资料」，保存后会回到个人主页。','在「论文」页可按题名、作者或 DOI 搜索，也可以从期刊封面进入往期目录。'],
      reading:'正在读取身份…', unavailable:'暂时无法读取身份。', academic:'学术身份', community:'社区身份',
      accountNotes:'资料、消息和互动按当前身份显示。可在「我」页右上角切换身份。',
      privacyNotes:['学术身份和社区身份各有独立的公开主页，其他用户看不到它们之间的关联。',
        '「我」页的收藏、赞过和浏览记录仅自己可见，并按当前身份分别保存。'],
      aboutNotes:'众音是面向科研人员的学术社区。在这里可以分享科研经验、查看论文题录，并与同行讨论。',
    },
    'zh-Hant': {
      logout:'登出帳號', logoutConfirm:'確定登出帳號？', cancel:'取消', logoutFailed:'暫時無法登出，請重試。',
      signedOut:'登入眾音', signedOutNote:'你已登出帳號。', startPreview:'開始新的本機試用', startFailed:'暫時無法開始試用，請重試。',
      title:'設定', backHome:'返回發現頁', backProfile:'返回我的主頁', backSettings:'返回設定', accountGroup:'帳號',
      connectionPrivacy:'關注與粉絲列表僅自己可見', connectionPrivacyHint:'此設定僅適用於目前身分。',
      preferences:'使用偏好', account:'帳號與身分', privacy:'隱私與可見範圍',
      language:'介面語言', about:'關於我們', currentIdentity:'目前身分',
      recommendations:'推薦偏好', searchHistory:'最近搜尋', help:'使用說明', dataGroup:'瀏覽資料', supportGroup:'說明與關於',
      personalize:'個人化推薦', recommendationNotes:'這項設定只影響目前身分的「推薦」。關閉後，推薦貼文會按發佈時間排序。',
      notifications:'通知設定', messageNotices:'訊息', commentNotices:'留言與回覆', likeNotices:'點讚', messageNoticeHint:'私訊和群組訊息',
      notificationNotes:'開關只影響目前身分的站內通知。關閉後，仍可在「訊息」頁查看紀錄。',
      directPolicy:'私訊權限', directPolicyTitle:'誰可以向我發起私訊', policyNotes:'每個身分分開設定。對方傳來第一則私訊後，需要等你回覆才能繼續傳送。',
      ANYONE:'所有人（含陌生人）', FOLLOWERS:'追蹤我的人', MUTUAL:'僅互相追蹤的使用者',
      historyNotes:'這裡可以清除目前身分在此瀏覽器裡的最近搜尋。', clearSearches:'清除最近搜尋', historyEmpty:'沒有最近搜尋',
      historyCount:'{count} 筆最近搜尋', cleared:'最近搜尋已清除。', saveFailed:'暫時無法儲存，請重試。',
      helpNotes:['在「我」頁右上角可以切換身分。進入對應身分的「編輯資料」，儲存後會回到個人主頁。','在「論文」頁可按題名、作者或 DOI 搜尋，也可以從期刊封面進入往期目錄。'],
      reading:'正在讀取身分…', unavailable:'暫時無法讀取身分。', academic:'學術身分', community:'社群身分',
      accountNotes:'資料、訊息和互動會依目前身分顯示。可在「我」頁右上角切換身分。',
      privacyNotes:['學術身分和社群身分各有獨立的公開主頁，其他使用者看不到兩者之間的關聯。',
        '「我」頁的收藏、按讚過和瀏覽紀錄僅自己可見，並依目前身分分別保存。'],
      aboutNotes:'眾音是面向研究人員的學術社群。在這裡可以分享研究經驗、查看論文題錄，並與同儕討論。',
    },
    en: {
      logout:'Sign out', logoutConfirm:'Sign out of your account?', cancel:'Cancel', logoutFailed:'Could not sign out. Try again.',
      signedOut:'Sign in to Joincept', signedOutNote:'You’re signed out.', startPreview:'Start a new local preview', startFailed:'Could not start the preview. Try again.',
      title:'Settings', backHome:'Back to Discover', backProfile:'Back to my profile', backSettings:'Back to Settings', accountGroup:'Account',
      connectionPrivacy:'Keep following and followers private', connectionPrivacyHint:'This setting applies to your active identity.',
      preferences:'Preferences', account:'Account and identity', privacy:'Privacy and visibility',
      language:'Interface language', about:'About us', currentIdentity:'Active identity',
      recommendations:'Recommendations', searchHistory:'Recent searches', help:'Help', dataGroup:'Browsing data', supportGroup:'Help and about',
      personalize:'Personalized recommendations', recommendationNotes:'This affects the For You feed for your active identity. Turn it off to see recommended posts in publication order.',
      notifications:'Notifications', messageNotices:'Messages', commentNotices:'Comments & replies', likeNotices:'Likes', messageNoticeHint:'Direct and group messages',
      notificationNotes:'These switches apply to in-app alerts for your active identity. Your history is still available in Messages.',
      directPolicy:'Direct message privacy', directPolicyTitle:'Who can start a conversation with me', policyNotes:'Each identity has its own setting. People can send one message before you reply.',
      ANYONE:'Everyone', FOLLOWERS:'People who follow me', MUTUAL:'Mutual follows only',
      historyNotes:'Clear recent searches stored in this browser for your active identity.', clearSearches:'Clear recent searches', historyEmpty:'No recent searches',
      historyCount:'{count} recent searches', cleared:'Recent searches cleared.', saveFailed:'Could not save. Please try again.',
      helpNotes:['Switch identities from the top of the Me page. Edit and save a profile to return to its updated page.','Search Papers by title, author, or DOI, or open a journal cover to browse past issues.'],
      reading:'Loading identity…', unavailable:'Could not load your identity.', academic:'Academic identity', community:'Community identity',
      accountNotes:'Your profile, messages, and activity follow your active identity. Switch identities from the top of the Me page.',
      privacyNotes:['Your academic and community identities have separate public profiles. Other members cannot see how those profiles are linked.',
        'Your bookmarks, liked posts, and browsing history on the Me page are private and stored separately for each identity.'],
      aboutNotes:'Joincept is an academic community for sharing research experience, browsing paper records, and discussing work with peers.',
    },
  }[language];
  const glyphs = {
    account:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
    privacy:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    language:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4a12 12 0 0 1 0 16 12 12 0 0 1 0-16Z"/>',
    recommendations:'<path d="M12 3v4m0 10v4M3 12h4m10 0h4"/><circle cx="12" cy="12" r="6"/>',
    notifications:'<path d="M10 21h4m-8-7V9a6 6 0 0 1 12 0v5l2 3H4l2-3Z"/>',
    directPolicy:'<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 9 9 0 0 1-3.2-.6L5 20l1.3-4A7.5 7.5 0 1 1 20 11.5Z"/>',
    searchHistory:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    help:'<circle cx="12" cy="12" r="8"/><path d="M9.5 10a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1-1.5 2m0 2h.01"/>',
    about:'<circle cx="12" cy="12" r="8"/><path d="M12 11v5m0-8h.01"/>',
    next:'<path d="m9 6 6 6-6 6"/>',
    check:'<path d="m5 12 4 4 10-10"/>',
  };
  const icon = (name, className = '') => '<svg class="' + className + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + glyphs[name] + '</svg>';

  function settingsURL(nextPanel = '', nextLanguage = language) {
    const params = new URLSearchParams({lang:nextLanguage,layout:'board-grid'});
    if (fromMore || previousSection) params.set('from',fromMore ? 'more' : previousSection);
    if (nextPanel) params.set('panel',nextPanel);
    return '/settings.html?' + params;
  }

  function settingsExitURL() {
    const params = new URLSearchParams({lang:language,layout:'board-grid'});
    if (previousSection) params.set('section',previousSection);
    return (fromMore ? '/index.html?' : '/me.html?') + params;
  }

  function item(id) {
    return '<li><a class="settings-row" href="' + settingsURL(id) + '">' +
      icon(id,'settings-leading') + '<span>' + locale[id] + '</span><span class="settings-value">' +
      (id === 'language' ? languageNames[language] : '') + '</span>' + icon('next','settings-next') + '</a></li>';
  }

  function group(heading, entries) {
    return '<section class="settings-group">' + (heading ? '<h2>' + heading + '</h2>' : '') +
      '<ul class="settings-list">' + entries.map(item).join('') + '</ul></section>';
  }

  async function readCurrentSettings(response) {
    if (!response.ok || !context) throw new Error('Identity unavailable');
    const value = await response.json();
    if (value.identityId !== context.current.id || value.revision !== context.revision) throw new Error('Identity changed');
    return value;
  }

  function showActiveIdentity(target) {
    if (!context) { target.textContent = locale.unavailable; return; }
    const {current} = context;
    const kind = current.kind === 'ACADEMIC' ? locale.academic : locale.community;
    target.textContent = current.name ? kind + ' · ' + current.name : kind;
  }

  async function settingsProfile() {
    return readCurrentSettings(await fetch('/preview-api/me/profile',{cache:'no-store'}));
  }

  async function wireRecommendations() {
    const toggle = content.querySelector('input');
    const feedback = content.querySelector('[role="status"]');
    try {
      const {identityId, revision, personalizedDiscovery} = await settingsProfile();
      let saved = personalizedDiscovery;
      toggle.checked = saved;
      toggle.disabled = false;
      toggle.addEventListener('change', async () => {
        toggle.disabled = true;
        feedback.textContent = '';
        try {
          const response = await fetch('/preview-api/discovery/preference',{
            method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({active:toggle.checked,expectedIdentity:identityId,expectedRevision:revision}),
          });
          if (!response.ok) throw new Error('Preference unavailable');
          saved = toggle.checked;
        } catch {
          toggle.checked = saved;
          feedback.textContent = locale.saveFailed;
        } finally {
          toggle.disabled = false;
        }
      });
    } catch {
      feedback.textContent = locale.unavailable;
    }
  }

  function toggleRow(label, name, hint = '') {
    return '<label class="settings-toggle-row"><span>' + label +
      (hint ? '<small>' + hint + '</small>' : '') + '</span><input type="checkbox" role="switch" name="' +
      name + '" aria-label="' + label + '" disabled></label>';
  }

  async function wireConnectionPrivacy() {
    const path = '/preview-api/profiles/connection-privacy';
    const heading = content.querySelector('.settings-notification-identity');
    const badge = heading.querySelector('strong');
    const toggle = content.querySelector('input');
    const feedback = content.querySelector('[role="status"]');
    try {
      const response = await fetch(path,{cache:'no-store'});
      if (!response.ok) throw new Error();
      const {identityId,revision,kind,enabled} = await readCurrentSettings(response);
      let saved = enabled;
      heading.dataset.kind = kind.toLowerCase();
      badge.textContent = kind === 'ACADEMIC' ? locale.academic : locale.community;
      toggle.checked = saved;
      toggle.disabled = false;
      toggle.addEventListener('change',async () => {
        toggle.disabled = true;
        feedback.textContent = '';
        try {
          const response = await fetch(path,{
            method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({enabled:toggle.checked,expectedIdentity:identityId,expectedRevision:revision}),
          });
          if (!response.ok) throw new Error();
          saved = toggle.checked;
        } catch {
          toggle.checked = saved;
          feedback.textContent = locale.saveFailed;
        } finally {
          toggle.disabled = false;
        }
      });
    } catch {
      badge.textContent = locale.unavailable;
    }
  }

  async function wireNotifications() {
    const heading = content.querySelector('.settings-notification-identity');
    const badge = heading.querySelector('strong');
    const feedback = content.querySelector('[role="status"]');
    try {
      const response = await fetch('/preview-api/notifications/preferences', {cache:'no-store'});
      if (!response.ok) throw new Error('Notifications unavailable');
      const {identityId, revision, preferences, kind} = await readCurrentSettings(response);
      heading.dataset.kind = kind.toLowerCase();
      badge.textContent = kind === 'ACADEMIC' ? locale.academic : locale.community;
      for (const toggle of content.querySelectorAll('input')) {
        const category = toggle.name;
        toggle.checked = preferences[category];
        toggle.disabled = false;
        toggle.addEventListener('change', async () => {
          const enabled = toggle.checked;
          toggle.disabled = true;
          feedback.textContent = '';
          try {
            const saved = await fetch('/preview-api/notifications/preferences',{
              method:'POST',headers:{'Content-Type':'application/json'},
              body:JSON.stringify({category,enabled,expectedIdentity:identityId,expectedRevision:revision}),
            });
            if (!saved.ok) throw new Error('Preference unavailable');
            preferences[category] = enabled;
          } catch {
            toggle.checked = preferences[category];
            feedback.textContent = locale.saveFailed;
          } finally {
            toggle.disabled = false;
          }
        });
      }
    } catch {
      badge.textContent = locale.unavailable;
    }
  }

  async function wireDirectPolicy() {
    const identity = content.querySelector('.settings-notification-identity');
    const inputs = [...content.querySelectorAll('input')];
    const feedback = content.querySelector('[role="status"]');
    function select(policy) { inputs.forEach(input=>{input.checked = input.value === policy;}); }
    try {
      const response = await fetch('/preview-api/messages/preferences',{cache:'no-store'});
      if (!response.ok) throw new Error('Preference unavailable');
      const {identityId,revision,kind,policy} = await readCurrentSettings(response);
      identity.dataset.kind = kind.toLowerCase();
      identity.querySelector('strong').textContent = kind === 'ACADEMIC' ? locale.academic : locale.community;
      let current = policy;
      select(current);
      for (const input of inputs) {
        input.disabled = false;
        input.addEventListener('change', async () => {
          feedback.textContent = '';
          inputs.forEach(option=>{option.disabled = true;});
          try {
            const saved = await fetch('/preview-api/messages/preferences',{
              method:'POST',headers:{'Content-Type':'application/json'},
              body:JSON.stringify({policy:input.value,expectedIdentity:identityId,expectedRevision:revision}),
            });
            if (!saved.ok) throw new Error('Preference unavailable');
            current = input.value;
          } catch {
            select(current);
            feedback.textContent = locale.saveFailed;
          } finally {
            inputs.forEach(option=>{option.disabled = false;});
          }
        });
      }
    } catch {
      identity.querySelector('strong').textContent = locale.unavailable;
    }
  }

  async function wireSearchHistory() {
    const button = content.querySelector('button');
    const feedback = content.querySelector('[role="status"]');
    try {
      const {identityId} = await settingsProfile();
      const key = 'joincept-preview:recent-searches:' + identityId;
      const saved = JSON.parse(localStorage.getItem(key));
      const count = Array.isArray(saved) ? saved.length : 0;
      feedback.textContent = count ? locale.historyCount.replace('{count}',String(count)) : locale.historyEmpty;
      button.disabled = !count;
      button.addEventListener('click', () => {
        try {
          localStorage.removeItem(key);
          button.disabled = true;
          feedback.textContent = locale.cleared;
        } catch {
          feedback.textContent = locale.saveFailed;
        }
      });
    } catch {
      feedback.textContent = locale.unavailable;
    }
  }

  const previous = document.getElementById('settings-content');
  if (previous.dataset.staticView === location.search) return;
  const content = previous.cloneNode(false);
  if (['','about','help','language'].includes(panel)) content.dataset.staticView = location.search;
  previous.replaceWith(content);
  const heading = panel ? locale[panel] : locale.title;
  document.documentElement.lang = language;
  document.title = heading + ' · Joincept';
  document.getElementById('settings-title').textContent = heading;
  const back = document.querySelector('.settings-back');
  back.href = panel ? settingsURL() : settingsExitURL();
  back.setAttribute('aria-label',panel ? locale.backSettings : fromMore ? locale.backHome : locale.backProfile);
  async function submitSession(path, data, button, status, failed, destination) {
    button.disabled = true;
    status.textContent = '';
    try {
      const response = await fetch('/preview-api/session' + path,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
      });
      if (!response.ok) throw new Error();
      location.replace(destination);
    } catch {
      status.textContent = failed;
      button.disabled = false;
    }
  }

  if (panel === 'signedOut') {
    back.hidden = true;
    const notice = query.get('reason') === 'session' ? {
      'zh-Hans':'当前试用会话无法验证。你可以自行选择是否开启新的试用。',
      'zh-Hant':'目前的試用工作階段無法驗證。你可以自行選擇是否開始新的試用。',
      en:'Your preview session could not be verified. You can choose whether to start a new one.'
    }[language] : locale.signedOutNote;
    content.innerHTML = '<p class="settings-detail">' + notice + '</p>' +
      '<button type="button" class="settings-action">' + locale.startPreview +
      '</button><p class="settings-feedback" role="status"></p>';
    const button = content.querySelector('button');
    const discoverURL = '/?' + new URLSearchParams({layout:'board-grid',lang:language});
    button.onclick = () => void submitSession('',{startPreview:true},button,content.querySelector('[role="status"]'),locale.startFailed,discoverURL);
  } else if (panel === 'language') {
    content.innerHTML = '<ul class="settings-list">' + Object.entries(languageNames).map(([id,name]) =>
      '<li><a class="settings-row settings-choice" lang="' + id + '" href="' + settingsURL('language',id) + '"' +
      (id === language ? ' aria-current="true"' : '') + '><span>' + name + '</span>' +
      (id === language ? icon('check') : '') + '</a></li>').join('') + '</ul>';
  } else if (panel === 'account') {
    content.innerHTML = '<dl class="settings-identity"><dt>' + locale.currentIdentity + '</dt><dd aria-live="polite">' +
      locale.reading + '</dd></dl><p class="settings-detail">' + locale.accountNotes + '</p>';
    showActiveIdentity(content.querySelector('dd'));
  } else if (panel === 'recommendations') {
    content.innerHTML = toggleRow(locale.personalize,'recommendations') + '<p class="settings-detail">' +
      locale.recommendationNotes + '</p><p class="settings-feedback" role="status"></p>';
    void wireRecommendations();
  } else if (panel === 'notifications') {
    content.innerHTML = '<div class="settings-notification-identity"><span>' + locale.currentIdentity +
      '</span><strong aria-live="polite">' + locale.reading + '</strong></div><div class="settings-notification-switches">' +
      toggleRow(locale.messageNotices,'messages',locale.messageNoticeHint) + toggleRow(locale.commentNotices,'comments') +
      toggleRow(locale.likeNotices,'likes') + '</div><p class="settings-detail">' + locale.notificationNotes +
      '</p><p class="settings-feedback" role="status"></p>';
    void wireNotifications();
  } else if (panel === 'directPolicy') {
    content.innerHTML = '<div class="settings-notification-identity"><span>' + locale.currentIdentity +
      '</span><strong aria-live="polite">' + locale.reading + '</strong></div><fieldset class="settings-policy">' +
      '<legend>' + locale.directPolicyTitle + '</legend><div class="settings-list">' +
      ['ANYONE','FOLLOWERS','MUTUAL'].map(policy=>'<label><span>' + locale[policy] +
        '</span><input type="radio" name="directPolicy" value="' + policy + '" disabled></label>').join('') +
      '</div></fieldset><p class="settings-detail">' + locale.policyNotes + '</p><p class="settings-feedback" role="status"></p>';
    void wireDirectPolicy();
  } else if (panel === 'searchHistory') {
    content.innerHTML = '<p class="settings-detail">' + locale.historyNotes + '</p>' +
      '<button class="settings-action" type="button" disabled>' + locale.clearSearches +
      '</button><p class="settings-feedback" role="status"></p>';
    void wireSearchHistory();
  } else if (panel === 'privacy') {
    content.innerHTML = '<div class="settings-notification-identity"><span>' + locale.currentIdentity +
      '</span><strong aria-live="polite">' + locale.reading + '</strong></div><div class="settings-notification-switches">' +
      toggleRow(locale.connectionPrivacy,'connections',locale.connectionPrivacyHint) + '</div><p class="settings-feedback" role="status"></p>' +
      locale.privacyNotes.map(text=>'<p class="settings-detail">' + text + '</p>').join('');
    wireConnectionPrivacy();
  } else if (panel === 'help' || panel === 'about') {
    const paragraphs = panel === 'help' ? locale.helpNotes : [locale.aboutNotes];
    content.innerHTML = '<div class="settings-detail">' + paragraphs.map(value=>'<p>' + value + '</p>').join('') + '</div>';
  } else {
    content.innerHTML = group(locale.accountGroup,['account','privacy','directPolicy']) +
      group(locale.preferences,['notifications','recommendations','language']) +
      group(locale.dataGroup,['searchHistory']) + group(locale.supportGroup,['help','about']) +
      '<section class="settings-group settings-list"><button type="button" class="settings-logout" aria-haspopup="dialog">' + locale.logout +
      '</button></section><dialog class="settings-confirm" aria-labelledby="settings-confirm-title">' +
      '<h2 id="settings-confirm-title">' + locale.logoutConfirm + '</h2><div><button type="button" data-cancel autofocus>' +
      locale.cancel + '</button><button type="button" data-logout>' + locale.logout +
      '</button></div><p class="settings-feedback" role="status"></p></dialog>';
    const dialog = content.querySelector('dialog');
    content.querySelector('.settings-logout').onclick = () => dialog.showModal();
    dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
    const confirm = dialog.querySelector('[data-logout]');
    confirm.onclick = () => void submitSession('/logout',{},confirm,dialog.querySelector('[role="status"]'),locale.logoutFailed,settingsURL('signedOut'));
  }
}

if (document.getElementById('settings-content')) {
  const initialPanel = new URLSearchParams(location.search).get('panel');
  if (!initialPanel || ['about','help','language','signedOut'].includes(initialPanel)) renderPreviewSettings();
}
