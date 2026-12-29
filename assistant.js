(() => {
  const agent = document.getElementById('screenAgent');
  const picker = document.getElementById('layoutPicker');
  const mic = document.getElementById('btnMic');
  const speak = document.getElementById('speakNow');
  const field = document.getElementById('chatInput');
  const list = document.querySelector('#agentWelcome .tasks');
  const options = new URLSearchParams(location.search);
  const preview = options.get('preview') === 'assistant';

  // Brief titles share the original scenario IDs and the same start actions.
  const tools = {
    water_temp: ['دمای آب', 'نمایش نمودار زنده', 'M14 13.6V5a3 3 0 0 0-6 0v8.6a5 5 0 1 0 6 0ZM11 9v8m6-12h3m-3 4h2M4 5H2M4 9H3'],
    live_rpm: ['دور موتور', 'نمایش لحظه‌ای دور موتور', 'M3 19a10 10 0 1 1 18 0H3ZM12 15l5-6M5 13h1M8 8l1 1m3-4v1m6 7h1M13 15a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z'],
    check_engine: ['چراغ چک', 'خواندن کدهای خطا', 'M5 10h2l2-3h7l2 3v2h2l1-2h1v9h-1l-1-2h-2v2H9l-2-2H5ZM2 9v9m0-5h3m5-9h5m-2.5 0v3M12 11v2m0 3h.01'],
    high_consumption: ['مصرف سوخت', 'بررسی علت مصرف بالا', 'M3 21h12m-10 0V5q0-2 2-2h5q2 0 2 2v16M5 10h9m0 3h1q2 0 2 2v2a2 2 0 0 0 4 0V8l-4-4m1 1v3q0 2 3 2'],
    smart_checkup: ['چکاپ کامل', 'بررسی سلامت موتور', 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6'],
    compress_test: ['تست کمپرس', 'بررسی عملکرد سیلندرها', 'M3 4v16m18-16v16M3 8h18M3 12h18m-9 0v9m-4-4 4 4 4-4M7 5V3m10 2V3'],
    tuning_o2_delete: ['تیونینگ و حذف اکسیژن ۲', 'پیش‌چک سلامت و برنامه‌ریزی ECU', 'M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 14h6m2-6h6m2 8h6']
  };
  for (const {id, title} of window.PHASE1_DATA.starters) {
    const [label, detail, path] = tools[id] || [title, '', 'M12 4v16m-8-8h16'];
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.starter = id;
    button.title = title;
    button.innerHTML = `
      <span class="task-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></span>
      <span class="task-title"><strong>${label}</strong><small>${detail}</small></span>
      <svg class="task-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>`;
    list.append(button);
  }

  speak.append(mic.querySelector('svg').cloneNode(true));
  speak.addEventListener('click', () => mic.click());
  const wave = document.getElementById('speechWave');
  wave.innerHTML = Array.from({length: 35}, (_, i) =>
    `<path d="M0 75 C135 ${90 + i*1.6} 182 ${-119 + i*7} 322 75 S460 ${135 - i*5} 530 75 S681 ${250 - i*6} 789 75 Q855 ${20 + i*4} 960 75" stroke="hsl(${195 + 2.4*i} 90% 65%)"/>`
  ).join('');

  function selectLayout(value) {
    const layout = ['1','2','3'].includes(value) ? value : '1';
    agent.dataset.layout = layout;
    for (const button of picker.children) {
      button.setAttribute('aria-pressed', String(button.dataset.choice === layout));
    }
    field.placeholder = layout === '3' ? 'یا درخواستت رو بنویس…' : 'مشکل خودرو رو اینجا بنویس…';
  }
  selectLayout(options.get('layout'));
  if (preview) {
    picker.hidden = false;
    picker.addEventListener('click', event => {
      const choice = event.target.dataset.choice;
      if (!choice) return;
      selectLayout(choice);
    });
    window.addEventListener('load', () => window.NelinDiagNotch.openAssistant(), { once:true });
  }
})();
