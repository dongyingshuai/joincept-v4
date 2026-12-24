const languages = ['zh-Hans', 'zh-Hant', 'en'];
const copy = {
  demo: ['注册流程预览', '註冊流程預覽', 'Registration preview'],
  language: ['界面语言', '介面語言', 'Interface language'],
  title: ['创建众音账号', '建立眾音帳號', 'Create a Joincept account'],
  lead: ['选择一种方式验证联系方式。', '選擇一種方式驗證聯絡資料。', 'Choose how to verify your contact details.'],
  resumeHint: ['此演示账号需补充实名认证，核验通过后可继续使用原有身份。', '此示範帳號需補充實名認證，驗證通過後可繼續使用原有身分。', 'Complete the identity check to return to your existing demo profiles.'],
  methods: ['注册方式', '註冊方式', 'Registration method'],
  phone: ['手机号', '手機號碼', 'Phone number'],
  email: ['机构邮箱', '機構電子郵件', 'Institutional email'],
  region: ['手机区号', '手機區碼', 'Country or region code'],
  sample: ['填入样例', '填入範例', 'Use an example'],
  phonePlaceholder: ['输入手机号', '輸入手機號碼', 'Enter your phone number'],
  emailPlaceholder: ['name@campus.example', 'name@campus.example', 'name@campus.example'],
  phoneHelp: ['使用可以接收短信的手机号。', '使用可以接收簡訊的手機號碼。', 'Use a mobile number that can receive text messages.'],
  emailHelp: ['使用学校或研究机构分配给你的邮箱。', '使用學校或研究機構分配給你的電子郵件。', 'Use an address issued by your university or research institution.'],
  phoneInvalid: ['请核对所选区号和手机号位数。', '請核對區碼和手機號碼位數。', 'Check the number of digits and the selected calling code.'],
  emailInvalid: ['请使用样例邮箱试用机构邮箱流程。', '請使用範例電子郵件試用機構郵件流程。', 'Use the sample address to try the institutional email flow.'],
  codeButton: ['获取演示验证码', '取得示範驗證碼', 'Get demo verification code'],
  privacy: ['手机号和邮箱用于验证和找回账号，由平台私下处理。', '手機號碼和電子郵件用於驗證及找回帳號，由平台私下處理。', 'Contact details are kept private and used for account verification and recovery.'],
  codeTitle: ['验证联系方式', '驗證聯絡資料', 'Verify your contact details'],
  codeLabel: ['验证码', '驗證碼', 'Verification code'],
  codeHint: ['请输入演示验证码 123456。', '請輸入示範驗證碼 123456。', 'Enter the demo code 123456.'],
  codeInvalid: ['验证码有误，请输入 123456。', '驗證碼有誤，請輸入 123456。', 'Enter the demo code 123456.'],
  verify: ['确认验证码', '確認驗證碼', 'Confirm code'],
  edit: ['更换联系方式', '更換聯絡資料', 'Change contact details'],
  communityProgress: ['身份设置 1 / 2', '身分設定 1 / 2', 'Profile setup 1 of 2'],
  academicProgress: ['身份设置 2 / 2', '身分設定 2 / 2', 'Profile setup 2 of 2'],
  communityTitle: ['设置社区身份', '設定社群身分', 'Set up your community profile'],
  communityLead: ['发帖和交流时，可以使用你选的社区昵称。', '發文和交流時，可以使用你選的社群暱稱。', 'Use a nickname when posting and talking with the community.'],
  nickname: ['社区昵称', '社群暱稱', 'Community nickname'],
  setupAcademic: ['继续设置学术身份', '繼續設定學術身分', 'Continue to academic profile'],
  academicTitle: ['设置学术身份', '設定學術身分', 'Set up your academic profile'],
  academicLead: ['这些资料用于你的独立学术主页。填写姓名后仍需单独核验。', '這些資料用於你的獨立學術主頁。填寫姓名後仍需另行驗證。', 'These details appear on your separate academic profile. Your name is verified separately.'],
  legalName: ['姓名', '姓名', 'Full name'],
  affiliation: ['所属机构（选填）', '所屬機構（選填）', 'Institution (optional)'],
  position: ['职位（选填）', '職位（選填）', 'Position (optional)'],
  editCommunity: ['返回社区身份', '返回社群身分', 'Back to community profile'],
  finishProfiles: ['完成身份设置', '完成身分設定', 'Finish profile setup'],
  nameRequired: ['请填写这一身份的显示名称。', '請填寫這個身分的顯示名稱。', 'Enter a display name for this profile.'],
  verified: ['两个身份已准备好', '兩個身分已準備好', 'Both profiles are ready'],
  readyLead: ['选择一个身份进入众音。只有你能在这里看到两者的对应关系。', '選擇一個身分進入眾音。只有你能在這裡看到兩者的對應關係。', 'Choose a profile to enter Joincept. You alone can see the connection here.'],
  chooseIdentity: ['选择进入身份', '選擇進入身分', 'Choose a profile'],
  community: ['社区身份', '社群身分', 'Community profile'],
  academic: ['学术身份', '學術身分', 'Academic profile'],
  number: ['众音号', '眾音號', 'Joincept ID'],
  enterCommunity: ['进入社区身份', '進入社群身分', 'Enter as community profile'],
  enterAcademic: ['进入学术身份', '進入學術身分', 'Enter as academic profile'],
  storageError: ['当前浏览器无法保存此次预览，请检查浏览器存储设置。', '目前瀏覽器無法儲存此次預覽，請檢查瀏覽器儲存設定。', 'This browser could not save the preview. Check its storage settings.'],
  contactConfirmed: ['联系方式已验证', '聯絡資料已驗證', 'Contact details verified'],
  identity: ['实名认证', '實名認證', 'Real-name verification'],
  identityPrivate: ['核验资料由平台私下处理', '驗證資料由平台私下處理', 'Verification details stay private'],
  identityIntro: ['社区身份仍使用昵称。两个公开身份的关联仅本人可见。', '社群身分仍使用暱稱。兩個公開身分的關聯僅本人可見。', 'You still use a nickname in the community. Only you can see the link between your profiles.'],
  identityWhen: ['实名核验通过后，才能设置和使用社区身份与学术身份。', '實名驗證通過後，才能設定和使用社群身分與學術身分。', 'Complete the real-name check before setting up or using either profile.'],
  identityDemo: ['本页仅模拟核验结果，请勿输入真实证件信息。', '本頁僅模擬驗證結果，請勿輸入真實證件資料。', 'This preview simulates the result. Use sample details only.'],
  simulatePass: ['模拟核验通过', '模擬驗證通過', 'Simulate approval'],
  simulateFailure: ['模拟核验失败', '模擬驗證失敗', 'Simulate rejection'],
  identityRejected: ['核验未通过。请重新核验。', '驗證未通過。請重新驗證。', 'Verification failed. Try again.'],
  identityVerified: ['实名认证已通过（演示）。机构和论文作者资格单独核验。', '實名認證已通過（示範）。機構和論文作者資格另行驗證。', 'Real-name verification passed in this demo. Affiliation and authorship are verified separately.']
};
const params = new URLSearchParams(location.search);
let language = Math.max(0, languages.indexOf(params.get('lang')));
let method = params.get('method') === 'email' ? 'email' : 'phone';
const t = key => copy[key][language];
const languageControl = document.querySelector('#register-language');
const contactForm = document.querySelector('#contact-form');
const contact = document.querySelector('#register-contact');
const region = document.querySelector('#register-region');
const codeForm = document.querySelector('#code-form');
const code = document.querySelector('#register-code');
const regions = {
  86: { digits:11, sample:'13800000000' },
  852: { digits:8, sample:'90000000' },
  853: { digits:8, sample:'66000000' },
  886: { digits:9, sample:'900000000' }
};
const demoEmail = 'name@campus.example';
const steps = ['contact', 'code', 'real-name', 'community', 'academic', 'verified'];
const profiles = {};
let currentStep = 'contact';
let realNameVerified = false;
const resume = params.get('resume') === '1';
document.querySelector('.register-resume').hidden = !resume;

