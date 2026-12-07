/* KanaDojo app — drill engine UI, dashboard, sprint. Progress in localStorage only. */
(function(){
"use strict";
var KEY="kanadojo-v1", SRS=window.KanaSRS, DATA=window.KANA_DATA;
if(!SRS||!DATA) return;
function load(){ try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return{};} }
function save(s){ try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){} }
function state(){ var s=load(); s.cards=s.cards||{}; s.streak=s.streak||{lastDay:null,streak:0,best:0,totalDays:0}; s.sessions=s.sessions||0; return s; }
function cardFor(s,id){ if(!s.cards[id]) s.cards[id]=SRS.createCard(id); return s.cards[id]; }
function allEntries(track){ return DATA.filter(function(e){ return track==="both"||e.script===track; }); }
function allCards(s,track){ return allEntries(track).map(function(e){ return cardFor(s,e.id); }); }
function touchStreak(s){ s.streak=SRS.updateStreak(s.streak, SRS.dayStr(Date.now())); }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
function shuffle(a,rng){ rng=rng||Math.random; a=a.slice(); for(var i=a.length-1;i>0;i--){var j=Math.floor(rng()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t;} return a; }

/* ---------- summary widgets (any page) ---------- */
function renderSummary(){
  document.querySelectorAll("[data-kd-summary]").forEach(function(el){
    var s=state(); var cards=allCards(s,"both");
    var mastered=cards.filter(function(c){return c.mastered;}).length;
    el.innerHTML="<strong>"+mastered+" / "+cards.length+"</strong> mastered ("+SRS.mastery(cards)+"%) · "+
      "<strong>"+SRS.dueCount(cards,Date.now())+"</strong> reviews due now · "+
      "Streak: <strong>"+SRS.currentStreak(s.streak,SRS.dayStr(Date.now()))+" day(s)</strong> · Sessions: "+s.sessions;
  });
}

/* ---------- drill ---------- */
var drillEl=document.querySelector("[data-drill]");
if(drillEl){
  var cur=null, curMode="mc", answered=false;
  var promptEl=drillEl.querySelector("[data-prompt]"), choicesEl=drillEl.querySelector("[data-choices]"),
      typedEl=drillEl.querySelector("[data-typed]"), typedInput=drillEl.querySelector("[data-typed-input]"),
      msgEl=drillEl.querySelector("[data-msg]"), statEl=drillEl.querySelector("[data-drill-stats]");
  function settings(){ return { track: drillEl.querySelector("[data-track]").value, mode: drillEl.querySelector("[data-mode]").value }; }
  function stats(s,track){
    var cards=allCards(s,track); var mastered=cards.filter(function(c){return c.mastered;}).length;
    var seen=cards.filter(function(c){return c.introduced;}).length;
    statEl.textContent="Track: "+track+" · Learned: "+seen+"/"+cards.length+" · Mastered (out of rotation): "+mastered+" · Due now: "+SRS.dueCount(cards,Date.now());
  }
  function next(){
    answered=false; msgEl.textContent=""; if(typedInput) typedInput.value="";
    var s=state(); var st=settings(); curMode=st.mode;
    var entries=allEntries(st.track); var cards=entries.map(function(e){return cardFor(s,e.id);});
    var picked=SRS.pickNext(cards,Date.now());
    if(!picked){ promptEl.textContent="🎉"; msgEl.textContent="Everything in this track is mastered. Switch tracks or reset progress on the dashboard."; choicesEl.innerHTML=""; stats(s,st.track); return; }
    cur=entries.filter(function(e){return e.id===picked.id;})[0];
    var reverse = st.mode==="romaji-kana";
    promptEl.textContent = reverse ? cur.romaji : cur.kana;
    promptEl.setAttribute("aria-label", reverse ? ("romaji "+cur.romaji) : ("kana "+cur.kana));
    var showChoices = st.mode!=="typed";
    choicesEl.innerHTML=""; typedEl.hidden = showChoices;
    if(showChoices){
      var pool=entries.filter(function(e){return e.id!==cur.id;});
      var opts=shuffle(pool).slice(0,3).concat([cur]); opts=shuffle(opts);
      opts.forEach(function(o){
        var b=document.createElement("button"); b.type="button"; b.className="choice"; b.textContent= reverse? o.kana : o.romaji;
        b.addEventListener("click",function(){ answer(o.id===cur.id, b); }); choicesEl.appendChild(b);
      });
    } else if(typedInput){ typedInput.focus(); }
    stats(s,st.track);
  }
  function answer(ok, btn){
    if(answered||!cur) return; answered=true;
    var s=state(); var c=cardFor(s,cur.id); var updated=SRS.review(c, ok, Date.now()); s.cards[cur.id]=updated; touchStreak(s); save(s);
    msgEl.textContent = ok ? ("✓ Correct — "+cur.kana+" = "+cur.romaji+(updated.mastered?" · MASTERED! It leaves your rotation.":" · Box "+updated.box+" of 5"))
                           : ("✗ "+cur.kana+" = "+cur.romaji+". It drops to box 0 and will resurface in about 10 minutes.");
    msgEl.className = ok?"msg good":"msg bad";
    if(btn) btn.classList.add(ok?"right":"wrong");
    setTimeout(next, ok?900:2200);
    renderSummary();
  }
  drillEl.querySelector("[data-next]").addEventListener("click",next);
  drillEl.querySelectorAll("[data-track],[data-mode]").forEach(function(el){ el.addEventListener("change",next); });
  if(typedEl) typedEl.addEventListener("submit",function(ev){ ev.preventDefault(); if(!cur) return; answer(typedInput.value.trim().toLowerCase()===cur.romaji, null); });
  /* mixed review button: jumps track to both and mode to mc */
  var mix=drillEl.querySelector("[data-mixed]"); if(mix) mix.addEventListener("click",function(){ drillEl.querySelector("[data-track]").value="both"; drillEl.querySelector("[data-mode]").value="mc"; next(); });
  var s0=state(); s0.sessions+=1; save(s0);
  next();
}

/* ---------- dashboard grids ---------- */
document.querySelectorAll("[data-mastery-grid]").forEach(function(grid){
  var script=grid.getAttribute("data-mastery-grid"); var s=state();
  var entries=DATA.filter(function(e){return e.script===script;});
  var html="";
  entries.forEach(function(e){ var c=cardFor(s,e.id); var cls=c.mastered?"mastered":(c.introduced?("box"+c.box):"new");
    html+='<div class="cell '+cls+'" title="'+esc(e.kana+" "+e.romaji+" — box "+c.box+(c.mastered?", mastered":""))+'"><span class="cell-k">'+esc(e.kana)+'</span><span class="cell-r">'+esc(e.romaji)+'</span></div>'; });
  grid.innerHTML=html;
});
var resetBtn=document.querySelector("[data-reset-progress]");
if(resetBtn) resetBtn.addEventListener("click",function(){ if(confirm("Reset all KanaDojo progress in this browser?")){ localStorage.removeItem(KEY); location.reload(); } });

/* ---------- sprint (60 seconds) ---------- */
var sprintEl=document.querySelector("[data-sprint]");
if(sprintEl){
  var sPrompt=sprintEl.querySelector("[data-sprint-prompt]"), sInput=sprintEl.querySelector("[data-sprint-input]"),
      sScore=sprintEl.querySelector("[data-sprint-score]"), sTime=sprintEl.querySelector("[data-sprint-time]"),
      sStart=sprintEl.querySelector("[data-sprint-start]"), sMsg=sprintEl.querySelector("[data-sprint-msg]"),
      sForm=sprintEl.querySelector("[data-sprint-form]");
  var score=0, tried=0, curS=null, timer=null, endsAt=0, running=false;
  function newQ(){ var pool=DATA.filter(function(e){return e.kind==="basic";}); curS=pool[Math.floor(Math.random()*pool.length)]; sPrompt.textContent=curS.kana; sInput.value=""; sInput.focus(); }
  function finish(){ running=false; clearInterval(timer); sTime.textContent="0"; sMsg.textContent="Time! Score: "+score+" correct of "+tried+" tried. Best sprint is saved on this device."; 
    try{ var best=+localStorage.getItem("kanadojo-sprint-best")||0; if(score>best) localStorage.setItem("kanadojo-sprint-best",String(score)); }catch(e){}
    var s=state(); touchStreak(s); save(s); sStart.disabled=false; sInput.disabled=true; renderSummary(); }
  sStart.addEventListener("click",function(){ score=0; tried=0; running=true; sScore.textContent="0 / 0"; sMsg.textContent="Type the romaji for each kana. Go!"; sStart.disabled=true; sInput.disabled=false; endsAt=Date.now()+60000; newQ();
    timer=setInterval(function(){ var left=Math.max(0,Math.ceil((endsAt-Date.now())/1000)); sTime.textContent=String(left); if(left<=0) finish(); },200); });
  sForm.addEventListener("submit",function(ev){ ev.preventDefault(); if(!running||!curS) return; tried++; if(sInput.value.trim().toLowerCase()===curS.romaji) score++; sScore.textContent=score+" / "+tried; newQ(); });
}
renderSummary();
})();
