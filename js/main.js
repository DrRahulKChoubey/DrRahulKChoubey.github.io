(function(){
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const cfg = window.SITE_CONFIG || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // toast
  const toast = $('#toast');
  function say(msg){ toast.textContent = msg; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(()=>toast.classList.remove('show'), 1800); }
  async function copy(text){
    try { await navigator.clipboard.writeText(text); say('Copied'); }
    catch(e){ const t=document.createElement('textarea'); t.value=text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); say('Copied'); }
  }

  // theme
  const themeBtn = $('#themeBtn');
  function setIcon(){ themeBtn.innerHTML = document.documentElement.dataset.theme === 'dark' ? '&#9790;' : '&#9788;'; }
  setIcon();
  themeBtn.addEventListener('click', ()=>{
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try{ localStorage.setItem('theme', t); }catch(e){}
    setIcon();
  });

  // mobile menu
  const links = $('#links');
  $('#menuBtn').addEventListener('click', ()=> links.classList.toggle('open'));
  $$('#links a').forEach(a => a.addEventListener('click', ()=> links.classList.remove('open')));

  // scroll progress, back to top, active link
  const bar = $('#progress'), toTop = $('#toTop');
  const sections = $$('#links a').map(a => $(a.getAttribute('href'))).filter(Boolean);
  function onScroll(){
    const h = document.documentElement;
    bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
    toTop.classList.toggle('show', h.scrollTop > 700);
    let cur = sections[0];
    for (const s of sections){ if (s.getBoundingClientRect().top < 120) cur = s; }
    $$('#links a').forEach(a => a.classList.toggle('active', cur && a.getAttribute('href') === '#' + cur.id));
  }
  addEventListener('scroll', onScroll, {passive:true}); onScroll();
  toTop.addEventListener('click', ()=> scrollTo({top:0, behavior: reduce ? 'auto' : 'smooth'}));

  // reveal and counters
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('[data-count]', e.target).forEach(el => {
      const end = +el.dataset.count, t0 = performance.now(), dur = reduce ? 0 : 1100;
      (function tick(t){ const k = dur ? Math.min(1,(t-t0)/dur) : 1; el.textContent = Math.round(end * (1 - Math.pow(1-k,3))); if (k < 1) requestAnimationFrame(tick); })(t0);
    });
    io.unobserve(e.target);
  }), {threshold:.12});
  $$('.reveal').forEach(el => io.observe(el));

  // typed words
  const words = cfg.typed || [];
  const typed = $('#typed');
  if (words.length && typed){
    let w = 0, i = 0, del = false;
    if (reduce){ typed.textContent = words.join(' . '); }
    else (function loop(){
      const word = words[w];
      typed.textContent = word.slice(0, i);
      if (!del && i < word.length){ i++; setTimeout(loop, 70); }
      else if (!del){ del = true; setTimeout(loop, 1600); }
      else if (i > 0){ i--; setTimeout(loop, 35); }
      else { del = false; w = (w+1) % words.length; setTimeout(loop, 300); }
    })();
  }

  // sparks in the hero, like molten metal
  const cv = $('#sparks');
  if (cv && !reduce){
    const ctx = cv.getContext('2d'); let W, H, P = [];
    function size(){ W = cv.width = cv.offsetWidth * devicePixelRatio; H = cv.height = cv.offsetHeight * devicePixelRatio; }
    size(); addEventListener('resize', size);
    for (let i=0;i<70;i++) P.push({x:Math.random(), y:Math.random(), v:.0006+Math.random()*.0018, r:Math.random()*2+0.6, a:Math.random()});
    let mx = .8, my = .5;
    cv.parentElement.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); mx = (e.clientX-b.left)/b.width; my = (e.clientY-b.top)/b.height; });
    (function draw(){
      ctx.clearRect(0,0,W,H);
      for (const p of P){
        p.y -= p.v; p.x += (mx - p.x) * .0008; if (p.y < -0.02){ p.y = 1.02; p.x = Math.random(); }
        const d = Math.hypot(p.x-mx, p.y-my), glow = Math.max(0, 1 - d*2.2);
        ctx.beginPath(); ctx.arc(p.x*W, p.y*H, (p.r + glow*2.5)*devicePixelRatio, 0, 7);
        ctx.fillStyle = `rgba(255,${140+Math.round(glow*80)},70,${.25 + .5*p.a + glow*.3})`; ctx.fill();
      }
      requestAnimationFrame(draw);
    })();
  }

  // timeline
  $$('.tl').forEach(el => el.addEventListener('click', ()=> el.classList.toggle('open')));
  const firstTl = $('.tl'); if (firstTl) firstTl.classList.add('open');

  // extruder diagram
  const info = {
    wire:{t:'Wire feed', p:'Al5356 or Al4043 wire is fed from the top at a set rate. The feed rate and the nozzle temperature together set how much metal is laid down.'},
    coil:{t:'Induction coil', p:'A water-cooled copper coil at about 55 kHz heats the nozzle without touching it. I used coil-shape topology optimisation to make the heating more uniform.'},
    nozzle:{t:'Extruder and nozzle', p:'The extruder material decides how well the field couples into the nozzle. I compared candidate materials with coupled electromagnetic-thermal models and IR thermography.'},
    bead:{t:'Semi-solid bead', p:'Held between solidus and liquidus, the alloy flows like a paste and keeps its shape. Standoff distance controls the bead width and how well layers bond.'},
    sub:{t:'Substrate', p:'The substrate medium changes heat loss from the first layers. My RAMMTE 2022 paper on choosing it received a Best Paper Award.'}
  };
  $$('.hot').forEach(h => h.addEventListener('click', ()=>{
    const d = info[h.dataset.k]; $('#exT').textContent = d.t; $('#exP').textContent = d.p;
  }));
  const amp = $('#amp'), glowE = $('#glowE'), bead = $('#beadR');
  function setAmp(){
    const v = +amp.value; $('#ampV').textContent = v + '%';
    glowE.setAttribute('rx', 60 + v*1.1); glowE.setAttribute('ry', 35 + v*0.6); glowE.style.opacity = .35 + v/160;
    bead.setAttribute('width', 40 + v*0.6);
    $('#ampN').textContent = v < 35 ? 'Too cold: the wire stays solid and the nozzle can jam.' : v > 85 ? 'Too hot: the alloy turns fully liquid and the bead spreads.' : 'In the semi-solid window: the bead keeps its shape.';
  }
  if (amp){ amp.addEventListener('input', setAmp); setAmp(); }

  // publications filter and search
  const pubs = $$('.pub'), q = $('#q'), count = $('#pcount'); let f = 'all';
  function filter(){
    const s = (q.value || '').toLowerCase(); let n = 0;
    pubs.forEach(p => {
      const okT = f==='all' || (f==='award' ? p.dataset.award==='1' : p.dataset.type===f);
      const ok = okT && p.textContent.toLowerCase().includes(s);
      p.style.display = ok ? '' : 'none'; if (ok){ n++; p.classList.add('in'); }
    });
    count.textContent = `Showing ${n} of ${pubs.length}`;
  }
  $$('.pubbar .chip').forEach(c => c.addEventListener('click', ()=>{ $$('.pubbar .chip').forEach(x=>x.classList.remove('on')); c.classList.add('on'); f = c.dataset.f; filter(); }));
  q.addEventListener('input', filter); filter();
  $$('[data-cite]').forEach(b => b.addEventListener('click', ()=> copy(b.dataset.cite)));
  $$('[data-copy]').forEach(b => b.addEventListener('click', ()=> copy(b.dataset.copy)));

  // gallery filter and lightbox
  const figs = $$('#gal figure'); let shown = figs, idx = 0;
  $$('#gfilters .chip').forEach(c => c.addEventListener('click', ()=>{
    $$('#gfilters .chip').forEach(x=>x.classList.remove('on')); c.classList.add('on');
    figs.forEach(fg => fg.classList.toggle('hide', c.dataset.g!=='all' && fg.dataset.g!==c.dataset.g));
    shown = figs.filter(fg => !fg.classList.contains('hide'));
  }));
  const lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  function open(i){ idx = (i + shown.length) % shown.length; const im = $('img', shown[idx]); lbImg.src = im.dataset.full; lbImg.alt = im.alt; lbCap.textContent = im.alt; lb.classList.add('open'); }
  function close(){ lb.classList.remove('open'); }
  figs.forEach(fg => fg.addEventListener('click', ()=> open(shown.indexOf(fg))));
  $('#lbClose').addEventListener('click', close);
  $('#lbPrev').addEventListener('click', e=>{ e.stopPropagation(); open(idx-1); });
  $('#lbNext').addEventListener('click', e=>{ e.stopPropagation(); open(idx+1); });
  lb.addEventListener('click', e=>{ if (e.target === lb) close(); });
  addEventListener('keydown', e=>{ if (!lb.classList.contains('open')) return; if (e.key==='Escape') close(); if (e.key==='ArrowLeft') open(idx-1); if (e.key==='ArrowRight') open(idx+1); });
  let sx = null;
  lb.addEventListener('touchstart', e=> sx = e.touches[0].clientX, {passive:true});
  lb.addEventListener('touchend', e=>{ if (sx===null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) open(idx + (dx<0?1:-1)); sx = null; });

  // AI tools filter
  const tools = $$('#tools .tool');
  $$('#tfilters .chip').forEach(c => c.addEventListener('click', ()=>{
    $$('#tfilters .chip').forEach(x=>x.classList.remove('on')); c.classList.add('on');
    tools.forEach(t => t.classList.toggle('hide', c.dataset.t!=='all' && t.dataset.t!==c.dataset.t));
  }));

  // visitor map
  if (cfg.flagCounterImg){
    const sec = $('#visitors'); sec.hidden = false;
    const a = document.createElement('a'); a.href = cfg.flagCounterLink || '#'; a.target = '_blank'; a.rel = 'noopener';
    const im = document.createElement('img'); im.src = cfg.flagCounterImg; im.alt = 'Visitor countries map'; im.loading = 'lazy';
    a.appendChild(im); $('#mapbox').appendChild(a);
  }

  $('#yr').textContent = new Date().getFullYear();
})();