function newProfileNumber(excluded) {
  let number;
  do {
    const values = crypto.getRandomValues(new Uint32Array(2));
    number = String(1 + values[0] % 9) + String(values[1] % 1e9).padStart(9, '0');
  } while (excluded.includes(number));
  return number;
}

function showStep(name) {
  currentStep = name;
  for (const step of steps) document.querySelector('#' + step + '-step').hidden = step !== name;
  document.querySelector('#' + name + '-step h1').focus();
}

function setError(form, field, key) {
  const error = form.querySelector('.register-error');
  error.hidden = !key;
  error.textContent = key ? t(key) : '';
  if (key) {
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  } else field.removeAttribute('aria-invalid');
}

function render() {
  const lang = languages[language];
  document.documentElement.lang = lang;
  document.title = t('title') + ' · Joincept';
  languageControl.value = lang;
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t(node.dataset.text);
  for (const node of document.querySelectorAll('[data-label]')) node.setAttribute('aria-label', t(node.dataset.label));
  for (const button of document.querySelectorAll('[data-method]')) button.setAttribute('aria-pressed', String(button.dataset.method === method));
  const isPhone = method === 'phone';
  region.hidden = !isPhone;
  contact.type = isPhone ? 'tel' : 'email';
  contact.inputMode = isPhone ? 'tel' : 'email';
  contact.placeholder = t(isPhone ? 'phonePlaceholder' : 'emailPlaceholder');
  contactForm.querySelector('label').textContent = t(method);
  document.querySelector('#contact-help').textContent = t(isPhone ? 'phoneHelp' : 'emailHelp');
}

