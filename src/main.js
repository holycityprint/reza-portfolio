(() => {
  'use strict';

  /* ===== Grain global (background) ===== */
  const c=document.getElementById('grain'); let raf=0,running=false,dpr=1,w=0,h=0;
  function resizeGrain(){ if(!c) return; dpr=Math.min(2,devicePixelRatio||1); w=c.width=Math.floor(innerWidth*dpr); h=c.height=Math.floor(innerHeight*dpr); c.style.width=innerWidth+'px'; c.style.height=innerHeight+'px'; }
  function frame(){ if(!running||!c) return; const ctx=c.getContext('2d',{alpha:true}); const noiseW=140,noiseH=100,img=ctx.createImageData(noiseW,noiseH),data=img.data; for(let i=0;i<data.length;i+=4){ const v=230+(Math.random()*25)|0; data[i]=data[i+1]=data[i+2]=v; data[i+3]=26; } const sx=w/noiseW, sy=h/noiseH; ctx.clearRect(0,0,w,h); ctx.imageSmoothingEnabled=false; ctx.save(); ctx.scale(sx,sy); ctx.putImageData(img,0,0); ctx.restore(); raf=requestAnimationFrame(frame); }
  function startGrain(){ if(!running){ running=true; frame(); } } function stopGrain(){ running=false; if(raf) cancelAnimationFrame(raf); }
  function setGrainVisible(v){ if(c) c.style.opacity=v?'.12':'0'; }
  if(c){ resizeGrain(); addEventListener('resize', resizeGrain); }

  /* ===== Prefs ===== */
  const prefersLight=matchMedia('(prefers-color-scheme: light)').matches;
  const state={ theme:localStorage.getItem('pref-theme')||(prefersLight?'light':'dark'), density:localStorage.getItem('pref-density')||'cozy', grain:localStorage.getItem('pref-grain')||'on' };
  function applyPrefs(){ document.body.dataset.theme=state.theme; document.body.dataset.density=state.density==='compact'?'compact':'cozy'; if(state.grain==='off'){ stopGrain(); setGrainVisible(false);} else { setGrainVisible(true); startGrain(); }
    const $=id=>document.getElementById(id); $('btnTheme')&&($('btnTheme').textContent=(state.theme==='dark'?'Dark':'Light')); $('btnDensity')&&($('btnDensity').textContent=(state.density==='compact'?'Compact':'Cozy')); $('btnGrain')&&($('btnGrain').textContent=(state.grain==='off'?'Grain Off':'Grain On')); }
  applyPrefs();
  document.getElementById('btnTheme')?.addEventListener('click',()=>{ state.theme=(state.theme==='dark')?'light':'dark'; localStorage.setItem('pref-theme',state.theme); applyPrefs(); });
  document.getElementById('btnDensity')?.addEventListener('click',()=>{ state.density=(state.density==='compact')?'cozy':'compact'; localStorage.setItem('pref-density',state.density); applyPrefs(); });
  document.getElementById('btnGrain')?.addEventListener('click',()=>{ state.grain=(state.grain==='off')?'on':'off'; localStorage.setItem('pref-grain',state.grain); applyPrefs(); });

  /* ===== Blur-up ===== */
  function initBlurUp(scope=document){ scope.querySelectorAll('img[data-blur]').forEach(img=>{ const done=()=>img.removeAttribute('data-blur'); if(img.complete) done(); else img.addEventListener('load',done,{once:true}); }); }

  /* ===== Reveal ===== */
  let io=null; const mqlReduced=matchMedia('(prefers-reduced-motion: reduce)');
  function initReveal(scope=document){
    const items=[...scope.querySelectorAll('[data-reveal]')]; if(!items.length) return;
    scope.querySelectorAll('[data-reveal-group]').forEach(group=>{ const step=parseInt(group.getAttribute('data-reveal-stagger')||'80',10); let i=0; group.querySelectorAll(':scope [data-reveal]').forEach(el=>{ if(!el.style.getPropertyValue('--reveal-delay')) el.style.setProperty('--reveal-delay',`${i*step}ms`); i++; }); });
    if(mqlReduced.matches){ items.forEach(el=>el.classList.add('is-inview')); return; }
    if(!io){ io=new IntersectionObserver((entries)=>{ for(const e of entries){ if(e.isIntersecting) e.target.classList.add('is-inview'); else e.target.classList.remove('is-inview'); }},{threshold:.28, rootMargin:'0px 0px -8% 0px'}); }
    items.forEach(el=>io.observe(el));
  }

  /* ===== Spotlight ===== */
  const pointerCoarse=matchMedia('(pointer: coarse)').matches;
  function initSpotlight(scope=document){ if(pointerCoarse) return; scope.querySelectorAll('[data-spotlight]').forEach(el=>{ el.addEventListener('pointermove',(e)=>{ const r=el.getBoundingClientRect(); el.style.setProperty('--mx',`${e.clientX-r.left}px`); el.style.setProperty('--my',`${e.clientY-r.top}px`); }); }); }

  /* ===== Typewriter util (pelan) ===== */
  async function typeText(el,text,{speed=68,jitter=8,startDelay=260,caret=true}={}){ 
    if(mqlReduced.matches){ el.textContent=text; return; }
    el.innerHTML='';
    const span=document.createElement('span'); span.className='tw-text'; el.appendChild(span);
    let caretEl=null; if(caret){ caretEl=document.createElement('span'); caretEl.className='tw-caret'; caretEl.setAttribute('aria-hidden','true'); el.appendChild(caretEl); }
    await new Promise(res=>{ let i=0; const tick=()=>{ if(i<text.length){ span.textContent+=text.charAt(i++); const t=speed+Math.floor((Math.random()*jitter)-(jitter/2)); setTimeout(tick,Math.max(18,t)); } else { caretEl&&caretEl.remove(); res(); } }; setTimeout(tick,startDelay); });
  }

  /* ===== Snap + Float (hero) ===== */
  function snapAndFloat(lineEl){
    const offX=(Math.random()<.5?-1:1)*(10+Math.random()*14);
    const offY=(Math.random()<.5?-1:1)*( 8+Math.random()*12);
    lineEl.style.transform=`translate(${offX}px, ${offY}px)`; lineEl.style.transition='transform 720ms cubic-bezier(.2,.8,.2,1)';
    requestAnimationFrame(()=>{ requestAnimationFrame(()=>{ lineEl.style.transform='translate(0,0)'; })});
    lineEl.addEventListener('transitionend',(ev)=>{
      if(ev.propertyName!=='transform') return; lineEl.style.transition='';
      const txt=lineEl.querySelector('.tw-text');
      if(txt && !txt.parentElement.classList.contains('line-wrap')){
        const wrap=document.createElement('span'); wrap.className='line-wrap';
        txt.replaceWith(wrap); wrap.appendChild(txt);
        wrap.style.setProperty('--floatDur',`${8+Math.random()*4}s`);
        wrap.style.setProperty('--floatDelay',`${Math.random()*1.2}s`);
      }
    },{once:true});
  }

  /* ===== Ketik hero berurutan ===== */
  async function runHeroTypingOnce(){
    const order=['#home .hero-col.left  .hero-line.big','#home .hero-col.right .hero-line.big','#home .hero-col.left  .hero-line.mid','#home .hero-col.left  .hero-line.name'];
    for(const sel of order){
      const el=document.querySelector(sel); if(!el) continue;
      const txt=(el.getAttribute('data-type')||'').trim();
      await typeText(el, txt, { speed:68, jitter:8, startDelay:260, caret:true });
      snapAndFloat(el);
    }
    heroTwinkle.resize && setTimeout(heroTwinkle.resize, 50);
  }

  /* ===== ABOUT: ketik seluruh isi dari kosong ===== */

  // simpan teks asli -> data-type dan kosongkan (agar mulai benar2 kosong)
  let aboutPrepared=false, aboutTypedAll=false;
  function prepareAboutTyping(card){
    if(aboutPrepared || !card) return;
    const selector='h1,h2,h3,h4,p,li';
    const nodes=[...card.querySelectorAll(selector)];
    for(const el of nodes){
      const original=(el.textContent||'').trim();
      if(!original) continue;
      if(!el.getAttribute('data-type')) el.setAttribute('data-type', original);
      el.textContent=''; // kosongkan supaya from-empty-to-filled
    }
    aboutPrepared=true;
  }

  async function runAboutTypingAll(){
    const card=document.querySelector('#about .profile-card'); if(!card||aboutTypedAll) return;
    prepareAboutTyping(card);

    // urutkan sesuai baca: h2, p pertama, p deskripsi, h4 kiri, li kiri, h4 kanan, li kanan, p closing
    const order = [
      ...card.querySelectorAll('h2'),
      ...card.querySelectorAll('.profile-typer'),
      ...card.querySelectorAll('.profile-copy > p:not(.profile-closing)'),
      ...card.querySelectorAll('.profile-grid > div:nth-child(1) > h4'),
      ...card.querySelectorAll('.profile-grid > div:nth-child(1) li'),
      ...card.querySelectorAll('.profile-grid > div:nth-child(2) > h4'),
      ...card.querySelectorAll('.profile-grid > div:nth-child(2) li'),
      ...card.querySelectorAll('.profile-closing')
    ];

    for(const el of order){
      const tag=el.tagName;
      const txt=(el.getAttribute('data-type')||el.textContent||'').trim();
      if(!txt) continue;

      // speed per tipe
      let cfg={speed:64,jitter:8,startDelay:140,caret:true};
      if(tag==='H2'||tag==='H3'||tag==='H4') cfg={speed:70,jitter:8,startDelay:160,caret:true};
      if(tag==='LI') cfg={speed:46,jitter:6,startDelay:100,caret:true};
      if(tag==='P')  cfg={speed:60,jitter:8,startDelay:120,caret:true};

      await typeText(el, txt, cfg);
    }
    aboutTypedAll=true;
  }

  /* ===== Hero twinkle grain (mengitari teks) ===== */
  const heroTwinkle={ canvas:null, ctx:null, parts:[], clusters:[], raf:0, reduce:false, mounted:false, start:()=>{}, stop:()=>{}, resize:()=>{} };
  function initHeroTwinkle(){
    const canvas=document.getElementById('hero-grain');
    const banner=document.querySelector('#home .hero-banner.hero-dark');
    if(!canvas||!banner) return;
    const ctx=canvas.getContext('2d',{alpha:true});
    heroTwinkle.canvas=canvas; heroTwinkle.ctx=ctx; heroTwinkle.reduce=mqlReduced.matches;
    function computeClusters(dpr){
      const rect=banner.getBoundingClientRect();
      const sels=['#home .hero-col.left  .hero-line.big','#home .hero-col.right .hero-line.big','#home .hero-col.left  .hero-line.name'];
      const centers=[];
      for(const s of sels){
        const el=document.querySelector(s); if(!el) continue;
        const r=el.getBoundingClientRect();
        centers.push({ x:(r.left+r.width/2-rect.left)*dpr, y:(r.top+r.height/2-rect.top)*dpr });
      }
      heroTwinkle.clusters=centers;
    }
    function resize(){
      const rect=banner.getBoundingClientRect();
      const dpr=Math.min(2, devicePixelRatio||1);
      canvas.width=Math.floor(rect.width*dpr); canvas.height=Math.floor(rect.height*dpr);
      canvas.style.width=rect.width+'px'; canvas.style.height=rect.height+'px';
      computeClusters(dpr); makeParticles(canvas.width,canvas.height,dpr);
    }
    function makeParticles(W,H,dpr){
      const count=120; heroTwinkle.parts=[];
      const clusters=heroTwinkle.clusters.length?heroTwinkle.clusters:[{x:W*0.4,y:H*0.6}];
      for(let i=0;i<count;i++){
        const c=clusters[i%clusters.length];
        const rSpawn=(Math.random()*70+28)*dpr; const ang=Math.random()*Math.PI*2;
        const px=c.x+Math.cos(ang)*rSpawn*0.35, py=c.y+Math.sin(ang)*rSpawn*0.55;
        heroTwinkle.parts.push({ x:px,y:py, r:(Math.random()*1.0+0.5)*dpr, a:Math.random()*0.35+0.15,
          spx:(Math.random()-0.5)*0.02*dpr, spy:(Math.random()-0.5)*0.015*dpr, ph:Math.random()*Math.PI*2, sp:0.8+Math.random()*1.2 });
      }
    }
    function loop(t){
      const {ctx,canvas,parts,clusters}=heroTwinkle; if(!ctx) return;
      ctx.clearRect(0,0,canvas.width,canvas.height); ctx.globalCompositeOperation='screen';
      for(const c of clusters){ const g=ctx.createRadialGradient(c.x,c.y,0,c.x,c.y,88); g.addColorStop(0,'rgba(255,255,255,.10)'); g.addColorStop(1,'rgba(255,255,255,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(c.x,c.y,90,0,Math.PI*2); ctx.fill(); }
      for(const p of parts){ const a=p.a*(0.55+0.45*(0.5+0.5*Math.sin(p.ph+t*0.0016*p.sp))); ctx.fillStyle=`rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); p.x+=p.spx; p.y+=p.spy; }
      heroTwinkle.raf=requestAnimationFrame(loop);
    }
    function start(){ if(heroTwinkle.reduce) return; if(heroTwinkle.raf) cancelAnimationFrame(heroTwinkle.raf); heroTwinkle.raf=requestAnimationFrame(loop); }
    function stop(){ if(heroTwinkle.raf) cancelAnimationFrame(heroTwinkle.raf); heroTwinkle.raf=0; }
    heroTwinkle.resize=resize; heroTwinkle.start=start; heroTwinkle.stop=stop;
    if(!heroTwinkle.mounted){ addEventListener('resize', resize); heroTwinkle.mounted=true; }
    resize(); start();
  }

  /* ===== Router ===== */
  const sections=[...document.querySelectorAll('section.route')];
  const links=[...document.querySelectorAll('[data-route]')];
  if(!sections.length) return; let currentId=document.querySelector('section.route.active')?.id||'home';
  const normalize=h=>!h?'#home':(h[0]==='#'?h:'#'+h);
  const setNav=hash=>links.forEach(a=>a.setAttribute('aria-current', a.getAttribute('data-route')===hash?'page':'false'));
  const setTitle=id=>{ const t=document.getElementById(id)?.dataset?.title||'Page'; document.title=`${t} — Reza Respati Pramaditha`; };

  function navigate(hash){
    hash=normalize(hash); const nextId=hash.slice(1); if(nextId===currentId) return;
    const cur=document.getElementById(currentId), nxt=document.getElementById(nextId); if(!nxt) return;
    cur.classList.remove('active'); nxt.classList.add('active'); currentId=nextId; setNav(hash); setTitle(nextId);
    if(location.hash!==hash) location.hash=hash;

    const f=nxt.querySelector('.hero-line, h1, h2, h3, .profile-typer')||nxt;
    if(f){ f.setAttribute('tabindex','-1'); f.focus({preventScroll:true}); setTimeout(()=>f.removeAttribute('tabindex'),300); }

    initReveal(nxt); initBlurUp(nxt); initSpotlight(nxt);

    if(nextId==='home'){ runHeroTypingOnce(); initHeroTwinkle(); } else { heroTwinkle.stop && heroTwinkle.stop(); }
    if(nextId==='about'){ runAboutTypingAll(); }
  }

  links.forEach(a=>a.addEventListener('click',(e)=>{ const hash=a.getAttribute('data-route'); if(!hash) return; e.preventDefault(); navigate(hash); }));

  const initial=normalize(location.hash||'#home'); const start=document.getElementById(initial.slice(1));
  if(start){ sections.forEach(s=>s.classList.remove('active')); start.classList.add('active'); currentId=start.id; setNav(`#${currentId}`); setTitle(currentId); }
  else { setNav('#home'); setTitle('home'); }

  addEventListener('hashchange',()=>{ const h=normalize(location.hash||'#home'); if(h!==`#${currentId}`) navigate(h); });

  // Init awal
  initReveal(document); initBlurUp(document); initSpotlight(document);
  if(currentId==='home'){ runHeroTypingOnce(); initHeroTwinkle(); }
  if(currentId==='about'){ runAboutTypingAll(); }
})();