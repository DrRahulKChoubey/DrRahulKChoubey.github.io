(function(){
  var v=document.getElementById('pv'); if(!v) return;
  var play=document.getElementById('pvPlay'), seek=document.getElementById('pvSeek'), lab=document.getElementById('pvLayer');
  var still=window.matchMedia('(prefers-reduced-motion: reduce)').matches, userPaused=false, dragging=false;
  function icon(){ play.innerHTML=v.paused?'&#9654;':'&#10074;&#10074;'; }
  function show(){
    if(!v.duration) return;
    var f=v.currentTime/v.duration;
    if(!dragging) seek.value=Math.round(f*1000);
    var L=Math.min(200,Math.round(Math.min(1,f/0.85)*200));
    lab.textContent=L>=200?'PRINT COMPLETE':'LAYER '+String(L).padStart(3,'0')+'/200';
  }
  v.addEventListener('timeupdate',show); v.addEventListener('loadedmetadata',show);
  v.addEventListener('play',icon); v.addEventListener('pause',icon);
  play.addEventListener('click',function(){ if(v.paused){userPaused=false;v.play();} else {userPaused=true;v.pause();} });
  v.addEventListener('click',function(){ play.click(); });
  seek.addEventListener('input',function(){ dragging=true; if(v.duration){ v.currentTime=seek.value/1000*v.duration; } show(); });
  seek.addEventListener('change',function(){ dragging=false; });
  document.querySelectorAll('.vctl .spd button').forEach(function(b){
    b.addEventListener('click',function(){
      v.playbackRate=parseFloat(b.dataset.s);
      document.querySelectorAll('.vctl .spd button').forEach(function(x){x.classList.toggle('on',x===b);});
    });
  });
  if(!still && 'IntersectionObserver' in window){
    new IntersectionObserver(function(es){ es.forEach(function(e){
      if(e.isIntersecting){ if(!userPaused){ var p=v.play(); if(p&&p.catch) p.catch(function(){}); } } else v.pause();
    }); },{threshold:0.35}).observe(v);
  }
  icon();
})();
