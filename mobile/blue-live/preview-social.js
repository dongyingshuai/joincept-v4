const previewSocialLabels = {
  groups: ['公开群组','公開群組','Public groups'],
  mine: ['我的群组','我的群組','My groups'],
  create: ['新建群组','新增群組','Create group'],
  groupActions: ['新建或搜索','新增或搜尋','Create or search'],
  findPeople: ['搜索用户','搜尋使用者','Find people'],
  peoplePlaceholder: ['搜索昵称、姓名或机构','搜尋暱稱、姓名或機構','Search by name or institution'],
  threads: ['会话','對話','Chats'],
  pinnedShort: ['置顶','置頂','Pinned'],
  chatInfo: ['群聊信息','群聊資訊','Group information'],
  backChat: ['返回群聊','返回群聊','Back to chat'],
  chatEmpty: ['还没有消息，来打个招呼吧。','還沒有訊息，來打個招呼吧。','Say hello to start the conversation.'],
  chatUnavailable: ['无法更新群聊。','無法更新群聊。','The chat could not be updated.'],
  owner: ['群主','群主','Owner'],
  manage: ['群组设置','群組設定','Group settings'],
  back: ['返回消息','返回訊息','Back to Messages'],
  backGroups: ['返回群组','返回群組','Back to groups'],
  groupName: ['群组名称','群組名稱','Group name'],
  groupDescription: ['群组简介','群組簡介','Description'],
  topic: ['群组主题','群組主題','Topic'],
  access: ['加入方式','加入方式','Joining'],
  PUBLIC: ['公开加入','公開加入','Open to join'],
  APPLY: ['申请加入','申請加入','Approval required'],
  PRIVATE: ['仅限邀请','僅限邀請','Invite only'],
  join: ['加入群组','加入群組','Join group'],
  request: ['申请加入','申請加入','Request to join'],
  pending: ['已申请加入','已申請加入','Request pending'],
  member: ['已加入','已加入','Joined'],
  leave: ['退出群组','退出群組','Leave group'],
  people: ['{n} 位成员','{n} 位成員','{n} members'],
  searchGroups: ['搜索群名、主题或简介','搜尋群名、主題或簡介','Search group name, topic, or description'],
  emptyGroups: ['没有找到群组。','沒有找到群組。','No groups found.'],
  applications: ['入群申请','入群申請','Join requests'],
  approve: ['同意','同意','Approve'],
  reject: ['拒绝','拒絕','Decline'],
  discussions: ['群内讨论','群內討論','Group discussions'],
  newDiscussion: ['发起讨论','發起討論','Start a discussion'],
  title: ['标题','標題','Title'],
  body: ['正文','正文','Body'],
  noDiscussions: ['还没有群内讨论。','還沒有群內討論。','No group discussions yet.'],
  message: ['发私信','發私訊','Message'],
  backDirect: ['返回私信','返回私訊','Back to conversation'],
  directOptions: ['私信选项','私訊選項','Conversation options'],
  directSettings: ['聊天设置','聊天設定','Conversation settings'],
  backDirectSettings: ['返回聊天设置','返回聊天設定','Back to conversation settings'],
  viewContact: ['查看对方主页','查看對方主頁','View profile'],
  contactFollows: ['对方已关注你','對方已關注你','Follows you'],
  contactUnfollowed: ['对方尚未关注你','對方尚未關注你','Does not follow you'],
  userFollow: ['关注','關注','Follow'],
  userFollowBack: ['回关','回關','Follow back'],
  userFollowing: ['已关注','已關注','Following'],
  mutualFollow: ['互相关注','互相關注','Following each other'],
  searchChat: ['查找聊天内容','查找聊天內容','Find messages'],
  searchChatHint: ['搜索这段对话里的关键词','搜尋這段對話中的關鍵字','Search this conversation'],
  noChatMatch: ['没有找到匹配的消息','沒有找到符合的訊息','No matching messages'],
  pinned: ['置顶聊天','置頂聊天','Pin conversation'],
  muted: ['消息免打扰','訊息勿擾','Mute notifications'],
  blocked: ['加入黑名单','加入黑名單','Block contact'],
  blocked_contact: ['已加入黑名单，解除后可以继续发送。','已加入黑名單，解除後可以繼續傳送。','Unblock this contact to send messages.'],
  contact_unavailable: ['暂时无法向该用户发送私信。','暫時無法向該使用者傳送私訊。','You can’t message this contact right now.'],
  report: ['举报','檢舉','Report'],
  reportChat: ['举报私信','檢舉私訊','Report a message'],
  selectReportMessage: ['选择对方发来的消息','選擇對方傳來的訊息','Select a message from this contact'],
  noReportMessage: ['当前会话没有可以举报的收到消息。','目前對話沒有可以檢舉的收到訊息。','There are no received messages to report.'],
  reportReason: ['说明举报原因','說明檢舉原因','Explain why you’re reporting this'],
  reportSent: ['举报已提交。','檢舉已提交。','Report submitted.'],
  groupDetails: ["群聊资料", "群聊資料", "Group details"],
  groupMembers: ["群成员", "群組成員", "Group members"],
  groupInvite: ["邀请好友", "邀請好友", "Invite people"],
  groupMute: ["免打扰设置", "勿擾設定", "Mute notifications"],
  groupMuted: ["已免打扰", "已設為勿擾", "Notifications muted"],
  groupHistory: ["聊天记录", "聊天紀錄", "Chat history"],
  groupNickname: ["我在本群的昵称", "我在本群的暱稱", "My group nickname"],
  groupRemark: ["群备注", "群組備註", "Group alias"],
  notSet: ["未设置", "未設定", "Not set"],
  groupRules: ["群聊公约", "群聊公約", "Group rules"],
  groupConduct: ["请围绕群主题交流，尊重其他成员。分享资料时注明出处，并保护他人的个人信息。", "請圍繞群組主題交流，尊重其他成員。分享資料時註明出處，並保護他人的個人資訊。", "Keep discussions relevant and respectful. Credit sources and protect other members’ personal information."],
  groupAnnouncement: ["群公告", "群公告", "Group announcement"],
  groupLeave: ["删除并退出", "刪除並退出", "Remove and leave"],
  groupClearNote: ["清空后，之前的消息会从你的群聊记录和搜索结果中隐藏。", "清空後，先前的訊息會從你的群聊紀錄和搜尋結果中隱藏。", "Earlier messages will be hidden from your chat history and search results."],
  groupLeaveNote: ["退出后，这个群聊将从当前身份的消息列表移除。", "退出後，這個群聊會從目前身分的訊息列表移除。", "The group will be removed from this identity’s inbox."],
  transfer_needed: ["请先移交群主后再退出。", "請先移交群主後再退出。", "Transfer ownership before leaving."],
  groupLink: ["群组链接", "群組連結", "Group link"],
  copyLink: ["复制链接", "複製連結", "Copy link"],
  linkCopied: ["已复制群组链接。", "已複製群組連結。", "Group link copied."],
  copyManually: ["请选择链接并复制。", "請選取連結並複製。", "Select and copy the link."],
  inviteManagers: ["请联系群主或管理员发送邀请。", "請聯絡群主或管理員傳送邀請。", "Ask an owner or admin to send an invitation."],
  sendInvite: ["邀请", "邀請", "Invite"],
  inviteSent: ["已邀请", "已邀請", "Invited"],
  groupInvitations: ["群聊邀请", "群聊邀請", "Group invitations"],
  clearChat: ['清空聊天记录','清空聊天紀錄','Clear conversation'],
  clearChatPrompt: ['清空当前身份看到的聊天记录？','清空目前身分看到的聊天紀錄？','Clear this identity’s chat history?'],
  clearChatNote: ['这会从你的会话和聊天搜索中清除现有消息。对方仍可以查看自己的记录。','這會從你的對話和聊天搜尋中清除現有訊息。對方仍可查看自己的紀錄。','This clears existing messages from your conversation and search. The other person keeps their copy.'],
  clearChatConfirm: ['清空','清空','Clear'],
  cancel: ['取消','取消','Cancel'],
  emoji: ['表情','表情','Emoji'],
  waitingPlaceholder: ['等待对方回复','等待對方回覆','Waiting for a reply'],
  blockedPlaceholder: ['暂时无法发送','暫時無法傳送','Sending unavailable'],
  me: ['我','我','Me'],
  newMessage: ['输入消息','輸入訊息','Write a message'],
  send: ['发送','傳送','Send'],
  noMessages: ['还没有私信记录。','還沒有私訊紀錄。','No messages yet.'],
  messagesUnavailable: ['暂时无法加载消息。','暫時無法載入訊息。','Messages could not be loaded.'],
  groupUnavailable: ['暂时无法打开群组。','暫時無法開啟群組。','This group could not be opened.'],
  first_message: ['对方回复前，你可以先发一条私信。','對方回覆前，你可以先傳一則私訊。','You can send one message before they reply.'],
  awaiting_reply: ['已发送一条私信，等对方回复后可以继续聊。','已傳送一則私訊，等對方回覆後就可以繼續聊。','You’ve sent one message. You can continue when they reply.'],
  follow_required: ['关注对方后可以发私信。','關注對方後可以發私訊。','Follow this person to send a message.'],
  mutual_required: ['对方只接收互关用户的私信。','對方只接收互相關注的使用者私訊。','This person only accepts messages from mutual follows.'],
  self: ['当前身份无法向该主页发送私信。','目前身分無法向該主頁發送私訊。','Messaging is unavailable for this profile.'],
  tryAgain: ['暂时无法完成，请重试。','暫時無法完成，請重試。','Could not complete this action. Try again.'],
  more: ['加载更多','載入更多','Load more'],
  older: ['查看更早的消息','查看較早的訊息','Show older messages'],
  save: ['保存设置','儲存設定','Save settings'],
};

