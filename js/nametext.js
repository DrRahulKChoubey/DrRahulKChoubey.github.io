// Particle text in the hero: dots fall in and settle row by row, bottom row first,
// like a print building up, then the real text fades back in. Plays once per page load.
// It runs on the welcome line at the top. Change TARGET to move it to another line.
// To switch it off, delete the <script src="js/nametext.js"> line in index.html (and this file if you like).
(function(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var TARGET = '.hero .welcome';
  var h1 = document.querySelector(TARGET);
  if (!h1 || !window.requestAnimationFrame) return;
  var probe = document.createElement('canvas');
  if (!probe.getContext || !document.createRange) return;

  var cs = getComputedStyle(h1);
  var ink = cs.color;
  var root = getComputedStyle(document.documentElement);
  var hot = (root.getPropertyValue('--acc') || '').trim() || '#ff7a2f';   // particles in flight
  var cool = (root.getPropertyValue('--acc2') || '').trim() || '#3fe6ff'; // a few settled dots
  var restored = false, cv = null, raf = 0;

  function restore(){
    if (restored) return; restored = true;
    cancelAnimationFrame(raf);
    h1.style.transition = 'color .6s ease';
    h1.style.color = '';
    h1.style.textShadow = '';
    if (cv) { cv.style.transition = 'opacity .6s ease'; cv.style.opacity = '0'; var c = cv; setTimeout(function(){ if (c.parentNode) c.parentNode.removeChild(c); }, 650); }
    setTimeout(function(){ h1.style.transition = ''; }, 700);
  }

  // hide the text now so it does not flash before the particles arrive
  h1.style.color = 'transparent';
  h1.style.textShadow = 'none';
  // a CSS clip reveal on the element would clip the particles, so switch it off
  h1.style.animation = 'none'; h1.style.clipPath = 'none';
  setTimeout(restore, 9000); // safety net

  function whenReady(cb){
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(function(){
      var n = 0;
      (function wait(){ if (!document.getElementById('boot') || n++ > 50) cb(); else setTimeout(wait, 100); })();
    }, cb);
  }

  function start(){
    try {
      var hr = h1.getBoundingClientRect();
      var W = Math.round(h1.clientWidth), H0 = Math.round(h1.offsetHeight);
      if (!W || !H0) return restore();
      var fs = parseFloat(cs.fontSize) || 48, EXT = Math.round(Math.max(44, fs * 2.2)), H = H0 + EXT;
      var font = cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;

      // draw each word where the browser placed it, then sample the pixels
      var off = document.createElement('canvas'); off.width = W; off.height = H;
      var g = off.getContext('2d'); g.fillStyle = '#fff'; g.font = font; g.textBaseline = 'alphabetic';
      var node = h1.firstChild; if (!node || node.nodeType !== 3) return restore();
      var text = node.textContent, r = document.createRange();
      var tt = cs.textTransform, upper = tt === 'uppercase', lower = tt === 'lowercase';
      var met = g.measureText('Hg');
      var asc = met.fontBoundingBoxAscent || fs * 0.92, desc = met.fontBoundingBoxDescent || fs * 0.25;
      for (var ci = 0; ci < text.length; ci++) {
        var ch = text[ci]; if (/\s/.test(ch)) continue;
        if (upper) ch = ch.toUpperCase(); else if (lower) ch = ch.toLowerCase();
        r.setStart(node, ci); r.setEnd(node, ci + 1);
        var rc = r.getBoundingClientRect(); if (!rc.width) continue;
        var base = rc.top - hr.top + (rc.height - (asc + desc)) / 2 + asc;
        g.fillText(ch, rc.left - hr.left, base + EXT);
      }
      var step = Math.max(1, Math.round(fs / 24)), d = g.getImageData(0, 0, W, H).data, T = [];
      for (var y = 0; y < H; y += step) for (var x = 0; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 128) T.push(x, y);
      if (!T.length) return restore();

      var ymin = Infinity, ymax = -Infinity, i;
      for (i = 1; i < T.length; i += 2) { if (T[i] < ymin) ymin = T[i]; if (T[i] > ymax) ymax = T[i]; }
      var P = [];
      for (i = 0; i < T.length; i += 2) {
        var layer = (ymax - T[i + 1]) / ((ymax - ymin) || 1);
        P.push({ tx: T[i], ty: T[i + 1], sx: Math.random() * W, sy: -10 - Math.random() * EXT * 0.5,
                 delay: layer * 1400 + Math.random() * 250, warm: Math.random() < 0.15 });
      }

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      if (getComputedStyle(h1).position === 'static') h1.style.position = 'relative';
      cv.style.cssText = 'position:absolute;left:0;top:' + (-EXT) + 'px;right:auto;bottom:auto;width:' + W + 'px;height:' + H + 'px;opacity:1;pointer-events:none;z-index:1';
      h1.appendChild(cv);
      var x2 = cv.getContext('2d'); x2.setTransform(dpr, 0, 0, dpr, 0, 0);

      var startW = innerWidth;
      addEventListener('resize', function(){ if (Math.abs(innerWidth - startW) > 40) restore(); });

      var t0 = 0, dot = Math.max(1.3, step * 0.9);
      var ease = function(k){ return 1 - Math.pow(1 - k, 3); };
      function frame(now){
        if (restored) return;
        if (!t0) t0 = now;
        var t = now - t0, done = true;
        x2.clearRect(0, 0, W, H);
        for (var j = 0; j < P.length; j++) {
          var p = P[j], k = (t - p.delay) / 700;
          if (k < 1) done = false;
          if (k <= 0) continue;
          if (k > 1) k = 1;
          var e = ease(k);
          x2.globalAlpha = k < 1 ? 0.85 : 1;
          x2.fillStyle = k < 1 ? hot : (p.warm ? cool : ink);
          x2.fillRect(p.sx + (p.tx - p.sx) * e, p.sy + (p.ty - p.sy) * e, k < 1 ? dot * 0.75 : dot, k < 1 ? dot * 0.75 : dot);
        }
        x2.globalAlpha = 1;
        if (done) setTimeout(restore, 250); else raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    } catch (err) { restore(); }
  }

  whenReady(start);
})();
