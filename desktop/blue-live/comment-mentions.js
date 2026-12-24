function installCommentMentions(service, signal, avatar, language) {
  const selector = '.content-discussion-form textarea[name="body"], .preview-compose textarea[name="body"]';
  let timer, current, serial = 0;
  function close() {
    serial++;
    clearTimeout(timer);
    if (current) {
      current.panel.hidden = true;
      current.panel.replaceChildren();
      current = null;
    }
  }
  signal.addEventListener('abort',close,{once:true});

  function tokenAt(input) {
    if (input.selectionStart !== input.selectionEnd) return null;
    const before = input.value.slice(0,input.selectionStart);
    const match = /(?<![a-zA-Z0-9_])[@＠]([^@＠\s（）,，。！？!?]{0,70})$/u.exec(before);
    return match && {start:match.index,end:input.selectionStart,query:match[1]};
  }
  function select(person) {
    if (!current) return;
    const {input,token} = current;
    const actual = tokenAt(input);
    if (!actual || token.start !== actual.start || token.end !== actual.end || token.query !== actual.query) return close();
    const name = person.name.replace(/[@＠（）\r\n]/gu,' ').trim();
    const text = (name ? '@' + name + '（' + person.number + '）' : '@' + person.number) + ' ';
    if (input.value.length - (token.end-token.start) + text.length > input.maxLength) return;
    close();
    input.focus({preventScroll:true});
    input.setRangeText(text,token.start,token.end,'end');
    input.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function update(input) {
    const token = tokenAt(input);
    if (!token) return close();
    if (current?.input === input && current.token.start === token.start && current.token.query === token.query) return;
    close();
    const panel = input.form.querySelector('.comment-mentions');
    const request = serial;
    current = {input,panel,token};
    timer = setTimeout(async () => {
      let results;
      try {
        ({results} = await service.socialRead('mentions/people',{q:token.query}));
      } catch {
        if (request === serial && input.isConnected) {
          panel.textContent = ['暂时无法加载用户','暫時無法載入使用者','Could not load people'][language()];
          panel.hidden = false;
        }
        return;
      }
      if (request !== serial || !input.isConnected) return;
      if (!results.length) panel.textContent = ['未找到匹配的用户','未找到符合的使用者','No matching people'][language()];
      for (const person of results) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mention-choice';
        button.innerHTML = avatar(person);
        const line = document.createElement('span');
        line.className = 'mention-name-line';
        const name = document.createElement('span');
        name.className = 'mention-name';
        name.textContent = person.name;
        line.append(name);
        const academic = person.kind === 'ACADEMIC';
        const role = academic ? ['学术身份','學術身份','Academic'] : ['社区身份','社區身份','Community'];
        const badge = document.createElement('span');
        badge.className = 'mention-role ' + (academic ? 'academic' : 'community');
        badge.textContent = (academic ? ['学','學','A'] : ['社','社','C'])[language()];
        line.append(badge);
        const number = document.createElement('span');
        number.className = 'mention-number';
        number.textContent = person.number;
        button.append(line,number);
        button.title = [person.name,role[language()],person.number].join(' · ');
        button.setAttribute('aria-label',button.title);
        button.addEventListener('mousedown',event => event.preventDefault());
        button.addEventListener('click',() => select(person));
        panel.append(button);
      }
      panel.hidden = false;
      panel.scrollLeft = 0;
    },90);
  }
  for (const event of ['input','click','keyup','compositionend','focusin']) {
    document.addEventListener(event,e => {
      if (e.isComposing || !e.target.matches(selector)) return;
      if (event === 'keyup' && ['Escape','ArrowDown','Tab'].includes(e.key)) return;
      update(e.target);
    },{signal});
  }
  document.addEventListener('keydown',e => {
    if (!current || e.isComposing) return;
    const {input,panel} = current;
    if (e.key === 'Escape' && (e.target === input || panel.contains(e.target))) {
      e.preventDefault();
      input.focus();
      close();
    } else if (e.target === input && e.key === 'ArrowDown' && panel.firstElementChild) {
      e.preventDefault();
      panel.firstElementChild.focus();
    } else if (panel.contains(e.target) && ['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      (e.key === 'ArrowLeft' ? e.target.previousElementSibling : e.target.nextElementSibling)?.focus();
    }
  },{signal});
  document.addEventListener('pointerdown',e => {
    if (current && e.target !== current.input && !current.panel.contains(e.target)) close();
  },{signal});
  document.addEventListener('focusin',e => {
    if (current && e.target !== current.input && !current.panel.contains(e.target)) close();
  },{signal});
}
