(() => {
  'use strict';

  const routesEl = document.getElementById('routes');
  const sections = Array.from(document.querySelectorAll('section.route'));
  const links = Array.from(document.querySelectorAll('[data-route]'));
  const overlay = document.getElementById('burn-overlay');
  const mqlReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (!routesEl || sections.length === 0) {
    console.warn('Routes container/sections not found.');
    return;
  }

  let currentId = document.querySelector('section.route.active')?.id || 'home';
  let animating = false;
  let queuedHash = null;

  const normalizeHash = (hash) => {
    if (!hash) return '#home';
    return hash[0] === '#' ? hash : `#${hash}`;
  };

  const updateNav = (hash) => {
    links.forEach(a => a.setAttribute(
      'aria-current',
      a.getAttribute('data-route') === hash ? 'page' : 'false'
    ));
  };

  const updateTitle = (id) => {
    const titlePart = document.getElementById(id)?.dataset?.title || 'Page';
    document.title = `${titlePart} — Reza Respati Pramaditha`;
  };

  const saveScroll = (id) => {
    const s = document.getElementById(id);
    if (s) s.dataset.scrollTop = String(s.scrollTop || 0);
  };

  const restoreScroll = (id) => {
    const s = document.getElementById(id);
    if (s) s.scrollTop = +(s.dataset.scrollTop || 0);
  };

  const centerOfLinkFor = (targetId) => {
    const link = links.find(a => a.getAttribute('data-route') === `#${targetId}`);
    if (!link) return null;
    const r = link.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  const setLayers = (curId, nxtId) => {
    sections.forEach(s => {
      s.style.zIndex = s.id === nxtId ? '2' : (s.id === curId ? '1' : '0');
    });
  };

  function navigate(hash, origin) {
    hash = normalizeHash(hash);
    const nextId = hash.slice(1);

    if (nextId === currentId) return;

    const current = document.getElementById(currentId);
    const next = document.getElementById(nextId);
    if (!next) return;

    if (animating) {
      queuedHash = hash;
      return;
    }

    saveScroll(currentId);

    // Non-animasi (aksesibilitas)
    if (mqlReduced.matches || !overlay) {
      current.classList.remove('active');
      next.classList.add('active');
      restoreScroll(nextId);
      currentId = nextId;
      updateNav(hash);
      updateTitle(nextId);
      // Tambah entry history
      if (location.hash !== hash) location.hash = hash;

      const focusTarget = next.querySelector('h1,h2,h3') || next;
      if (focusTarget) {
        focusTarget.setAttribute('tabindex', '-1');
        focusTarget.focus({ preventScroll: true });
        setTimeout(() => focusTarget.removeAttribute('tabindex'), 600);
      }
      return;
    }

    animating = true;
    setLayers(currentId, nextId);
    next.style.opacity = '1';
    next.style.pointerEvents = 'none';
    overlay.classList.add('active');
    overlay.style.opacity = '1';

    const fallbackOrigin = centerOfLinkFor(nextId) || { x: innerWidth / 2, y: innerHeight / 2 };
    const startOrigin = origin || fallbackOrigin;

    BurnTransition.play({
      canvas: overlay,
      origin: startOrigin,
      duration: 900,
      onComplete: () => {
        current.classList.remove('active');
        next.classList.add('active');
        next.style.pointerEvents = '';
        next.style.opacity = '';
        overlay.classList.remove('active');
        overlay.style.opacity = '0';

        restoreScroll(nextId);
        currentId = nextId;
        updateNav(hash);
        updateTitle(nextId);
        if (location.hash !== hash) location.hash = hash;

        const focusTarget = next.querySelector('h1,h2,h3') || next;
        if (focusTarget) {
          focusTarget.setAttribute('tabindex', '-1');
          focusTarget.focus({ preventScroll: true });
          setTimeout(() => focusTarget.removeAttribute('tabindex'), 600);
        }

        animating = false;
        if (queuedHash && queuedHash !== `#${currentId}`) {
          const q = queuedHash; queuedHash = null;
          navigate(q, { x: innerWidth / 2, y: innerHeight / 2 });
        }
      }
    });
  }

  // Klik nav
  links.forEach(a => {
    a.addEventListener('click', (e) => {
      const hash = a.getAttribute('data-route');
      if (!hash) return;
      e.preventDefault();
      const r = a.getBoundingClientRect();
      const origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      navigate(hash, origin);
    });
  });

  // Load awal tanpa animasi
  const initialHash = normalizeHash(location.hash || '#home');
  const startSection = document.getElementById(initialHash.slice(1));
  if (startSection) {
    sections.forEach(s => s.classList.remove('active'));
    startSection.classList.add('active');
    currentId = startSection.id;
    updateNav(`#${currentId}`);
    updateTitle(currentId);
    restoreScroll(currentId);
  } else {
    updateNav('#home');
    updateTitle('home');
  }

  // Back/forward dengan hash
  window.addEventListener('hashchange', () => {
    const h = normalizeHash(location.hash || '#home');
    if (h === `#${currentId}`) return;
    navigate(h, { x: innerWidth / 2, y: innerHeight / 2 });
  });

  // ============ BurnTransition ============
  const BurnTransition = (() => {
    const lerp = (a,b,t) => a + (b - a) * t;
    const easeInOut = (t) => t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2) / 2;

    function hash(ix, iy){
      let h = (ix * 374761393) ^ (iy * 668265263);
      h = (h ^ (h >>> 13)) >>> 0;
      return h / 4294967295;
    }
    const fade = (t) => t*t*t*(t*(t*6 - 15) + 10);
    function noise2D(x, y){
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const v00 = hash(xi, yi);
      const v10 = hash(xi+1, yi);
      const v01 = hash(xi, yi+1);
      const v11 = hash(xi+1, yi+1);
      const u = fade(xf), v = fade(yf);
      const x1 = lerp(v00, v10, u);
      const x2 = lerp(v01, v11, u);
      return (lerp(x1, x2, v) * 2 - 1);
    }
    function fbm(x,y){
      let t = 0, a = 0.5, f = 1.0;
      for (let i=0;i<3;i++){
        t += a * noise2D(x*f, y*f);
        f *= 2.0; a *= 0.5;
      }
      return t;
    }

    function play({ canvas, origin, duration=900, onComplete }){
      if (!canvas) { onComplete && onComplete(); return; }

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = canvas.width = Math.floor(window.innerWidth * dpr);
      const H = canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';

      const ctx = canvas.getContext('2d', { alpha: true });
      ctx.imageSmoothingEnabled = false;

      const scale = Math.max(5, Math.min(7, Math.round(Math.max(W, H) / 300)));
      const w = Math.max(160, Math.floor(W/scale));
      const h = Math.max(120, Math.floor(H/scale));

      const field = new Float32Array(w * h);
      let fMin = Infinity, fMax = -Infinity;

      const ox = ((origin?.x ?? window.innerWidth/2) * dpr) / W;
      const oy = ((origin?.y ?? window.innerHeight/2) * dpr) / H;

      const aspect = W / H;
      const noiseScale = 3.4;
      const noiseAmp = 0.22;

      for (let j=0;j<h;j++){
        for (let i=0;i<w;i++){
          const nx = i/(w-1), ny = j/(h-1);
          const dx = (nx - ox) * (aspect>1 ? aspect : 1);
          const dy = (ny - oy) * (aspect>1 ? 1 : 1/aspect);
          const dist = Math.sqrt(dx*dx + dy*dy);
          const n = fbm(nx*noiseScale, ny*noiseScale);
          const v = dist + n * noiseAmp;
          field[j*w + i] = v;
          if (v < fMin) fMin = v;
          if (v > fMax) fMax = v;
        }
      }

      const maskC = document.createElement('canvas');
      const ringC = document.createElement('canvas');
      maskC.width = ringC.width = w;
      maskC.height = ringC.height = h;
      const maskX = maskC.getContext('2d');
      const ringX = ringC.getContext('2d');

      const maskImg = maskX.createImageData(w, h);
      const ringImg = ringX.createImageData(w, h);
      const mData = maskImg.data;
      const rData = ringImg.data;

      const EDGE = 0.035;
      const bg = (getComputedStyle(document.documentElement).getPropertyValue('--bg') || '#0c0d10').trim();

      let start = performance.now();
      function frame(now){
        const t = Math.min(1, (now - start) / duration);
        const tt = easeInOut(t);

        const cut = (fMin - EDGE*1.4) + (fMax + EDGE*1.2 - (fMin - EDGE*1.4)) * tt;

        for (let idx=0; idx<field.length; idx++){
          const v = field[idx];
          const delta = v - cut;
          const i4 = idx*4;

          const burnt = (delta < -EDGE);
          mData[i4] = 0; mData[i4+1] = 0; mData[i4+2] = 0; mData[i4+3] = burnt ? 255 : 0;

          if (Math.abs(delta) <= EDGE){
            const g = 1 - (Math.abs(delta) / EDGE);
            rData[i4]   = 255;
            rData[i4+1] = Math.round(214 + (120 - 214) * g);
            rData[i4+2] = Math.round(107 + (26  - 107) * g);
            rData[i4+3] = Math.round(220 * g * g);
          } else {
            rData[i4] = 0; rData[i4+1] = 0; rData[i4+2] = 0; rData[i4+3] = 0;
          }
        }

        maskX.putImageData(maskImg, 0, 0);
        ringX.putImageData(ringImg, 0, 0);

        ctx.save();
        ctx.clearRect(0,0,W,H);

        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = bg;
        ctx.fillRect(0,0,W,H);

        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(maskC, 0, 0, w, h, 0, 0, W, H);

        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(ringC, 0, 0, w, h, 0, 0, W, H);

        ctx.restore();

        if (t < 1) {
          requestAnimationFrame(frame);
        } else {
          onComplete && onComplete();
        }
      }
      requestAnimationFrame(frame);
    }

    return { play };
  })();

  // Ekspos opsional
  window.BurnTransition = BurnTransition;
  window.goto = navigate;
})();