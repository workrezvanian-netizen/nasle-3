// The notch animates the bounding rectangle of #screenAgent. Keep both panes
// inside that rectangle, with no modal layer between the user and the dashboard.
(() => {
  const el = id => document.getElementById(id);
  const agent = el('screenAgent');
  if (!agent.classList.contains('with-explorer')) return;

  const screen = agent.closest('.tablet-screen');
  const home = el('screenHome');
  const diagScreen = el('screenDiag');
  const checkupScreen = el('screenCheckup');
  const rail = document.createElement('div');
  rail.id = 'assistantDock';
  const details = el('agentDetails');
  const scrim = el('agentDepthScrim');
  const grip = el('sizeGrip');
  const fold = el('foldDetails');
  const expand = el('showDetails');
  const results = el('stageContent');
  const guide = el('partsGuide');

  // Leave the standalone concept gallery's two-column workspace intact.
  rail.append(agent.querySelector('.agent-topbar'), agent.querySelector('.agent-workspace'));
  agent.append(rail, details);
  screen.classList.add('docked');
  details.setAttribute('aria-labelledby', 'detailsTitle');
  details.querySelector('.details-bar').hidden = grip.hidden = false;

  let mode = '';
  let folded = false;
  let vertical, minimum, maximum, size, drag, narrow, topDock;
  const preferred = {width: null, height: null};
  const clamp = n => Math.round(Math.max(minimum, Math.min(n, maximum)));

  // Measure only the two endpoints. The controls themselves remain the hit
  // targets as the browser interpolates their transforms (FLIP).
  const motionTargets = '.identity,.link-state,.tool,.illustration,.caption,.arrow,.dock,.nav-item';
  const moving = [...home.querySelectorAll(motionTargets)];
  const cards = [...home.querySelectorAll('.tool')];
  const nav = [...home.querySelectorAll('.nav-item')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let homeMotion = [];
  let syncedUntil = 0;
  function boxes(targets = moving) {
    return new Map(moving.map((node,i) => {
      const target = targets[i];
      const rect = target.getBoundingClientRect();
      if (target.classList.contains('caption')) {
        rect.line = parseFloat(getComputedStyle(target.firstElementChild).lineHeight);
        const range = document.createRange();
        range.selectNodeContents(target.firstElementChild);
        rect.label = range.getBoundingClientRect().width;
      }
      return [node,rect];
    }));
  }
  function settleHome() {
    syncedUntil = 0;
    for (const animation of homeMotion) animation.cancel();
    homeMotion = [];
    home.classList.remove('home-moving');
  }
  const mix = (a,b,t) => a+(b-a)*t;
  function between(a,b,t) {
    return {left:mix(a.left,b.left,t), top:mix(a.top,b.top,t),
      width:mix(a.width,b.width,t), height:mix(a.height,b.height,t)};
  }
  // Separate rows vertically before sliding cards past each other horizontally —
  // handles both 1-row <-> 2x2 grid AND 1-row <-> 1-column list with ZERO overlap!
  function cardPaths(first,last) {
    if (cards.length < 2) return new Map();
    const horizontal = rects => cards.every(c => Math.abs(rects.get(c).top - rects.get(cards[0]).top) < 2);
    const stacked = rects => cards.every(c => Math.abs(rects.get(c).left - rects.get(cards[0]).left) < 2);
    const twoRows = rects => !horizontal(rects) && !stacked(rects);
    const paths = new Map();

    // Case A: 4-in-a-row <-> 2x2 grid — separate upper/lower rows vertically FIRST so cards[1] & cards[2] never collide!
    const rowToGrid = horizontal(first) && twoRows(last);
    const gridToRow = twoRows(first) && horizontal(last);
    if (rowToGrid || gridToRow) {
      paths.sameLayout = true;
      const row = rowToGrid ? first : last;
      const grid = rowToGrid ? last : first;
      for (const card of cards) {
        const a = row.get(card), b = grid.get(card);
        paths.set(card, t => {
          const p = rowToGrid ? t : 1 - t;
          // Y separates & height adjusts ahead of X crossing; reverses cleanly on return!
          const ty = 1 - Math.max(0, 1 - 1.55 * p) ** 2;
          const tx = Math.max(0, (p - 0.24) / 0.76) ** 1.35;
          return {
            left: mix(a.left, b.left, tx),
            width: mix(a.width, b.width, p),
            top: mix(a.top, b.top, ty),
            height: mix(a.height, b.height, ty)
          };
        });
      }
      return paths;
    }

    // Case B: 1-row <-> 1-column list
    const oneRowToList = horizontal(first) && stacked(last);
    const listToOneRow = stacked(first) && horizontal(last);
    if (!oneRowToList && !listToOneRow) return paths;
    const row = oneRowToList ? first : last;
    const list = row===first ? last : first;
    const rowLeft = Math.min(...cards.map(c => row.get(c).left));
    const rowRight = Math.max(...cards.map(c => row.get(c).right));
    const span = rowRight - rowLeft;
    if (span<=0) return paths;
    for (const card of cards) {
      const start = row.get(card), end = list.get(card);
      paths.set(card, t => {
        const p = row===first ? t : 1-t;
        const area = mix(span,end.width,p);
        const spread = 1 - Math.max(0, 2*p-1)**2;
        const slide = 1 - Math.max(0, 1-2*p)**2;
        return {
          left:mix(rowLeft,end.left,p) + (start.left-rowLeft)*area/span*spread,
          width:area*(1-spread + spread*start.width/span),
          top:mix(start.top,end.top,slide),
          height:mix(start.height,end.height,slide)
        };
      });
    }
    return paths;
  }
  // Four buttons become two rows on portrait phones. Separate the rows
  // before moving the two middle controls past each other.
  function navigationPaths(first,last) {
    const grid = boxes => Math.abs(boxes.get(nav[0]).top-boxes.get(nav[2]).top)>3;
    const paths = new Map();
    if (grid(first) === grid(last)) return paths;
    const rows = grid(first) ? first : last;
    const line = rows === first ? last : first;
    for (const item of nav) {
      const a = line.get(item), b = rows.get(item);
      const start = line.get(item.parentElement), end = rows.get(item.parentElement);
      paths.set(item,(t,owner) => {
        const p = rows === last ? t : 1-t;
        const x = Math.max(0,2*p-1)**2, y = 1-Math.max(0,1-2*p)**2;
        return {
          left:owner.left+owner.width*mix((a.left-start.left)/start.width,(b.left-end.left)/end.width,x),
          top:owner.top+owner.height*mix((a.top-start.top)/start.height,(b.top-end.top)/end.height,y),
          width:owner.width*mix(a.width/start.width,b.width/end.width,x),
          height:owner.height*mix(a.height/start.height,b.height/end.height,y)
        };
      });
    }
    return paths;
  }
  function homeFrames(first,last) {
    const tracks = new Map();
    const paths = cardPaths(first,last);
    const buttons = navigationPaths(first,last);
    for (const node of moving) {
      const a = first.get(node), b = last.get(node);
      if (!a.width || !b.width || !a.height || !b.height) continue;
      const parent = node.parentElement;
      const pa = first.get(parent), pb = last.get(parent);
      const path = paths.get(node);
      const parentPath = paths.get(parent);
      const buttonPath = buttons.get(node);
      const icon = node.classList.contains('illustration');
      const shield = node.classList.contains('checkup-home-art');
      const aspect = shield ? 180/150 : (node.naturalWidth/node.naturalHeight || 1);
      const imageWidth = rect => shield
        ? Math.min(150,rect.width*.92,rect.height*aspect)
        : Math.min(rect.width,rect.height*aspect);
      const frames = [];
      const count = path || parentPath || buttonPath ? 20 : pa ? 12 : 1;
      for (let i=0; i<=count; i++) {
        const t = i/count;
        const owner = parentPath?.(t) ?? (pa && between(pa,pb,t));
        const box = path?.(t) ?? buttonPath?.(t,owner) ?? between(a,b,t);
        let x = box.left-b.left, y = box.top-b.top;
        let sx = box.width/b.width, sy = box.height/b.height, opacity = 1;
        if (pa) {
          const parentX = owner.width/pb.width, parentY = owner.height/pb.height;
          if (icon) {
            // Compensate for the changing card ratio so SVGs stay proportional.
            const follow = parentPath ? Math.max(0,Math.min(1,(t-.18)/.64)) : t;
            const centerX = mix((a.left+a.width/2-pa.left)/pa.width,(b.left+b.width/2-pb.left)/pb.width,follow);
            const centerY = mix((a.top+a.height/2-pa.top)/pa.height,(b.top+b.height/2-pb.top)/pb.height,follow);
            const width = Math.min(mix(imageWidth(a),imageWidth(b),t),owner.width,owner.height*aspect);
            sx = sy = width/imageWidth(b);
            box.left = owner.left + centerX*owner.width - b.width*sx/2;
            box.top = owner.top + centerY*owner.height - b.height*sy/2;
          } else if (parentPath && paths.sameLayout) {
            // Keep caption & arrow pinned cleanly inside the card's animated height/width (zero clip!)
            const fromBotA = pa.bottom - a.bottom, fromBotB = pb.bottom - b.bottom;
            const fromRightA = pa.right - a.right, fromRightB = pb.right - b.right;
            const fromLeftA = a.left - pa.left, fromLeftB = b.left - pb.left;
            // Grid captions can gain a whole line at a breakpoint. Scale
            // the letters by line height, not the width of the grid cell.
            if (a.line && b.line) sx = sy = mix(Math.min(a.line/b.line,a.width/b.label),1,t);
            const wChild = b.width*sx;
            const hChild = b.height*sy;
            const isLeftEdge = (a.left - pa.left) < (pa.right - a.right);
            box.left = isLeftEdge
              ? owner.left + mix(fromLeftA, fromLeftB, t)
              : owner.left + owner.width - mix(fromRightA, fromRightB, t) - wChild;
            box.top = owner.top + owner.height - mix(fromBotA, fromBotB, t) - hChild;
          } else if (parentPath && !paths.sameLayout) {
            opacity = Math.max(0,1-6*Math.min(t,1-t));
            const ref = t<.5 ? a : b, base = t<.5 ? pa : pb;
            box.left = owner.left+(ref.left-base.left)*owner.width/base.width;
            box.top = owner.top+(ref.top-base.top)*owner.height/base.height;
            sx = ref.width/b.width * owner.width/base.width;
            sy = ref.height/b.height * owner.height/base.height;
          }
          x = (box.left-owner.left)/parentX - (b.left-pb.left);
          y = (box.top-owner.top)/parentY - (b.top-pb.top);
          sx /= parentX;
          sy /= parentY;
        }
        frames.push({opacity, transform:`translate3d(${x}px,${y}px,0) scale(${sx},${sy})`});
      }
      tracks.set(node,frames);
    }
    return tracks;
  }

  // Measure the compact layout without moving a single live hit target.
  // The inert measuring copy can be discarded once its layers are rasterized.
  let prepared, sample;
  function clearSample() {
    sample?.remove();
    sample = null;
  }
  function prepareHome() {
    if (reduced.matches || homeMotion.length || !home.matches('.active:not(.beside-agent)')) return;
    const first = boxes();
    sample = home.cloneNode(true);
    sample.removeAttribute('id');
    sample.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    sample.inert = true;
    sample.setAttribute('aria-hidden','true');
    sample.classList.add('measure-home','beside-agent','home-moving');
    sample.style.top = home.offsetTop+'px';
    home.after(sample);
    const targets = sample.querySelectorAll(motionTargets);
    prepared = homeFrames(first,boxes(targets));
    targets.forEach((node,i) => {
      const frames = prepared.get(moving[i]);
      if (frames) node.animate(frames,{duration:160,fill:'both'});
    });
    setTimeout(clearSample,240);
  }
  window.addEventListener('resize', () => {
    prepared = null;
    clearSample();
  });
  document.fonts.ready.then(() => requestAnimationFrame(prepareHome));

  function arrangeHome(change, duration = 380, returning = false, delay = 0, syncToGenie = false) {
    clearSample();
    const cached = syncToGenie && !returning && !homeMotion.length && prepared;
    prepared = null;
    if (reduced.matches || drag) {
      settleHome();
      change();
      return;
    }
    const first = cached ? null : boxes();
    settleHome();
    change();
    home.classList.add('home-moving');
    const batch = homeMotion;
    const tracks = cached || homeFrames(first,boxes());
    for (const [node,frames] of tracks) {
      const anim = node.animate(frames,{duration,delay,fill:'both',
        easing:returning ? 'cubic-bezier(.24,.82,.26,1)' : 'cubic-bezier(.22,1,.36,1)'});
      if (syncToGenie) {
        anim.pause();
        anim.currentTime = 0;
      }
      batch.push(anim);
    }
    if (syncToGenie) syncedUntil = duration + delay;
    else if (batch.length) batch[0].onfinish = () => {
      if (batch === homeMotion) settleHome();
    };
  }
  function setBesideScreens(on) {
    home.classList.toggle('beside-agent', on);
    diagScreen?.classList.toggle('beside-agent', on);
    checkupScreen?.classList.toggle('beside-agent', on);
  }
  // Use one display clock for the canvas and the real clickable controls.
  // A missed frame must not let the icons race ahead of the glass.
  window.addEventListener('nelin-genie-time', ({detail:elapsed}) => {
    if (!syncedUntil) return;
    if (elapsed >= syncedUntil) return settleHome();
    for (const animation of homeMotion) animation.currentTime = elapsed;
  });
  window.addEventListener('nelin-agent-will-open', (e) => {
    if (home.classList.contains('active')) {
      arrangeHome(() => setBesideScreens(true), 540, false, 0, !!e.detail?.sync);
    } else {
      settleHome();
      setBesideScreens(true);
    }
  });
  window.addEventListener('nelin-agent-will-close', (e) => {
    if (home.classList.contains('active')) {
      arrangeHome(() => setBesideScreens(false), 430, true, e.detail?.reverse ? 0 : 95, !!e.detail?.sync);
    } else {
      settleHome();
      setBesideScreens(false);
    }
  });

  function layout() {
    const w = screen.clientWidth;
    const h = screen.clientHeight;
    // Both portrait modes extend downwards. Tablets reserve the top band
    // for the assistant and keep a full-width dashboard below it.
    vertical = h > w;
    topDock = vertical && w >= 600;
    narrow = !topDock && w < 1000;
    const railWidth = topDock ? w - 16 : vertical ? Math.round(w * .60) : Math.max(224, w / 3);
    const railHeight = topDock ? Math.round(Math.max(276,Math.min(460,h*.34)))
      : vertical ? Math.round((h - 36) * .56) : h - 36;
    screen.classList.toggle('stacked', vertical);
    screen.classList.toggle('top-dock',topDock);
    screen.style.setProperty('--rail', railWidth + 'px');
    screen.style.setProperty('--rail-height', railHeight + 'px');
    const statusHeight = screen.querySelector('.android-statusbar').offsetHeight;
    screen.style.setProperty('--top-space', (36 + railHeight - statusHeight) + 'px');
    const homeMinimum = Math.min(290, Math.max(w*.245, Math.min(216, w*.31)));
    const reserve = topDock ? Math.min(365,Math.max(218,h*.32)) : 0;
    maximum = Math.floor(vertical ? h - 36 - railHeight - reserve : w - railWidth - homeMinimum - 12);
    minimum = Math.min(vertical ? 158 : 240, maximum * .72);
    minimum = Math.round(minimum);
    grip.setAttribute('aria-orientation', vertical ? 'horizontal' : 'vertical');
    grip.setAttribute('aria-valuemin', minimum);
    grip.setAttribute('aria-valuemax', maximum);
    setSize(preferred[vertical ? 'height' : 'width'] ?? defaultSize());
    home.classList.toggle('stack-tools', narrow || (!topDock && !!mode && !folded));
  }

  function defaultSize() {
    return vertical ? maximum * .82 : Math.min(510, screen.clientWidth * .31);
  }

  function setSize(value, remember = false) {
    size = clamp(value);
    if (remember) preferred[vertical ? 'height' : 'width'] = size;
    const visible = !!mode && !folded;
    const level = visible ? (size - minimum) / Math.max(1, maximum - minimum) : 0;
    screen.style.setProperty('--extra', (visible ? size : 0) + 'px');
    // Scale the entire background independently of the drawer's glass.
    scrim.classList.toggle('visible', visible && agent.matches('.active:not(.genie-hidden)'));
    scrim.style.setProperty('--home-dim', visible ? (.055 + .275 * level).toFixed(3) : '0');
    scrim.style.setProperty('--home-blur', visible ? (.1 + .85 * level).toFixed(2) + 'px' : '0px');
    grip.setAttribute('aria-valuenow', size);
    grip.setAttribute('aria-valuetext', size.toLocaleString('fa-IR') + ' پیکسل');
  }

  function display(nextMode, minimize = false) {
    const wasVisible = !!mode && !folded;
    mode = nextMode;
    folded = minimize;
    const visible = !!mode && !folded;
    details.inert = !visible;
    agent.classList.toggle('details-open', visible);
    expand.hidden = !mode || visible;
    expand.setAttribute('aria-expanded', String(visible));
    guide.hidden = mode !== 'parts';
    results.hidden = mode !== 'results';
    const identifying = results.querySelector('[data-brand-idx], [data-model-idx], [data-ecu-idx]');
    el('detailsTitle').textContent = mode === 'parts' ? 'جزئیات قطعات'
      : identifying ? 'شناسایی خودرو' : 'نتایج بررسی';
    const update = () => {
      home.classList.toggle('stack-tools', narrow || (!topDock && visible));
      setSize(size);
    };
    if (wasVisible !== visible && home.classList.contains('beside-agent')) {
      arrangeHome(update,380,!visible);
    } else update();
  }

  fold.addEventListener('click', () => {
    display(mode, true);
    expand.focus({preventScroll:true});
  });
  expand.addEventListener('click', () => {
    display(mode);
    fold.focus({preventScroll:true});
  });

  // Moving the left edge left increases width. A touch keeps its grip even
  // if the pointer moves outside the handle during the gesture.
  const axis = e => vertical ? e.clientY : -e.clientX;
  grip.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    settleHome();
    grip.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, offset:size - axis(e)};
    screen.classList.add('resizing');
  });
  let resizeFrame = 0;
  function flushResize() {
    resizeFrame = 0;
    if (drag?.next != null) setSize(drag.next, true);
  }
  grip.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return;
    drag.next = drag.offset + axis(e);
    if (!resizeFrame) resizeFrame = requestAnimationFrame(flushResize);
  });
  function stopDrag() {
    if (resizeFrame) {
      cancelAnimationFrame(resizeFrame);
      flushResize();
    }
    drag = null;
    screen.classList.remove('resizing');
  }
  grip.addEventListener('lostpointercapture', stopDrag);
  window.addEventListener('nelin-agent-will-close', stopDrag);
  // Keep the content for the closing animation, then discard the old view.
  window.addEventListener('nelin-agent-closed', () => {
    lastResult = null;
    guide.replaceChildren();
    preferred.width = preferred.height = null;
    display('');
    layout();
  });
  function resizeTo(value) {
    if (home.classList.contains('active')) {
      arrangeHome(() => setSize(value, true), 380, value < size);
    } else {
      setSize(value, true);
    }
  }
  grip.addEventListener('dblclick', () => resizeTo(defaultSize()));
  grip.addEventListener('keydown', e => {
    const step = e.shiftKey ? 60 : 20;
    const values = {Home:minimum, End:maximum, ArrowLeft:size+step, ArrowRight:size-step,
                    ArrowDown:size+step, ArrowUp:size-step};
    if (!Object.hasOwn(values, e.key)) return;
    e.preventDefault();
    resizeTo(values[e.key]);
  });

  // Only react to a new result or session view inside #screenAgent
  // (the Car Explorer now lives full-screen inside #screenCheckup!).
  let lastResult;
  function syncView() {
    const session = agent.classList.contains('in-session');
    const result = session && results.querySelector(':scope > :not(.vehicle-empty,.stage-empty)');
    const next = result ? 'results' : '';
    if (next !== mode || result && result !== lastResult) {
      display(next, !agent.classList.contains('active'));
      if (result) results.scrollTop = 0;
    }
    lastResult = result;
  }

  const observer = new MutationObserver(syncView);
  observer.observe(agent, {attributeFilter:['class', 'data-layout']});
  observer.observe(results, {childList:true});
  layout();
  display('');
  syncView();
  window.addEventListener('resize', () => {
    stopDrag();
    settleHome();
    layout();
  });
  new ResizeObserver(layout).observe(screen);
})();
