/* ============================================================================
   NegarKhodro Gen-3 Diag AI Agent — Phase 1 Clean Antigravity-Style Engine
   - Ultra-minimal collapsible Persian traces (Plan / Tool / Thought)
   - Full from-zero Vehicle & ECU Identification (Auto-Scan or Brand->Model->ECU)
   - Live Water Temp (ECT) + Live Engine Speed (RPM) + Dual Live View
   - Full Lambda Sensor Test UI (aligned with diag_ui_proposals.png & poster)
   ============================================================================ */

(function () {
  const DATA = window.PHASE1_DATA;
  const $ = (id) => document.getElementById(id);

  const state = {
    runId: 0,
    liveTimer: null,
    activeParams: [],
    paramSeries: {},
    paramTick: 0,
    vehicle: null // starts strictly unknown (null)
  };

  // =========================================================================
  // UTILITIES
  // =========================================================================
  function wait(ms, runId) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (runId !== state.runId) reject(new Error('CANCELLED'));
        else resolve();
      }, ms);
    });
  }

  function stopLiveTimers() {
    if (state.liveTimer) {
      clearInterval(state.liveTimer);
      state.liveTimer = null;
    }
    state.activeParams = [];
  }

  function notchMood(mode) {
    if (window.NelinDiagNotch) window.NelinDiagNotch.setAssistantMood(mode);
  }

  function notchReact(mood, dur = 1.4, bounce = true, followup = null) {
    if (window.NelinDiagNotch) window.NelinDiagNotch.triggerReaction(mood, dur, bounce, followup);
  }

  function setBusChip(mode, text) {
    $('busDot').className = 'status-dot ' + mode;
    $('busText').textContent = text;
    if (mode === 'stream') notchMood('stream');
    else if (mode === 'idle') notchMood('idle');
  }

  function updateVehicleHeader() {
    const el = $('agentVehicleStatus');
    if (state.vehicle) {
      el.textContent = `${state.vehicle.vehicle} • ${state.vehicle.ecu}`;
    } else {
      el.textContent = 'خودرو هنوز شناسایی نشده';
    }
  }

  function scrollFeed() {
    const f = $('chatFeed');
    f.scrollTop = f.scrollHeight;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function formatJson(obj) {
    return escapeHtml(JSON.stringify(obj, null, 2));
  }

  // =========================================================================
  // CHAT BUBBLES
  // =========================================================================
  function addUserBubble(text, isVoice = false) {
    if (!$('voiceSheet').hidden) $('btnCloseVoice').click();
    $('screenAgent').classList.add('in-session');
    const el = document.createElement('div');
    el.className = 'bubble bubble-user';
    el.innerHTML = `${isVoice ? '<div class="voice-pill">🎙️ فرمان صوتی</div><br/>' : ''}${escapeHtml(text)}`;
    $('chatFeed').appendChild(el);
    scrollFeed();
  }

  function addAgentBubble(html, chips = []) {
    const el = document.createElement('div');
    el.className = 'bubble bubble-agent';
    el.innerHTML = html;

    if (chips.length) {
      const row = document.createElement('div');
      row.className = 'quick-chips';
      chips.forEach((c) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'q-btn ' + (c.accent ? 'accent' : '');
        b.textContent = c.label;
        b.addEventListener('click', () => {
          row.querySelectorAll('button').forEach((btn) => (btn.disabled = true));
          c.onClick();
        });
        row.appendChild(b);
      });
      el.appendChild(row);
    }

    $('chatFeed').appendChild(el);
    scrollFeed();
    return el;
  }

  /* Human-in-the-Loop Permission Gate (Tier 1 / Tier 2 Safety Approval) */
  function askUserPermission({ title, tierLabel, isTier2 = false, desc, checks = [], allowLabel = 'تأیید و اجرا', denyLabel = 'انصراف' }, runId) {
    return new Promise((resolve, reject) => {
      if (runId !== state.runId) return reject(new Error('CANCELLED'));
      const card = document.createElement('div');
      card.className = 'perm-card' + (isTier2 ? ' tier2' : '');
      card.innerHTML = `
        <div class="perm-head">
          <span class="perm-title">${escapeHtml(title)}</span>
          <span class="tag ${isTier2 ? 'tag-err' : 'tag-warn'}">${escapeHtml(tierLabel)}</span>
        </div>
        <div class="perm-desc">${desc}</div>
        ${checks.length ? `<ul class="perm-checks">${checks.map((c) => `<li>• ${escapeHtml(c)}</li>`).join('')}</ul>` : ''}
        <div class="perm-actions">
          <button type="button" class="btn-perm-allow ${isTier2 ? 'warn-btn' : ''}">${escapeHtml(allowLabel)}</button>
          <button type="button" class="btn-perm-deny">${escapeHtml(denyLabel)}</button>
        </div>
      `;

      const btnAllow = card.querySelector('.btn-perm-allow');
      const btnDeny = card.querySelector('.btn-perm-deny');
      const lock = () => { btnAllow.disabled = true; btnDeny.disabled = true; };

      btnAllow.addEventListener('click', () => {
        if (runId !== state.runId) return reject(new Error('CANCELLED'));
        lock();
        notchReact('happy', 0.9, true);
        resolve(true);
      });
      btnDeny.addEventListener('click', () => {
        if (runId !== state.runId) return reject(new Error('CANCELLED'));
        lock();
        notchReact('shy', 1.1, false);
        resolve(false);
      });

      $('chatFeed').appendChild(card);
      scrollFeed();
      notchReact('curious', 2.2, true);
    });
  }

  // =========================================================================
  // ULTRA-CLEAN ANTIGRAVITY-STYLE PERSIAN TRACE PRIMITIVES
  // Single quiet line by default -> click to expand full details
  // =========================================================================
  async function createTaskPlan(goalTitle, stepLabels, durationMs, runId) {
    const card = document.createElement('div');
    card.className = 'agent-trace-card kind-plan running';
    card.innerHTML = `
      <button type="button" class="trace-header" aria-expanded="false">
        <div class="trace-head-right">
          <span class="trace-icon"><span class="step-spinner"></span></span>
          <span class="trace-title">در حال برنامه‌ریزی مراحل کار...</span>
        </div>
        <div class="trace-head-left">
          <span class="trace-chevron">⌄</span>
        </div>
      </button>
      <div class="trace-body">
        <div class="trace-section">
          <div class="trace-sec-lbl">
            <span>${escapeHtml(goalTitle)}</span>
            <span style="color:var(--text-muted);">${stepLabels.length} گام</span>
          </div>
          <ul class="plan-list">
            ${stepLabels.map((lbl, idx) => `
              <li class="plan-step" data-plan-idx="${idx}">
                <span class="plan-dot">${idx + 1}</span>
                <span>${escapeHtml(lbl)}</span>
              </li>
            `).join('')}
          </ul>
        </div>
      </div>
    `;

    const header = card.querySelector('.trace-header');
    header.addEventListener('click', () => {
      const open = card.classList.toggle('expanded');
      header.setAttribute('aria-expanded', String(open));
    });

    $('chatFeed').appendChild(card);
    scrollFeed();
    notchMood('working');

    const start = performance.now();
    await wait(durationMs, runId);
    const elapsed = ((performance.now() - start) / 1000).toFixed(1);

    card.classList.remove('running');
    card.querySelector('.trace-icon').textContent = '☰';
    card.querySelector('.trace-title').textContent = `برنامه انجام کار (${stepLabels.length} گام • ${elapsed} ثانیه)`;

    return {
      setStep(idx, status) {
        const li = card.querySelector(`[data-plan-idx="${idx}"]`);
        if (!li) return;
        li.className = 'plan-step ' + status;
        const dot = li.querySelector('.plan-dot');
        if (status === 'done') dot.textContent = '✓';
        else if (status === 'active') dot.textContent = '●';
        else dot.textContent = String(idx + 1);
      },
      completeAll() {
        stepLabels.forEach((_, i) => this.setStep(i, 'done'));
        card.classList.add('done');
        card.querySelector('.trace-icon').textContent = '✓';
        notchMood('idle');
        notchReact('happy', 1.45, true);
      }
    };
  }

  async function runToolStep({
    toolName,
    tier = 'سطح ۰ (فقط خواندنی)',
    runningTitle,
    doneTitle,
    args,
    output,
    logs = [],
    durationMs = 2600,
    showProgress = false,
    busLabel = 'ارتباط با ECU...',
    onProgress = null
  }, runId) {
    const card = document.createElement('div');
    card.className = 'agent-trace-card kind-tool running';
    card.innerHTML = `
      <button type="button" class="trace-header" aria-expanded="false">
        <div class="trace-head-right">
          <span class="trace-icon"><span class="step-spinner"></span></span>
          <span class="trace-title">${escapeHtml(runningTitle)}</span>
        </div>
        <div class="trace-head-left">
          <span class="trace-chevron">⌄</span>
        </div>
      </button>
      ${showProgress ? '<div class="trace-live-bar"><div class="trace-live-bar-fill"></div></div>' : ''}
      <div class="trace-body">
        <div class="trace-section">
          <div class="trace-sec-lbl">
            <span>ابزار: <code class="mono">${escapeHtml(toolName)}</code></span>
            <span style="color:var(--text-muted);">${escapeHtml(tier)}</span>
          </div>
          <pre class="trace-code">${formatJson(args)}</pre>
        </div>
        <div class="trace-section">
          <div class="trace-sec-lbl"><span>گزارش لحظه‌ای اجرا</span></div>
          <ul class="trace-log-list"></ul>
        </div>
        <div class="trace-section trace-output-sec" style="display:none;">
          <div class="trace-sec-lbl"><span>نتیجه دریافتی</span></div>
          <pre class="trace-code trace-output-code"></pre>
        </div>
      </div>
    `;

    const header = card.querySelector('.trace-header');
    header.addEventListener('click', () => {
      const open = card.classList.toggle('expanded');
      header.setAttribute('aria-expanded', String(open));
    });

    $('chatFeed').appendChild(card);
    scrollFeed();
    setBusChip('busy', busLabel);
    const isAlertTool = /dtc|lambda|compress|checkup/i.test(toolName || '');
    notchMood(isAlertTool ? 'alert_scan' : 'focused');

    const logList = card.querySelector('.trace-log-list');
    const barWrap = card.querySelector('.trace-live-bar');
    const fill = card.querySelector('.trace-live-bar-fill');
    const start = performance.now();

    const appendLog = (msg) => {
      const t = ((performance.now() - start) / 1000).toFixed(1) + 's';
      const li = document.createElement('li');
      li.innerHTML = `<span class="trace-log-time">[+${t}]</span><span>${escapeHtml(msg)}</span>`;
      logList.appendChild(li);
    };

    const ticks = showProgress ? 26 : Math.max(logs.length, 4);
    const chunk = durationMs / ticks;
    let nextLogIdx = 0;

    for (let i = 1; i <= ticks; i++) {
      await wait(chunk, runId);
      const pct = i / ticks;
      if (fill) fill.style.width = `${Math.round(pct * 100)}%`;
      if (onProgress) onProgress(pct);

      const targetLogs = Math.ceil(pct * logs.length);
      while (nextLogIdx < targetLogs && nextLogIdx < logs.length) {
        appendLog(logs[nextLogIdx++]);
      }
    }

    const elapsedSec = ((performance.now() - start) / 1000).toFixed(1);
    card.classList.remove('running');
    card.classList.add('done');
    if (barWrap) barWrap.remove();
    card.querySelector('.trace-icon').textContent = '✓';
    card.querySelector('.trace-title').textContent = `${doneTitle} (${elapsedSec} ثانیه)`;

    if (output) {
      card.querySelector('.trace-output-sec').style.display = 'block';
      card.querySelector('.trace-output-code').innerHTML = formatJson(output);
    }

    setBusChip('idle', 'دانگل متصل');
    scrollFeed();
  }

  async function runReflectionStep({
    observation,
    hypothesis,
    decision,
    durationMs = 2300
  }, runId) {
    const card = document.createElement('div');
    card.className = 'agent-trace-card kind-reflect running';
    card.innerHTML = `
      <button type="button" class="trace-header" aria-expanded="false">
        <div class="trace-head-right">
          <span class="trace-icon"><span class="step-spinner"></span></span>
          <span class="trace-title">در حال فکر کردن...</span>
        </div>
        <div class="trace-head-left">
          <span class="trace-chevron">⌄</span>
        </div>
      </button>
      <div class="trace-body">
        <div class="reflect-grid">
          <div class="reflect-row">
            <strong>مشاهده</strong>
            <span>${observation}</span>
          </div>
          <div class="reflect-row">
            <strong>تحلیل و فرضیه</strong>
            <span>${hypothesis}</span>
          </div>
          <div class="reflect-row">
            <strong>تصمیم بعدی</strong>
            <span>${decision}</span>
          </div>
        </div>
      </div>
    `;

    const header = card.querySelector('.trace-header');
    header.addEventListener('click', () => {
      const open = card.classList.toggle('expanded');
      header.setAttribute('aria-expanded', String(open));
    });

    $('chatFeed').appendChild(card);
    scrollFeed();
    notchMood('working');

    const start = performance.now();
    await wait(durationMs, runId);
    const elapsedSec = ((performance.now() - start) / 1000).toFixed(1);

    card.classList.remove('running');
    card.querySelector('.trace-icon').textContent = '✦';
    card.querySelector('.trace-title').textContent = `فکر کردن (${elapsedSec} ثانیه)`;
    notchMood('idle');
    scrollFeed();
  }

  // =========================================================================
  // EMPTY STAGE VIEW
  // =========================================================================
  function renderEmptyStage() {
    stopLiveTimers();
    if ($('emptyResult')) {
      $('stageContent').replaceChildren($('emptyResult').content.cloneNode(true));
      return;
    }
    $('stageContent').innerHTML = `
      <div class="stage-empty">
        <div class="empty-badge">
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
          </svg>
        </div>
        <h2>نتایج زنده عیب‌یابی اینجا نمایش داده می‌شود</h2>
        <p>
          درخواست خود را با متن یا صدا بگویید. هارنس ابتدا خودرو و ECU را از ابتدا شناسایی می‌کند و تمام مراحل را ساده و قابل بازشدن نمایش می‌دهد.
        </p>
      </div>
    `;
  }

  // =========================================================================
  // FULL FROM-ZERO VEHICLE & ECU IDENTIFICATION FLOW
  // Starts with ZERO assumption (doesn't even know brand/model yet!)
  // =========================================================================
  function resolveVehicleFromZero(runId) {
    if (state.vehicle) return Promise.resolve(state.vehicle);

    return new Promise(async (resolve, reject) => {
      try {
        await runToolStep({
          toolName: 'probe_vehicle_bus',
          runningTitle: 'در حال بررسی ارتباط با خودرو و خواندن شناسه اولیه...',
          doneTitle: 'بررسی اولیه باس خودرو (شناسه یکتا یافت نشد)',
          args: { auto_probe: true, scan_protocols: ['CAN_500K', 'KWP2000_KLINE'] },
          logs: [
            'بررسی اتصال دانگل بلوتوث و ولتاژ باتری (13.8V)',
            'ارسال درخواست خواندن VIN روی CAN و K-Line',
            'ECU به درخواست VIN عمومی پاسخ کامل نداد (رایج در برخی خودروهای داخلی)',
            'نیاز به شناسایی خودکار کامل (Auto-Scan) یا انتخاب دستی از ابتدا'
          ],
          output: { status: 'unknown_vehicle', vin: null, next: 'ask_identification_method' },
          durationMs: 2800,
          busLabel: 'بررسی اولیه خودرو...'
        }, runId);

        await runReflectionStep({
          observation: 'هیچ اطلاعات اولیه‌ای از برند، مدل خودرو یا نوع ECU در نشست فعلی موجود نیست و VIN عمومی خوانده نشد.',
          hypothesis: 'برای جلوگیری از ارسال دستور اشتباه، باید ابتدا مسیر دقیق خودرو (node_path) از صفر مشخص شود.',
          decision: 'پیشنهاد دو مسیر ساده به مکانیک: شناسایی خودکار کامل (Auto-Scan) یا انتخاب سریع برند ← مدل ← ECU.',
          durationMs: 2000
        }, runId);

        const renderBrandStage = () => {
          $('stageContent').innerHTML = `
            <div class="card">
              <div class="card-head">
                <h3>شناسایی خودرو از ابتدا (گام ۱ از ۳: انتخاب خودروساز)</h3>
                <span class="tag tag-warn">خودرو نامشخص</span>
              </div>
              <p style="font-size:12.4px;color:var(--text-secondary);line-height:1.75;margin-bottom:14px;">
                برای تعیین دقیق مسیر ارتباطی (node_path)، می‌توانید <strong>شناسایی خودکار</strong> را بزنید یا خودروساز را انتخاب کنید:
              </p>
              <div class="metrics-row">
                ${DATA.vehicleTree.map((b, idx) => `
                  <div class="metric-box" style="cursor:pointer;border-color:#c8d6eb;text-align:center;" data-brand-idx="${idx}">
                    <div style="font-size:15px;font-weight:800;color:var(--nk-blue);margin:8px 0;">${b.brand}</div>
                    <div class="metric-sub">${b.models.length} خانواده موتور</div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
          $('stageContent').querySelectorAll('[data-brand-idx]').forEach((box) => {
            box.addEventListener('click', () => pickBrand(DATA.vehicleTree[Number(box.getAttribute('data-brand-idx'))]));
          });
        };

        const runAutoScan = async () => {
          addUserBubble('شناسایی خودکار (Auto-Scan)');
          try {
            await runToolStep({
              toolName: 'auto_scan_ecu',
              runningTitle: 'در حال اسکن خودکار پروتکل‌ها و شناسایی ECU...',
              doneTitle: 'شناسایی خودکار خودرو و ECU انجام شد',
              args: { mode: 'full_protocol_scan', timeout_sec: 10 },
              logs: [
                'اسکن پروتکل ISO 15765-4 CAN (500 kbps)... پاسخ دریافت شد (0x7E8)',
                'خواندن شماره شاسی از سرویس اختصاصی سازنده: NAAM01CH6NG142891',
                'تشخیص برند و موتور: ایران‌خودرو ← پژو ۲۰۶ تیپ ۵ (TU5)',
                'خواندن شناسه کالیبراسیون: CAL_TU5_EU4_V22 ← Bosch ME17.9.71'
              ],
              output: {
                status: 'resolved',
                brand: 'ایران‌خودرو',
                vehicle: DATA.defaultAutoVehicle.vehicle,
                ecu: DATA.defaultAutoVehicle.ecu,
                node_path: DATA.defaultAutoVehicle.node_path
              },
              durationMs: 3600,
              showProgress: true,
              busLabel: 'اسکن خودکار ECU...'
            }, runId);

            state.vehicle = DATA.defaultAutoVehicle;
            updateVehicleHeader();
            resolve(state.vehicle);
          } catch (e) { reject(e); }
        };

        const pickBrand = (brandObj) => {
          addUserBubble(`خودروساز: ${brandObj.brand}`);
          $('stageContent').innerHTML = `
            <div class="card">
              <div class="card-head">
                <h3>شناسایی خودرو (گام ۲ از ۳: مدل و موتور — ${brandObj.brand})</h3>
                <span class="tag tag-blue">${brandObj.brand}</span>
              </div>
              <div class="metrics-row">
                ${brandObj.models.map((m, idx) => `
                  <div class="metric-box" style="cursor:pointer;border-color:#c8d6eb;text-align:center;" data-model-idx="${idx}">
                    <div style="font-size:14px;font-weight:800;color:var(--nk-blue);margin:8px 0;">${m.name}</div>
                    <div class="metric-sub">${m.ecus.length} مدل ECU</div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
          $('stageContent').querySelectorAll('[data-model-idx]').forEach((box) => {
            box.addEventListener('click', () => pickModel(brandObj.models[Number(box.getAttribute('data-model-idx'))]));
          });

          addAgentBubble(
            `بسیار خب، خودروساز <strong>${brandObj.brand}</strong> انتخاب شد. مدل خودرو و موتور چیست؟`,
            brandObj.models.map((m) => ({
              label: m.name,
              onClick: () => pickModel(m)
            }))
          );
        };

        const pickModel = (modelObj) => {
          addUserBubble(`مدل: ${modelObj.name}`);
          if (modelObj.ecus.length === 1) {
            finalizeManualEcu(modelObj.ecus[0]);
            return;
          }

          $('stageContent').innerHTML = `
            <div class="card">
              <div class="card-head">
                <h3>شناسایی خودرو (گام ۳ از ۳: انتخاب نوع ECU)</h3>
                <span class="tag tag-blue">${modelObj.name}</span>
              </div>
              <div class="metrics-row">
                ${modelObj.ecus.map((e, idx) => `
                  <div class="metric-box" style="cursor:pointer;border-color:#c8d6eb;" data-ecu-idx="${idx}">
                    <div class="metric-lbl">${e.throttle}</div>
                    <div style="font-size:14.5px;font-weight:800;color:var(--nk-blue);margin:6px 0;">${e.ecu}</div>
                    <div class="metric-sub mono">${e.node_path}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
          $('stageContent').querySelectorAll('[data-ecu-idx]').forEach((box) => {
            box.addEventListener('click', () => finalizeManualEcu(modelObj.ecus[Number(box.getAttribute('data-ecu-idx'))]));
          });

          addAgentBubble(
            `برای <strong>${modelObj.name}</strong> چند نوع ECU وجود دارد. کدام مورد روی این خودرو نصب است؟`,
            modelObj.ecus.map((e) => ({
              label: `${e.ecu} (${e.throttle})`,
              onClick: () => finalizeManualEcu(e)
            }))
          );
        };

        const finalizeManualEcu = async (ecuObj) => {
          addUserBubble(`ECU: ${ecuObj.ecu}`);
          try {
            await runToolStep({
              toolName: 'connect_vehicle_node',
              runningTitle: `در حال اتصال به ${ecuObj.ecu}...`,
              doneTitle: `اتصال به ${ecuObj.vehicle} (${ecuObj.ecu}) برقرار شد`,
              args: { node_path: ecuObj.node_path, protocol: ecuObj.protocol },
              logs: [
                `تنظیم پروتکل ${ecuObj.protocol}`,
                `باز کردن نشست تشخیصی با ${ecuObj.node_path}`,
                `تأیید پاسخ ECU و بارگذاری کالیبراسیون ${ecuObj.calibration}`
              ],
              output: { connected: true, node_path: ecuObj.node_path, calibration: ecuObj.calibration },
              durationMs: 2200,
              busLabel: `اتصال به ${ecuObj.ecu}...`
            }, runId);

            state.vehicle = ecuObj;
            updateVehicleHeader();
            resolve(ecuObj);
          } catch (e) { reject(e); }
        };

        renderBrandStage();
        addAgentBubble(
          'خودروی متصل هنوز شناسایی نشده است. می‌خواهید <strong>شناسایی خودکار (Auto-Scan)</strong> انجام دهم یا خودروساز را انتخاب می‌کنید؟',
          [
            { label: 'شناسایی خودکار (Auto-Scan)', accent: true, onClick: runAutoScan },
            ...DATA.vehicleTree.map((b) => ({ label: b.brand, onClick: () => pickBrand(b) }))
          ]
        );
      } catch (e) {
        reject(e);
      }
    });
  }

  // =========================================================================
  // UNIVERSAL LIVE MULTI-PARAMETER ENGINE (10 COMMON DIAGNOSTIC PARAMETERS)
  // =========================================================================
  function getParamDef(id) {
    return DATA.liveParamsCatalog.find((p) => p.id === id);
  }

  function extractRequestedParams(text) {
    const norm = (text || '').toLowerCase()
      .replace(/ي/g, 'ی').replace(/ك/g, 'ک')
      .replace(/۱/g, '1').replace(/۲/g, '2');

    if (norm.includes('همه پارامتر') || norm.includes('10 پارامتر') || norm.includes('۱۰ پارامتر') || norm.includes('کل پارامتر')) {
      return DATA.liveParamsCatalog.slice(0, 10).map((p) => p.id);
    }

    const found = [];
    for (const p of DATA.liveParamsCatalog) {
      const matched = p.keys.some((k) => {
        const nk = k.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/۱/g, '1').replace(/۲/g, '2');
        return norm.includes(nk);
      });
      if (matched) found.push(p.id);
    }
    return found;
  }

  async function startMultiParamScenario(paramIds, promptText, isVoice = false, mergeExisting = false) {
    const runId = ++state.runId;
    const prevActive = mergeExisting && state.liveTimer ? [...state.activeParams] : [];
    const targetIds = Array.from(new Set([...prevActive, ...paramIds]));
    const namesFa = targetIds.map((id) => getParamDef(id).shortFa).join('، ');

    if (!mergeExisting) stopLiveTimers();
    addUserBubble(promptText || `نمایش زنده: ${namesFa}`, isVoice);

    try {
      const plan = await createTaskPlan(
        `برنامه نمایش زنده ${targetIds.length} پارامتر (${namesFa})`,
        [
          state.vehicle ? `استفاده از ECU متصل (${state.vehicle.ecu})` : 'شناسایی خودرو و ECU از ابتدا',
          `استخراج و خواندن همزمان ${targetIds.length} پارامتر از ECU`,
          'فعال‌سازی استریم لایو و مقایسه با بازه مرجع سالم'
        ],
        1900,
        runId
      );

      plan.setStep(0, 'active');
      const ecu = await resolveVehicleFromZero(runId);
      plan.setStep(0, 'done');

      plan.setStep(1, 'active');
      await runToolStep({
        toolName: 'read_live_parameters',
        runningTitle: `در حال خواندن زنده ${namesFa}...`,
        doneTitle: `خواندن همزمان ${targetIds.length} پارامتر زنده (${namesFa})`,
        args: { node_path: ecu.node_path, param_ids: targetIds, display_mode: targetIds.length > 1 ? 'multi_chart' : 'live_chart' },
        logs: [
          `اتصال به کاتالوگ پارامترهای ${ecu.node_path}`,
          `تخصیص ${targetIds.length} کانال استریم همزمان: ${targetIds.join(', ')}`,
          'بارگذاری محدوده مرجع سالم و شروع دریافت پیوسته داده‌ها'
        ],
        output: {
          connected_ecu: ecu.ecu,
          active_channels: targetIds,
          status: 'STREAMING_OK'
        },
        durationMs: 2500,
        busLabel: `استریم ${targetIds.length} پارامتر زنده...`
      }, runId);
      plan.setStep(1, 'done');

      plan.setStep(2, 'active');
      await runReflectionStep({
        observation: `تمامی ${targetIds.length} پارامتر درخواستی (${namesFa}) از ${ecu.ecu} دریافت شد و در بازه نرمال دور آرام قرار دارند.`,
        hypothesis: 'ارتباط با سنسورهای انتخاب‌شده پایدار است و هیچ قطعی یا پرش غیرعادی مشاهده نمی‌شود.',
        decision: 'نمایش همزمان نمودارهای زنده روی بوم همراه با نوار انتخاب سریع ۱۰ پارامتر پرکاربرد.',
        durationMs: 1900
      }, runId);
      plan.completeAll();

      renderMultiParamStage(ecu, targetIds);

      addAgentBubble(
        `پایش همزمان <strong>${namesFa}</strong> برای <strong>${ecu.vehicle} (${ecu.ecu})</strong> در سمت چپ فعال شد. هر زمان خواستید می‌توانید اسم پارامتر دیگری را بگویید یا از نوار بالای نمودار اضافه/کم کنید.`
      );
    } catch (_) { /* cancelled */ }
  }

  function nextParamSample(def, prev, tick) {
    if (def.mode === 'sine') {
      const v = def.base + def.amp * Math.sin(tick * 0.42) + (Math.random() - 0.5) * 0.03;
      return Math.max(def.minY + 0.04, Math.min(def.maxY - 0.04, v));
    }
    if (def.mode === 'drift') {
      let v = prev + (Math.random() - 0.49) * def.amp;
      const pull = (def.base - v) * 0.08;
      return Math.max(def.normMin - def.amp, Math.min(def.normMax + def.amp, v + pull));
    }
    // jitter around base
    const v = prev + (def.base - prev) * 0.35 + (Math.random() - 0.5) * def.amp * 1.4;
    return Math.max(def.minY, Math.min(def.maxY, v));
  }

  function ensureParamSeries(def, ecu) {
    if (state.paramSeries[def.id] && state.paramSeries[def.id].length) return;
    const arr = [];
    let val = def.base;
    if (def.id === 'rpm' && ecu && ecu.idleRpm) {
      val = Math.round((ecu.idleRpm[0] + ecu.idleRpm[1]) / 2);
    }
    for (let i = 0; i < 40; i++) {
      val = nextParamSample(def, val, i);
      arr.push(val);
    }
    state.paramSeries[def.id] = arr;
  }

  function renderMultiParamStage(ecu, paramIds) {
    if (state.liveTimer) {
      clearInterval(state.liveTimer);
      state.liveTimer = null;
    }
    state.activeParams = [...paramIds];
    setBusChip('stream', `استریم زنده ${paramIds.length} پارامتر فعال`);

    paramIds.forEach((id) => ensureParamSeries(getParamDef(id), ecu));

    const isSingle = paramIds.length === 1;
    $('stageContent').innerHTML = `
      <div class="card" style="padding:12px 15px;">
        <div class="card-head" style="margin-bottom:4px;">
          <h3>پایش زنده پارامترهای موتور (${ecu.vehicle} • ${ecu.ecu})</h3>
          <span class="tag tag-ok">● ${paramIds.length} پارامتر فعال</span>
        </div>
        <div style="font-size:11.2px;color:var(--text-secondary);">پارامترهای سریع (برای افزودن یا حذف همزمان لمس کنید یا در چت بنویسید):</div>
        <div class="param-picker-bar" id="paramPickerBar">
          ${DATA.liveParamsCatalog.filter((p, idx) => idx < 10 || paramIds.includes(p.id)).map((p) => `
            <button type="button" class="param-pill-btn ${paramIds.includes(p.id) ? 'active' : ''}" data-pid="${p.id}">
              ${p.shortFa}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="multi-param-grid ${isSingle ? 'single' : ''}" id="multiParamGrid">
        ${paramIds.map((id) => {
          const d = getParamDef(id);
          const normMin = id === 'rpm' && ecu.idleRpm ? ecu.idleRpm[0] : (id === 'ect' && ecu.ectRange ? ecu.ectRange[0] : d.normMin);
          const normMax = id === 'rpm' && ecu.idleRpm ? ecu.idleRpm[1] : (id === 'ect' && ecu.ectRange ? ecu.ectRange[1] : d.normMax);
          const latest = state.paramSeries[id][state.paramSeries[id].length - 1];
          return `
            <div class="live-p-card">
              <div class="live-p-head">
                <span class="live-p-name">${d.nameFa}</span>
                <span class="live-p-val" id="lpVal_${id}">${latest.toFixed(d.decimals)} <small style="font-size:11px;font-weight:600;">${d.unit}</small></span>
              </div>
              <div class="live-p-range">
                <span>بازه سالم: ${normMin} تا ${normMax} ${d.unit}</span>
                <span style="color:var(--ok);font-weight:700;">نرمال</span>
              </div>
              <canvas id="lpCanvas_${id}" class="live-p-canvas" width="${isSingle ? 680 : 330}" height="${isSingle ? 195 : 112}"></canvas>
            </div>
          `;
        }).join('')}
      </div>
    `;

    $('paramPickerBar').querySelectorAll('[data-pid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-pid');
        let next = [...state.activeParams];
        if (next.includes(pid)) {
          if (next.length === 1) return; // keep at least 1
          next = next.filter((x) => x !== pid);
        } else {
          next.push(pid);
        }
        renderMultiParamStage(ecu, next);
      });
    });

    const drawAllParams = () => {
      state.activeParams.forEach((id) => {
        const d = getParamDef(id);
        const canvas = $(`lpCanvas_${id}`);
        if (canvas) drawGenericParamChart(canvas, d, state.paramSeries[id], ecu);
      });
    };

    drawAllParams();
    state.liveTimer = setInterval(() => {
      state.paramTick++;
      state.activeParams.forEach((id) => {
        const d = getParamDef(id);
        const arr = state.paramSeries[id];
        const nextVal = nextParamSample(d, arr[arr.length - 1], state.paramTick);
        arr.push(nextVal);
        if (arr.length > 44) arr.shift();
        const el = $(`lpVal_${id}`);
        if (el) el.innerHTML = `${nextVal.toFixed(d.decimals)} <small style="font-size:11px;font-weight:600;">${d.unit}</small>`;
      });
      drawAllParams();
    }, 550);
  }

  function drawGenericParamChart(canvas, def, pts, ecu) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const normMin = def.id === 'rpm' && ecu.idleRpm ? ecu.idleRpm[0] : (def.id === 'ect' && ecu.ectRange ? ecu.ectRange[0] : def.normMin);
    const normMax = def.id === 'rpm' && ecu.idleRpm ? ecu.idleRpm[1] : (def.id === 'ect' && ecu.ectRange ? ecu.ectRange[1] : def.normMax);
    const toY = (v) => h - ((v - def.minY) / (def.maxY - def.minY)) * (h - 20) - 10;

    // Subtle grid
    ctx.strokeStyle = '#e8eef7';
    ctx.lineWidth = 1;
    const steps = 3;
    for (let i = 0; i <= steps; i++) {
      const val = def.minY + (i / steps) * (def.maxY - def.minY);
      const y = toY(val);
      ctx.beginPath();
      ctx.moveTo(34, y);
      ctx.lineTo(w - 8, y);
      ctx.stroke();
      ctx.fillStyle = '#8494ad';
      ctx.font = '9.5px monospace';
      ctx.fillText(val.toFixed(def.decimals === 2 ? 1 : 0), 3, y + 3);
    }

    // Green healthy band
    const yHi = toY(normMax);
    const yLo = toY(normMin);
    ctx.fillStyle = 'rgba(21, 128, 61, 0.09)';
    ctx.fillRect(34, yHi, w - 42, yLo - yHi);
    ctx.strokeStyle = 'rgba(21, 128, 61, 0.35)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(34, yHi); ctx.lineTo(w - 8, yHi);
    ctx.moveTo(34, yLo); ctx.lineTo(w - 8, yLo);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!pts || !pts.length) return;
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    pts.forEach((v, i) => {
      const x = 36 + (i / Math.max(1, pts.length - 1)) * (w - 48);
      const y = toY(v);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    const lastX = w - 12;
    const lastY = toY(pts[pts.length - 1]);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  function startWaterTempScenario(promptText, isVoice = false) {
    startMultiParamScenario(['ect'], promptText || DATA.starters[0].prompt, isVoice, false);
  }

  function startLiveRpmScenario(promptText, isVoice = false) {
    startMultiParamScenario(['rpm'], promptText || DATA.starters[1].prompt, isVoice, false);
  }

  // =========================================================================
  // SCENARIO 2: CHECK ENGINE -> DTCs + KB + LAMBDA (SLOW_SENSOR)
  // =========================================================================
  async function startCheckEngineScenario(promptText, isVoice = false) {
    const runId = ++state.runId;
    stopLiveTimers();
    addUserBubble(promptText || DATA.starters[2].prompt, isVoice);

    try {
      const plan = await createTaskPlan(
        'برنامه عیب‌یابی چراغ چک',
        ['شناسایی خودرو و ECU از ابتدا', 'خواندن کدهای خطا و Freeze Frame', 'استعلام علل احتمالی از پایگاه دانش', 'اجرای تست تخصصی سنسور اکسیژن', 'جمع‌بندی و چک‌لیست مکانیک'],
        2200,
        runId
      );

      plan.setStep(0, 'active');
      const ecu = await resolveVehicleFromZero(runId);
      plan.setStep(0, 'done');

      plan.setStep(1, 'active');
      await runToolStep({
        toolName: 'read_dtcs',
        runningTitle: 'در حال خواندن کدهای خطا و Freeze Frame...',
        doneTitle: 'خواندن حافظه خطاها (۲ کد خطا یافت شد)',
        args: { node_path: ecu.node_path, include_freeze_frame: true },
        logs: [
          'ارسال سرویس UDS 0x19 (ReadDTCInformation)',
          'یافتن خطای دائم P0134 و خطای موقت P0171',
          'استخراج Freeze Frame هر دو خطا'
        ],
        output: { active_count: 2, dtcs: ['P0134 (PERMANENT)', 'P0171 (PENDING)'] },
        durationMs: 3000,
        busLabel: 'خواندن کدهای خطا...'
      }, runId);
      plan.setStep(1, 'done');

      plan.setStep(2, 'active');
      await runToolStep({
        toolName: 'query_dtc_knowledge',
        runningTitle: 'در حال استعلام علل احتمالی از پایگاه دانش...',
        doneTitle: 'استعلام پایگاه دانش و رتبه‌بندی علل احتمالی',
        args: { dtc_codes: ['P0134', 'P0171'], node_type: ecu.node_path },
        logs: [
          'بررسی هم‌رخدادی P0134 و P0171 در پایگاه دانش (KB v1.4.0)',
          'تأیید پیش‌شرط تست سنسور اکسیژن: ECT = 87°C و حلقه بسته فعال'
        ],
        output: { top_cause: 'کند شدن سنسور اکسیژن ۱ (52%)', recommended_test: 'run_lambda_sensor_test' },
        durationMs: 2400,
        busLabel: 'استعلام پایگاه دانش...'
      }, runId);
      plan.setStep(2, 'done');

      await runReflectionStep({
        observation: 'دو خطای P0134 (دائم) و P0171 (موقت) ثبت شده و موتور گرم و در حلقه بسته است.',
        hypothesis: 'احتمال بالای کندی سنسور اکسیژن (۵۲٪) یا جابه‌جایی سوکت (۲۱٪)؛ با تست Passive اکسیژن می‌توان بدون باز کردن قطعه مطمئن شد.',
        decision: 'پیشنهاد اجرای تست تخصصی سنسور اکسیژن به مکانیک.',
        durationMs: 2400
      }, runId);

      renderDtcStage(null);

      addAgentBubble(
        'دو کد خطای <strong>P0134</strong> (پاسخ کند سنسور اکسیژن ۱) و <strong>P0171</strong> (مخلوط فقیر) ثبت شده است و علل احتمالی را در سمت چپ نمایش دادم.<br/>چون الان شرایط موتور آماده است، <strong>تست تخصصی سنسور اکسیژن</strong> را (کاملاً Passive و بدون نیاز به گاز دادن) اجرا کنم؟',
        [
          {
            label: 'بله، تست تخصصی سنسور اکسیژن را اجرا کن',
            accent: true,
            onClick: () => runPassiveLambdaStep(DATA.lambdaSlow, plan, 'dtc', runId)
          }
        ]
      );
    } catch (_) { /* cancelled */ }
  }

  // =========================================================================
  // SCENARIO 3: HIGH CONSUMPTION -> PARAMS + LAMBDA (SENSOR_SWAPPED)
  // =========================================================================
  async function startHighConsumptionScenario(promptText, isVoice = false) {
    const runId = ++state.runId;
    stopLiveTimers();
    addUserBubble(promptText || DATA.starters[3].prompt, isVoice);

    try {
      const plan = await createTaskPlan(
        'برنامه عیب‌یابی مصرف سوخت بالا',
        ['شناسایی خودرو و ECU از ابتدا', 'خواندن ۶ پارامتر کلیدی سوخت و هوا', 'تحلیل علت پاشش غنی', 'اجرای تست تخصصی سنسور اکسیژن', 'ارائه تشخیص قطعی و چک‌لیست'],
        2200,
        runId
      );

      plan.setStep(0, 'active');
      const ecu = await resolveVehicleFromZero(runId);
      plan.setStep(0, 'done');

      plan.setStep(1, 'active');
      await runToolStep({
        toolName: 'read_live_parameters',
        runningTitle: 'در حال خواندن پارامترهای کلیدی سوخت و هوا...',
        doneTitle: 'خواندن ۶ پارامتر سوخت و هوا (۳ ناهنجاری یافت شد)',
        args: { node_path: ecu.node_path, param_ids: ['ect', 'map', 'inj_pw', 'stft', 'o2_1', 'rpm'] },
        logs: [
          'خواندن همزمان ECT، MAP، زمان پاشش، STFT، O2_1 و RPM',
          'MAP (33.5 kPa) و ECT (86°C) سالم‌اند؛ زمان پاشش (4.92ms) و STFT (+21.4%) بسیار بالاست'
        ],
        output: { ect: 86, map_kpa: 33.5, inj_pw_ms: 4.92, stft_pct: 21.4, o2_1_v: 0.54, rpm: 860 },
        durationMs: 3100,
        busLabel: 'خواندن پارامترهای سوخت...'
      }, runId);
      plan.setStep(1, 'done');

      renderHighConsumptionStage(null);

      plan.setStep(2, 'active');
      await runReflectionStep({
        observation: 'فشار منیفولد و دمای آب کاملاً نرمال‌اند اما زمان پاشش و STFT به‌شدت بالا رفته و سیگنال O2_1 رفتار غیرعادی دارد.',
        hypothesis: 'دو احتمال اصلی: جابه‌جایی سوکت سنسور اکسیژن ۱ و ۲ یا خرابی خود سنسور.',
        decision: 'اجرای خودکار تست Passive سنسور اکسیژن برای بررسی همبستگی O2 و پاشش انژکتور.',
        durationMs: 2500
      }, runId);
      plan.setStep(2, 'done');

      addAgentBubble(
        'فشار منیفولد و دمای آب کاملاً سالم‌اند اما زمان پاشش انژکتور خیلی بالا رفته (4.92ms). الان برای تفکیک قطعی بین <strong>خرابی سنسور</strong> و <strong>جابهجایی سوکت اکسیژن ۱ و ۲</strong>، تست تخصصی Passive اکسیژن را اجرا می‌کنم...'
      );

      await runPassiveLambdaStep(DATA.lambdaSwapped, plan, 'consumption', runId);
    } catch (_) { /* cancelled */ }
  }

  // =========================================================================
  // SCENARIO 5: SMART CHECKUP (WITH PERMISSION GATE + INTERACTIVE 2-STAGE RPM)
  // =========================================================================
  async function startSmartCheckupScenario(promptText, isVoice = false) {
    const runId = ++state.runId;
    stopLiveTimers();
    addUserBubble(promptText || DATA.starters[4].prompt, isVoice);

    try {
      const plan = await createTaskPlan(
        'برنامه اجرای چکاپ هوشمند موتور (FIS)',
        [
          'شناسایی خودرو و ECU از ابتدا',
          'بررسی پیش‌شرط‌های استاندارد چکاپ هوشمند',
          'دریافت اجازه کاربر و داده‌برداری دور آرام و دور ۳۵۰۰',
          'تحلیل با موتور فازی (FIS) و قوانین تخصصی',
          'نمایش گزارش جامع ۴ بخشی چکاپ هوشمند'
        ],
        2200,
        runId
      );

      plan.setStep(0, 'active');
      const ecu = await resolveVehicleFromZero(runId);
      plan.setStep(0, 'done');

      plan.setStep(1, 'active');
      await runToolStep({
        toolName: 'check_smart_checkup_preconditions',
        runningTitle: 'در حال بررسی پیش‌شرط‌های چکاپ هوشمند...',
        doneTitle: 'پیش‌شرط‌های چکاپ هوشمند تأیید شد',
        args: { node_path: ecu.node_path, min_ect_c: 80, require_closed_loop: true },
        logs: [
          `بررسی پشتیبانی ${ecu.node_path} در ۲۵ ترکیب موتور–ECU چکاپ هوشمند ✓`,
          'بررسی دمای مایع خنک‌کننده: 89°C ≥ 80°C ✓',
          'بررسی حلقه بسته (Closed-Loop): فعال ✓ | ولتاژ باتری: 13.9V ✓',
          'بررسی خطاهای بحرانی مسدودکننده: ۰ خطای مسدودکننده ✓'
        ],
        output: { supported: true, ect_c: 89, closed_loop: true, blocking_dtcs: 0, ready: true },
        durationMs: 2800,
        busLabel: 'بررسی پیش‌شرط چکاپ...'
      }, runId);
      plan.setStep(1, 'done');

      await runReflectionStep({
        observation: `خودروی ${ecu.vehicle} (${ecu.ecu}) تحت پوشش چکاپ هوشمند است و تمام پیش‌شرط‌ها (دمای آب ۸۹°C و حلقه بسته) برقرارند.`,
        hypothesis: 'چکاپ هوشمند نیاز به همکاری کاربر در دو مرحله (دور آرام و نگه داشتن دور ۳۵۰۰) دارد.',
        decision: 'درخواست اجازه صریح از کاربر پیش از شروع فرآیند تعاملی چکاپ هوشمند (سطح ۱).',
        durationMs: 2100
      }, runId);

      plan.setStep(2, 'active');
      const allowed = await askUserPermission({
        title: 'اجازه شروع چکاپ هوشمند موتور',
        tierLabel: 'سطح ۱ — تعاملی',
        isTier2: false,
        desc: 'تمام پیش‌شرط‌ها برقرار است. برای اجرای چکاپ هوشمند، در دو مرحله کوتاه (دور آرام و ثابت نگه داشتن دور حدود ۳۵۰۰) داده‌برداری انجام می‌شود.',
        checks: [
          'کولر، چراغ‌ها و مصرف‌کننده‌های اضافی خاموش باشند.',
          'ابتدا ۵ ثانیه بدون فشردن پدال گاز (دور آرام) ثبت می‌شود.',
          'سپس از شما خواسته می‌شود دور موتور را روی ۳۵۰۰ نگه دارید.'
        ],
        allowLabel: 'تأیید و شروع چکاپ هوشمند',
        denyLabel: 'فعلاً نه'
      }, runId);

      if (!allowed) {
        addUserBubble('فعلاً نه');
        addAgentBubble('باشه، اجرای چکاپ هوشمند متوقف شد. هر زمان آماده بودید فقط بگویید.');
        return;
      }

      addUserBubble('تأیید و شروع چکاپ هوشمند');

      // Stage 1: Idle Acquisition
      renderSmartCheckupLiveStage('مرحله ۱ از ۲: داده‌برداری دور آرام (Idle)', 'لطفاً پدال گاز را فشار ندهید...', 840);
      await runToolStep({
        toolName: 'smart_checkup_acquire_idle',
        tier: 'سطح ۱ (تعاملی)',
        runningTitle: 'در حال داده‌برداری مرحله دور آرام (Idle)...',
        doneTitle: 'داده‌برداری دور آرام تکمیل شد',
        args: { node_path: ecu.node_path, stage: 'IDLE', samples: 60 },
        logs: [
          'ثبت پایداری دور آرام (~842 RPM) و فشار منیفولد (38.4 kPa)',
          'ثبت زمان پاشش، زاویه دریچه گاز، آوانس جرقه و ولتاژ لامبدا ۱ و ۲'
        ],
        output: { stage: 'IDLE', map_idle_kpa: 38.4, throttle_deg: 4.6, status: 'CAPTURED' },
        durationMs: 4200,
        showProgress: true,
        busLabel: 'چکاپ هوشمند: دور آرام...',
        onProgress: (p) => updateSmartCheckupRpm(835 + Math.round(Math.sin(p * 18) * 14), `${Math.round(p * 100)}%`)
      }, runId);

      // Interactive Hand-off for Stage 2: 3500 RPM
      renderSmartCheckupLiveStage('مرحله ۲ از ۲: آماده‌سازی دور بالا (~۳۵۰۰ RPM)', 'لطفاً پدال گاز را فشار دهید و دور موتور را حدود ۳۵۰۰ ثابت نگه دارید، سپس دکمه ادامه را بزنید.', 3480);

      const rpmReady = await askUserPermission({
        title: 'مرحله دور بالا (۳۵۰۰ دور بر دقیقه)',
        tierLabel: 'اقدام مکانیک',
        isTier2: false,
        desc: 'لطفاً دور موتور را در محدوده <strong>۳۴۰۰ تا ۳۶۰۰ RPM</strong> ثابت نگه دارید و دکمه زیر را لمس کنید تا داده‌برداری دور بالا انجام شود.',
        allowLabel: 'دور موتور روی ۳۵۰۰ تنظیم شد — ادامه',
        denyLabel: 'لغو چکاپ'
      }, runId);

      if (!rpmReady) {
        addUserBubble('لغو چکاپ');
        addAgentBubble('چکاپ هوشمند متوقف شد و هیچ تغییری اعمال نشد.');
        return;
      }

      addUserBubble('دور موتور روی ۳۵۰۰ تنظیم شد');

      await runToolStep({
        toolName: 'smart_checkup_acquire_3500',
        tier: 'سطح ۱ (تعاملی)',
        runningTitle: 'در حال داده‌برداری مرحله دور بالا (۳۵۰۰ RPM)...',
        doneTitle: 'داده‌برداری دور بالا تکمیل شد (پدال گاز را رها کنید)',
        args: { node_path: ecu.node_path, stage: 'RUN_3500', target_rpm: 3500 },
        logs: [
          'دور موتور در بازه مجاز (3510 RPM) قفل شد',
          'ثبت فشار منیفولد دور بالا (29.2 kPa)، زمان پاشش و بازده کاتالیزور',
          'داده‌برداری کامل شد — ارسال بسته داده به موتور تحلیل فازی'
        ],
        output: { stage: 'RUN_3500', map_run_kpa: 29.2, status: 'CAPTURED' },
        durationMs: 4400,
        showProgress: true,
        busLabel: 'چکاپ هوشمند: دور ۳۵۰۰...',
        onProgress: (p) => updateSmartCheckupRpm(3505 + Math.round(Math.sin(p * 20) * 28), `${Math.round(p * 100)}%`)
      }, runId);
      plan.setStep(2, 'done');

      plan.setStep(3, 'active');
      await runToolStep({
        toolName: 'run_smart_checkup_engine',
        runningTitle: 'در حال تحلیل داده‌ها با موتور فازی (FIS) و قوانین تخصصی...',
        doneTitle: 'تحلیل چکاپ هوشمند کامل شد (وضعیت: نیازمند بررسی)',
        args: { node_path: ecu.node_path, engine: 'FIS_Hybrid_v15' },
        logs: [
          'محاسبه بازه مرجع پویا (ParameterRange) متناسب با فشار محیطی و بار موتور',
          'اجرای FuzzyDiagnosis + AnomalyDetector: تشخیص AirLeakage_Fault و THRL_W',
          'تأیید سلامت ۸ زیرسیستم دیگر (مپ، اکسیژن، کویل/انژکتور، کاتالیزور، باتری/دینام)',
          'محاسبه امتیاز کلی سلامت (GeneralState = 3 / نیازمند بررسی)'
        ],
        output: {
          checkup_id: DATA.smartCheckupResult.checkupId,
          general_state: 3,
          faults: ['AirLeakage_Fault', 'THRL_W'],
          healthy_count: 8
        },
        durationMs: 3200,
        busLabel: 'تحلیل فازی چکاپ هوشمند...'
      }, runId);
      plan.setStep(3, 'done');

      plan.setStep(4, 'active');
      await runReflectionStep({
        observation: 'امتیاز کلی چکاپ هوشمند ۳ از ۵ (نیازمند بررسی) شد: MAP دور آرام بالاست (38.4 kPa) ولی MAP دور بالا سالم است (29.2 kPa) و زاویه دریچه گاز 4.6 درجه است.',
        hypothesis: 'الگوی «MAP بالا در دور آرام + MAP نرمال در دور ۳۵۰۰» دقیقاً نشانه نشتی هوای منیفولد ورودی (AirLeakage) به همراه کثیفی جزئی دریچه گاز است؛ سنسور مپ و سوخت‌رسانی سالم‌اند.',
        decision: 'نمایش گزارش ۴ بخشی کامل چکاپ هوشمند (ارزیابی هوشمند، پایش پارامترها، عملکرد موتور و خطاهای ایسیو) روی بوم.',
        durationMs: 2400
      }, runId);
      plan.completeAll();

      renderSmartCheckupResultStage(DATA.smartCheckupResult, ecu);

      addAgentBubble(
        'چکاپ هوشمند کامل شد! وضعیت کلی موتور <strong>«نیازمند بررسی» (سطح ۳ از ۵)</strong> است.<br/>مهم‌ترین یافته: <strong>نشتی هوا در مسیر منیفولد ورودی</strong> و <strong>کثیفی جزئی دریچه گاز</strong> تشخیص داده شد؛ در عوض سنسور مپ، اکسیژن، کویل/انژکتور، پمپ بنزین، باتری و کاتالیزور همگی سالم تأیید شدند. هر ۴ بخش گزارش در سمت چپ قابل بررسی است.'
      );
    } catch (_) { /* cancelled */ }
  }

  function renderSmartCheckupLiveStage(stageTitle, note, rpmVal) {
    stopLiveTimers();
    $('stageContent').innerHTML = `
      <div class="card">
        <div class="card-head">
          <h3>${stageTitle}</h3>
          <span class="tag tag-blue" id="scLivePct">0%</span>
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);">${note}</p>
        <div class="sc-live-rpm-box">
          <div>
            <div style="font-size:11.5px;color:var(--text-muted);">دور موتور لحظه‌ای</div>
            <div class="sc-rpm-num" id="scLiveRpm">${rpmVal}</div>
            <div style="font-size:11px;color:var(--text-secondary);margin-top:3px;">RPM</div>
          </div>
          <div style="text-align:left;">
            <span class="tag tag-ok">دمای آب: 89°C ✓</span>
            <div style="margin-top:6px;"><span class="tag tag-blue">حلقه بسته: فعال ✓</span></div>
          </div>
        </div>
      </div>
    `;
  }

  function updateSmartCheckupRpm(rpmVal, pctText) {
    const r = $('scLiveRpm');
    const p = $('scLivePct');
    if (r) r.textContent = String(rpmVal);
    if (p) p.textContent = pctText;
  }

  function renderSmartCheckupResultStage(res, ecu) {
    stopLiveTimers();
    const statusTag = { H: 'tag-ok', W: 'tag-warn', F: 'tag-err' };
    const statusFa = { H: 'سالم', W: 'هشدار', F: 'خارج از بازه' };

    $('stageContent').innerHTML = `
      <div class="card lambda-card" id="smartCheckupCard">
        <div class="lambda-topbar">
          <div>
            <h3>نتیجه چکاپ هوشمند موتور (${ecu.vehicle})</h3>
            <div class="lambda-topbar-sub">موتور تحلیل فازی (FIS) + قوانین تخصصی • ${ecu.ecu}</div>
          </div>
          <span class="tag tag-warn mono" style="background:rgba(255,255,255,0.95);">سطح ${res.generalState} از ۵</span>
        </div>

        <div class="lambda-tabs" role="tablist">
          <button type="button" class="lambda-tab-btn active" data-sctab="eval">۱. ارزیابی هوشمند</button>
          <button type="button" class="lambda-tab-btn" data-sctab="params">۲. پایش پارامترها</button>
          <button type="button" class="lambda-tab-btn" data-sctab="ems">۳. عملکرد موتور</button>
          <button type="button" class="lambda-tab-btn" data-sctab="dtcs">۴. خطاهای ایسیو</button>
        </div>

        <!-- TAB 1: ارزیابی هوشمند -->
        <div class="lambda-panel" data-scpanel="eval">
          <div class="sc-hero">
            <div class="sc-hero-right">
              <div class="sc-smiley">😐</div>
              <div>
                <div class="sc-hero-title">${res.stateLabel}</div>
                <div class="sc-hero-desc">${res.stateDesc}</div>
              </div>
            </div>
            <div class="sc-id-box">
              <span>شناسه چکاپ:</span>
              <strong>${res.checkupId}</strong>
            </div>
          </div>

          <div style="font-size:12.2px;font-weight:800;color:var(--err);margin-bottom:7px;">موارد نیازمند بررسی یافت‌شده:</div>
          <div class="ind-stack" style="margin-bottom:12px;">
            ${res.faults.map((f) => `
              <div class="ind-row-card ${f.severity === 'err' ? 'r' : 'y'}">
                <div class="ind-row-top">
                  <span class="ind-row-name">${f.title}</span>
                  <span class="tag ${f.severity === 'err' ? 'tag-err' : 'tag-warn'} mono">${f.code}</span>
                </div>
                <div style="font-size:11.4px;color:var(--text-secondary);">${f.desc}</div>
              </div>
            `).join('')}
          </div>

          <div style="font-size:12px;font-weight:800;color:var(--ok);">بخش‌های سالم تأییدشده توسط چکاپ هوشمند:</div>
          <div class="sc-healthy-chips">
            ${res.healthyParts.map((h) => `<span class="sc-healthy-chip">✓ ${h}</span>`).join('')}
          </div>
        </div>

        <!-- TAB 2: پایش پارامترها -->
        <div class="lambda-panel" data-scpanel="params" hidden>
          <table class="clean-table">
            <thead>
              <tr><th>پارامتر</th><th>حداقل</th><th>مقدار خودرو</th><th>حداکثر</th><th>وضعیت</th></tr>
            </thead>
            <tbody>
              ${res.parameterRanges.map((p) => `
                <tr>
                  <td><strong>${p.name}</strong></td>
                  <td class="mono">${p.min}</td>
                  <td class="mono" style="font-weight:800;color:${p.status === 'H' ? 'var(--ok)' : (p.status === 'W' ? 'var(--warn)' : 'var(--err)')};">${p.val} ${p.unit}</td>
                  <td class="mono">${p.max}</td>
                  <td><span class="tag ${statusTag[p.status]}">${statusFa[p.status]}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <!-- TAB 3: عملکرد موتور (EMS) -->
        <div class="lambda-panel" data-scpanel="ems" hidden>
          <div class="ind-stack">
            ${res.emsStatus.map((e) => `
              <div class="ind-row-card ${e.status === 'H' ? 'g' : 'y'}">
                <div class="ind-row-top">
                  <span class="ind-row-name">${e.name}</span>
                  <span class="tag ${statusTag[e.status]}">${e.label}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- TAB 4: خطاهای ایسیو -->
        <div class="lambda-panel" data-scpanel="dtcs" hidden>
          <div class="ind-row-card g">
            <div class="ind-row-top">
              <span class="ind-row-name">بررسی ۱۳ گروه خطای بحرانی ECU</span>
              <span class="tag tag-ok">۰ خطای فعال</span>
            </div>
            <div style="font-size:11.6px;color:var(--text-secondary);">هیچ کد خطای مسدودکننده یا مؤثر روی سیستم سوخت، جرقه‌زنی، فن یا سنسورها در ECU ثبت نشده است.</div>
          </div>
        </div>
      </div>
    `;

    const card = $('smartCheckupCard');
    card.querySelectorAll('.lambda-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-sctab');
        card.querySelectorAll('.lambda-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        card.querySelectorAll('[data-scpanel]').forEach((p) => {
          p.hidden = p.getAttribute('data-scpanel') !== target;
        });
      });
    });
  }

  // =========================================================================
  // SCENARIO 6: MISFIRE / ROUGH IDLE -> NON-INVASIVE COMPRESSION TEST (TIER 2)
  // =========================================================================
  async function startCompressTestScenario(promptText, isVoice = false) {
    const runId = ++state.runId;
    stopLiveTimers();
    addUserBubble(promptText || DATA.starters[5].prompt, isVoice);

    try {
      const plan = await createTaskPlan(
        'برنامه عیب‌یابی ریپ زدن و تست تعادل کمپرس',
        [
          'شناسایی خودرو و ECU از ابتدا',
          'خواندن خطاهای احتراق ناقص (Misfire DTC)',
          'دریافت تأیید ایمنی (سطح ۲) جهت استارت‌زنی کنترل‌شده',
          'ثبت داده استارت‌زنی و ارزیابی غیرتهاجمی تعادل کمپرس',
          'اعلام وضعیت تعادل کمپرس (خوب / ضعیف / دارای مشکل) و چک‌لیست مکانیک'
        ],
        2200,
        runId
      );

      plan.setStep(0, 'active');
      const ecu = await resolveVehicleFromZero(runId);
      plan.setStep(0, 'done');

      plan.setStep(1, 'active');
      await runToolStep({
        toolName: 'read_dtcs',
        runningTitle: 'در حال خواندن کدهای خطای احتراق ناقص...',
        doneTitle: 'خواندن خطاها (خطای احتراق ناقص سیلندر ۲ — P0302)',
        args: { node_path: ecu.node_path, include_freeze_frame: true },
        logs: [
          'اسکن حافظه خطاهای ECU برای خطاهای احتراق ناقص (Misfire)',
          'یافتن خطای دائم P0302 (احتراق ناقص سیلندر ۲)'
        ],
        output: { dtcs: [{ code: 'P0302', status: 'PERMANENT', desc: 'احتراق ناقص سیلندر ۲' }] },
        durationMs: 2800,
        busLabel: 'خواندن خطاهای احتراق...'
      }, runId);
      plan.setStep(1, 'done');

      plan.setStep(2, 'active');
      await runReflectionStep({
        observation: 'خطای دائم P0302 (احتراق ناقص سیلندر ۲) ثبت شده و مکانیک از ریپ زدن و تک‌کار کردن موتور شکایت دارد.',
        hypothesis: 'پیش از تعویض شمع، کویل یا انژکتور، باید از سلامت تعادل کمپرس سیلندرها مطمئن شویم. تست غیرتهاجمی کمپرس بدون باز کردن شمع‌ها وضعیت را در سه سطح «خوب»، «ضعیف» یا «دارای مشکل» مشخص می‌کند.',
        decision: 'چون این تست سطح ۲ (نیازمند استارت‌زنی بدون روشن شدن موتور) است، ابتدا گیت ایمنی و اجازه صریح مکانیک را می‌گیرم.',
        durationMs: 2500
      }, runId);

      const confirmed = await askUserPermission({
        title: 'تأیید ایمنی برای تست غیرتهاجمی تعادل کمپرس',
        tierLabel: 'سطح ۲ — گیت ایمنی',
        isTier2: true,
        desc: 'خطای <strong>P0302 (احتراق ناقص سیلندر ۲)</strong> ثبت شده است. برای ارزیابی تعادل کمپرس بدون باز کردن شمع‌ها، تست غیرتهاجمی حین استارت را اجرا کنم؟',
        checks: [
          'گیربکس در حالت خلاص (N) و ترمز دستی کاملاً بالا باشد.',
          'پاشش سوخت/جرقه غیرفعال باشد تا موتور حین استارت روشن نشود.',
          'پس از تأیید، چند ثانیه پیوسته استارت بزنید.'
        ],
        allowLabel: 'تأیید ایمنی و شروع تست کمپرس',
        denyLabel: 'انصراف'
      }, runId);

      if (!confirmed) {
        addUserBubble('انصراف');
        addAgentBubble('تست کمپرس لغو شد. در صورت تمایل می‌توانم ابتدا پارامترهای جرقه‌زنی یا چکاپ هوشمند را بررسی کنم.');
        return;
      }

      addUserBubble('تأیید ایمنی و شروع تست کمپرس');
      plan.setStep(2, 'done');

      plan.setStep(3, 'active');
      renderCompressLiveAcquisition();

      await runToolStep({
        toolName: 'run_compress_test',
        tier: 'سطح ۲ (استارت‌زنی کنترل‌شده)',
        runningTitle: 'در حال ثبت داده استارت‌زنی و ارزیابی تعادل کمپرس...',
        doneTitle: 'ارزیابی کمپرس کامل شد (وضعیت: دارای مشکل)',
        args: { safety_confirmed: true },
        logs: [
          'ثبت سیگنال استارت‌زنی و حذف خودکار بخش گذرای ابتدای استارت',
          'ارزیابی غیرتهاجمی تقارن و تعادل تراکم سیلندرها',
          'نتیجه نهایی: تعادل کمپرس دارای مشکل است'
        ],
        output: { status: 'دارای مشکل (عدم تعادل کمپرس)' },
        durationMs: 7400,
        showProgress: true,
        busLabel: 'در حال ارزیابی تعادل کمپرس...',
        onProgress: (pct) => updateCompressLiveAcquisition(pct)
      }, runId);
      plan.setStep(3, 'done');

      plan.setStep(4, 'active');
      await runReflectionStep({
        observation: 'خروجی تست غیرتهاجمی کمپرس وضعیت «دارای مشکل» (عدم تعادل کمپرس بین سیلندرها) را گزارش داد.',
        hypothesis: 'هم‌راستا با خطای P0302، احتمال قوی ایراد مکانیکی (سوپاپ، فیلر یا واشر) وجود دارد و نباید قبل از بررسی مکانیکی سراغ تعویض کویل یا انژکتور رفت.',
        decision: 'اعلام شفاف وضعیت تعادل کمپرس (بدون عدد یا نمودار اضافی) همراه با چک‌لیست اقدام مکانیک.',
        durationMs: 2200
      }, runId);
      plan.completeAll();

      renderCompressResultStage(DATA.compressResult);

      addAgentBubble(
        '⚠️ <strong>نتیجه تست کمپرس: تعادل کمپرس موتور «دارای مشکل» است.</strong><br/>هم‌راستا با خطای <code>P0302</code>، عدم تعادل کمپرس بین سیلندرها تشخیص داده شد. پیش از تعویض کویل، شمع یا انژکتور، بررسی مکانیکی سیلندرها (گیج مکانیکی، سوپاپ، فیلر یا واشر) در اولویت است.'
      );
    } catch (_) { /* cancelled */ }
  }

  function renderCompressLiveAcquisition() {
    stopLiveTimers();
    $('stageContent').innerHTML = `
      <div class="card">
        <div class="card-head">
          <h3>در حال ارزیابی غیرتهاجمی تعادل کمپرس...</h3>
          <span class="tag tag-warn" id="compLivePct">در حال ثبت</span>
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);line-height:1.7;margin-bottom:12px;" id="compPhaseTxt">
          لطفاً چند ثانیه پیوسته استارت بزنید تا سامانه وضعیت تعادل کمپرس سیلندرها را بررسی کند...
        </p>
        <div class="step-progress-wrap" style="height:8px;">
          <div class="step-progress-fill" id="compBarFill" style="width:0%;"></div>
        </div>
      </div>
    `;
  }

  function updateCompressLiveAcquisition(pct) {
    const p = Math.round(pct * 100);
    const badge = $('compLivePct');
    const bar = $('compBarFill');
    const phase = $('compPhaseTxt');
    if (badge) badge.textContent = `${p}%`;
    if (bar) bar.style.width = `${p}%`;
    if (phase) {
      if (pct < 0.7) phase.textContent = 'در حال دریافت داده استارت‌زنی بدون باز کردن شمع‌ها...';
      else phase.textContent = 'در حال تحلیل تعادل کمپرس و تعیین وضعیت نهایی (خوب / ضعیف / دارای مشکل)...';
    }
  }

  function renderCompressResultStage(res) {
    stopLiveTimers();
    const colorMap = { good: 'ok', weak: 'warn', problem: 'err' };
    $('stageContent').innerHTML = `
      <div class="card lambda-card" id="compressResultCard">
        <div class="lambda-topbar">
          <div>
            <h3>نتیجه تست غیرتهاجمی تعادل کمپرس موتور</h3>
            <div class="lambda-topbar-sub">ارزیابی کیفی تعادل کمپرس بدون باز کردن شمع‌ها</div>
          </div>
          <span class="tag tag-err" style="background:rgba(255,255,255,0.95);">دارای مشکل</span>
        </div>

        <div class="lambda-panel">
          <div class="lambda-banner red">
            <div class="lambda-banner-head">
              <span class="lambda-banner-title">${res.bannerTitle}</span>
              <span class="tag tag-err">دارای مشکل</span>
            </div>
            <div class="lambda-banner-desc">${res.customerDesc}</div>
          </div>

          <div class="metrics-row" style="margin-bottom:12px;">
            ${res.levels.map((lv) => {
              const active = lv.id === res.statusLevel;
              const cls = colorMap[lv.id];
              return `
                <div class="metric-box" style="text-align:center;${active ? `background:var(--${cls}-bg);border:2px solid var(--${cls});` : 'opacity:0.45;'}">
                  <div style="font-size:15px;font-weight:800;color:${active ? `var(--${cls})` : 'var(--text-secondary)'};margin-bottom:4px;">
                    ${active ? '● ' : ''}${lv.label}
                  </div>
                  <div class="metric-sub" style="color:var(--text-secondary);">${lv.desc}</div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="cyl-note-box">${res.limitationNote}</div>

          <div style="font-size:12px;font-weight:800;color:var(--nk-blue);margin:12px 0 6px;">چک‌لیست اقدام برای مکانیک:</div>
          <ul class="checklist">
            ${res.checklist.map((c, idx) => `<li><strong>${idx + 1}.</strong><span>${c}</span></li>`).join('')}
          </ul>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // SHARED LAMBDA SENSOR TEST EXECUTION (LIVE ACQUISITION + FULL UI)
  // =========================================================================
  async function runPassiveLambdaStep(resultObj, plan, mode, runId) {
    if (runId !== state.runId) return;
    if (mode === 'dtc') {
      addUserBubble('بله، تست تخصصی سنسور اکسیژن را اجرا کن');
    }

    plan.setStep(3, 'active');
    renderLambdaLiveAcquisition(resultObj);

    try {
      await runToolStep({
        toolName: 'run_lambda_sensor_test',
        tier: 'سطح ۰ (Passive)',
        runningTitle: 'در حال نمونه‌برداری و تحلیل تست سنسور اکسیژن ۱...',
        doneTitle: `اجرای تست سنسور اکسیژن (${resultObj.code})`,
        args: { verify_preconditions: true, channels: ['O2_1_Voltage', 'Injector_Pulse_Width'], target_samples: 150 },
        logs: [
          'بررسی پیش‌شرط‌ها: دمای آب ≥ 75°C ✓ | حلقه بسته فعال ✓',
          'شروع نمونه‌برداری همزمان ولتاژ O2 و زمان پاشش انژکتور (10 Hz)',
          'حذف داده‌های پرت (IQR) و اجرای Windowed FFT روی ۳ پنجره',
          `استخراج ۴ شاخص: Mean=${resultObj.metrics.meanV} | Std=${resultObj.metrics.stdV} | Freq=${resultObj.metrics.meanPfHz} | PBER=${resultObj.metrics.maxPber}`,
          `تشخیص نهایی: ${resultObj.bannerTitle} (${resultObj.code})`
        ],
        output: {
          verdict: resultObj.code,
          severity: resultObj.severity.toUpperCase(),
          mean_v: resultObj.metrics.meanV,
          std_v: resultObj.metrics.stdV,
          freq_hz: resultObj.metrics.meanPfHz,
          max_pber: resultObj.metrics.maxPber
        },
        durationMs: 11200,
        showProgress: true,
        busLabel: 'نمونه‌برداری تست اکسیژن (10Hz)...',
        onProgress: (pct) => updateLambdaLiveAcquisition(resultObj, pct)
      }, runId);
      plan.setStep(3, 'done');

      plan.setStep(4, 'active');
      await runReflectionStep({
        observation: `نتیجه تست: ${resultObj.code} با Mean=${resultObj.metrics.meanV}، Std=${resultObj.metrics.stdV}، Freq=${resultObj.metrics.meanPfHz} و PBER=${resultObj.metrics.maxPber}.`,
        hypothesis: resultObj.code === 'SENSOR_SWAPPED'
          ? 'همبستگی فرکانس بسیار پایین (0.09Hz) با انژکتور و نظم بالا (0.91) جابه‌جایی سوکت ۱ و ۲ را با دقت ۱۰۰٪ تأیید کرد.'
          : 'تناسب مخلوط، دامنه و نظم هر سه سبز هستند و فقط سرعت نوسان افت کرده؛ پس خطای P0171 پیامد کندی سنسور بوده است.',
        decision: 'نمایش کارت کامل نتیجه تست (بنر رنگی، نمودار ولتاژ، طیف FFT، ۴ شاخص و چک‌لیست مکانیک).',
        durationMs: 2400
      }, runId);
      plan.completeAll();

      if (mode === 'dtc') {
        renderDtcStage(resultObj);
        addAgentBubble(
          'نتیجه تست مشخص شد: <strong>کاهش سرعت نوسان سنسور (SLOW_SENSOR)</strong>.<br/>تناسب مخلوط، شدت و نظم نوسان همگی سالم (سبز) هستند و فقط سرعت واکنش سنسور افت کرده است (0.13 Hz). نمودار ولتاژ، طیف FFT و چک‌لیست اقدام در سمت چپ آماده است.'
        );
      } else {
        renderHighConsumptionStage(resultObj);
        addAgentBubble(
          '✅ <strong>ریشه مشکل با دقت ۱۰۰٪ پیدا شد:</strong> نیازی به تعویض سنسور اکسیژن نیست! <strong>سوکت سنسور اکسیژن بالادست و پایین‌دست اشتباهاً جای هم بسته شده‌اند (SENSOR_SWAPPED)</strong>. جزئیات کامل، نمودارها و چک‌لیست اصلاح در سمت چپ نمایش داده شد.'
        );
      }
    } catch (_) { /* cancelled */ }
  }

  // =========================================================================
  // LIVE ACQUISITION & FULL LAMBDA UI RENDERERS
  // =========================================================================
  function renderLambdaLiveAcquisition() {
    stopLiveTimers();
    $('stageContent').innerHTML = `
      <div class="card">
        <div class="acq-live-head">
          <div>
            <h3 style="font-size:14px;font-weight:800;">در حال اجرای تست تخصصی Passive سنسور اکسیژن ۱...</h3>
            <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">لطفاً پدال گاز را فشار ندهید — موتور در دور آرام و حلقه بسته</div>
          </div>
          <span class="acq-counter" id="acqSampleBadge">0 / 150 نمونه</span>
        </div>
        <div class="o2-scope-box">
          <div class="o2-scope-head">
            <span>سیگنال زنده ولتاژ سنسور اکسیژن ۱ (V) و پاشش انژکتور</span>
            <span class="mono" style="color:#38bdf8;">Fs = 10 Hz • Passive</span>
          </div>
          <canvas id="o2AcqCanvas" class="o2-scope-canvas" width="660" height="176"></canvas>
          <div class="o2-scope-foot">
            <span>0.0V .. 1.0V</span>
            <span id="acqPhaseTxt">در حال بررسی پیش‌شرط‌ها...</span>
          </div>
        </div>
      </div>
    `;
  }

  function generateLambdaWave(type, totalPts) {
    const o2 = [];
    const inj = [];
    for (let i = 0; i < totalPts; i++) {
      const t = i / 10.0;
      let v = 0.45;
      let pw = 3.3;
      if (type === 'slow') {
        v = 0.47 + 0.30 * Math.sin(2 * Math.PI * 0.13 * t) + 0.02 * Math.sin(2 * Math.PI * 0.39 * t);
        pw = 3.35 - 0.18 * Math.sin(2 * Math.PI * 0.13 * t + 0.4);
      } else {
        const s = Math.sin(2 * Math.PI * 0.09 * t - 0.5);
        v = 0.54 + 0.34 * Math.tanh(2.1 * s);
        pw = 4.92 - 0.55 * Math.tanh(1.8 * Math.sin(2 * Math.PI * 0.09 * t + 0.2));
      }
      o2.push(Math.max(0.05, Math.min(0.95, v)));
      inj.push(pw);
    }
    return { o2, inj };
  }

  function updateLambdaLiveAcquisition(res, pct) {
    const samples = Math.min(150, Math.round(pct * 150));
    const badge = $('acqSampleBadge');
    const phaseTxt = $('acqPhaseTxt');
    if (badge) badge.textContent = `${samples} / 150 نمونه`;
    if (phaseTxt) {
      if (pct < 0.72) phaseTxt.textContent = `نمونه‌برداری O2 و انژکتور (${Math.round(pct * 100)}%)...`;
      else if (pct < 0.9) phaseTxt.textContent = 'حذف داده پرت و محاسبه Windowed FFT...';
      else phaseTxt.textContent = 'استنتاج نهایی از ۴ شاخص فنی...';
    }

    const canvas = $('o2AcqCanvas');
    if (!canvas) return;
    const wave = generateLambdaWave(res.waveformType, 150);
    drawO2Scope(canvas, wave.o2.slice(0, Math.max(4, samples)), res.severity === 'purple' ? '#c084fc' : '#fbbf24', wave.inj.slice(0, Math.max(4, samples)));
  }

  function drawO2Scope(canvas, o2Pts, lineColor, injPts = null) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    [0.2, 0.4, 0.6, 0.8].forEach((v) => {
      const y = h - 14 - v * (h - 26);
      ctx.beginPath();
      ctx.moveTo(34, y);
      ctx.lineTo(w - 10, y);
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.fillText(v.toFixed(1), 6, y + 3);
    });

    const y65 = h - 14 - 0.65 * (h - 26);
    const y30 = h - 14 - 0.30 * (h - 26);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.08)';
    ctx.fillRect(34, y65, w - 44, y30 - y65);
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.45)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(34, y65); ctx.lineTo(w - 10, y65);
    ctx.moveTo(34, y30); ctx.lineTo(w - 10, y30);
    ctx.stroke();
    ctx.setLineDash([]);

    if (injPts && injPts.length > 1) {
      const minI = Math.min(...injPts) - 0.2;
      const maxI = Math.max(...injPts) + 0.2;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      injPts.forEach((v, i) => {
        const x = 36 + (i / 149) * (w - 50);
        const norm = (v - minI) / Math.max(0.01, maxI - minI);
        const y = h - 18 - (0.15 + norm * 0.7) * (h - 32);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    if (o2Pts.length > 1) {
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      o2Pts.forEach((v, i) => {
        const x = 36 + (i / 149) * (w - 50);
        const y = h - 14 - v * (h - 26);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  }

  function drawFftCanvas(canvas, res) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const maxFreq = 1.6;
    const toX = (f) => 36 + (f / maxFreq) * (w - 52);

    ctx.fillStyle = 'rgba(34, 197, 94, 0.10)';
    ctx.fillRect(toX(0.15), 14, toX(1.30) - toX(0.15), h - 34);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.beginPath();
    ctx.moveTo(36, h - 20);
    ctx.lineTo(w - 14, h - 20);
    ctx.stroke();

    [0.0, 0.15, 0.5, 1.0, 1.3, 1.5].forEach((f) => {
      const x = toX(f);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.fillText(`${f}Hz`, x - 12, h - 6);
    });

    const peakF = res.waveformType === 'swapped' ? 0.09 : 0.13;
    const color = res.severity === 'purple' ? '#c084fc' : '#fbbf24';
    ctx.strokeStyle = color;
    ctx.fillStyle = res.severity === 'purple' ? 'rgba(192,132,252,0.22)' : 'rgba(251,191,36,0.22)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(toX(0), h - 20);
    for (let i = 0; i <= 120; i++) {
      const f = (i / 120) * maxFreq;
      const mainPeak = Math.exp(-Math.pow((f - peakF) / 0.045, 2));
      const harmonic = 0.16 * Math.exp(-Math.pow((f - peakF * 3) / 0.06, 2));
      const noise = 0.03 * Math.abs(Math.sin(i * 1.9));
      const mag = Math.min(1, mainPeak + harmonic + noise);
      ctx.lineTo(toX(f), h - 20 - mag * (h - 42));
    }
    ctx.lineTo(toX(maxFreq), h - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`Peak: ${peakF} Hz (PBER=${res.metrics.maxPber})`, toX(peakF) + 8, 28);
  }

  function renderLambdaCardHtml(res) {
    const tagMap = { g: 'tag-ok', y: 'tag-warn', r: 'tag-err' };
    return `
      <div class="card lambda-card" id="lambdaResultCard">
        <div class="lambda-topbar">
          <div>
            <h3>نتیجه تست تخصصی سنسور اکسیژن ۱ (Lambda 1)</h3>
            <div class="lambda-topbar-sub">${res.accuracyNote}</div>
          </div>
          <span class="tag ${res.badgeClass} mono" style="background:rgba(255,255,255,0.95);">${res.code}</span>
        </div>

        <div class="lambda-tabs" role="tablist">
          <button type="button" class="lambda-tab-btn active" data-ltab="overview">۱. نتیجه و نمودار همزمان</button>
          <button type="button" class="lambda-tab-btn" data-ltab="signal">۲. سیگنال O2 + انژکتور و FFT</button>
          <button type="button" class="lambda-tab-btn" data-ltab="checklist">۳. چک‌لیست عیب‌یابی مکانیک</button>
        </div>

        <div class="lambda-panel" data-lpanel="overview">
          <div class="lambda-banner ${res.severity}">
            <div class="lambda-banner-head">
              <span class="lambda-banner-title">${res.bannerTitle}</span>
              <span class="tag ${res.badgeClass} mono">${res.code}</span>
            </div>
            <div class="lambda-banner-desc">${res.customerDesc}</div>
          </div>

          <div class="lambda-eng-grid">
            <div class="ind-stack">
              ${res.indicators.map((ind) => `
                <div class="ind-row-card ${ind.status}">
                  <div class="ind-row-top">
                    <span class="ind-row-name">${ind.name}</span>
                    <span class="tag ${tagMap[ind.status]}">${ind.badge}</span>
                  </div>
                  <div style="font-size:11.2px;color:var(--text-secondary);">${ind.desc}</div>
                  <div class="ind-row-meta">
                    <span class="mono" style="font-weight:700;color:var(--nk-blue);">${ind.value}</span>
                    <span>${ind.threshold}</span>
                  </div>
                </div>
              `).join('')}
            </div>

            <div class="o2-scope-box">
              <div class="o2-scope-head">
                <span>نمودار ولتاژ سنسور اکسیژن ۱</span>
                <span class="mono" style="color:#4ade80;">بازه میانگین: 0.30–0.65V</span>
              </div>
              <canvas id="lambdaOverviewCanvas" class="o2-scope-canvas" width="380" height="190"></canvas>
              <div class="o2-scope-foot">
                <span>0.0V .. 1.0V</span>
                <span>N=${res.metrics.samples} • Fs=${res.metrics.fsHz}Hz</span>
              </div>
            </div>
          </div>

          <div class="lambda-kpi-strip">
            <div class="lambda-kpi"><span>میانگین ولتاژ</span><strong>${res.metrics.meanV}</strong></div>
            <div class="lambda-kpi"><span>شدت نوسان (Std)</span><strong>${res.metrics.stdV}</strong></div>
            <div class="lambda-kpi"><span>سرعت نوسان</span><strong>${res.metrics.meanPfHz}</strong></div>
            <div class="lambda-kpi"><span>نظم (Max PBER)</span><strong>${res.metrics.maxPber}</strong></div>
          </div>
        </div>

        <div class="lambda-panel" data-lpanel="signal" hidden>
          <div class="o2-scope-box" style="margin-bottom:10px;">
            <div class="o2-scope-head">
              <span>همبستگی زمانی ولتاژ O2 (زرد/بنفش) و پاشش انژکتور (آبی)</span>
              <span class="mono" style="color:#38bdf8;">INJ Mean: ${res.metrics.injMeanMs}</span>
            </div>
            <canvas id="lambdaDualCanvas" class="o2-scope-canvas" width="640" height="150"></canvas>
            <div class="o2-scope-foot">
              <span>Duration: ${res.metrics.durationSec}s (Passive Idle)</span>
              <span>Outliers Removed: ${res.metrics.outlierPct}</span>
            </div>
          </div>

          <div class="o2-scope-box">
            <div class="o2-scope-head">
              <span>طیف فرکانسی Windowed FFT (باند سبز = بازه سالم 0.15 تا 1.30 Hz)</span>
              <span class="mono" style="color:#4ade80;">3 Windows • 30% Overlap</span>
            </div>
            <canvas id="lambdaFftCanvas" class="o2-scope-canvas" width="640" height="135"></canvas>
          </div>
        </div>

        <div class="lambda-panel" data-lpanel="checklist" hidden>
          <div style="font-size:12.5px;font-weight:800;color:var(--nk-blue);margin-bottom:9px;">
            چک‌لیست عیب‌یابی پیشنهادی به مکانیک (مبتنی بر وضعیت ${res.code}):
          </div>
          <ul class="checklist">
            ${res.checklist.map((c, idx) => `<li><strong>${idx + 1}.</strong><span>${c}</span></li>`).join('')}
          </ul>
        </div>
      </div>
    `;
  }

  function mountLambdaCard(res) {
    const card = $('lambdaResultCard');
    if (!card) return;
    const wave = generateLambdaWave(res.waveformType, 150);
    const color = res.severity === 'purple' ? '#c084fc' : '#fbbf24';

    const drawAll = () => {
      const c1 = $('lambdaOverviewCanvas');
      if (c1) drawO2Scope(c1, wave.o2, color, null);
      const c2 = $('lambdaDualCanvas');
      if (c2) drawO2Scope(c2, wave.o2, color, wave.inj);
      const c3 = $('lambdaFftCanvas');
      if (c3) drawFftCanvas(c3, res);
    };

    drawAll();
    card.querySelectorAll('.lambda-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-ltab');
        card.querySelectorAll('.lambda-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        card.querySelectorAll('.lambda-panel').forEach((p) => {
          p.hidden = p.getAttribute('data-lpanel') !== target;
        });
        drawAll();
      });
    });
  }

  function renderDtcStage(lambdaResult) {
    stopLiveTimers();
    let html = '';
    if (lambdaResult) html += renderLambdaCardHtml(lambdaResult);

    html += `
      <div class="card">
        <div class="card-head">
          <h3>کدهای خطای ECU و علل احتمالی</h3>
          <span class="tag tag-err">۲ کد خطا یافت شد</span>
        </div>
        ${DATA.dtcs.map((d) => `
          <div class="dtc-card">
            <div class="dtc-top">
              <div>
                <span class="dtc-id">${d.code}</span>
                <span class="tag tag-blue" style="margin-right:6px;">${d.state}</span>
              </div>
              <span style="font-size:11px;color:var(--text-muted);" class="mono">KB ${d.kb_version}</span>
            </div>
            <div class="dtc-name">${d.fa_naming}</div>
            <div class="ff-line">Freeze Frame → ${d.freezeFrame}</div>
            ${d.causes.map((c) => `
              <div class="cause-row">
                <div class="cause-meta"><span>${c.label}</span><strong class="mono">${c.pct}%</strong></div>
                <div class="cause-track"><div class="cause-fill" style="width:${c.pct}%;"></div></div>
              </div>
            `).join('')}
          </div>
        `).join('')}
      </div>
    `;

    $('stageContent').innerHTML = html;
    if (lambdaResult) mountLambdaCard(lambdaResult);
  }

  function renderHighConsumptionStage(lambdaResult) {
    stopLiveTimers();
    let html = '';
    if (lambdaResult) html += renderLambdaCardHtml(lambdaResult);

    html += `
      <div class="card">
        <div class="card-head">
          <h3>مقایسه پارامترهای زنده سوخت و هوا با مرجع سالم</h3>
          <span class="tag tag-err">۳ پارامتر خارج از محدوده</span>
        </div>
        <table class="clean-table">
          <thead>
            <tr>
              <th>پارامتر</th>
              <th>مقدار فعلی</th>
              <th>محدوده سالم</th>
              <th>وضعیت</th>
            </tr>
          </thead>
          <tbody>
            ${DATA.highConsumptionParams.map((p) => `
              <tr>
                <td><strong>${p.name}</strong></td>
                <td class="mono" style="font-weight:800;color:${p.status === 'ok' ? 'var(--ok)' : 'var(--err)'};">${p.val}</td>
                <td class="mono" style="color:var(--text-secondary);">${p.range}</td>
                <td><span class="tag ${p.status === 'ok' ? 'tag-ok' : 'tag-err'}">${p.label}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    $('stageContent').innerHTML = html;
    if (lambdaResult) mountLambdaCard(lambdaResult);
  }

  // =========================================================================
  // WELCOME & ROUTING
  // =========================================================================
  function resetConversation() {
    state.runId++;
    stopLiveTimers();
    state.vehicle = null;
    updateVehicleHeader();
    setBusChip('idle', 'دانگل متصل');
    $('chatFeed').innerHTML = '';
    $('screenAgent').classList.remove('in-session');
    if ($('agentWelcome')) {
      $('chatInput').value = '';
      $('btnCloseVoice').click();
      renderEmptyStage();
      return;
    }

    const welcomeEl = document.createElement('div');
    welcomeEl.className = 'bubble bubble-agent';
    welcomeEl.innerHTML = `
      <div>سلام! من <strong>دستیار هوشمند دیاگ نسل ۳</strong> هستم. درخواست خود را با متن یا صدا بگویید یا یکی از نمونه‌های زیر را انتخاب کنید:</div>
      <div class="starter-list">
        ${DATA.starters.map((s) => `
          <button type="button" class="starter-card" data-starter="${s.id}">
            <div>
              <strong>${s.title}</strong>
            </div>
            <span class="starter-arrow">←</span>
          </button>
        `).join('')}
      </div>
    `;
    welcomeEl.querySelectorAll('[data-starter]').forEach((btn) => {
      btn.addEventListener('click', () => launchScenario(btn.getAttribute('data-starter')));
    });

    $('chatFeed').appendChild(welcomeEl);
    renderEmptyStage();
  }

  // =========================================================================
  // SCENARIO 7: TUNING & O2-2 DELETE (TIER 3 PRE-TUNE HEALTH GATE + LOCKED WIZARD)
  // =========================================================================
  async function startTuningScenario(promptText, isVoice = false) {
    const runId = ++state.runId;
    stopLiveTimers();
    const td = DATA.tuningData;
    addUserBubble(promptText || 'میخوام روی ماشین تیون بزنم و سنسور اکسیژن دومش رو حذف کنم', isVoice);

    try {
      const plan = await createTaskPlan(
        'برنامه تیونینگ ایمن و حذف سنسور اکسیژن ۲ (سطح ۳)',
        [
          'شناسایی خودرو، ECU و نسخه کالیبراسیون فعلی',
          'بررسی علت فنی نیاز به حذف سنسور اکسیژن ۲ (تفکیک از سنسور ۱)',
          'اجرای دروازه سلامت پیش از تیونینگ (Pre-Tune Health Gate)',
          'تهیه بکاپ کامل از فایل فابریک ECU (Stock Backup)',
          'دریافت تأیید صریح ایمنی سطح ۳ از مکانیک',
          'تحویل به ویزارد قفل‌شده برنامه‌ریزی و تأیید پس از اجرا'
        ],
        2300,
        runId
      );

      plan.setStep(0, 'active');
      const ecu = await resolveVehicleFromZero(runId);
      plan.setStep(0, 'done');

      plan.setStep(1, 'active');
      await runToolStep({
        toolName: 'read_dtcs',
        runningTitle: 'در حال بررسی وضعیت سنسورهای اکسیژن و خطاهای کاتالیزور...',
        doneTitle: 'بررسی خطاها (P0420 و P0136 — مربوط به کاتالیزور و اکسیژن ۲)',
        args: { node_path: ecu.node_path, include_freeze_frame: true },
        logs: [
          'خواندن خطاهای فعال ECU و وضعیت حلقه بسته سنسور اکسیژن ۱',
          'یافتن خطای دائم P0420 (کاهش راندمان کاتالیزور) و P0136 (سنسور اکسیژن ۲)',
          'تأیید سلامت کامل سنسور اکسیژن ۱ (بالادست) در حلقه بسته ✓'
        ],
        output: {
          o2_1_status: 'HEALTHY_CLOSED_LOOP',
          dtcs: ['P0420 (Catalyst Efficiency)', 'P0136 (O2 Sensor 2)']
        },
        durationMs: 2800,
        busLabel: 'بررسی وضعیت کاتالیزور و O2...'
      }, runId);
      plan.setStep(1, 'done');

      await runReflectionStep({
        observation: 'خطاهای P0420 و P0136 صرفاً مربوط به کاتالیزور و سنسور اکسیژن دوم (پایین‌دست) هستند و سنسور اکسیژن اول کاملاً سالم و فعال است.',
        hypothesis: 'حذف سنسور اکسیژن ۱ خطرناک است و تنظیم سوخت را مختل می‌کند، اما حذف نرم‌افزاری سنسور اکسیژن ۲ (به دلیل تخلیه/افت کاتالیزور) در کنار اصلاح دمای فن و دریچه گاز کاملاً منطقی و ایمن است — به شرطی که موتور ایراد پنهان دیگری نداشته باشد.',
        decision: 'اجرای دروازه سلامت پیش از تیونینگ (Pre-Tune Health Gate) و بررسی ولتاژ، ارتباط CAN و بکاپ فابریک پیش از هرگونه نوشتن روی ECU.',
        durationMs: 2600
      }, runId);

      plan.setStep(2, 'active');
      await runToolStep({
        toolName: 'preflight_ecu_download_or_tune',
        tier: 'سطح ۳ (Pre-Tune Health Gate)',
        runningTitle: 'در حال اجرای دروازه سلامت پیش از تیونینگ (Pre-Tune Health Gate)...',
        doneTitle: 'دروازه سلامت پیش از تیونینگ با موفقیت تأیید شد (۵/۵)',
        args: { node_path: ecu.node_path, operation: 'stage1_tune_o2_2_delete', target_calibration_id: ecu.calibration },
        logs: [
          'بررسی ولتاژ باتری: 13.2V ≥ 12.5V (تغذیه پایدار) ✓',
          'تست پایداری خط CAN / دانگل: 0% افت بسته ✓',
          'چک سلامت سنسور اکسیژن ۱، MAP و دمای آب: سالم ✓',
          'بررسی نبود خطای بحرانی مکانیکی یا احتراقی پیش از ریمپ ✓',
          `تطابق دقیق فایل تیون‌شده (${td.tunedFile}) با کالیبراسیون ${ecu.calibration} ✓`
        ],
        output: {
          gate_passed: true,
          battery_v: 13.2,
          blockers: [],
          o2_1_preserved: true,
          o2_2_delete_ready: true
        },
        durationMs: 3200,
        busLabel: 'اجرای Pre-Tune Health Gate...'
      }, runId);
      plan.setStep(2, 'done');

      plan.setStep(3, 'active');
      await runToolStep({
        toolName: 'backup_original_ecu_flash',
        tier: 'سطح ۳ (بکاپ الزامی)',
        runningTitle: 'در حال تهیه بکاپ کامل از فایل فابریک ECU...',
        doneTitle: `بکاپ کامل فایل فابریک ذخیره شد (${td.backupFile})`,
        args: { node_path: ecu.node_path, save_original: true },
        logs: [
          'خواندن کامل حافظه کالیبراسیون فعلی ECU...',
          `ذخیره فایل فابریک: ${td.backupFile}`,
          `تأیید یکپارچگی فایل بکاپ (${td.backupHash}) برای بازگشت فوری به حالت فابریک`
        ],
        output: { backup_file: td.backupFile, hash: td.backupHash, stock_restore_ready: true },
        durationMs: 3400,
        showProgress: true,
        busLabel: 'خواندن بکاپ فابریک ECU...'
      }, runId);
      plan.setStep(3, 'done');

      renderTuningGateStage(td, ecu);

      plan.setStep(4, 'active');
      await runReflectionStep({
        observation: 'تمام ۵ شرط دروازه سلامت (ولتاژ ۱۳.۲ ولت، ارتباط پایدار، سلامت سنسور ۱ و ذخیره بکاپ فابریک) تأیید شد.',
        hypothesis: 'طبق قانون ایمنی سطح ۳، هوش مصنوعی هرگز نباید به‌صورت خودکار روی حافظه ECU بنویسد.',
        decision: 'نمایش تغییرات دقیق فایل تیون (حذف فقط سنسور ۲ + دمای فن ۹۱°C + رفع کپ) و دریافت تأیید صریح مکانیک جهت تحویل به ویزارد قفل‌شده.',
        durationMs: 2200
      }, runId);

      const approved = await askUserPermission({
        title: 'تأیید ایمنی سطح ۳ — تحویل به ویزارد برنامه‌ریزی ECU',
        tierLabel: 'سطح ۳ — عملیات حساس',
        isTier2: true,
        desc: `بکاپ فایل فابریک ذخیره شد و تمام چک‌های سلامت تأیید شدند. <strong>سنسور اکسیژن ۱ کاملاً فعال می‌ماند</strong> و فقط پایش <strong>سنسور اکسیژن ۲ (P0420/P0136)</strong> به همراه اصلاح دمای فن و دریچه گاز اعمال می‌شود.`,
        checks: [
          'سوییچ کاملاً باز و موتور خاموش باشد (KOEO).',
          'ولتاژ باتری پایدار (≥ 12.5V) و شارژر/منبع تغذیه متصل باشد.',
          'تا پایان نوشتن فایل و ریست ECU، دانگل و سوییچ به هیچ وجه قطع نشوند.'
        ],
        allowLabel: 'تأیید ایمنی و شروع برنامه‌ریزی ECU',
        denyLabel: 'انصراف'
      }, runId);

      if (!approved) {
        addUserBubble('انصراف');
        addAgentBubble('برنامه‌ریزی ECU لغو شد و هیچ تغییری روی خودرو اعمال نگردید. فایل بکاپ فابریک همچنان ذخیره شده است.');
        return;
      }

      addUserBubble('تأیید ایمنی و شروع برنامه‌ریزی ECU');
      plan.setStep(4, 'done');

      plan.setStep(5, 'active');
      renderTuningFlashStage(td, ecu);

      await runToolStep({
        toolName: 'ecu_flash_wizard',
        tier: 'سطح ۳ (ویزارد قفل‌شده)',
        runningTitle: 'در حال برنامه‌ریزی ECU (پاک‌سازی، نوشتن، Checksum و ریست)...',
        doneTitle: 'برنامه‌ریزی ECU و تأیید پس از اجرا با موفقیت انجام شد',
        args: {
          node_path: ecu.node_path,
          file: td.tunedFile,
          backup_ref: td.backupFile,
          verify_checksum: true,
          clear_dtcs_after: true
        },
        logs: [
          'ورود به حالت برنامه‌ریزی امن (UDS Programming Session 0x02)',
          'پاک‌سازی سکشن کالیبراسیون (Erasing Flash Sector)... ✓',
          'نوشتن کالیبراسیون تیون‌شده + پچ حذف سنسور اکسیژن ۲ (0% → 100%)... ✓',
          'اعتبارسنجی Checksum و امضای حافظه (CRC32 OK)... ✓',
          'ریست نرم ECU، پاک کردن خطاهای P0420/P0136 و تأیید حلقه بسته O2_1... ✓'
        ],
        output: {
          flash_status: 'SUCCESS',
          checksum: 'VERIFIED',
          remaining_dtcs: 0,
          o2_1_closed_loop: 'ACTIVE',
          o2_2_monitoring: 'DISABLED_CLEANLY',
          fan_low_c: 91
        },
        durationMs: 8200,
        showProgress: true,
        busLabel: 'در حال نوشتن حافظه ECU — قطع نکنید!',
        onProgress: (pct) => updateTuningFlashProgress(pct)
      }, runId);
      plan.setStep(5, 'done');
      plan.completeAll();

      renderTuningDoneStage(td, ecu);

      addAgentBubble(
        `✅ <strong>تیونینگ و حذف سنسور اکسیژن ۲ برای ${ecu.vehicle} (${ecu.ecu}) با موفقیت انجام شد!</strong><br/>خطاهای <code>P0420</code> و <code>P0136</code> پاک و غیرفعال شدند، <strong>سنسور اکسیژن ۱ کاملاً فعال و در حلقه بسته باقی ماند</strong>، دمای فن کند به <strong>۹۱°C</strong> کاهش یافت و فایل بکاپ فابریک (<code>${td.backupFile}</code>) برای بازگشت احتمالی ذخیره شده است.`
      );
    } catch (_) { /* cancelled */ }
  }

  function renderTuningGateStage(td, ecu) {
    stopLiveTimers();
    $('stageContent').innerHTML = `
      <div class="card lambda-card">
        <div class="lambda-topbar">
          <div>
            <h3>دروازه سلامت پیش از تیونینگ (Pre-Tune Health Gate)</h3>
            <div class="lambda-topbar-sub">${ecu.vehicle} • ${ecu.ecu} (${ecu.calibration})</div>
          </div>
          <span class="tag tag-ok" style="background:rgba(255,255,255,0.95);">۵ از ۵ تأیید شد ✓</span>
        </div>
        <div class="lambda-panel">
          <div class="lambda-banner yellow" style="margin-bottom:12px;">
            <div class="lambda-banner-head">
              <span class="lambda-banner-title">چرا حذف سنسور اکسیژن ۲ (و نه سنسور ۱) انجام می‌شود؟</span>
              <span class="tag tag-warn mono">P0420 / P0136</span>
            </div>
            <div class="lambda-banner-desc">${td.whyNeeded}</div>
          </div>

          <div style="font-size:12px;font-weight:800;color:var(--ok);margin-bottom:6px;">چک‌لیست الزامی دروازه سلامت (سطح ۳):</div>
          <div class="ind-stack" style="margin-bottom:14px;">
            ${td.healthGate.map((g) => `
              <div class="ind-row-card g">
                <div class="ind-row-top">
                  <span class="ind-row-name">✓ ${g.name}</span>
                  <span class="tag tag-ok mono">${g.val}</span>
                </div>
                <div style="font-size:10.8px;color:var(--text-secondary);">شرط ایمنی: ${g.req}</div>
              </div>
            `).join('')}
          </div>

          <div style="font-size:12px;font-weight:800;color:var(--nk-blue);margin-bottom:6px;">تغییرات دقیق فایل تیون‌شده نسبت به فابریک:</div>
          <table class="clean-table">
            <thead><tr><th>بخش کالیبراسیون</th><th>وضعیت فعلی (فابریک)</th><th>پس از تیونینگ</th></tr></thead>
            <tbody>
              ${td.calChanges.map((c) => `
                <tr>
                  <td><strong>${c.item}</strong></td>
                  <td style="color:var(--text-secondary);">${c.before}</td>
                  <td style="color:var(--ok);font-weight:700;">${c.after}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderTuningFlashStage(td, ecu) {
    stopLiveTimers();
    $('stageContent').innerHTML = `
      <div class="card">
        <div class="card-head">
          <h3>ویزارد قفل‌شده برنامه‌ریزی ECU (${ecu.ecu})</h3>
          <span class="tag tag-err" id="flashPctBadge">0%</span>
        </div>
        <div class="lambda-banner red" style="margin-bottom:14px;">
          <div class="lambda-banner-title">⚠️ هشدار ایمنی حین برنامه‌ریزی</div>
          <div class="lambda-banner-desc">تا اتمام کامل نوشتن حافظه و ریست ECU، سوییچ را نبندید و ارتباط دانگل را قطع نکنید.</div>
        </div>
        <div style="font-size:12.5px;font-weight:700;color:var(--nk-blue);margin-bottom:8px;" id="flashStageText">
          در حال ورود به حالت برنامه‌ریزی امن (UDS 0x02)...
        </div>
        <div class="step-progress-wrap" style="height:10px;margin-bottom:14px;">
          <div class="step-progress-fill" id="flashBarFill" style="width:0%;"></div>
        </div>
        <div class="ff-line">Target: ${td.tunedFile} | Backup: ${td.backupFile}</div>
      </div>
    `;
  }

  function updateTuningFlashProgress(pct) {
    const p = Math.round(pct * 100);
    const badge = $('flashPctBadge');
    const bar = $('flashBarFill');
    const txt = $('flashStageText');
    if (badge) badge.textContent = `${p}%`;
    if (bar) bar.style.width = `${p}%`;
    if (txt) {
      if (pct < 0.22) txt.textContent = 'مرحله ۱ از ۴: پاک‌سازی سکشن کالیبراسیون (Erasing Sector)...';
      else if (pct < 0.78) txt.textContent = `مرحله ۲ از ۴: نوشتن فایل تیون و پچ حذف اکسیژن ۲ (${p}%)...`;
      else if (pct < 0.92) txt.textContent = 'مرحله ۳ از ۴: اعتبارسنجی Checksum حافظه ECU...';
      else txt.textContent = 'مرحله ۴ از ۴: ریست نرم ECU و پاک کردن خطاهای P0420/P0136...';
    }
  }

  function renderTuningDoneStage(td, ecu) {
    stopLiveTimers();
    $('stageContent').innerHTML = `
      <div class="card lambda-card">
        <div class="lambda-topbar">
          <div>
            <h3>تأیید نهایی تیونینگ و حذف سنسور اکسیژن ۲</h3>
            <div class="lambda-topbar-sub">${ecu.vehicle} • ${ecu.ecu} • Checksum Verified ✓</div>
          </div>
          <span class="tag tag-ok" style="background:rgba(255,255,255,0.95);">عملیات موفق ✓</span>
        </div>
        <div class="lambda-panel">
          <div class="lambda-banner green">
            <div class="lambda-banner-head">
              <span class="lambda-banner-title">برنامه‌ریزی ECU با موفقیت کامل شد و چراغ چک خاموش گردید</span>
              <span class="tag tag-ok mono">0 DTCs</span>
            </div>
            <div class="lambda-banner-desc">پایش سنسور اکسیژن ۲ حذف شد، سنسور اکسیژن ۱ در حلقه بسته فعال است، دمای فن کند روی ۹۱°C تنظیم شد و فایل بکاپ فابریک برای بازگشت احتمالی ذخیره گردید.</div>
          </div>

          <div class="lambda-kpi-strip" style="margin-bottom:14px;">
            <div class="lambda-kpi"><span>سنسور اکسیژن ۱</span><strong style="color:var(--ok);">فعال (CL)</strong></div>
            <div class="lambda-kpi"><span>سنسور اکسیژن ۲</span><strong style="color:var(--nk-blue);">حذف نرم‌افزاری</strong></div>
            <div class="lambda-kpi"><span>فن کند جدید</span><strong>91 °C</strong></div>
            <div class="lambda-kpi"><span>خطاهای فعال</span><strong style="color:var(--ok);">0</strong></div>
          </div>

          <div class="ff-line">Stock Backup Stored → ${td.backupFile} (${td.backupHash})</div>
        </div>
      </div>
    `;
  }

  function launchScenario(id, customText, isVoice = false) {
    if (id === 'water_temp') startWaterTempScenario(customText, isVoice);
    else if (id === 'live_rpm') startLiveRpmScenario(customText, isVoice);
    else if (id === 'check_engine') startCheckEngineScenario(customText, isVoice);
    else if (id === 'high_consumption') startHighConsumptionScenario(customText, isVoice);
    else if (id === 'smart_checkup') startSmartCheckupScenario(customText, isVoice);
    else if (id === 'compress_test') startCompressTestScenario(customText, isVoice);
    else if (id === 'tuning_o2_delete') startTuningScenario(customText, isVoice);
  }

  function handleUserInput(text, isVoice = false) {
    const clean = (text || '').trim();
    if (!clean) return;
    const lower = clean.toLowerCase();

    // 1. Check high-priority diagnostic scenarios first
    for (const rule of DATA.intentRules) {
      if (rule.keys.some((k) => lower.includes(k))) {
        return launchScenario(rule.id, clean, isVoice);
      }
    }

    // 2. Check if user named 1 or more of the 10 live parameters (simultaneous!)
    const matchedParams = extractRequestedParams(clean);
    if (matchedParams.length > 0) {
      const wantsAdd = lower.includes('اضافه') || lower.includes('هم ') || lower.includes('کنار') || lower.includes('بذار روش');
      return startMultiParamScenario(matchedParams, clean, isVoice, wantsAdd);
    }

    addUserBubble(clean, isVoice);
    addAgentBubble(
      'می‌توانید نام هر چند تا از <strong>۱۰ پارامتر پرکاربرد</strong> (دمای آب، دور موتور، فشار مپ، ولتاژ باتری، پاشش انژکتور، دریچه گاز، اکسیژن ۱، اکسیژن ۲، آوانس جرقه، گام استپر) را همزمان بنویسید یا یکی از گزینه‌های زیر را انتخاب کنید:',
      [
        { label: 'دمای آب + دور موتور + فشار مپ', accent: true, onClick: () => startMultiParamScenario(['ect', 'rpm', 'map'], 'دمای آب، دور موتور و فشار مپ رو همزمان نشون بده') },
        { label: 'چراغ چک و کد خطاها', onClick: () => startCheckEngineScenario() },
        { label: 'چکاپ هوشمند کامل', onClick: () => startSmartCheckupScenario() },
        { label: 'تست غیرتهاجمی کمپرس', onClick: () => startCompressTestScenario() },
        { label: 'تیونینگ و حذف اکسیژن ۲', onClick: () => startTuningScenario() }
      ]
    );
  }

  // =========================================================================
  // VOICE & NAVIGATION EVENTS
  // =========================================================================
  function initVoice() {
    const btnMic = $('btnMic');
    const sheet = $('voiceSheet');
    const status = $('voiceStatusText');
    const output = $('voiceTranscript');
    const finish = $('voiceFinish');
    const examples = $('voiceExamples');
    const meter = window.DiagMeter;
    let session, timer;

    // Prime the local decoder during idle time, without requesting a mic.
    // If the user taps immediately, wait for the sheet to settle first.
    function warmSpeech() {
      if (!$('screenAgent').classList.contains('is-morphing')) {
        window.DiagSpeech.prepare().catch(() => {});
      }
    }
    window.addEventListener('load', async () => {
      // Keep parsing the speech bundle off the logo transition's critical path.
      await window.dashboardReady;
      if (window.requestIdleCallback) requestIdleCallback(warmSpeech,{timeout:1500});
      else setTimeout(warmSpeech,600);
    }, {once:true});
    window.addEventListener('nelin-agent-opened',warmSpeech,{once:true});

    function setVoiceState(name, text) {
      if (name !== 'listening') meter.stop();
      sheet.dataset.state = name;
      status.textContent = text;
      btnMic.classList.toggle('listening',name === 'listening');
      finish.disabled = name !== 'listening' && name !== 'error';
      finish.textContent = name === 'error' ? 'تلاش دوباره' : 'پایان و ارسال';
    }
    function stopVoice() {
      meter.stop();
      clearTimeout(timer);
      session?.cancel();
      session = null;
      sheet.hidden = true;
      btnMic.setAttribute('aria-expanded','false');
      btnMic.classList.remove('listening');
      $('voiceFinal').textContent = $('voicePartial').textContent = '';
    }
    function failed(message) {
      clearTimeout(timer);
      session?.cancel();
      session = null;
      setVoiceState('error',message);
    }
    function sendVoice() {
      if (!session || sheet.dataset.state !== 'listening') return;
      clearTimeout(timer);
      setVoiceState('finishing','در حال نهایی کردن متن…');
      session.finish();
    }
    function startVoice() {
      sheet.hidden = false;
      sheet.scrollTop = 0;
      examples.open = false;
      btnMic.setAttribute('aria-expanded','true');
      $('voiceFinal').textContent = $('voicePartial').textContent = '';
      setVoiceState('starting','در انتظار دسترسی به میکروفون…');
      session = window.DiagSpeech.listen({
        listening(analyser) {
          setVoiceState('listening','گوش می‌دهم، مدل در حال آماده‌سازی است…');
          meter.start(analyser);
        },
        ready() {
          setVoiceState('listening','گوش می‌دهم…');
          timer = setTimeout(() => failed('صدایی نشنیدم. میکروفون را بررسی کن.'),20000);
        },
        pause: sendVoice,
        level:meter.level,
        update(words, live) {
          $('voiceFinal').textContent = words;
          $('voicePartial').textContent = live;
          output.scrollTop = output.scrollHeight;
          if (words || live) clearTimeout(timer);
        },
        done(text) {
          if (!text) return failed('گفتار واضح نبود. دوباره صحبت کن.');
          stopVoice();
          handleUserInput(text,true);
        },
        error(error) {
          const messages = {
            NotAllowedError:'اجازهٔ میکروفون را در مرورگر فعال کن.',
            NotFoundError:'میکروفونی پیدا نشد.',
            NotReadableError:'میکروفون در دسترس نیست.',
            NotSupportedError:'ورودی صدا را با Edge یا Chrome از فایل محلی یا HTTPS باز کن.'
          };
          failed(messages[error.name] || 'مدل فارسی بارگذاری نشد. فایل‌های پروژه را بررسی کن.');
          console.warn('TinyASR',error);
        }
      });
    }
    btnMic.addEventListener('click', () => {
      if (sheet.hidden) startVoice();
      else if (sheet.dataset.state === 'listening') sendVoice();
      else stopVoice();
    });
    finish.addEventListener('click', () => {
      if (sheet.dataset.state === 'error') startVoice();
      else sendVoice();
    });
    $('btnCloseVoice').addEventListener('click', stopVoice);
    window.addEventListener('pagehide',stopVoice);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !sheet.hidden) stopVoice();
    });
    document.querySelectorAll('.v-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        stopVoice();
        handleUserInput(chip.dataset.text,true);
      });
    });
  }

  // =========================================================================
  // INTERACTIVE ACTUATOR TEST SCENARIO (TRIGGERED FROM CHECKUP SHUTTER)
  // =========================================================================
  async function startActuatorTestScenario(act) {
    const runId = ++state.runId;
    stopLiveTimers();
    const promptText = `اجرای تست عملگر: ${act.name}${act.contextName ? ` (${act.contextName})` : ''}`;
    addUserBubble(promptText, false);

    try {
      const plan = await createTaskPlan(
        `برنامه تست عملگر ایمن: ${act.name}`,
        [
          state.vehicle ? `اتصال به ECU فعال (${state.vehicle.ecu})` : 'شناسایی خودرو و ECU از ابتدا',
          'بررسی پیش‌شرط ایمنی عملگر و اخذ تأیید کاربر',
          `ارسال فرمان فعال‌سازی ${act.code || 'IOControl'} و بررسی پاسخ عملگر`
        ],
        1500,
        runId
      );

      plan.setStep(0, 'active');
      const ecu = await resolveVehicleFromZero(runId);
      plan.setStep(0, 'done');

      plan.setStep(1, 'active');
      const precondText = act.precond || 'سوئیچ باز، خودرو متوقف و ولتاژ باتری بالای ۱۲ ولت';
      const approved = await askUserPermission({
        title: `تأیید ایمنی تست عملگر: ${act.name}`,
        tierLabel: 'تست عملگر (سطح ۱)',
        isTier2: false,
        desc: `پیش از ارسال فرمان مستقیم <strong>${escapeHtml(act.code || 'IOControl 0x2F')}</strong> به ECU خودروی <strong>${escapeHtml(ecu.vehicle)}</strong>، آماده بودن شرایط ایمنی را تأیید کنید:`,
        checks: [
          `پیش‌شرط اجرا: ${precondText}`,
          act.note || 'عملگر به‌صورت موقت و کنترل‌شده تحریک شده و پس از اتمام به حالت عادی برمی‌گردد.'
        ],
        allowLabel: 'تأیید و فعال‌سازی عملگر',
        denyLabel: 'انصراف'
      }, runId);

      if (!approved) {
        plan.completeAll();
        setBusChip('idle', 'دانگل متصل');
        addAgentBubble(`اجرای تست عملگر <strong>${escapeHtml(act.name)}</strong> با درخواست شما لغو شد و هیچ فرمانی به ECU ارسال نشد.`);
        return;
      }
      plan.setStep(1, 'done');

      plan.setStep(2, 'active');
      $('stageContent').innerHTML = `
        <div class="card">
          <div class="card-head">
            <h3>تست عملگر فعال: ${escapeHtml(act.name)}</h3>
            <span class="tag tag-warn" id="actLiveTag">در حال تحریک عملگر...</span>
          </div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">
            بخش: <strong>${escapeHtml(act.contextName || 'چکاپ خودرو')}</strong> • سرویس: <span class="mono">${escapeHtml(act.code || 'UDS 0x2F')}</span> • ECU: <strong>${escapeHtml(ecu.ecu)}</strong>
          </div>
          <div class="metrics-row">
            <div class="metric-box">
              <div class="metric-lbl">پیش‌شرط ایمنی</div>
              <div style="font-size:13px;font-weight:750;color:var(--ok);margin-top:4px;">✓ ${escapeHtml(precondText)}</div>
            </div>
            <div class="metric-box">
              <div class="metric-lbl">وضعیت فرمان ECU</div>
              <div style="font-size:13.5px;font-weight:800;color:var(--nk-blue);margin-top:4px;" id="actLiveState">ارسال پالس فعال‌سازی (0%)</div>
            </div>
          </div>
        </div>
      `;

      await runToolStep({
        toolName: 'ecu_actuator_io_control',
        tier: 'سطح ۱ (عملگر ایمن)',
        runningTitle: `در حال فعال‌سازی ${act.name}...`,
        doneTitle: `تست عملگر «${act.name}» با پاسخ مثبت تکمیل شد`,
        args: { node_path: ecu.node_path, actuator_id: act.code || 'IO_CTRL', duration_sec: 4 },
        logs: [
          `بررسی شرایط ایمنی روی ${ecu.protocol} (${precondText}) ✓`,
          `ارسال درخواست IOControl (${act.code || '0x2F'}) به ${ecu.ecu}`,
          act.feedback || 'دریافت پاسخ مثبت ECU (0x6F) و تأیید عملکرد مکانیکی/الکتریکی عملگر',
          'بازگرداندن کنترل عملگر به حالت خودکار ECU (Return Control to ECU) ✓'
        ],
        output: {
          actuator: act.name,
          code: act.code || 'IO_CTRL',
          ecu_response: '0x6F POSITIVE',
          result: 'PASS',
          feedback: act.feedback || 'عملکرد طبیعی و بدون خطای مدار'
        },
        durationMs: 2600,
        showProgress: true,
        busLabel: `اجرای عملگر: ${act.name}...`,
        onProgress: (p) => {
          const st = $('actLiveState');
          if (st) st.textContent = p < 0.85 ? `عملگر فعال است (${Math.round(p * 100)}%)` : 'بازگشت کنترل به ECU...';
        }
      }, runId);
      plan.completeAll();

      const liveTag = $('actLiveTag');
      if (liveTag) {
        liveTag.className = 'tag tag-ok';
        liveTag.textContent = '✓ عملکرد تأیید شد';
      }
      const st = $('actLiveState');
      if (st) {
        st.style.color = 'var(--ok)';
        st.textContent = 'پاسخ مثبت ECU (تست موفق)';
      }

      $('stageContent').innerHTML = `
        <div class="card">
          <div class="card-head">
            <h3>نتیجه تست عملگر: ${escapeHtml(act.name)}</h3>
            <span class="tag tag-ok">✓ سالم / پاسخ مثبت</span>
          </div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">
            خودرو: <strong>${escapeHtml(ecu.vehicle)} (${escapeHtml(ecu.ecu)})</strong> • کد عملگر: <span class="mono">${escapeHtml(act.code || 'IO_CTRL')}</span>
          </div>
          <div class="metrics-row" style="margin-bottom:12px;">
            <div class="metric-box">
              <div class="metric-lbl">پاسخ واحد کنترل</div>
              <div style="font-size:14px;font-weight:800;color:var(--ok);margin-top:4px;">پاسخ مثبت (0x6F)</div>
              <div class="metric-sub">بازگشت خودکار به حالت نرمال انجام شد</div>
            </div>
            <div class="metric-box">
              <div class="metric-lbl">بازخورد فنی مشاهده‌شده</div>
              <div style="font-size:13px;font-weight:700;color:var(--nk-blue);margin-top:4px;">${escapeHtml(act.feedback || 'عملگر به فرمان ECU واکنش کامل و پایدار نشان داد.')}</div>
            </div>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:10px 12px;">
            <strong>تأییدیه ایمنی:</strong> کنترل عملگر با موفقیت به ECU بازگردانده شد و هیچ کد خطای جدیدی ثبت نگردید.
          </div>
        </div>
      `;

      setBusChip('idle', 'دانگل متصل');
      notchReact('happy', 1.4, true);
      addAgentBubble(
        `تست عملگر <strong>${escapeHtml(act.name)}</strong> با موفقیت اجرا شد. ${escapeHtml(act.feedback || 'پاسخ ECU مثبت بود و کنترل مجدداً به حالت خودکار برگشت.')}`,
        [
          { label: 'اجرای مجدد تست', accent: true, onClick: () => startActuatorTestScenario(act) }
        ]
      );
    } catch (_) { /* cancelled */ }
  }

  function bindNavigation() {
    const runInAssistant = (action) => {
      if (window.NelinDiagNotch && !window.NelinDiagNotch.isOpen()) {
        window.addEventListener('nelin-agent-opened', action, { once: true });
        window.NelinDiagNotch.openAssistant();
      } else {
        action();
      }
    };

    // Bridge for Checkup shutter suggestions (live parameters & safe actuator tests)
    window.NelinCheckupBridge = {
      openParams: (ids, requestText) => {
        const valid = (ids || []).filter((id) => !!getParamDef(id));
        if (!valid.length) return;
        runInAssistant(() => startMultiParamScenario(valid, requestText));
      },
      openActuator: (act) => {
        if (!act || !act.name) return;
        runInAssistant(() => startActuatorTestScenario(act));
      }
    };

    // The car explorer (inside Checkup) uses the existing scenario and live-channel entry points.
    $('runInspection')?.addEventListener('click', event => {
      const {starterId, channelIds, request} = event.currentTarget.dataset;
      if (starterId) runInAssistant(() => launchScenario(starterId, request));
      else if (channelIds) runInAssistant(() => startMultiParamScenario(channelIds.split(','), request));
    });
    $('btnRunFullCheckup')?.addEventListener('click', () => {
      runInAssistant(() => launchScenario('smart_checkup', 'یه چکاپ هوشمند کامل از ماشین بگیر ببین وضعیت موتورش چطوره'));
    });
    $('agentWelcome')?.querySelectorAll('[data-starter]').forEach((button) => {
      button.addEventListener('click', () => launchScenario(button.dataset.starter));
    });
    const btnOpen = $('btnOpenAgent');
    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        if (window.NelinDiagNotch) window.NelinDiagNotch.openAssistant();
        else {
          $('screenHome').classList.remove('active');
          $('screenAgent').classList.add('active');
        }
      });
    }

    $('btnBackHome').addEventListener('click', () => {
      if (window.NelinDiagNotch) {
        window.NelinDiagNotch.closeAssistant();
      } else {
        stopLiveTimers();
        $('screenAgent').classList.remove('active');
        $('screenHome').classList.add('active');
      }
    });

    window.addEventListener('nelin-agent-will-close', () => {
      if (!$('voiceSheet').hidden) $('btnCloseVoice').click();
      if ($('screenAgent').classList.contains('with-explorer')) state.runId++;
      stopLiveTimers();
    });
    if ($('screenAgent').classList.contains('with-explorer')) {
      window.addEventListener('nelin-agent-closed', resetConversation);
    }

    $('btnNewChat').addEventListener('click', () => {
      resetConversation();
      if (window.NelinDiagNotch) window.NelinDiagNotch.replayTasksReveal();
      notchReact('wink', 1.0, true);
    });

    const submitText = () => {
      const inp = $('chatInput');
      if (!inp.value.trim()) return;
      const val = inp.value;
      inp.value = '';
      handleUserInput(val, false);
    };

    $('btnSend').addEventListener('click', submitText);
    $('chatInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submitText();
    });
  }

  function updateClock() {
    const now = new Date();
    $('osClock').textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  updateClock();
  setInterval(updateClock, 20000);
  bindNavigation();
  initVoice();
  resetConversation();
})();
