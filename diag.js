/* ============================================================================
   NegarKhodro Gen-3 Manual Diag Path Navigator
   Drives the full real Diag_Menu hierarchy (27,612 nodes across 17 Excel files)
   Category (سواری/موتورسیکلت) -> Company -> Vehicle -> Sub-model -> System -> ECU -> Ops
   ============================================================================ */

(() => {
  const DATA = window.DIAG_MENU_DATA;
  if (!DATA) return;

  const $ = (id) => document.getElementById(id);
  const screenHome = $('screenHome');
  const screenDiag = $('screenDiag');
  const btnOpenDiag = $('btnOpenDiag');
  const stepTitleEl = $('diagStepTitle');
  const crumbEl = $('diagBreadcrumb');
  const searchWrap = $('diagSearchWrap');
  const searchInput = $('diagSearchInput');
  const bodyEl = $('diagBody');
  const pageInfoEl = $('diagPageInfo');
  const btnPrev = $('diagBtnPrev');
  const btnBack = $('diagBtnBack');
  const btnNext = $('diagBtnNext');
  const btnHome = $('diagBtnHome');

  const nav = {
    // stack entries: { type: 'root'|'brands'|'nodes'|'leaf', title, label, items, node, page }
    stack: [],
    query: ''
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function openDiag() {
    nav.stack = [{ type: 'root', title: 'انتخاب دسته', label: 'دیاگ', page: 0 }];
    nav.query = '';
    searchInput.value = '';
    screenHome.classList.remove('active');
    $('screenCheckup')?.classList.remove('active');
    screenDiag.classList.add('active');
    render();
  }

  function closeDiagToHome() {
    screenDiag.classList.remove('active');
    screenHome.classList.add('active');
  }

  function goBack() {
    if (nav.stack.length <= 1) {
      closeDiagToHome();
      return;
    }
    nav.stack.pop();
    nav.query = '';
    searchInput.value = '';
    render();
  }

  function jumpToLevel(idx) {
    if (idx < 0 || idx >= nav.stack.length) return;
    nav.stack = nav.stack.slice(0, idx + 1);
    nav.query = '';
    searchInput.value = '';
    render();
  }

  function inferStepTitle(depth, items, category) {
    if (depth === 1) return category === 'cars' ? 'انتخاب شرکت' : 'انتخاب برند موتورسیکلت';
    if (depth === 2) return 'انتخاب خودرو';
    const allLeaves = items && items.length > 0 && items.every((x) => !x.c || x.c.length === 0);
    if (allLeaves) return 'منوی عملیات ECU';
    if (depth === 3) return 'انتخاب مدل / بخش';
    if (depth === 4) return 'انتخاب سیستم / ECU';
    return 'انتخاب یونیت / ECU';
  }

  function pushNode(node, category) {
    if (!node.c || node.c.length === 0) {
      nav.stack.push({
        type: 'leaf',
        title: node.n,
        label: node.n,
        node,
        category,
        page: 0
      });
    } else {
      const depth = nav.stack.length;
      nav.stack.push({
        type: 'nodes',
        title: inferStepTitle(depth, node.c, category),
        label: node.n,
        items: node.c,
        node,
        category,
        page: 0
      });
    }
    nav.query = '';
    searchInput.value = '';
    render();
  }

  function getFilteredItems(frame) {
    const raw = frame.items || [];
    const q = nav.query.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter((item) =>
      (item.n && item.n.toLowerCase().includes(q)) ||
      (item.e && item.e.toLowerCase().includes(q))
    );
  }

  function renderBreadcrumb() {
    crumbEl.innerHTML = nav.stack.map((frame, idx) => {
      const isLast = idx === nav.stack.length - 1;
      const sep = idx > 0 ? '<span class="diag-crumb-sep">‹</span>' : '';
      if (isLast) {
        return `${sep}<span class="diag-crumb-current">${escapeHtml(frame.label)}</span>`;
      }
      return `${sep}<button type="button" class="diag-crumb-btn" data-crumb="${idx}">${escapeHtml(frame.label)}</button>`;
    }).join('');

    crumbEl.querySelectorAll('[data-crumb]').forEach((btn) => {
      btn.addEventListener('click', () => jumpToLevel(Number(btn.getAttribute('data-crumb'))));
    });
  }

  function renderCategoryRoot() {
    searchWrap.hidden = true;
    pageInfoEl.hidden = true;
    btnPrev.disabled = true;
    btnNext.disabled = true;

    bodyEl.innerHTML = `
      <div class="diag-frame-box">
        <div class="diag-cat-grid">
          <button type="button" class="diag-cat-card" id="diagCatCars">
            <div class="diag-cat-art">
              <svg viewBox="0 0 240 120" width="220" height="110" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="iceCarBody" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="55%" stop-color="#dbeeff"/>
                    <stop offset="100%" stop-color="#a8d0ff"/>
                  </linearGradient>
                  <linearGradient id="iceCarGlass" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#4ea1ff"/>
                    <stop offset="100%" stop-color="#144fe5"/>
                  </linearGradient>
                </defs>
                <ellipse cx="120" cy="100" rx="88" ry="8" fill="#1763ed" opacity="0.14"/>
                <path d="M24 76 C24 60 36 52 54 48 L84 30 C100 22 134 21 154 30 L186 46 C206 51 214 60 214 76 Z" fill="url(#iceCarBody)" stroke="#1763ed" stroke-width="2.6" stroke-linejoin="round"/>
                <path d="M64 48 L88 34 C104 27 132 27 148 34 L172 47 Z" fill="url(#iceCarGlass)" opacity="0.9"/>
                <path d="M138 56 H206 C210 62 212 68 212 75 H142 C136 69 135 62 138 56 Z" fill="url(#iceCarGlass)" opacity="0.22"/>
                <circle cx="66" cy="79" r="17" fill="#ffffff" stroke="#1763ed" stroke-width="3"/>
                <circle cx="66" cy="79" r="8" fill="#338cff" opacity="0.28"/>
                <circle cx="174" cy="79" r="17" fill="#ffffff" stroke="#1763ed" stroke-width="3"/>
                <circle cx="174" cy="79" r="8" fill="#338cff" opacity="0.28"/>
              </svg>
            </div>
            <div>
              <span class="diag-cat-label">سواری</span>
              <span class="diag-cat-sub">${DATA.cars.length} خودروساز • منوی کامل دیاگ</span>
            </div>
            <svg viewBox="0 0 24 24" class="line arrow" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
          </button>

          <button type="button" class="diag-cat-card" id="diagCatMoto">
            <div class="diag-cat-art">
              <svg viewBox="0 0 240 120" width="220" height="110" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="iceMotoGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#38bdf8"/>
                    <stop offset="100%" stop-color="#144fe5"/>
                  </linearGradient>
                </defs>
                <ellipse cx="120" cy="100" rx="80" ry="8" fill="#1763ed" opacity="0.14"/>
                <circle cx="64" cy="78" r="19" fill="#ffffffcc" stroke="#1763ed" stroke-width="3.2"/>
                <circle cx="64" cy="78" r="9" fill="#38bdf8" opacity="0.25"/>
                <circle cx="178" cy="78" r="19" fill="#ffffffcc" stroke="#1763ed" stroke-width="3.2"/>
                <circle cx="178" cy="78" r="9" fill="#38bdf8" opacity="0.25"/>
                <path d="M64 78 L98 52 L144 52 L166 34 L178 78" stroke="url(#iceMotoGrad)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M96 47 C110 34 134 34 146 47" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round"/>
                <path d="M150 28 L170 26 L174 37" stroke="#1763ed" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M84 74 H146" stroke="#1763ed" stroke-width="3.5" stroke-linecap="round"/>
              </svg>
            </div>
            <div>
              <span class="diag-cat-label">موتورسیکلت</span>
              <span class="diag-cat-sub">${DATA.motorcycles.length} برند موتورسیکلت</span>
            </div>
            <svg viewBox="0 0 24 24" class="line arrow" style="color:#04877f;" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
          </button>
        </div>
      </div>
    `;

    $('diagCatCars').addEventListener('click', () => {
      nav.stack.push({
        type: 'brands',
        title: 'انتخاب شرکت',
        label: 'سواری',
        items: DATA.cars,
        category: 'cars',
        page: 0
      });
      render();
    });

    $('diagCatMoto').addEventListener('click', () => {
      nav.stack.push({
        type: 'nodes',
        title: 'انتخاب برند موتورسیکلت',
        label: 'موتورسیکلت',
        items: DATA.motorcycles,
        category: 'moto',
        page: 0
      });
      render();
    });
  }

  function renderBrands(frame) {
    searchWrap.hidden = false;
    const filtered = getFilteredItems(frame);
    const perPage = 8;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (frame.page >= totalPages) frame.page = totalPages - 1;
    const slice = filtered.slice(frame.page * perPage, (frame.page + 1) * perPage);

    btnPrev.disabled = frame.page <= 0;
    btnNext.disabled = frame.page >= totalPages - 1;
    pageInfoEl.hidden = false;
    pageInfoEl.textContent = `صفحه ${frame.page + 1} از ${totalPages}`;

    bodyEl.innerHTML = `
      <div class="diag-frame-box">
        ${slice.length === 0 ? '<div style="padding:36px;text-align:center;color:var(--text-muted);">موردی با این عبارت پیدا نشد.</div>' : `
          <div class="diag-brand-grid">
            ${slice.map((b, i) => `
              <button type="button" class="diag-brand-tile" data-bidx="${i}">
                <span class="diag-brand-emblem">${escapeHtml(b.code || b.e.slice(0, 3).toUpperCase())}</span>
                <span class="diag-brand-name">${escapeHtml(b.n)}</span>
                <span class="diag-brand-count">${(b.c || []).length} خودرو</span>
              </button>
            `).join('')}
          </div>
        `}
      </div>
      ${totalPages > 1 ? `
        <div class="diag-dots">
          ${Array.from({ length: totalPages }, (_, i) => `<button type="button" class="diag-dot ${i === frame.page ? 'active' : ''}" data-dot="${i}" aria-label="صفحه ${i + 1}"></button>`).join('')}
        </div>
      ` : ''}
    `;

    bodyEl.querySelectorAll('[data-bidx]').forEach((btn) => {
      btn.addEventListener('click', () => pushNode(slice[Number(btn.getAttribute('data-bidx'))], 'cars'));
    });
    bodyEl.querySelectorAll('[data-dot]').forEach((dot) => {
      dot.addEventListener('click', () => {
        frame.page = Number(dot.getAttribute('data-dot'));
        render();
      });
    });
  }

  function renderNodes(frame) {
    searchWrap.hidden = false;
    const filtered = getFilteredItems(frame);
    const perPage = 12;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    if (frame.page >= totalPages) frame.page = totalPages - 1;
    const slice = filtered.slice(frame.page * perPage, (frame.page + 1) * perPage);

    btnPrev.disabled = frame.page <= 0;
    btnNext.disabled = frame.page >= totalPages - 1;
    pageInfoEl.hidden = false;
    pageInfoEl.textContent = `صفحه ${frame.page + 1} از ${totalPages}`;

    const folderIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/></svg>';
    const opIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>';

    bodyEl.innerHTML = `
      <div class="diag-frame-box">
        ${slice.length === 0 ? '<div style="padding:36px;text-align:center;color:var(--secondary);">موردی پیدا نشد.</div>' : `
          <div class="diag-node-grid">
            ${slice.map((item, i) => {
              const childCount = (item.c || []).length;
              const isLeaf = childCount === 0;
              return `
                <button type="button" class="diag-node-tile ${isLeaf ? 'is-leaf' : ''}" data-nidx="${i}">
                  <div class="diag-node-right">
                    <span class="diag-node-icon">${isLeaf ? opIcon : folderIcon}</span>
                    <div style="min-width:0;">
                      <div class="diag-node-name">${escapeHtml(item.n)}</div>
                      ${item.e && item.e !== item.n ? `<div class="diag-node-en">${escapeHtml(item.e)}</div>` : ''}
                    </div>
                  </div>
                  <span class="diag-node-badge">${isLeaf ? 'اجرا' : `${childCount}`}</span>
                </button>
              `;
            }).join('')}
          </div>
        `}
      </div>
      ${totalPages > 1 ? `
        <div class="diag-dots">
          ${Array.from({ length: totalPages }, (_, i) => `<button type="button" class="diag-dot ${i === frame.page ? 'active' : ''}" data-dot="${i}" aria-label="صفحه ${i + 1}"></button>`).join('')}
        </div>
      ` : ''}
    `;

    bodyEl.querySelectorAll('[data-nidx]').forEach((btn) => {
      btn.addEventListener('click', () => pushNode(slice[Number(btn.getAttribute('data-nidx'))], frame.category));
    });
    bodyEl.querySelectorAll('[data-dot]').forEach((dot) => {
      dot.addEventListener('click', () => {
        frame.page = Number(dot.getAttribute('data-dot'));
        render();
      });
    });
  }

  function renderLeafOperation(frame) {
    searchWrap.hidden = true;
    btnPrev.disabled = true;
    btnNext.disabled = true;
    pageInfoEl.hidden = true;

    const node = frame.node;
    const pathText = nav.stack.slice(1).map((f) => f.label).join(' › ');
    const ecuLabel = nav.stack.length >= 2 ? nav.stack[nav.stack.length - 2].label : node.n;
    const opKey = (node.e || node.n || '').toLowerCase();

    let contentHtml = '';
    if (opKey.includes('ident') || opKey.includes('شناس')) {
      contentHtml = `
        <table class="clean-table">
          <tbody>
            <tr><td><strong>واحد کنترل (ECU)</strong></td><td class="mono">${escapeHtml(ecuLabel)}</td></tr>
            <tr><td><strong>شناسه نود دیاگ (Node ID)</strong></td><td class="mono">${escapeHtml(node.id || 'ECU_NODE_READY')}</td></tr>
            <tr><td><strong>شماره شاسی (VIN)</strong></td><td class="mono">NAAM01CH6NG142891</td></tr>
            <tr><td><strong>نسخه نرم‌افزار / کالیبراسیون</strong></td><td class="mono">SW_V4.12 / CAL_2026_STD</td></tr>
            <tr><td><strong>ولتاژ تغذیه ECU</strong></td><td class="mono" style="color:var(--ok);font-weight:800;">13.8 V</td></tr>
          </tbody>
        </table>
      `;
    } else if (opKey.includes('fault') || opKey.includes('خطا')) {
      contentHtml = `
        <div class="dtc-card">
          <div class="dtc-top">
            <div><span class="dtc-id">P0134</span> <span class="tag tag-blue">دائم</span></div>
            <span class="tag tag-err">فعال</span>
          </div>
          <div class="dtc-name">عدم فعالیت یا پاسخ کند سنسور اکسیژن بالادست (Bank 1 Sensor 1)</div>
        </div>
        <div class="dtc-card" style="border-right-color:var(--nk-orange);">
          <div class="dtc-top">
            <div><span class="dtc-id" style="color:var(--warn);">P0171</span> <span class="tag tag-warn">موقت</span></div>
          </div>
          <div class="dtc-name">مخلوط سوخت و هوا فقیر (System Too Lean)</div>
        </div>
      `;
    } else if (opKey.includes('param') || opKey.includes('پارامتر')) {
      contentHtml = `
        <table class="clean-table">
          <thead><tr><th>پارامتر</th><th>مقدار لحظه‌ای</th><th>واحد</th></tr></thead>
          <tbody>
            <tr><td>دور موتور (RPM)</td><td class="mono" style="font-weight:800;color:var(--nk-blue);">842</td><td>RPM</td></tr>
            <tr><td>دمای مایع خنک‌کننده (ECT)</td><td class="mono" style="font-weight:800;color:var(--ok);">88.4</td><td>°C</td></tr>
            <tr><td>فشار منیفولد ورودی (MAP)</td><td class="mono" style="font-weight:800;">33.2</td><td>kPa</td></tr>
            <tr><td>زمان پاشش انژکتور</td><td class="mono" style="font-weight:800;">3.18</td><td>ms</td></tr>
            <tr><td>ولتاژ سنسور اکسیژن ۱</td><td class="mono" style="font-weight:800;">0.48</td><td>V</td></tr>
            <tr><td>ولتاژ باتری</td><td class="mono" style="font-weight:800;color:var(--ok);">14.1</td><td>V</td></tr>
          </tbody>
        </table>
      `;
    } else if (opKey.includes('actuat') || opKey.includes('عملگر')) {
      contentHtml = `
        <div class="diag-node-grid">
          <div class="diag-node-tile is-leaf"><div><div class="diag-node-name">فن دور کند</div><div class="diag-node-en">Cooling Fan Low</div></div><span class="diag-node-badge">تست</span></div>
          <div class="diag-node-tile is-leaf"><div><div class="diag-node-name">فن دور تند</div><div class="diag-node-en">Cooling Fan High</div></div><span class="diag-node-badge">تست</span></div>
          <div class="diag-node-tile is-leaf"><div><div class="diag-node-name">رله پمپ بنزین</div><div class="diag-node-en">Fuel Pump Relay</div></div><span class="diag-node-badge">تست</span></div>
          <div class="diag-node-tile is-leaf"><div><div class="diag-node-name">انژکتور سیلندر ۱ تا ۴</div><div class="diag-node-en">Injector Cut-Out</div></div><span class="diag-node-badge">تست</span></div>
        </div>
      `;
    } else {
      contentHtml = `
        <div style="padding:18px;background:var(--surface-subtle);border:1px solid var(--border-soft);border-radius:12px;font-size:13px;line-height:1.8;">
          عملیات <strong>${escapeHtml(node.n)}</strong> برای واحد <strong>${escapeHtml(ecuLabel)}</strong> آماده اجراست.
          ${node.id ? `<div class="mono" style="margin-top:6px;font-size:11.5px;color:var(--text-muted);">Node ID: ${escapeHtml(node.id)}</div>` : ''}
        </div>
      `;
    }

    bodyEl.innerHTML = `
      <div class="diag-op-panel">
        <div class="diag-op-head">
          <div>
            <h2>${escapeHtml(node.n)} — ${escapeHtml(ecuLabel)}</h2>
            <div class="diag-op-path">${escapeHtml(pathText)}</div>
          </div>
          <span class="tag tag-ok">● ECU متصل</span>
        </div>

        ${contentHtml}
      </div>
    `;
  }

  function render() {
    const frame = nav.stack[nav.stack.length - 1];
    stepTitleEl.textContent = frame.title;
    renderBreadcrumb();

    if (frame.type === 'root') renderCategoryRoot();
    else if (frame.type === 'brands') renderBrands(frame);
    else if (frame.type === 'nodes') renderNodes(frame);
    else if (frame.type === 'leaf') renderLeafOperation(frame);
  }

  // Wire home card & navigation controls
  if (btnOpenDiag) {
    btnOpenDiag.addEventListener('click', openDiag);
    btnOpenDiag.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDiag();
      }
    });
  }

  btnHome.addEventListener('click', closeDiagToHome);
  btnBack.addEventListener('click', goBack);
  btnPrev.addEventListener('click', () => {
    const frame = nav.stack[nav.stack.length - 1];
    if (frame.page > 0) {
      frame.page--;
      render();
    }
  });
  btnNext.addEventListener('click', () => {
    const frame = nav.stack[nav.stack.length - 1];
    frame.page++;
    render();
  });

  searchInput.addEventListener('input', () => {
    nav.query = searchInput.value;
    const frame = nav.stack[nav.stack.length - 1];
    frame.page = 0;
    render();
  });

  // Match Nelin Notch 3D depth recession ONLY in non-docked modal mode;
  // in docked mode, dock.js keeps Manual Diag live right beside the assistant!
  const isDockedMode = () => $('screenAgent')?.classList.contains('with-explorer');
  window.addEventListener('nelin-agent-opened', () => {
    if (!isDockedMode() && screenDiag.classList.contains('active')) {
      screenDiag.classList.add('depth-receded');
      screenDiag.inert = true;
    }
  });
  window.addEventListener('nelin-agent-closed', () => {
    screenDiag.classList.remove('depth-receded');
    screenDiag.inert = false;
  });
})();
