// Boot log, nozzle cursor trail and the console readout in the menu bar.
(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // boot log, once per visit
  var seen = false; try { seen = sessionStorage.getItem('booted') === '1'; } catch(e){}
  if (!reduce && !seen && document.body) {
    var boot = document.createElement('div'); boot.id = 'boot'; boot.setAttribute('aria-hidden', 'true');
    boot.innerHTML = '<div><pre></pre><div class="bar"></div></div><div class="skip">tap or press any key to skip</div>';
    document.body.appendChild(boot);
    var pre = boot.querySelector('pre'), bar = boot.querySelector('.bar');
    var lines = [
      '; RKC print bay v2.6',
      'M140 S60      ; bed to 60 C',
      'M104 S218     ; nozzle to 218 C',
      'G28           ; home all axes',
      'G29           ; probe the bed',
      'G1 Z0.2 F600  ; first layer',
      'M117 Printing: Dr. Rahul Kumar Choubey'
    ];
    var i = 0, finished = false;
    function end(){ if (finished) return; finished = true; boot.classList.add('done'); try{ sessionStorage.setItem('booted','1'); }catch(e){} setTimeout(function(){ boot.remove(); }, 500); }
    (function step(){
      if (finished) return;
      if (i < lines.length) { pre.textContent += lines[i++] + '\n'; bar.style.width = (i / lines.length * 100) + '%'; setTimeout(step, 150); }
      else setTimeout(end, 350);
    })();
    boot.addEventListener('click', end); addEventListener('keydown', end, { once: true });
    setTimeout(end, 3500);
  }

  document.addEventListener('DOMContentLoaded', function(){
    document.addEventListener('transitionend', function(e){ var t = e.target; if (t.classList && t.classList.contains('reveal') && t.classList.contains('in')) t.classList.add('printed'); });
    // console readout tied to scroll
    var z = document.getElementById('hz'), ly = document.getElementById('hl'), tot = 640;
    function hud(){
      if (!z) return;
      var h = document.documentElement, k = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      var layer = Math.round(k * tot);
      z.textContent = (layer * 0.2).toFixed(1).padStart(5, '0');
      ly.textContent = String(layer).padStart(3, '0');
    }
    addEventListener('scroll', hud, { passive: true }); hud();

    // nozzle trail for mouse users
    if (reduce || !matchMedia('(pointer: fine)').matches) return;
    var c = document.createElement('canvas'); c.id = 'trail'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
    var ctx = c.getContext('2d'), pts = [], dpr = Math.min(devicePixelRatio || 1, 2), running = false;
    function size(){ c.width = innerWidth * dpr; c.height = innerHeight * dpr; ctx.setTransform(dpr,0,0,dpr,0,0); }
    size(); addEventListener('resize', size);
    addEventListener('pointermove', function(e){ pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (!running) { running = true; requestAnimationFrame(draw); } }, { passive: true });
    function draw(now){
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      while (pts.length && now - pts[0].t > 420) pts.shift();
      if (pts.length > 1) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (var i = 1; i < pts.length; i++) {
          var a = 1 - (now - pts[i].t) / 420;
          ctx.strokeStyle = 'rgba(255,122,47,' + (a * 0.85) + ')'; ctx.lineWidth = 1 + a * 3;
          ctx.shadowColor = 'rgba(255,122,47,.9)'; ctx.shadowBlur = 10 * a;
          ctx.beginPath(); ctx.moveTo(pts[i-1].x, pts[i-1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
        }
        var p = pts[pts.length - 1];
        ctx.shadowBlur = 14; ctx.fillStyle = '#ffd08a'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 7); ctx.fill();
      }
      if (pts.length) requestAnimationFrame(draw); else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
  });
})();
