// Companion welcome panel (inside #screenAgent) + Interactive Vehicle Explorer
// (moved from Notch Tab 2 into #screenCheckup!).
// Coordinates are percentages of each image, independent of screen size.
(() => {
  const el = id => document.getElementById(id);
  const agent = el('screenAgent');
  if (new URLSearchParams(location.search).get('preview') === 'assistant') return;
  const tabs = el('assistantTabs');
  const companion = el('companionPanel');
  const vehicle = el('vehiclePanel');
  const checkupScreen = el('screenCheckup');
  const stage = el('scanStage');
  const car = el('scanCar');
  const part = el('scanPart');
  const macro = el('scanMacro');
  const labels = el('scanLabels');
  const lines = stage?.querySelector('svg');
  const homeTitle = el('scanTitle')?.textContent || 'کدوم بخش رو بررسی کنیم؟';
  const sheet = el('voiceSheet');
  const back = el('wholeCar');
  const backArrowSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5 7 7-7 7"/></svg>';
  const inspect = el('runInspection');
  const ideas = el('agentWelcome').querySelector('.tasks');
  const starters = new Map([...ideas.children].map(b => [b.dataset.starter, b]));
  const prompts = {
    check_engine: 'چرا چراغ چکم روشن شده؟',
    high_consumption: 'مصرف بنزینم زیاد شده',
    smart_checkup: 'یه چکاپ کامل بگیر',
    tuning_o2_delete: 'تیون بزن و سنسور اکسیژن ۲ رو حذف کن',
    live_rpm: 'دور موتور رو نشونم بده',
    water_temp: 'الان دمای آب چنده؟',
    compress_test: 'کمپرس سیلندرها رو تست کن'
  };

  // Categorized 15 real NegarKhodro diagnostic items across the 6 vehicle subsystems
  const sections = [
    {
      id:'live_rpm', x:48, y:29, tile:1,
      label:'هوا و دور آرام',
      sub:'نشتی هوا، مپ، دریچه گاز، استپر',
      title:'هوا، دریچه گاز و دور آرام',
      action:'بررسی سیستم هوا و دور آرام',
      parts:[
        {label:'استپر موتور', x:84, y:31, note:'بررسی عملکرد استپر موتور و پایداری دور آرام.', channels:'stepper,rpm', action:'بررسی استپر موتور'},
        {label:'سنسور فشار منیفولد', x:54, y:17, note:'پایش فشار منیفولد ورودی (MAP) در مقایسه با بازه سالم.', channels:'map', action:'بررسی سنسور مپ'},
        {label:'دریچه گاز', x:78, y:51, note:'بررسی زاویه و عملکرد دریچه گاز در کنار دور موتور.', channels:'throttle,rpm', action:'بررسی دریچه گاز'},
        {label:'نشتی هوا', x:29, y:62, note:'تشخیص نشتی هوا در مسیر منیفولد ورودی و خلاء موتور.', scenario:'smart_checkup', action:'بررسی نشتی هوا'}
      ]
    },
    {
      id:'check_engine', x:32, y:43, tile:2,
      label:'چراغ چک و اگزوز',
      sub:'سنسور اکسیژن، گرفتگی کاتالیست',
      title:'چراغ چک، سنسور اکسیژن و کاتالیست',
      action:'بررسی چراغ چک و خطاها',
      parts:[
        {label:'تیونینگ و حذف اکسیژن ۲', x:82, y:37, note:'دروازه سلامت پیش از تیونینگ و حذف نرم‌افزاری سنسور اکسیژن ۲.', scenario:'tuning_o2_delete', action:'تیونینگ و حذف اکسیژن ۲'},
        {label:'سنسور اکسیژن', x:20, y:42, note:'تست تخصصی سنسور اکسیژن بالادست و بررسی نوسان ولتاژ.', scenario:'check_engine', action:'تست سنسور اکسیژن'},
        {label:'گرفتگی کاتالیست', x:59, y:56, note:'بررسی فشار برگشتی اگزوز و مقایسه سنسور اکسیژن ۱ و ۲.', channels:'o2_1,o2_2', action:'بررسی گرفتگی کاتالیست'},
        {label:'چراغ چک', x:13, y:65, note:'خواندن کدهای خطای ECU، تحلیل علل احتمالی و راهکار رفع عیب.', scenario:'check_engine', action:'بررسی چراغ چک'}
      ]
    },
    {
      id:'smart_checkup', x:83, y:36, tile:4,
      label:'عملکرد، تغذیه و کلاچ',
      sub:'دینام و باتری، تایمینگ، AFR، کلاچ',
      title:'تغذیه، تایمینگ، عملکرد موتور و کلاچ',
      action:'شروع چکاپ هوشمند کامل',
      parts:[
        {label:'تایمینگ موتور', x:88, y:34, note:'بررسی زمان‌بندی سوپاپ‌ها (ادونس / ریتارد تایمینگ) در چکاپ هوشمند.', scenario:'smart_checkup', action:'بررسی تایمینگ'},
        {label:'نوسان دور، بار موتور و AFR', x:37, y:25, note:'تحلیل نوسان دور موتور، بار اضافی موتور و نسبت هم‌ارزی سوخت و هوا.', scenario:'smart_checkup', action:'بررسی عملکرد موتور'},
        {label:'سیستم تغذیه (دینام و باتری)', x:82, y:59, note:'ارزیابی سلامت باتری، افت ولتاژ استارت و عملکرد شارژ دینام.', channels:'battery,rpm', action:'بررسی دینام و باتری'},
        {label:'تست صفحه کلاچ (قابل انجام)', x:34, y:65, note:'ارزیابی وضعیت سلامت و لغزش صفحه کلاچ (قابلیت قابل انجام).', scenario:'smart_checkup', action:'تست صفحه کلاچ'}
      ]
    },
    {
      id:'compress_test', x:18, y:50, tile:5,
      label:'تعادل کمپرس',
      sub:'وضعیت خوب، ضعیف یا دارای مشکل',
      title:'تست تعادل کمپرس موتور',
      action:'ارزیابی تعادل کمپرس',
      parts:[
        {label:'سیلندر ۳', x:56, y:31, note:'ارزیابی غیرتهاجمی تعادل کمپرس (خوب، ضعیف یا دارای مشکل) بدون باز کردن شمع.'},
        {label:'سیلندر ۱', x:22, y:36, note:'ارزیابی غیرتهاجمی تعادل کمپرس (خوب، ضعیف یا دارای مشکل) بدون باز کردن شمع.'},
        {label:'سیلندر ۴', x:75, y:43, note:'ارزیابی غیرتهاجمی تعادل کمپرس (خوب، ضعیف یا دارای مشکل) بدون باز کردن شمع.'},
        {label:'سیلندر ۲', x:39, y:45, note:'ارزیابی غیرتهاجمی تعادل کمپرس (خوب، ضعیف یا دارای مشکل) بدون باز کردن شمع.'}
      ]
    },
    {
      id:'high_consumption', x:74, y:56, tile:3,
      label:'سوخت‌رسانی و مصرف',
      sub:'انژکتور، فشار ریل، مصرف سوخت',
      title:'سیستم سوخت‌رسانی و مصرف سوخت',
      action:'بررسی سیستم سوخت و مصرف',
      parts:[
        {label:'فشار ریل سوخت', x:78, y:13, note:'بررسی عملکرد سیستم سوخت‌رسانی و فشار ریل در کنار فشار منیفولد.', channels:'inj_pw,map', action:'بررسی فشار ریل سوخت'},
        {label:'سیستم سوخت‌رسانی کامل', x:32, y:50, note:'ارزیابی یکپارچه پمپ بنزین، فشار ریل و کنترل پاشش در چکاپ هوشمند.', scenario:'smart_checkup', action:'بررسی کامل سوخت‌رسانی'},
        {label:'انژکتورها', x:77, y:28, note:'پایش زمان پاشش و عملکرد سوزن‌های انژکتور به‌صورت زنده.', channels:'inj_pw', action:'بررسی انژکتورها'},
        {label:'مصرف سوخت (قابل انجام)', x:52, y:77, note:'بررسی علت افزایش مصرف سوخت و تحلیل پارامترهای سوخت و هوا (قابل انجام).', scenario:'high_consumption', action:'بررسی مصرف سوخت'}
      ]
    },
    {
      id:'water_temp', x:10, y:69, tile:0,
      label:'سیستم خنک‌کاری',
      sub:'دمای آب، فن و خنک‌کاری (قابل انجام)',
      title:'سیستم خنک‌کاری (قابل انجام)',
      action:'بررسی سیستم خنک‌کاری',
      parts:[
        {label:'منبع انبساط', x:86, y:36, note:'پایش پایداری دمای مایع خنک‌کننده در دور آرام.', channels:'ect', action:'پایش دمای آب'},
        {label:'سیستم خنک‌کاری (قابل انجام)', x:13, y:26, note:'بررسی کامل روند گرمایش موتور، ترموستات و عملکرد خنک‌کاری (قابل انجام).', channels:'ect,rpm', action:'بررسی سیستم خنک‌کاری'},
        {label:'سنسور دمای آب', x:76, y:64, note:'نمایش زنده دمای مایع خنک‌کننده و مقایسه با بازه نرمال.', channels:'ect', action:'نمودار دمای آب'},
        {label:'فن رادیاتور', x:44, y:51, note:'پایش دمای آب و ولتاژ باتری در لحظه عملکرد فن رادیاتور.', channels:'ect,battery', action:'بررسی فن رادیاتور'}
      ]
    }
  ];
  for (const section of sections) {
    const source = starters.get(section.id);
    if (!section.label && source) section.label = source.querySelector('strong').textContent;
    if (source) section.icon = source.querySelector('.task-icon');
  }
  let current = null;
  let selected = null;
  let secondSet = false;

  // Keep the 3x2 mechanical assembly sprite preloaded for smooth Level-2 cutaway zoom-in
  const assemblies = new Image();
  function drawAssembly() {
    if (!current || !assemblies.naturalWidth || !part) return;
    const w = assemblies.naturalWidth / 3;
    const h = assemblies.naturalHeight / 2;
    const ctx = part.getContext('2d');
    ctx.clearRect(0, 0, part.width, part.height);
    ctx.drawImage(assemblies, (current.tile % 3) * w, Math.floor(current.tile / 3) * h,
      w, h, 0, 0, part.width, part.height);
  }
  assemblies.onload = drawAssembly;
  assemblies.src = 'assets/subsystems.png';

  // Level-3 ultra-detailed component close-up sprite sheets (6 sheets x 4 parts = 24 parts!)
  const partSheets = new Map();
  function preloadPartSheet(tile) {
    if (partSheets.has(tile)) return partSheets.get(tile);
    const img = new Image();
    img.onload = () => {
      if (current && selected && current.tile === tile) drawMacro();
    };
    img.src = `assets/parts-${tile}.png`;
    partSheets.set(tile, img);
    return img;
  }

  function drawMacro() {
    if (!current || !selected || !macro) return;
    const sheetImg = preloadPartSheet(current.tile);
    const idx = current.parts.indexOf(selected);
    if (idx < 0) return;
    const ctx = macro.getContext('2d');
    ctx.clearRect(0, 0, macro.width, macro.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (sheetImg.complete && sheetImg.naturalWidth > 0) {
      const tw = sheetImg.naturalWidth / 2;
      const th = sheetImg.naturalHeight / 2;
      ctx.drawImage(sheetImg, (idx % 2) * tw, Math.floor(idx / 2) * th,
        tw, th, 0, 0, macro.width, macro.height);
    } else if (assemblies.naturalWidth > 0) {
      // Instant zoomed fallback crop from subsystems.png if high-res sheet is still decoding
      const w = assemblies.naturalWidth / 3;
      const h = assemblies.naturalHeight / 2;
      const cx = (current.tile % 3) * w + (selected.x / 100) * w;
      const cy = Math.floor(current.tile / 3) * h + (selected.y / 100) * h;
      const crop = Math.min(w, h) * 0.48;
      const sx = Math.max((current.tile % 3) * w, Math.min((current.tile % 3 + 1) * w - crop, cx - crop / 2));
      const sy = Math.max(Math.floor(current.tile / 3) * h, Math.min((Math.floor(current.tile / 3) + 1) * h - crop, cy - crop / 2));
      ctx.drawImage(assemblies, sx, sy, crop, crop, 0, 0, macro.width, macro.height);
    }
  }

  function cycleIdeas() {
    const keys = Object.keys(prompts);
    keys.forEach((id, index) => {
      const button = starters.get(id);
      if (!button) return;
      button.querySelector('strong').textContent = prompts[id];
      const half = Math.ceil(keys.length / 2);
      button.hidden = (index < half) === secondSet;
      button.style.animationDelay = (index % half) * 65 + 'ms';
      ideas.append(button);
    });
  }
  function stopSpeech() {
    if (sheet && !sheet.hidden) el('btnCloseVoice').click();
  }

  el('moreIdeas')?.addEventListener('click', () => {
    secondSet = !secondSet;
    cycleIdeas();
  });
  el('voiceOrb')?.addEventListener('click', () => el('btnMic').click());
  if (sheet) {
    new MutationObserver(() => {
      el('voiceOrb').setAttribute('aria-expanded', String(!sheet.hidden));
      el('voiceOrb').setAttribute('aria-label', sheet.hidden ? 'شروع فرمان صوتی' : 'پایان فرمان صوتی');
      if (!sheet.hidden) el('btnCloseVoice').focus({ preventScroll: true });
    }).observe(sheet, { attributeFilter: ['hidden'] });
  }

  function setBackLabel(text) {
    if (!back) return;
    back.innerHTML = backArrowSvg + text;
  }

  function updateInspection(item) {
    const wasZoomed = !!selected;
    selected = item;
    el('componentName').textContent = item ? item.label : current.label;
    el('componentNote').textContent = !item
      ? 'برای زوم و دیدن جزئیات بیشتر، یکی از قطعه‌ها را انتخاب کن.'
      : item.note || 'تست کمپرس هر چهار سیلندر را با هم مقایسه می‌کند.';
    inspect.textContent = item?.action || current.action;
    inspect.dataset.channelIds = item?.channels || '';
    inspect.dataset.starterId = item?.channels ? '' : item?.scenario || current.id;
    inspect.dataset.request = item && !item.action
      ? item.label + '، ' + inspect.textContent
      : inspect.textContent;
    current.parts.forEach((point, index) => {
      labels.children[index]?.setAttribute('aria-pressed', String(point === item));
      lines.children[index]?.classList.toggle('picked', point === item);
    });

    // Level-3 Macro Zoom choreography: dive smoothly onto the selected part!
    if (item) {
      part.style.setProperty('--part-shift-x', (50 - item.x) + '%');
      part.style.setProperty('--part-shift-y', (50 - item.y) + '%');
      drawMacro();
      macro?.setAttribute('aria-label', item.label + ' — نمای نزدیک با جزئیات');
      vehicle.classList.remove('part-zoom-out');
      vehicle.classList.add('part-zoom');
      if (wasZoomed && macro) {
        macro.classList.remove('swapping');
        void macro.offsetWidth;
        macro.classList.add('swapping');
      }
      el('scanTitle').innerHTML = `${item.label} <span class="scan-zoom-badge">نمای جزئیات</span>`;
      setBackLabel(current.label);
    } else {
      macro?.classList.remove('swapping');
      if (wasZoomed) vehicle.classList.add('part-zoom-out');
      vehicle.classList.remove('part-zoom');
      el('scanTitle').textContent = current.title;
      setBackLabel('نمای خودرو');
      requestAnimationFrame(placeMarkers);
    }
  }

  function choose(item) {
    if (current) {
      updateInspection(selected === item ? null : item);
      return;
    }
    stopSpeech();
    current = item;
    // Preload this subsystem's 4 high-detail Level-3 close-up renders immediately!
    preloadPartSheet(item.tile);
    // Focus the original car on the chosen coordinate, then reveal the full 3D assembly.
    car.style.setProperty('--shift-x', (50 - item.x) + '%');
    car.style.setProperty('--shift-y', (50 - item.y) + '%');
    drawAssembly();
    part.setAttribute('aria-label', item.title);
    vehicle.classList.remove('zoom-out', 'part-zoom', 'part-zoom-out');
    vehicle.classList.add('detail');
    el('scanTitle').textContent = item.title;
    setBackLabel('نمای خودرو');
    back.hidden = el('inspection').hidden = false;
    buildMap();
    updateInspection(null);
    back.focus({ preventScroll: true });
  }

  function showCar(returnFocus = true) {
    if (!current) return;
    const source = current;
    current = selected = null;
    macro?.classList.remove('swapping');
    vehicle.classList.toggle('zoom-out', returnFocus);
    vehicle.classList.remove('detail', 'part-zoom', 'part-zoom-out');
    el('scanTitle').textContent = homeTitle;
    setBackLabel('نمای خودرو');
    back.hidden = el('inspection').hidden = true;
    buildMap();
    if (returnFocus) labels.children[sections.indexOf(source)]?.focus({ preventScroll: true });
  }

  // Draw in CSS pixels so the leaders follow the art accurately across all tablet/side-by-side sizes.
  function placeMarkers() {
    if (!stage || !stage.clientWidth || !car || !part || !lines) return;
    const art = stage.querySelector('.scan-art');
    const image = current ? part : car;
    if (!image.offsetWidth || !image.offsetHeight) return;
    const left = art.offsetLeft + image.offsetLeft;
    const top = art.offsetTop + image.offsetTop;
    const points = current ? current.parts : sections;
    const boxes = [...labels.children].map(button => ({
      x: labels.offsetLeft + button.offsetLeft + button.offsetWidth / 2,
      y: labels.offsetTop + button.offsetTop + button.offsetHeight / 2
    }));
    points.forEach(({ x, y }, i) => {
      const mark = lines.children[i];
      const b = boxes[i];
      if (!mark || !b) return;
      const px = left + x * image.offsetWidth / 100;
      const py = top + y * image.offsetHeight / 100;
      const elbow = b.x + (px - b.x) * .51;
      mark.querySelector('path').setAttribute('d', 'M' + b.x + ' ' + b.y + ' H' + elbow + ' L' + px + ' ' + py);
      mark.querySelector('g').setAttribute('transform', 'translate(' + px + ' ' + py + ')');
    });
  }

  function buildMap() {
    if (!labels || !lines) return;
    labels.replaceChildren();
    lines.replaceChildren();
    const points = current ? current.parts : sections;
    points.forEach((item, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'scan-label';
      const textWrap = document.createElement('span');
      textWrap.className = 'scan-label-text';
      const text = document.createElement('strong');
      text.textContent = item.label;
      textWrap.append(text);
      if (item.sub) {
        const sub = document.createElement('small');
        sub.textContent = item.sub;
        textWrap.append(sub);
      }
      const badge = document.createElement('span');
      badge.className = 'map-number';
      badge.textContent = item.label.match(/[۱-۴]$/)?.[0] || (i + 1).toLocaleString('fa-IR');
      badge.setAttribute('aria-hidden', 'true');
      if (item.icon) {
        button.append(item.icon.cloneNode(true));
        button.dataset.system = item.id;
      } else {
        button.setAttribute('aria-pressed', 'false');
      }
      button.append(badge, textWrap);
      const mark = document.createElementNS(lines.namespaceURI, 'g');
      mark.setAttribute('focusable', 'false');
      mark.addEventListener('pointerdown', event => event.preventDefault());
      mark.innerHTML = '<path pathLength="1"/><g><circle class="target" r="20"/><circle class="halo" r="11"/><circle class="point" r="5"/><text y=".36em">' + badge.textContent + '</text></g>';
      button.style.setProperty('--i', i);
      mark.style.setProperty('--i', i);
      for (const control of [button, mark]) {
        control.addEventListener('click', () => choose(item));
        for (const type of ['pointerenter', 'focus', 'pointerleave', 'blur']) {
          control.addEventListener(type, () => {
            const on = type === 'pointerenter' || type === 'focus';
            button.classList.toggle('over', on);
            mark.classList.toggle('over', on);
          });
        }
      }
      lines.append(mark);
      labels.append(button);
    });
    placeMarkers();
  }

  if (car && part) {
    for (const image of [car, part]) {
      image.addEventListener('click', event => {
        const rect = image.getBoundingClientRect();
        const distance = item => Math.hypot(
          event.clientX - rect.x - rect.width * item.x / 100,
          event.clientY - rect.y - rect.height * item.y / 100
        );
        const points = current ? current.parts : sections;
        choose(points.reduce((a, b) => distance(a) < distance(b) ? a : b));
      });
    }
  }
  // Clicking the macro close-up canvas zooms smoothly back out to its subsystem assembly!
  macro?.addEventListener('click', () => {
    if (current && selected) updateInspection(null);
  });
  back?.addEventListener('click', () => {
    if (current && selected) updateInspection(null);
    else showCar();
  });

  window.addEventListener('nelin-agent-closed', () => {
    secondSet = false;
    cycleIdeas();
    agent.querySelector('.agent-workspace').scrollTop = 0;
  });

  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (agent.classList.contains('active') && sheet && !sheet.hidden) {
      stopSpeech();
      el('btnMic').focus();
      event.preventDefault();
      event.stopImmediatePropagation();
    } else if (checkupScreen?.classList.contains('active') && current && selected) {
      updateInspection(null);
      event.preventDefault();
      event.stopImmediatePropagation();
    } else if (checkupScreen?.classList.contains('active') && current) {
      showCar();
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  // Notch Assistant stays purely on Companion view (Car Explorer lives in #screenCheckup!)
  agent.classList.add('with-explorer');
  if (tabs) tabs.hidden = true;
  if (companion) companion.hidden = false;
  agent.dataset.layout = '4';
  el('chatInput').placeholder = 'اینجا بنویس یا با میکروفون بگو…';

  ideas.id = 'ideasList';
  companion.append(ideas);
  cycleIdeas();
  buildMap();

  const resize = new ResizeObserver(placeMarkers);
  for (const node of [stage, labels, car, part]) {
    if (node) resize.observe(node);
  }
  car?.addEventListener('load', placeMarkers);
  document.fonts.ready.then(placeMarkers);

  window.NelinVehicleExplorer = {
    refresh: placeMarkers,
    reset: () => showCar(false)
  };
})();
