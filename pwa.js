/* ============================================================================
   NegarKhodro Gen-3 Diag PWA Controller
   - Registers offline Service Worker (sw.js)
   - Manages native Chrome/Edge/Android install prompt + iOS Safari guidance
   - Supports App Shortcuts (?open=diag | ?open=checkup | ?open=agent)
   ============================================================================ */

(() => {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  const installBtn = document.getElementById('pwaInstallBtn');
  const guideModal = document.getElementById('pwaGuideModal');
  const guideClose = document.getElementById('pwaGuideClose');
  const toastEl = document.getElementById('pwaToast');

  let deferredPrompt = null;
  let toastTimer = 0;

  function showToast(msg, ms = 2600) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('visible'), ms);
  }

  // 1. Register Service Worker for full offline caching & PWA installability
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
    // On the first visit, let the worker take control before loading the
    // voice bundle. Keep the mic usable if installation is slow or blocked.
    window.voiceCacheReady = new Promise(resolve => {
      if (navigator.serviceWorker.controller) resolve();
      else {
        navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true});
        setTimeout(resolve,5000);
      }
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                showToast('نسخه جدید برنامه آماده شد؛ برای اعمال صفحه را تازه‌سازی کنید.', 3500);
              }
            });
          });
        })
        .catch(() => resolve());
    });
  }

  // 2. Capture native install prompt (Android Chrome, Windows Chrome/Edge, Samsung Internet)
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn && !isStandalone) {
      installBtn.hidden = false;
    }
  });

  // Show manual Add-to-Home-Screen hint button on iOS/iPadOS Safari when not installed
  if (isIOS && !isStandalone && installBtn) {
    installBtn.hidden = false;
  }

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try {
          const { outcome } = await deferredPrompt.userChoice;
          if (outcome === 'accepted') {
            installBtn.hidden = true;
            showToast('در حال نصب برنامه دیاگ نسل ۳...');
          }
        } catch (_) {}
        deferredPrompt = null;
      } else if (isIOS && guideModal) {
        guideModal.hidden = false;
      } else {
        showToast('از منوی مرورگر گزینه «Install app / نصب برنامه» را انتخاب کنید.');
      }
    });
  }

  guideClose?.addEventListener('click', () => {
    if (guideModal) guideModal.hidden = true;
  });
  guideModal?.addEventListener('click', (e) => {
    if (e.target === guideModal) guideModal.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (installBtn) installBtn.hidden = true;
    showToast('برنامه دیاگ نسل ۳ با موفقیت نصب شد ✓');
  });

  // 3. Offline / Online feedback
  window.addEventListener('offline', () => showToast('حالت آفلاین فعال است — تمام بخش‌ها در دسترس‌اند'));
  window.addEventListener('online', () => showToast('اتصال اینترنت برقرار شد'));

  // 4. Support PWA Launcher Shortcuts (?open=diag | ?open=checkup | ?open=agent)
  window.addEventListener('load', async () => {
    await window.dashboardReady;
    const open = new URLSearchParams(location.search).get('open');
    if (open === 'diag') {
      document.getElementById('btnOpenDiag')?.click();
    } else if (open === 'checkup') {
      document.getElementById('btnOpenCheckup')?.click();
    } else if (open === 'agent') {
      window.NelinDiagNotch?.openAssistant();
    }
  });
})();