languageControl.addEventListener('change', () => {
  language = languages.indexOf(languageControl.value);
  setError(contactForm, contact);
  setError(codeForm, code);
  render();
});
for (const button of document.querySelectorAll('[data-method]')) {
  button.addEventListener('click', () => {
    if (method === button.dataset.method) return;
    method = button.dataset.method;
    contact.value = '';
    setError(contactForm, contact);
    render();
  });
}
document.querySelector('#use-sample').addEventListener('click', () => {
  contact.value = method === 'phone' ? regions[region.value].sample : demoEmail;
  setError(contactForm, contact);
  contact.focus();
});
contactForm.addEventListener('submit', event => {
  event.preventDefault();
  if (currentStep !== 'contact') return;
  const value = contact.value.trim();
  const digits = value.replace(/[\s-]/g, '');
  const mobile = region.value === '886' ? digits.replace(/^0(?=9\d{8}$)/, '') : digits;
  const validPhone = /^\d+$/.test(mobile) && mobile.length === regions[region.value].digits;
  const valid = method === 'phone' ? validPhone : value.toLowerCase() === demoEmail;
  if (!valid) {
    setError(contactForm, contact, method === 'phone' ? 'phoneInvalid' : 'emailInvalid');
    return;
  }
  setError(contactForm, contact);
  code.value = '';
  setError(codeForm, code);
  showStep('code');
});
codeForm.addEventListener('submit', event => {
  event.preventDefault();
  if (currentStep !== 'code') return;
  if (code.value.trim() !== '123456') {
    setError(codeForm, code, 'codeInvalid');
    return;
  }
  setError(codeForm, code);
  contact.value = '';
  code.value = '';
  showStep('real-name');
});
document.querySelector('#edit-contact').addEventListener('click', () => {
  if (currentStep === 'code') showStep('contact');
});
document.querySelector('#edit-community').addEventListener('click', () => {
  if (currentStep === 'academic' && realNameVerified) showStep('community');
});
const verificationError = document.querySelector('#verification-error');
document.querySelector('#simulate-rejected').addEventListener('click', () => {
  if (currentStep !== 'real-name') return;
  realNameVerified = false;
  verificationError.textContent = t('identityRejected');
  verificationError.hidden = false;
});
document.querySelector('#simulate-verified').addEventListener('click', () => {
  if (currentStep !== 'real-name') return;
  realNameVerified = true;
  verificationError.hidden = true;
  if (resume) {
    try {
      const key = sessionStorage.getItem('joincept-active-registration');
      const state = JSON.parse(sessionStorage.getItem(key));
      if (state?.registeredProfiles?.community && state.registeredProfiles.academic) {
        sessionStorage.setItem(key, JSON.stringify({ ...state, demoRealNameVerified:true }));
        location.replace('me.html?' + new URLSearchParams({ layout:'board-grid', lang:languages[language] }));
        return;
      }
    } catch {
      verificationError.textContent = t('storageError');
      verificationError.hidden = false;
      return;
    }
  }
  showStep('community');
});
const profileSamples = {
  community: { name:'样方手记' },
  academic: { name:'许知遥', affiliation:'清华大学生命科学学院', position:'博士后' }
};
for (const [identity, sample] of Object.entries(profileSamples)) {
  const form = document.querySelector('#' + identity + '-form');
  form.querySelector('[data-profile-sample]').addEventListener('click', () => {
    for (const [field, value] of Object.entries(sample)) form.elements.namedItem(field).value = value;
    setError(form, form.elements.namedItem('name'));
    form.elements.namedItem('name').focus();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (currentStep !== identity || !realNameVerified) return;
    const fields = Object.fromEntries(new FormData(form));
    const name = fields.name.trim();
    if (!name) {
      setError(form, form.elements.namedItem('name'), 'nameRequired');
      return;
    }
    setError(form, form.elements.namedItem('name'));
    profiles[identity] = {
      name, bio:'', affiliation:fields.affiliation?.trim() || '', position:fields.position?.trim() || ''
    };
    if (identity === 'community') {
      showStep('academic');
      return;
    }
    const excluded = ['3671950284', '8047261539'];
    for (const role of Object.keys(profileSamples)) {
      const profile = profiles[role];
      profile.number = newProfileNumber(excluded);
      excluded.push(profile.number);
      document.querySelector('#ready-' + role + '-name').textContent = profile.name;
      document.querySelector('#ready-' + role + '-number').textContent = profile.number;
    }
    showStep('verified');
  });
}
for (const button of document.querySelectorAll('[data-enter]')) {
  button.addEventListener('click', () => {
    if (currentStep !== 'verified' || !realNameVerified) return;
    const identity = button.dataset.enter;
    try {
      const key = 'joincept-registration-' + crypto.randomUUID();
      sessionStorage.setItem(key, JSON.stringify({ identity, registeredProfiles: profiles, demoRealNameVerified:true }));
      sessionStorage.setItem('joincept-active-registration', key);
    } catch {
      const error = document.querySelector('#finish-error');
      error.hidden = false;
      error.textContent = t('storageError');
      return;
    }
    location.assign('me.html?' + new URLSearchParams({ layout:'board-grid', lang:languages[language] }));
  });
}
render();