function previewGroupEntries(url, peopleURL, languageIndex) {
  return [
    {text:previewSocialLabels.create[languageIndex], icon:'plus', href:url({view:'groups',create:'1'})},
    {text:previewSocialLabels.groups[languageIndex], icon:'users', href:url({view:'groups'})},
    {text:previewSocialLabels.findPeople[languageIndex], icon:'search', href:peopleURL},
  ];
}

function renderPreviewSocial({container, service, selected, url, translate, avatarFor, profileLink, icon, languageIndex, signal, alive}) {
  const say = key => previewSocialLabels[key]?.[languageIndex] ?? translate(key);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const format = value => new Intl.NumberFormat(['zh-Hans','zh-Hant','en'][languageIndex]).format(value);
  const href = params => escape(url(params));
  const groupHref = group => href({view:'groups',group});
  const contactHref = contact => href({contact});
  const createLink = '<a class="social-primary social-button" href="' + href({view:'groups',create:'1'}) + '">' + say('create') + '</a>';
  const back = '<a class="social-back" href="' + href({}) + '">' + say('back') + '</a>';
  const backGroups = '<a class="social-back" href="' + href({view:'groups'}) + '">' + say('backGroups') + '</a>';
  const sender = service.active.context.current;
  const own = sender.id;
  const narrow = matchMedia('(max-width: 650px)');
  const view = selected.get('view');
  const groupId = selected.get('group');
  const contactId = selected.get('contact');
  const directPanel = ['settings','search','report'].includes(selected.get('chat')) ? selected.get('chat') : '';
  const directPanelHref = chat => href({contact:contactId,chat});
  const feedback = '<p class="social-feedback" role="status"></p>';

  function action(form, command, payload, done) {
    let pending = false;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = event.submitter ?? form.querySelector('button');
      if (!button || button.disabled || pending) return;
      const values = Object.fromEntries(new FormData(form, event.submitter));
      pending = true;
      button.disabled = true;
      const output = form.querySelector('.social-feedback');
      if (output) output.textContent = '';
      try {
        const result = await service.socialWrite(command, {...values,...payload});
        if (alive()) await done(result);
      } catch (error) {
        if (alive() && output) output.textContent = say(Object.hasOwn(previewSocialLabels,error.code) ? error.code : 'tryAgain');
      } finally {
        pending = false;
        button.disabled = false;
      }
    });
  }

  const groupAvatar = () => '<span class="avatar social-group-avatar" aria-hidden="true">' + icon('users') + '</span>';

  function groupRow(group) {
    return '<a class="message-row" href="' + groupHref(group.id) + '">' + groupAvatar() +
      '<span><span class="message-thread-title"><strong>' + escape(group.name) + '</strong><small class="message-thread-type">' +
      say(group.visibility) + '</small></span><span class="social-snippet">' + escape(group.description) + '</span></span>' + icon('chevron') + '</a>';
  }

  function groupForm(group) {
    return '<form class="social-form" data-group-editor><label>' + say('groupName') + '<input name="name" minlength="2" maxlength="80" required value="' +
      escape(group?.name) + '"></label><label>' + say('groupDescription') + '<textarea name="description" maxlength="1000" required>' +
      escape(group?.description) + '</textarea></label><label>' + say('topic') + '<input name="topic" maxlength="32" required value="' +
      escape(group?.topic) + '"></label><label>' + say('access') + '<select name="visibility">' +
      ['PUBLIC','APPLY',...(group?.visibility === 'PRIVATE' ? ['PRIVATE'] : [])].map(kind =>
        '<option value="' + kind + '"' + (kind === group?.visibility ? ' selected' : '') + '>' + say(kind) + '</option>').join('') +
      '</select></label><button class="social-primary" type="submit">' + say(group ? 'save' : 'create') + '</button>' + feedback + '</form>';
  }

  async function renderDirectory() {
    const mine = selected.get('mine') === '1';
    const query = selected.get('q') ?? '';
    const links = [{label:'groups', params:{view:'groups'}},{label:'mine', params:{view:'groups',mine:'1'}}];
    container.innerHTML = back + '<div class="social-toolbar">' + links.map(({label,params},index) =>
      '<a class="social-button" href="' + href(params) + '"' + (Number(mine) === index ? ' aria-current="page"' : '') + '>' +
      say(label) + '</a>').join('') + createLink + '</div>' +
      '<form class="social-query"><input type="search" name="q" placeholder="' + escape(say('searchGroups')) +
      '" aria-label="' + escape(say('searchGroups')) + '" maxlength="100" value="' + escape(query) + '">' +
      '<button class="social-primary" type="submit">' + say('search') + '</button></form><div class="social-results"></div>';
    const results = container.querySelector('.social-results');
    container.querySelector('.social-query').addEventListener('submit', event => {
      event.preventDefault();
      location.href = url({view:'groups',mine:mine ? '1' : '',q:event.target.elements.q.value.trim()});
    });
    const renderPage = async before => {
      const page = await service.socialRead('groups',{mine:mine ? '1' : '0',q:query,...(before && {before})});
      if (!alive()) return;
      results.querySelector('[data-groups-more]')?.remove();
      results.insertAdjacentHTML('beforeend',page.items.map(group=>groupRow(group)).join('') ||
        '<p class="message-empty">' + say('emptyGroups') + '</p>');
      if (page.next) {
        results.insertAdjacentHTML('beforeend','<button class="social-button" type="button" data-groups-more>' + say('more') + '</button>');
        results.querySelector('[data-groups-more]').onclick = async event => {
          event.target.disabled = true;
          try { await renderPage(page.next); }
          catch { event.target.disabled = false; }
        };
      }
    };
    await renderPage();
  }

  async function renderGroup() {
    const detail = await service.socialRead('groups/' + groupId);
    if (!alive()) return;
    const {group,current,isMember,isManager,canRead,posts,members} = detail;
    const owner = isMember && current?.role === 'OWNER';
    if (isMember && selected.get('info') !== '1' && selected.get('edit') !== '1') {
      await renderGroupChat(group,members.find(member=>member.role === 'OWNER' && member.status === 'ACTIVE')?.identity.id);
      return;
    }
    if (isMember && selected.get('info') === '1' && selected.get('groupPanel') !== 'manage') {
      renderGroupSettings(detail);
      return;
    }
    const pending = current?.status === 'PENDING' && group.visibility !== 'PUBLIC';
    const join = !isMember && !pending && group.visibility !== 'PRIVATE';
    const edit = owner && selected.get('edit') === '1';
    const details = {view:'groups',group:group.id,info:'1'};
    const returnLink = isMember ? '<a class="social-back" href="' + href(details) + '">' + say('groupDetails') + '</a>' : backGroups;
    container.innerHTML = returnLink + '<section class="social-card"><h2>' + escape(group.name) +
      '</h2><p class="social-muted">' + escape(group.topic) + ' · ' + say(group.visibility) + ' · ' +
      say('people').replace('{n}',format(group.memberCount)) + '</p><p>' + escape(group.description) + '</p>' +
      (group.announcement ? '<p class="social-muted">' + escape(group.announcement) + '</p>' : '') +
      (edit ? groupForm(group) : '<div class="social-toolbar">' +
        (owner ? '<a class="social-button" href="' + href({view:'groups',group:group.id,edit:'1'}) + '">' + say('manage') + '</a>' : '') +
        (join || (isMember && !owner) ? '<form data-membership><button class="social-button' + (join ? ' social-primary' : '') +
          '" type="submit">' + say(join ? group.visibility === 'APPLY' ? 'request' : 'join' : 'leave') + '</button>' + feedback + '</form>' : '') +
        (pending || isMember ? '<span class="social-muted">' + say(pending ? 'pending' : 'member') + '</span>' : '') +
        '</div>') + '</section>' +
      (isManager && members.some(member=>member.status==='PENDING') ? '<section class="social-card"><h3>' + say('applications') + '</h3>' +
        members.filter(member=>member.status==='PENDING').map(({identity}) =>
          '<form class="social-application" data-member="' + escape(identity.id) + '"><span>' + escape(identity.name) +
          '</span><button name="action" value="approve" type="submit">' + say('approve') +
          '</button><button name="action" value="reject" type="submit">' + say('reject') + '</button>' + feedback + '</form>').join('') + '</section>' : '') +
      (canRead ? '<section class="social-card"><h3>' + say('discussions') + '</h3><div class="social-group-posts"></div>' +
        (isMember ? '<details class="social-compose-group"><summary>' + say('newDiscussion') + '</summary>' +
        '<form class="social-form" data-group-post><label>' + say('title') + '<input name="title" required minlength="3" maxlength="160"></label>' +
        '<label>' + say('body') + '<textarea name="body" required maxlength="8000"></textarea></label><button class="social-primary" type="submit">' + say('send') + '</button>' +
        feedback + '</form></details>' : '') + '</section>' : '');
    const editor = container.querySelector('[data-group-editor]');
    if (editor) action(editor,'groups/edit',{id:group.id},()=>location.replace(url(details)));
    const membership = container.querySelector('[data-membership]');
    if (membership) action(membership,join ? 'groups/join' : 'groups/leave',{id:group.id},
      join ? renderGroup : ()=>location.replace(url({view:'groups'})));
    const postEditor = container.querySelector('[data-group-post]');
    if (postEditor) action(postEditor,'groups/posts',{id:group.id},renderGroup);
    for (const application of container.querySelectorAll('[data-member]')) {
      action(application,'groups/members/manage',{id:group.id,identityId:application.dataset.member},renderGroup);
    }
    if (canRead) renderGroupPosts(container.querySelector('.social-group-posts'),posts,detail.postsNext);
  }

  function renderGroupSettings(detail) {
    const {group,current,members,isManager} = detail;
    const panel = selected.get('groupPanel') || '';
    const chat = groupHref(group.id);
    const link = (groupPanel = '')=>href({view:'groups',group:group.id,info:'1',groupPanel});
    const groupPath = 'groups/' + group.id;
    const options = {id:group.id};
    const settingNames = {nickname:'groupNickname',remark:'groupRemark'};
    const memberCount = say('people').replace('{n}',format(group.memberCount));
    const owner = current.role === 'OWNER';
    const memberAvatar = ({identity,role}, named = false) =>
      '<a class="group-member" aria-label="' + escape(identity.name) + '" href="' + escape(profileLink(identity.id,group.id,true)) + '">' +
      avatarFor(identity) + (named ? '<span>' + escape(identity.name) + '</span>' : '') +
      (role === 'OWNER' ? '<small>' + say('owner') + '</small>' : '') + '</a>';
    const main = container.closest('main');
    main.classList.add('group-chat-view');
    const page = (title, body, backLink = link()) => {
      container.innerHTML = '<section class="direct-panel group-settings">' + directPageHeader(title,backLink,backLink === chat ? 'backChat' : 'groupDetails') +
        '<div class="direct-panel-content group-settings-content">' + body + '</div></section>';
    };
    const card = rows=>'<div class="direct-panel-card">' + rows + '</div>';
    const field = (name,label,value,maxLength,placeholder = '') =>
      '<label>' + say(label) + '<input name="' + name + '" value="' + escape(value) + '" maxlength="' +
      maxLength + '" placeholder="' + escape(placeholder) + '"></label>';
    const settingsForm = body=>'<form class="social-form group-settings-form">' + body +
      '<button class="social-button social-primary" type="submit">' + say('save') + '</button>' + feedback + '</form>';

    if (panel === 'search') {
      renderContactSearch({path:groupPath + '/chat',backLink:link(),label:'groupDetails',group:true});
      return;
    }
    if (panel === 'members') {
      page('groupMembers','<p class="group-members-count">' + memberCount + '</p><div class="group-member-list"></div>' + feedback);
      const list = container.querySelector('.group-member-list');
      const status = container.querySelector('[role="status"]');
      async function load(membersBefore) {
        status.textContent = '';
        try {
          const data = await service.socialRead(groupPath,{members:'active',...(membersBefore && {membersBefore})});
          if (!alive() || !list.isConnected) return;
          list.querySelector('button')?.remove();
          list.insertAdjacentHTML('beforeend',data.members.map(member=>memberAvatar(member,true)).join(''));
          if (data.membersNext) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'social-button';
            button.textContent = say('more');
            button.onclick = async () => {
              button.disabled = true;
              await load(data.membersNext);
              button.disabled = false;
            };
            list.append(button);
          }
        } catch { if (list.isConnected) status.textContent = say('tryAgain'); }
      }
      void load();
      return;
    }
    if (Object.hasOwn(settingNames,panel)) {
      const fieldName = panel === 'nickname' ? 'chatNickname' : 'chatRemark';
      page(settingNames[panel],settingsForm(field(fieldName,settingNames[panel],current[fieldName],
        panel === 'nickname' ? 70 : 80,panel === 'nickname' ? sender.name : say('notSet'))));
      action(container.querySelector('form'),'groups/chat-settings',options,()=>location.replace(url({view:'groups',group:group.id,info:'1'})));
      return;
    }
    if (panel === 'rules') {
      page('groupRules','<div class="group-rules"><p>' + say('groupConduct') + '</p>' +
        (group.announcement ? '<h2>' + say('groupAnnouncement') + '</h2><p>' + escape(group.announcement) + '</p>' : '') + '</div>');
      return;
    }
    if (panel === 'report') {
      page('report','<form class="social-form group-settings-form"><label>' + say('reportReason') +
        '<textarea name="reason" minlength="5" maxlength="1200" required rows="4"></textarea></label>' +
        '<button class="social-button social-primary" type="submit">' + say('send') + '</button>' + feedback + '</form>');
      const form = container.querySelector('form');
      action(form,'reports/create',{...options,type:'GROUP'},()=>{
        form.reset();
        form.querySelector('[role="status"]').textContent = say('reportSent');
      });
      return;
    }
    if (panel === 'invite') {
      const groupURL = new URL(url({view:'groups',group:group.id}),location.href).href;
      const isPublic = group.visibility !== 'PRIVATE';
      page('groupInvite',isPublic ? '<div class="social-form group-settings-form"><label>' + say('groupLink') +
        '<input readonly value="' + escape(groupURL) + '"></label><button type="button" class="social-button social-primary">' + say('copyLink') +
        '</button>' + feedback + '</div>' : isManager ?
        '<form class="social-form group-settings-form"><label>' + say('findPeople') + '<input type="search" name="q" required maxlength="128"></label>' +
        '<button type="submit" class="social-button social-primary">' + say('search') + '</button></form><div class="group-invite-results"></div>' + feedback
        : '<p class="message-empty">' + say('inviteManagers') + '</p>');
      const status = container.querySelector('[role="status"]');
      if (isPublic) {
        const input = container.querySelector('input');
        container.querySelector('.group-settings-content button').onclick = async () => {
          try {
            await navigator.clipboard.writeText(groupURL);
            status.textContent = say('linkCopied');
          } catch {
            input.focus();
            input.select();
            status.textContent = say('copyManually');
          }
        };
      } else if (isManager) {
        const form = container.querySelector('form');
        const result = container.querySelector('.group-invite-results');
        let request = 0;
        async function lookup(q, pageNumber) {
          const version = ++request;
          status.textContent = '';
          try {
            const data = await service.searchPeople(q,pageNumber);
            if (!alive() || !form.isConnected || request !== version) return;
            const people = data.items.filter(person=>person.id !== own);
            result.innerHTML = people.map(person=>'<form class="direct-panel-row" data-invite="' + escape(person.id) + '"><span>' +
              avatarFor(person) + escape(person.name) + '</span><button type="submit" class="social-button">' + say('sendInvite') +
              '</button>' + feedback + '</form>').join('');
            for (const entry of result.querySelectorAll('form')) {
              action(entry,'groups/invite',{...options,identityId:entry.dataset.invite},()=>{
                entry.querySelector('button').textContent = say('inviteSent');
                entry.querySelector('button').type = 'button';
              });
            }
            if (!people.length) status.textContent = say('noChatMatch');
            if (data.next) {
              const next = document.createElement('button');
              next.type = 'button';
              next.className = 'social-button';
              next.textContent = say('more');
              next.onclick = () => void lookup(q,data.next);
              result.append(next);
            }
          } catch { if (alive() && form.isConnected) status.textContent = say('tryAgain'); }
        }
        form.onsubmit = event => {
          event.preventDefault();
          const q = form.elements.q.value.trim();
          if (q) void lookup(q,1);
        };
      }
      return;
    }

    const activeMembers = members.filter(member=>member.status === 'ACTIVE');
    const rank = member => member.role === 'OWNER' ? 0 : member.identity.avatarId ? 1 : 2;
    const ordered = activeMembers.sort((first,second)=>rank(first) - rank(second));
    const switchRow = (key,label)=>'<label class="direct-panel-row"><span>' + say(label) + '</span><input data-group-setting="' +
      key + '" type="checkbox" role="switch"' + (current[key] ? ' checked' : '') + '></label>';
    const valueRow = (label,target,value)=>'<a class="direct-panel-row" href="' + link(target) + '">' + say(label) +
      '<span class="group-setting-value"><span>' + escape(value) + '</span>' + icon('chevron') + '</span></a>';
    const quick = (label,symbol,target)=>'<a href="' + link(target) + '">' + icon(symbol) + '<span>' + say(label) + '</span></a>';
    page('groupDetails','<section class="group-summary"><div class="group-member-preview">' +
      ordered.slice(0,10).map(member=>memberAvatar(member)).join('') + '</div>' +
      '<h2>' + escape(group.name) + '</h2><a class="group-member-count" href="' + link('members') + '">' + memberCount + icon('chevron') + '</a>' +
      '<p>' + escape(group.description) + '</p></section><div class="group-quick-actions">' +
      quick('groupInvite','users','invite') + '<button type="button" data-mute aria-pressed="' + current.chatMuted + '">' +
      icon('bell') + '<span>' + say(current.chatMuted ? 'groupMuted' : 'groupMute') + '</span></button>' +
      quick('groupHistory','search','search') + '</div>' + feedback + '<div class="group-settings-options">' +
      card(valueRow('groupNickname','nickname',current.chatNickname || sender.name || say('notSet')) +
        valueRow('groupRemark','remark',current.chatRemark || say('notSet')) + switchRow('chatPinned','pinned')) +
      card(contactRouteRow('discussions',link('manage')) + contactRouteRow('groupRules',link('rules')) +
        (owner ? contactRouteRow('manage',href({view:'groups',group:group.id,edit:'1'})) : '')) +
      card(contactRouteRow('report',link('report')) +
        '<button class="direct-panel-row" type="button" data-group-confirm="clear">' + say('clearChat') + '</button>') +
      card('<button class="direct-panel-row direct-clear group-leave" type="button" data-group-confirm="leave">' +
        say('groupLeave') + '</button>') + '</div>',chat);
    const status = container.querySelector('[role="status"]');
    const mute = container.querySelector('[data-mute]');
    const pin = container.querySelector('[data-group-setting]');
    async function saveSetting(control,key,value,output) {
      control.disabled = true;
      output.textContent = '';
      try {
        await service.socialWrite('groups/chat-settings',{...options,[key]:value});
        current[key] = value;
      } catch { output.textContent = say('tryAgain'); }
      finally { control.disabled = false; }
    }
    mute.onclick = async () => {
      await saveSetting(mute,'chatMuted',!current.chatMuted,status);
      mute.setAttribute('aria-pressed',String(current.chatMuted));
      mute.querySelector('span').textContent = say(current.chatMuted ? 'groupMuted' : 'groupMute');
    };
    pin.onchange = async () => {
      await saveSetting(pin,'chatPinned',pin.checked,status);
      pin.checked = current.chatPinned;
    };
    const confirmation = document.createElement('dialog');
    confirmation.className = 'direct-clear-dialog';
    confirmation.setAttribute('aria-labelledby','group-confirm-title');
    container.append(confirmation);
    for (const button of container.querySelectorAll('[data-group-confirm]')) {
      button.onclick = () => {
        const clear = button.dataset.groupConfirm === 'clear';
        confirmation.innerHTML = '<h2 id="group-confirm-title">' + button.textContent + '？</h2><p>' +
          say(clear ? 'groupClearNote' : 'groupLeaveNote') + '</p><div><button type="button" data-cancel>' +
          say('cancel') + '</button><button type="button" data-confirm-clear>' + button.textContent + '</button></div>' + feedback;
        confirmation.querySelector('[data-cancel]').onclick = () => confirmation.close();
        const confirm = confirmation.querySelector('[data-confirm-clear]');
        confirm.onclick = async () => {
          confirm.disabled = true;
          try {
            if (clear) await service.socialWrite('groups/chat-settings',{...options,clear:true});
            else await service.socialWrite('groups/leave',options);
            if (alive()) location.replace(url(clear ? {view:'groups',group:group.id} : {}));
          } catch (error) {
            confirmation.querySelector('[role="status"]').textContent = say(error.code === 'transfer_needed' ? 'transfer_needed' : 'tryAgain');
            confirm.disabled = false;
          }
        };
        confirmation.showModal();
      };
    }
  }

  function chatComposer(inputId) {
    const emoji = [
      ['🙂','微笑','微笑','Slight smile'],['😄','开心','開心','Grinning'],['😂','笑哭','笑哭','Tears of joy'],['😉','眨眼','眨眼','Wink'],
      ['🤔','思考','思考','Thinking'],['😅','尴尬','尷尬','Grinning with sweat'],['👍','赞','讚','Thumbs up'],['👏','鼓掌','鼓掌','Clapping'],
      ['🙌','庆祝','慶祝','Celebration'],['🙏','感谢','感謝','Thanks'],['❤️','爱心','愛心','Heart'],['🎉','祝贺','祝賀','Party popper'],
    ];
    return '<form class="direct-chat-compose"><label class="sr-only" for="' + inputId + '">' + say('newMessage') + '</label>' +
      '<div class="direct-chat-input-row"><textarea id="' + inputId + '" name="body" placeholder="' + say('newMessage') + '" required rows="1" maxlength="1500" enterkeyhint="send"></textarea>' +
      '<button type="button" data-emoji-toggle aria-label="' + say('emoji') + '" aria-expanded="false" aria-controls="direct-emoji-picker">' + icon('smile') + '</button>' +
      '<button type="submit">' + say('send') + '</button></div>' +
      '<div id="direct-emoji-picker" class="direct-emoji-picker" role="group" aria-label="' + say('emoji') + '" hidden>' +
      emoji.map(([symbol,...names])=>'<button type="button" data-emoji="' + symbol + '" aria-label="' +
        escape(names[languageIndex]) + '">' + symbol + '</button>').join('') + '</div>' +
      feedback + '</form>';
  }

  function wireChatComposer(pane, scroller) {
    const form = pane.querySelector('form');
    const input = form.elements.body;
    const send = form.querySelector('[type=submit]');
    const status = form.querySelector('[role="status"]');
    const emojiToggle = form.querySelector('[data-emoji-toggle]');
    const emojiPicker = form.querySelector('.direct-emoji-picker');
    const keepAtEnd = update => {
      const nearEnd = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 60;
      update();
      if (nearEnd) scroller.scrollTop = scroller.scrollHeight;
    };
    function showEmoji(open) {
      keepAtEnd(()=>{
        emojiToggle.setAttribute('aria-expanded',String(open));
        emojiPicker.hidden = !open;
      });
    }
    function sync() {
      const locked = input.disabled || input.readOnly;
      send.disabled = locked || !input.value.trim();
      emojiToggle.disabled = locked;
      if (input.disabled && !emojiPicker.hidden) showEmoji(false);
    }
    function fitInput() {
      keepAtEnd(()=>{
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight,105) + 'px';
      });
    }
    input.addEventListener('input',()=>{
      fitInput();
      sync();
    });
    input.addEventListener('keydown',event=>{
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!send.disabled) form.requestSubmit(send);
    });
    emojiToggle.onclick = () => {
      if (emojiToggle.disabled) return;
      const open = emojiPicker.hidden;
      if (open) input.blur();
      showEmoji(open);
    };
    emojiPicker.onclick = event => {
      const choice = event.target.closest('[data-emoji]');
      if (!choice || emojiToggle.disabled) return;
      const {selectionStart:start,selectionEnd:end} = input;
      const symbol = choice.dataset.emoji;
      if (input.value.length - (end - start) + symbol.length > input.maxLength) return;
      input.setRangeText(symbol,start,end,'end');
      input.dispatchEvent(new Event('input',{bubbles:true}));
    };
    pane.addEventListener('keydown',event=>{
      if (event.key === 'Escape' && !emojiPicker.hidden) {
        showEmoji(false);
        emojiToggle.focus();
      }
    });
    const viewport = window.visualViewport;
    function fitViewport() {
      if (viewport && narrow.matches && alive() && pane.isConnected) {
        keepAtEnd(()=>pane.style.setProperty('--chat-viewport-height',viewport.height + 'px'));
      }
    }
    viewport?.addEventListener('resize',fitViewport,{signal});
    fitViewport();
    return {form,input,send,status,sync,fitInput,showEmoji};
  }

  async function renderGroupChat(group, ownerId) {
    const path = 'groups/' + group.id + '/chat';
    const initial = await service.socialRead(path);
    if (!alive()) return;
    const main = container.closest('main');
    main.classList.add('group-chat-view');
    container.innerHTML = '<section class="group-chat" aria-labelledby="group-chat-name"><header class="group-chat-header">' +
      '<a class="icon-button group-chat-back" href="' + href({}) + '" aria-label="' + say('back') + '">' + icon('arrow') + '</a>' +
      '<div class="avatar social-group-avatar" aria-hidden="true">' + icon('users') + '</div><div class="group-chat-heading">' +
      '<h1 id="group-chat-name">' + escape(group.name) + '</h1><p data-member-count></p></div>' +
      '<a class="icon-button" aria-label="' + say('chatInfo') + '" href="' + href({view:'groups',group:group.id,info:'1'}) + '">' +
      icon('more') + '</a></header><div class="group-chat-history" tabindex="0" aria-label="' + say('messages') + '">' +
      '<button class="group-chat-older" type="button">' + say('older') + '</button><ol class="group-chat-messages" aria-live="polite"></ol>' +
      '<p class="group-chat-empty" hidden>' + say('chatEmpty') + '</p></div>' +
      chatComposer('group-chat-input') + '</section>';
    const pane = container.querySelector('.group-chat');
    const scroller = pane.querySelector('.group-chat-history');
    const list = pane.querySelector('.group-chat-messages');
    const older = pane.querySelector('.group-chat-older');
    const empty = pane.querySelector('.group-chat-empty');
    const memberCount = pane.querySelector('[data-member-count]');
    const {form,input,send:submit,status,sync,fitInput,showEmoji} = wireChatComposer(pane,scroller);
    status.id = 'group-chat-status';
    input.setAttribute('aria-describedby',status.id);
    fitInput();
    sync();
    const known = new Set();
    const clock = new Intl.DateTimeFormat(['zh-Hans','zh-Hant','en'][languageIndex], {month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
    let before = initial.next;
    let timer;
    let reading = false;
    let sendError = false;
    let requestKey = crypto.randomUUID();
    const current = () => pane.isConnected && alive();
    const toEnd = () => { scroller.scrollTop = scroller.scrollHeight; };
    const updateCount = count => { memberCount.textContent = say('people').replace('{n}',format(count)); };
    const updateRows = (items, prepend = false) => {
      const html = [...items].reverse().filter(message => !known.has(message.id)).map(message => {
        known.add(message.id);
        const sender = message.sender;
        const memberLink = '<a class="group-chat-person" aria-label="' + escape(sender.name || '—') + '" href="' + escape(profileLink(sender.id,group.id)) + '">' + avatarFor(sender) + '</a>';
        return '<li class="group-chat-turn' + (message.mine ? ' is-mine' : '') + '">' + memberLink +
          '<div class="group-chat-item"><div class="group-chat-byline"><a href="' + escape(profileLink(sender.id,group.id)) + '">' +
          escape(message.nickname || sender.name || '—') + '</a>' + (sender.id === ownerId ? '<span class="group-chat-role">' + say('owner') + '</span>' : '') +
          '<time datetime="' + escape(message.createdAt) + '">' + escape(clock.format(new Date(message.createdAt))) + '</time></div>' +
          '<p>' + escape(message.body) + '</p></div></li>';
      }).join('');
      if (html) list.insertAdjacentHTML(prepend ? 'afterbegin' : 'beforeend',html);
      empty.hidden = known.size > 0;
    };
    updateCount(initial.group.memberCount);
    updateRows(initial.items);
    older.hidden = !before;
    toEnd();

    older.onclick = async () => {
      older.disabled = true;
      try {
        const page = await service.socialRead(path,{before});
        if (!current()) return;
        const previousHeight = scroller.scrollHeight;
        updateRows(page.items,true);
        before = page.next;
        older.hidden = !before;
        scroller.scrollTop += scroller.scrollHeight - previousHeight;
      } catch {
        if (current()) status.textContent = say('tryAgain');
      } finally {
        older.disabled = false;
      }
    };
    async function refresh() {
      if (reading) return;
      reading = true;
      try {
        const page = await service.socialRead(path);
        if (!current()) return;
        const nearEnd = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 72;
        // Bridge a burst longer than one page before appending newer messages.
        const items = [...page.items];
        let cursor = page.next;
        while (known.size && cursor && !items.some(message => known.has(message.id))) {
          const olderPage = await service.socialRead(path,{before:cursor});
          if (!current()) return;
          items.push(...olderPage.items);
          cursor = olderPage.next;
        }
        if (!known.size) before = page.next;
        older.hidden = !before;
        updateCount(page.group.memberCount);
        updateRows(items);
        if (nearEnd) toEnd();
        if (!sendError) status.textContent = '';
      } catch (error) {
        if (!current()) return;
        status.textContent = say('chatUnavailable');
        if ([401,404,409].includes(error.status)) {
          // Remove cached private messages if this identity can no longer access the conversation.
          list.replaceChildren();
          known.clear();
          older.hidden = true;
          input.disabled = true;
          sync();
        }
      } finally {
        reading = false;
      }
    }
    async function poll() {
      if (!current() || input.disabled) return;
      if (!document.hidden) await refresh();
      if (current() && !input.disabled) timer = setTimeout(poll,1800);
    }
    timer = setTimeout(poll,1800);
    signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});

    input.addEventListener('input',()=>{ requestKey = crypto.randomUUID(); });
    form.addEventListener('submit',async event => {
      event.preventDefault();
      const body = input.value.trim();
      if (!body || submit.disabled) return;
      sendError = false;
      input.readOnly = true;
      sync();
      status.textContent = '';
      try {
        await service.socialWrite('groups/chat',{id:group.id,body,requestKey});
        if (!current()) return;
        input.value = '';
        showEmoji(false);
        fitInput();
        requestKey = crypto.randomUUID();
        toEnd();
        await refresh();
        toEnd();
      } catch {
        if (current()) {
          sendError = true;
          status.textContent = say('tryAgain');
        }
      } finally {
        input.readOnly = false;
        sync();
      }
    });
  }

  function renderGroupPosts(list, posts, next) {
    list.insertAdjacentHTML('beforeend',posts.length ? posts.map(post=>'<article><h4>' + escape(post.title) +
      '</h4><small>' + escape(post.author.name) + '</small><p>' + escape(post.body) + '</p></article>').join('') :
      '<p class="social-muted">' + say('noDiscussions') + '</p>');
    if (next) {
      const load = document.createElement('button');
      load.type = 'button';
      load.className = 'social-button';
      load.textContent = say('more');
      list.append(load);
      load.onclick = async () => {
        load.disabled = true;
        try {
          const page = await service.socialRead('groups/'+groupId,{before:next});
          if (alive()) {
            load.remove();
            renderGroupPosts(list,page.posts,page.postsNext);
          }
        } catch { load.disabled = false; }
      };
    }
  }

  function messageBody(body) {
    const lines = body.split('\n');
    if (lines.length >= 2) {
      try {
        const url = new URL(lines.at(-1));
        if (url.origin === location.origin && ['/post.html','/search.html'].includes(url.pathname) &&
            (url.searchParams.has('id') || url.searchParams.has('paper'))) {
          return '<a class="forwarded-message" href="' + escape(url.href) + '">' + escape(lines.slice(0,-1).join('\n')) + '</a>';
        }
      } catch { /* Ordinary message text. */ }
    }
    return escape(body);
  }

  function messageRows(messages) {
    return messages.map(entry=>'<li' + (entry.senderId === own ? ' class="social-outgoing"' : '') +
      '><p>' + messageBody(entry.body) + '</p></li>').join('');
  }

  function renderMobileConversation(path, initial, draft) {
    const target = initial.target;
    const contactProfile = escape(profileLink(target.id) + '&profileFromContact=1');
    container.innerHTML = '<section class="direct-chat" aria-labelledby="direct-chat-title">' +
      '<header class="direct-chat-header"><a class="icon-button direct-chat-back" href="' + href({}) + '" aria-label="' + say('back') + '">' + icon('chevron') + '</a>' +
      '<a class="direct-chat-contact" href="' + contactProfile + '">' + avatarFor(target) +
      '<h1 id="direct-chat-title">' + escape(target.name) + '</h1></a>' +
      '<a class="icon-button direct-chat-options" href="' + directPanelHref('settings') + '" aria-label="' +
      say('directOptions') + '" title="' + say('directSettings') + '">' + icon('more') + '</a></header>' +
      '<div class="direct-chat-history" tabindex="0" aria-label="' + say('messages') + '">' +
      '<button class="direct-chat-older" type="button" hidden>' + say('older') + '</button>' +
      '<p class="direct-chat-notice" data-direct-intro hidden></p>' +
      '<ol class="direct-chat-messages" aria-live="polite"></ol>' +
      '<p class="direct-chat-notice" data-direct-block role="status" hidden></p></div>' +
      chatComposer('social-message-input') + '</section>';
    const pane = container.querySelector('.direct-chat');
    const scroller = pane.querySelector('.direct-chat-history');
    const list = pane.querySelector('.direct-chat-messages');
    const older = pane.querySelector('.direct-chat-older');
    const intro = pane.querySelector('[data-direct-intro]');
    const notice = pane.querySelector('[data-direct-block]');
    const {form,input,send,status,sync,fitInput,showEmoji} = wireChatComposer(pane,scroller);
    const clock = new Intl.DateTimeFormat(['zh-Hans','zh-Hant','en'][languageIndex],{
      month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit',
    });
    const faces = {[own]:avatarFor(sender),[target.id]:avatarFor(target)};
    let state = initial;
    let prior = [];
    let before = initial.next;
    let signature;
    let sending = false;
    let requestKey = crypto.randomUUID();
    let timer;
    let refreshVersion = 0;
    const current = () => pane.isConnected && alive();
    const toEnd = () => { scroller.scrollTop = scroller.scrollHeight; };
    const olderThan = (a,b) => a.createdAt < b.createdAt || (a.createdAt === b.createdAt && a.id < b.id);

    function draw(forceBottom = false) {
      const rows = [...prior,...state.messages];
      const messageVersion = rows.map(row=>row.id + ':' + row.createdAt).join('|');
      const nearEnd = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 60;
      if (signature !== messageVersion) {
        signature = messageVersion;
        list.innerHTML = rows.map((row,index) => {
          const at = new Date(row.createdAt);
          const interval = index ? at - new Date(rows[index-1].createdAt) : Infinity;
          const mine = row.senderId === own;
          return (interval >= 5 * 60_000 ? '<li class="direct-chat-time"><time datetime="' + escape(row.createdAt) + '">' +
            escape(clock.format(at)) + '</time></li>' : '') +
            '<li class="direct-chat-turn' + (mine ? ' is-mine' : '') + '">' + faces[row.senderId] +
            '<p><span class="sr-only">' + escape(mine ? say('me') : target.name) + ' </span>' + messageBody(row.body) + '</p></li>';
        }).join('');
      }
      older.hidden = !before;
      const introduction = state.firstMessage ? say('first_message') : !rows.length && !state.sendBlock ? say('chatEmpty') : '';
      if (intro.textContent !== introduction) intro.textContent = introduction;
      intro.hidden = !introduction;
      const message = state.sendBlock ? say(state.sendBlock) : '';
      if (notice.textContent !== message) notice.textContent = message;
      notice.hidden = !message;
      input.disabled = Boolean(state.sendBlock);
      if (notice.hidden) input.removeAttribute('aria-describedby');
      else {
        notice.id = 'direct-chat-permission';
        input.setAttribute('aria-describedby',notice.id);
      }
      input.placeholder = state.sendBlock === 'awaiting_reply' ? say('waitingPlaceholder') :
        state.sendBlock ? say('blockedPlaceholder') : say('newMessage');
      sync();
      if (forceBottom || nearEnd) toEnd();
    }

    input.value = draft;
    fitInput();
    draw(true);
    older.onclick = async () => {
      older.disabled = true;
      try {
        const page = await service.socialRead(path,{before});
        if (!current()) return;
        const height = scroller.scrollHeight;
        const top = scroller.scrollTop;
        prior = [...page.messages,...prior];
        before = page.next;
        draw();
        scroller.scrollTop = top + scroller.scrollHeight - height;
      } catch {
        if (current()) status.textContent = say('tryAgain');
      } finally {
        older.disabled = false;
      }
    };

    async function refresh() {
      const version = ++refreshVersion;
      const page = await service.socialRead(path);
      if (!current() || sending || version !== refreshVersion) return;
      if (page.next && page.messages.length && prior.length) {
        prior = [...prior,...state.messages].filter(row=>olderThan(row,page.messages[0]));
      } else {
        prior = [];
        before = page.next;
      }
      state = page;
      draw();
    }

    async function poll() {
      if (!current()) return;
      try {
        if (!document.hidden && !sending) await refresh();
      } catch (error) {
        if (current() && [401,404,409].includes(error.status)) {
          container.innerHTML = back + '<p class="message-empty">' + say('messagesUnavailable') + '</p>';
          return;
        }
      }
      if (current()) timer = setTimeout(poll,1800);
    }
    timer = setTimeout(poll,1800);
    signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});

    input.addEventListener('input',()=>{
      requestKey = crypto.randomUUID();
      status.textContent = '';
    });
    form.addEventListener('submit',async event => {
      event.preventDefault();
      const body = input.value.trim();
      if (!body || send.disabled) return;
      sending = true;
      ++refreshVersion;
      input.readOnly = true;
      sync();
      status.textContent = '';
      try {
        const result = await service.socialWrite('messages/send',{id:target.id,body,requestKey});
        if (!current()) return;
        input.value = '';
        showEmoji(false);
        fitInput();
        requestKey = crypto.randomUUID();
        const delivered = {id:result.id,senderId:own,body,createdAt:new Date().toISOString()};
        const messages = state.messages.some(row=>row.id === result.id) ? state.messages : [...state.messages,delivered];
        state = {...state,sendBlock:state.firstMessage ? 'awaiting_reply' : state.sendBlock,firstMessage:false,messages};
        draw(true);
      } catch (error) {
        if (!current()) return;
        if (error.code === 'awaiting_reply') {
          state = {...state,firstMessage:false,sendBlock:error.code};
          draw(true);
        } else status.textContent = say(Object.hasOwn(previewSocialLabels,error.code) ? error.code : 'tryAgain');
      } finally {
        sending = false;
        input.readOnly = false;
        if (current()) draw();
      }
      if (current()) await refresh().catch(()=>{});
    });

  }

  async function renderConversation(conversation = null) {
    const path = 'messages/' + contactId;
    conversation ??= await service.socialRead(path);
    if (!alive()) return;
    const {target,sendBlock,firstMessage,messages,next} = conversation;
    const draft = container.querySelector('#social-message-input')?.value ?? '';
    if (narrow.matches) {
      renderMobileConversation(path,conversation,draft);
      return;
    }
    container.innerHTML = back + '<section class="social-card social-conversation"><a class="social-person" href="' +
      escape(profileLink(target.id)) + '">' + avatarFor(target) + '<h2>' + escape(target.name) + '</h2></a>' +
      '<div class="social-history"></div><ul class="social-message-list">' + messageRows(messages) + '</ul>' +
      (messages.length ? '' : '<p class="social-muted">' + say('noMessages') + '</p>') +
      (sendBlock ? '<p class="social-muted social-permission">' + say(sendBlock) + '</p>' :
        (firstMessage ? '<p class="social-muted social-permission">' + say('first_message') + '</p>' : '') +
        '<form class="social-message-form"><label class="sr-only" for="social-message-input">' + say('newMessage') +
        '</label><textarea id="social-message-input" name="body" placeholder="' + say('newMessage') +
        '" required maxlength="1500" rows="2"></textarea><button class="social-primary" type="submit">' + say('send') + '</button>' +
        feedback + '</form>') + '</section>';
    const history = container.querySelector('.social-history');
    const list = container.querySelector('.social-message-list');
    const form = container.querySelector('.social-message-form');
    if (form) {
      form.elements.body.value = draft;
      let requestKey = crypto.randomUUID();
      form.addEventListener('input',()=>{ requestKey = crypto.randomUUID(); });
      action(form,'messages/send',{id:target.id},()=>{
        form.elements.body.value = '';
        return renderConversation();
      });
      form.addEventListener('formdata',event=>event.formData.set('requestKey',requestKey));
    }
    function older(cursor) {
      if (!cursor) return;
      history.innerHTML = '<button class="social-button" type="button">' + say('older') + '</button>';
      history.firstElementChild.onclick = async event => {
        const button = event.currentTarget;
        button.disabled = true;
        try {
          const page = await service.socialRead(path,{before:cursor});
          if (alive()) {
            list.insertAdjacentHTML('afterbegin',messageRows(page.messages));
            history.replaceChildren();
            older(page.next);
          }
        } catch { button.disabled = false; }
      };
    }
    older(next);
    if (sendBlock === 'awaiting_reply') {
      const pendingNotice = container.querySelector('.social-permission');
      const current = () => alive() && pendingNotice.isConnected;
      let timer;
      async function checkForReply() {
        if (!current()) return;
        try {
          if (!document.hidden) {
            const reply = await service.socialRead(path);
            if (!current()) return;
            if (reply.sendBlock !== 'awaiting_reply') {
              await renderConversation(reply);
              return;
            }
          }
        } catch { /* A transient connection error can recover on the next check. */ }
        if (current()) timer = setTimeout(checkForReply,1800);
      }
      timer = setTimeout(checkForReply,1800);
      signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
    }
  }

  function directPageHeader(title, link, label) {
    return '<header class="direct-panel-header"><a class="icon-button direct-chat-back" href="' + link +
      '" aria-label="' + say(label) + '">' + icon('chevron') + '</a><h1>' + say(title) + '</h1></header>';
  }

  function contactRouteRow(label, link) {
    return '<a class="direct-panel-row" href="' + link + '">' + say(label) + icon('chevron') + '</a>';
  }

  async function renderContactSettings() {
    const path = 'messages/' + contactId + '/settings';
    let state = await service.socialRead(path);
    if (!alive()) return;
    const profile = escape(profileLink(state.target.id) + '&profileFromContact=settings');
    const switches = ['pinned','muted','blocked'].map(key => '<label class="direct-panel-row">' +
      '<span>' + say(key) + '</span><input data-contact-setting="' + key + '" type="checkbox" role="switch"' +
      (state[key] ? ' checked' : '') + '></label>');
    container.innerHTML = '<section class="direct-panel">' + directPageHeader('directSettings',directPanelHref(''),'backDirect') +
      '<div class="direct-panel-content"><div class="direct-settings-person"><a class="direct-settings-profile" href="' + profile + '">' +
      avatarFor(state.target) + '<span><strong>' + escape(state.target.name) + '</strong><small data-contact-relationship></small></span></a>' +
      '<button class="direct-follow" type="button"></button></div>' +
      '<div class="direct-panel-card">' + contactRouteRow('searchChat',directPanelHref('search')) + switches[0] + '</div>' +
      '<div class="direct-panel-card">' + switches[1] + switches[2] + contactRouteRow('report',directPanelHref('report')) + '</div>' +
      '<div class="direct-panel-card"><button class="direct-panel-row direct-clear" type="button">' + say('clearChat') + '</button></div>' +
      '<p class="social-feedback" role="status"></p></div>' +
      '<dialog class="direct-clear-dialog" aria-labelledby="direct-clear-title"><h2 id="direct-clear-title">' + say('clearChatPrompt') +
      '</h2><p>' + say('clearChatNote') + '</p><div><button type="button" data-cancel-clear>' + say('cancel') +
      '</button><button type="button" data-confirm-clear>' + say('clearChatConfirm') + '</button></div>' + feedback + '</dialog></section>';
    const panel = container.querySelector('.direct-panel');
    const follow = panel.querySelector('.direct-follow');
    const relationship = panel.querySelector('[data-contact-relationship]');
    const status = panel.querySelector('.direct-panel-content > .social-feedback');
    const confirm = panel.querySelector('dialog');
    const current = () => alive() && panel.isConnected;
    function showFollow() {
      const label = state.youFollow ? (state.followsYou ? 'mutualFollow' : 'userFollowing') : state.followsYou ? 'userFollowBack' : 'userFollow';
      follow.textContent = say(label);
      follow.setAttribute('aria-pressed',String(state.youFollow));
      relationship.textContent = say(state.followsYou ? 'contactFollows' : 'contactUnfollowed');
    }
    showFollow();
    follow.onclick = async () => {
      follow.disabled = true;
      status.textContent = '';
      try {
        await service.socialWrite('profiles/follow',{id:contactId,active:!state.youFollow});
        const updated = await service.socialRead(path);
        if (current()) {
          state = updated;
          showFollow();
        }
      } catch {
        if (current()) status.textContent = say('tryAgain');
      } finally { follow.disabled = false; }
    };
    for (const input of panel.querySelectorAll('[data-contact-setting]')) {
      input.onchange = async () => {
        const key = input.dataset.contactSetting;
        input.disabled = true;
        status.textContent = '';
        try {
          const result = await service.socialWrite('messages/conversation',{id:contactId,[key]:input.checked});
          if (current()) input.checked = result[key];
        } catch {
          if (current()) {
            input.checked = !input.checked;
            status.textContent = say('tryAgain');
          }
        } finally { input.disabled = false; }
      };
    }
    panel.querySelector('.direct-clear').onclick = () => confirm.showModal();
    confirm.querySelector('[data-cancel-clear]').onclick = () => confirm.close();
    confirm.querySelector('[data-confirm-clear]').onclick = async event => {
      const button = event.currentTarget;
      button.disabled = true;
      const error = confirm.querySelector('.social-feedback');
      error.textContent = '';
      try {
        await service.socialWrite('messages/clear',{id:contactId});
        if (current()) location.href = url({contact:contactId});
      } catch {
        if (current()) error.textContent = say('tryAgain');
      } finally { button.disabled = false; }
    };
  }

  function directTimestamp(row) {
    return '<time datetime="' + escape(row.createdAt) + '">' + escape(new Intl.DateTimeFormat(
      ['zh-Hans','zh-Hant','en'][languageIndex],{dateStyle:'short',timeStyle:'short'}
    ).format(new Date(row.createdAt))) + '</time>';
  }

  function renderContactSearch({path = 'messages/'+contactId+'/matches',backLink = directPanelHref('settings'),label = 'backDirectSettings',group = false} = {}) {
    container.innerHTML = '<section class="direct-panel">' + directPageHeader('searchChat',backLink,label) +
      '<div class="direct-panel-content"><form class="social-query direct-panel-search"><label class="sr-only" for="direct-message-query">' +
      say('searchChat') + '</label><input id="direct-message-query" name="q" type="search" maxlength="128" placeholder="' +
      say('searchChatHint') + '" required><button type="submit" class="social-primary">' + say('search') +
      '</button></form><div class="direct-search-results" aria-live="polite"></div>' + feedback + '</div></section>';
    const form = container.querySelector('form');
    const result = container.querySelector('.direct-search-results');
    const status = container.querySelector('.social-feedback');
    let request = 0;
    async function load(q,before) {
      const version = ++request;
      status.textContent = '';
      try {
        const page = await service.socialRead(path,{q,...(before && {before})});
        if (!alive() || !form.isConnected || version !== request) return;
        if (!page.items.length && !before) {
          result.innerHTML = '<p class="message-empty">' + say('noChatMatch') + '</p>';
          return;
        }
        result.querySelector('button')?.remove();
        result.insertAdjacentHTML('beforeend',page.items.map(row=>'<article class="direct-search-match">' +
          (group ? '<strong>' + escape(row.nickname || row.sender.name) + '</strong> ' : '') + directTimestamp(row) +
          '<p>' + escape(row.body) + '</p></article>').join(''));
        if (page.next) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'direct-chat-older';
          button.textContent = say('more');
          button.onclick = async () => {
            button.disabled = true;
            await load(q,page.next);
            button.disabled = false;
          };
          result.append(button);
        }
      } catch {
        if (alive() && form.isConnected && version === request) status.textContent = say('tryAgain');
      }
    }
    form.onsubmit = event => {
      event.preventDefault();
      const q = form.elements.q.value.trim();
      result.replaceChildren();
      if (q) void load(q);
    };
  }

  async function renderContactReport() {
    const path = 'messages/'+contactId+'/matches';
    const page = await service.socialRead(path,{incoming:'1'});
    const options = rows => rows.map(row =>
      '<option value="' + escape(row.id) + '">' + escape([...row.body].slice(0,85).join('')) + '</option>').join('');
    if (!alive()) return;
    container.innerHTML = '<section class="direct-panel">' + directPageHeader('reportChat',directPanelHref('settings'),'backDirectSettings') +
      '<div class="direct-panel-content">' + (!page.items.length ? '<p class="message-empty">' + say('noReportMessage') + '</p>' :
        '<form class="social-form direct-report"><label>' + say('selectReportMessage') +
        '<select name="id" required><option value=""></option>' + options(page.items) + '</select></label>' +
        (page.next ? '<button class="social-button" type="button" data-report-older>' + say('older') + '</button>' : '') +
        '<label>' + say('reportReason') + '<textarea name="reason" minlength="5" maxlength="1200" required></textarea></label>' +
        '<button type="submit" class="social-primary">' + say('report') + '</button>' + feedback + '</form>') + '</div></section>';
    const form = container.querySelector('form');
    if (!form) return;
    const status = form.querySelector('.social-feedback');
    action(form,'reports/create',{type:'DIRECT_MESSAGE'},()=>{
      status.textContent = say('reportSent');
      form.reset();
    });
    const older = form.querySelector('[data-report-older]');
    let before = page.next;
    if (older) older.onclick = async () => {
      older.disabled = true;
      try {
        const result = await service.socialRead(path,{incoming:'1',before});
        if (!alive() || !form.isConnected) return;
        form.elements.id.insertAdjacentHTML('beforeend',options(result.items));
        before = result.next;
        older.hidden = !before;
      } catch {
        if (alive() && form.isConnected) status.textContent = say('tryAgain');
      } finally { older.disabled = false; }
    };
  }

  async function renderInbox() {
    container.innerHTML = '<div class="message-thread-list"></div>';
    const [conversations,groups] = await Promise.all([service.socialRead('messages'),service.socialRead('groups',{mine:'1'})]);
    if (!alive()) return;
    const list = container.querySelector('.message-thread-list');
    const locale = ['zh-Hans','zh-Hant','en'][languageIndex];
    const now = new Date();
    const localDay = value => new Date(value).toDateString();
    const today = localDay(now);
    const time = new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit'});
    const monthDay = new Intl.DateTimeFormat(locale,{month:'short',day:'numeric'});
    const yearMonthDay = new Intl.DateTimeFormat(locale,{year:'numeric',month:'short',day:'numeric'});
    const formatDay = at => (at.getFullYear() === now.getFullYear() ? monthDay : yearMonthDay).format(at);
    function timestamp(value, grouped) {
      if (!value) return '';
      const at = new Date(value);
      const label = grouped || localDay(at) === today ? time.format(at) : formatDay(at);
      return '<time datetime="' + escape(value) + '">' + escape(label) + '</time>';
    }
    const direct = row=>({
      id:row.person.id, name:row.person.name, body:row.lastBody, at:row.lastAt, pinned:row.pinned,
      avatar:avatarFor(row.person), href:contactHref(row.person.id), kind:'directMessages',
    });
    const group = row=>({
      id:row.id, name:row.chatRemark || row.name, body:row.lastMessage?.body || row.description,
      at:row.lastMessage?.createdAt, pinned:row.chatPinned, avatar:groupAvatar(), href:groupHref(row.id), kind:'groupMessages',
    });
    function threadRow(row, grouped) {
      return '<a class="message-row inbox-thread" href="' + row.href + '">' + row.avatar +
        '<span class="inbox-thread-copy"><span class="message-thread-title"><strong>' + escape(row.name) +
        '</strong><small class="message-thread-type">' + say(row.pinned ? 'pinned' : row.kind) +
        '</small></span><span class="social-snippet">' + escape(row.body) + '</span></span>' +
        '<span class="inbox-thread-meta">' + timestamp(row.at,grouped) +
        (row.pinned ? '<small aria-label="' + say('pinned') + '">' + say('pinnedShort') + '</small>' : '') + '</span>' + icon('chevron') + '</a>';
    }
    const threads = [...conversations.items.map(direct),...groups.items.map(group)];
    let directNext = conversations.next;
    let groupNext = groups.next;
    const load = document.createElement('button');
    load.type = 'button';
    load.className = 'social-button inbox-load';
    load.textContent = say('more');
    const status = document.createElement('p');
    status.className = 'social-feedback';
    status.setAttribute('role','status');
    function draw() {
      const ordered = [...new Map(threads.map(row=>[row.kind + row.id,row])).values()].sort((first,second)=>
        Number(second.pinned) - Number(first.pinned) || (second.at || '').localeCompare(first.at || ''));
      const days = new Set(ordered.filter(row=>row.at && !row.pinned).map(row=>localDay(row.at)));
      let previous = '';
      list.innerHTML = ordered.map(row=>{
        const day = days.size > 1 && row.at && !row.pinned ? localDay(row.at) : '';
        const heading = day && day !== previous
          ? '<h2 class="inbox-day-heading">' + escape(formatDay(new Date(row.at))) + '</h2>' : '';
        previous = day;
        return heading + threadRow(row,Boolean(day));
      }).join('') || '<p class="message-empty">' + say('noMessages') + '</p>';
      load.hidden = !directNext && !groupNext;
      list.append(load,status);
    }
    load.onclick = async () => {
      load.disabled = true;
      status.textContent = '';
      try {
        const [nextDirect,nextGroup] = await Promise.all([
          directNext ? service.socialRead('messages',{before:directNext}) : null,
          groupNext ? service.socialRead('groups',{mine:'1',before:groupNext}) : null,
        ]);
        if (!alive() || !list.isConnected) return;
        threads.push(...(nextDirect?.items.map(direct) ?? []),...(nextGroup?.items.map(group) ?? []));
        directNext = nextDirect?.next;
        groupNext = nextGroup?.next;
        draw();
      } catch {
        if (alive()) status.textContent = say('tryAgain');
      } finally { load.disabled = false; }
    };
    draw();
    const response = await fetch('/preview-api/inbox/invitations',{cache:'no-store',signal});
    if (!response.ok || !alive()) return;
    const invites = await response.json();
    if (!invites.length || !list.isConnected || !alive()) return;
    list.insertAdjacentHTML('beforebegin','<section class="social-card group-invitations"><h2>' + say('groupInvitations') + '</h2>' +
      invites.map(({group})=>'<form class="direct-panel-row" data-group-invite="' + escape(group.id) + '"><span>' +
        escape(group.name) + '</span><button class="social-button" type="submit">' + say('join') + '</button>' +
        feedback + '</form>').join('') + '</section>');
    for (const invite of container.querySelectorAll('[data-group-invite]')) {
      const id = invite.dataset.groupInvite;
      action(invite,'groups/join',{id},()=>location.replace(url({view:'groups',group:id})));
    }
  }

  if (view === 'groups' && selected.get('create') === '1') {
    container.innerHTML = backGroups + '<section class="social-card"><h2>' + say('create') + '</h2>' + groupForm() + '</section>';
    action(container.querySelector('form'),'groups/create',{},result=>location.replace(url({view:'groups',group:result.id})));
    return;
  }
  const panels = {settings:renderContactSettings,search:renderContactSearch,report:renderContactReport};
  const render = view === 'groups' ? groupId ? renderGroup : renderDirectory :
    contactId ? panels[directPanel] ?? renderConversation : renderInbox;
  if (contactId || groupId) container.innerHTML = contactId ? back : backGroups;
  function showFailure() {
    if (alive()) container.insertAdjacentHTML('beforeend','<p class="message-empty">' +
      say(view === 'groups' ? 'groupUnavailable' : 'messagesUnavailable') + '</p>');
  }
  if (view !== 'groups' && contactId && !directPanel) {
    narrow.addEventListener('change',()=>{
      if (alive()) void renderConversation().catch(showFailure);
    },{signal});
  }
  void render().catch(showFailure);
}
