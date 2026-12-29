// Only presentation and focus management. Navigation remains in app.js and notch.js.
(() => {
  const home = document.getElementById('screenHome');
  const hit = document.getElementById('nelinNotchHit');
  const docked = document.getElementById('screenAgent').classList.contains('with-explorer');

  // The home tools are prototype placeholders. Keep them independently
  // operable without interrupting an inspection or pretending to run one.
  if (docked) {
    const notice = document.createElement('div');
    notice.className = 'home-notice';
    notice.setAttribute('role','status');
    // Keep click feedback readable above the dashboard's tint.
    home.parentElement.append(notice);
    let timer;
    // Only bind placeholder notice to disabled placeholder tools & nav items
    // (#btnOpenDiag and #btnOpenCheckup open their real screens!)
    for (const control of home.querySelectorAll('.tool[aria-disabled="true"],.nav-item')) {
      control.removeAttribute('aria-disabled');
      control.setAttribute('role','button');
      control.tabIndex = 0;
      const name = control.querySelector('h2,span').textContent;
      control.setAttribute('aria-label',name);
      control.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        control.click();
      });
      control.addEventListener('click', () => {
        clearTimeout(timer);
        notice.textContent = control.matches('.current')
          ? 'در داشبورد هستی' : '«' + name + '» در این نسخه نمایشی است.';
        notice.classList.add('visible');
        timer = setTimeout(() => notice.classList.remove('visible'), 1800);
      });
    }
  }

  // Track expanded Notch state when showing "دستیار هوشمند".
  new ResizeObserver(([entry]) => {
    hit.parentElement.classList.toggle('has-title', entry.contentRect.width > 182);
  }).observe(hit);

  window.addEventListener('nelin-agent-opened', () => {
    home.inert = !docked;
    hit.setAttribute('aria-label', 'بستن دستیار هوشمند دیاگ');
    if (!home.contains(document.activeElement)) {
      document.getElementById('btnBackHome').focus({preventScroll:true});
    }
  });
  window.addEventListener('nelin-agent-closed', () => {
    home.inert = false;
    hit.setAttribute('aria-label', 'باز کردن دستیار هوشمند دیاگ');
    if (!home.contains(document.activeElement)) hit.focus({preventScroll:true});
  });
})();
