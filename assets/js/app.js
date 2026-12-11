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

/* ---------- pool filter (practice-set selection) ----------
   Persisted inside the kanadojo-v1 state as state.poolFilter.groups
   (array of SRS group ids — see SRS.GROUPS). Brand-new users start
   with the basic rows only (no dakuten, no yoon) until they opt in.
   Public API for other UI code (Worker E):
     window.KD.getPoolFilter()        -> array of group ids (a copy)
     window.KD.setPoolFilter(groups)  -> validates + persists, re-renders
                                         the drill setup panel and serves
                                         the next question from the new pool;
                                         an empty/invalid list is ignored.
     window.KD.GROUPS                 -> [{id,label}] in chart order. */
function validGroups(groups){
  if(!Array.isArray(groups)) return null;
  var out=groups.filter(function(g){ return SRS.GROUP_IDS.indexOf(g)>=0; });
  return out.length?out:null;
}
function getPoolFilter(){
  var s=state(); var g=validGroups(s.poolFilter&&s.poolFilter.groups);
  return g?g.slice():SRS.DEFAULT_GROUPS.slice();
}
function setPoolFilter(groups){
  var g=validGroups(groups); if(!g) return getPoolFilter();
  var s=state(); s.poolFilter={groups:g.slice()}; save(s);
  syncPoolFilterUI(g); if(drillRefresh) drillRefresh();
  return g.slice();
}
function poolEntries(track){ return SRS.filterByGroups(allEntries(track), getPoolFilter()); }
var drillRefresh=null; /* assigned by the drill block below */
var poolCheckboxes=[]; /* setup-panel checkboxes, for KD.setPoolFilter syncing */
function syncPoolFilterUI(groups){
  poolCheckboxes.forEach(function(cb){ cb.checked=groups.indexOf(cb.value)>=0; });
}
window.KD={ getPoolFilter:getPoolFilter, setPoolFilter:setPoolFilter, GROUPS:SRS.GROUPS,
            buildChoices:SRS.buildChoices, isTypedCorrect:SRS.isTypedCorrect, countStats:SRS.countStats };

/* ---------- summary widgets (any page) ---------- */
function renderSummary(){
  document.querySelectorAll("[data-kd-summary]").forEach(function(el){
    var s=state(); var cards=allCards(s,"both"); var st=SRS.countStats(cards);
    el.innerHTML="<strong>"+st.mastered+" / "+cards.length+"</strong> mastered ("+SRS.mastery(cards)+"%) · "+
      "Learning: <strong>"+st.learning+"</strong> · Learned: <strong>"+st.learned+"</strong> · "+
      "<strong>"+SRS.dueCount(cards,Date.now())+"</strong> reviews due now · "+
      "Accuracy: <strong>"+(st.accuracy===null?"—":st.accuracy+"%")+"</strong> · "+
      "Streak: <strong>"+SRS.currentStreak(s.streak,SRS.dayStr(Date.now()))+" day(s)</strong> · Sessions: "+s.sessions;
  });
}

/* ---------- drill ---------- */
var drillEl=document.querySelector("[data-drill]");
if(drillEl){
  var cur=null, curMode="mc", answered=false;
  var sessRight=0, sessTried=0, sessStreak=0;
  var sessionNewCount=0; /* new cards introduced this page session (maxNew cap) */
  var deferred={}; /* skip deferral: card id -> prompts it must sit behind */
  var promptEl=drillEl.querySelector("[data-prompt]"), choicesEl=drillEl.querySelector("[data-choices]"),
      typedEl=drillEl.querySelector("[data-typed]"), typedInput=drillEl.querySelector("[data-typed-input]"),
      msgEl=drillEl.querySelector("[data-msg]"), statEl=drillEl.querySelector("[data-drill-stats]");

  /* Speak affordance (audio hook): Worker E's tts.js provides
     window.KD_TTS.speak(kana) via speechSynthesis (ja-JP). The button
     is inert — and never throws — when KD_TTS is absent. In
     romaji->kana mode it still speaks the kana glyph, not the romaji. */
  var speakBtn=document.createElement("button");
  speakBtn.type="button"; speakBtn.className="btn ghost"; speakBtn.setAttribute("data-speak","");
  speakBtn.textContent="🔊 Hear it"; speakBtn.setAttribute("aria-label","Hear this kana spoken");
  if(promptEl&&promptEl.parentNode) promptEl.parentNode.insertBefore(speakBtn, promptEl.nextSibling);
  speakBtn.addEventListener("click",function(){
    if(!cur) return;
    try{ if(window.KD_TTS&&typeof window.KD_TTS.speak==="function") window.KD_TTS.speak(cur.kana); }catch(e){}
  });

  /* Setup panel: practice-set checkboxes (this panel is rendered
     here, in app.js, and inserted under the drill controls). */
  var panel=document.createElement("fieldset");
  panel.setAttribute("data-pool-filter","");
  var legend=document.createElement("legend"); legend.textContent="Kana to practise"; panel.appendChild(legend);
  var currentFilter=getPoolFilter();
  SRS.GROUPS.forEach(function(g){
    var lab=document.createElement("label");
    var cb=document.createElement("input"); cb.type="checkbox"; cb.value=g.id; cb.checked=currentFilter.indexOf(g.id)>=0;
    cb.setAttribute("data-pool-group",g.id);
    cb.addEventListener("change",function(){
      var checked=poolCheckboxes.filter(function(x){return x.checked;}).map(function(x){return x.value;});
      if(!checked.length){ cb.checked=true; return; } /* a pool of zero kana is not allowed */
      setPoolFilter(checked);
    });
    lab.appendChild(cb); lab.appendChild(document.createTextNode(" "+g.label));
    panel.appendChild(lab); poolCheckboxes.push(cb);
  });
  var note=document.createElement("p"); note.className="small";
  note.textContent="New learners start with the basic rows only — tick Dakuten or Yōon when you are ready to add them. The drill practises exactly the sets ticked here.";
  panel.appendChild(note);
  var controlsEl=drillEl.querySelector(".drill-controls");
  if(controlsEl&&controlsEl.parentNode) controlsEl.parentNode.insertBefore(panel, controlsEl.nextSibling);
  else drillEl.insertBefore(panel, drillEl.firstChild);

  function settings(){ return { track: drillEl.querySelector("[data-track]").value, mode: drillEl.querySelector("[data-mode]").value }; }
  function stats(s,track){
    var cards=poolEntries(track).map(function(e){ return cardFor(s,e.id); });
    var st=SRS.countStats(cards); var mastered=cards.filter(function(c){return c.mastered;}).length;
    statEl.textContent="This session: "+sessRight+"/"+sessTried+" correct · streak "+sessStreak+" · Track: "+track+" · Learning: "+st.learning+" · Learned: "+st.learned+"/"+cards.length+" · Mastered (out of rotation): "+mastered+" · Due now: "+SRS.dueCount(cards,Date.now())+" · Accuracy: "+(st.accuracy===null?"—":st.accuracy+"%");
  }
  function next(){
    answered=false; msgEl.textContent=""; if(typedInput) typedInput.value="";
    var s=state(); var st=settings(); curMode=st.mode;
    var entries=poolEntries(st.track); var cards=entries.map(function(e){return cardFor(s,e.id);});
    var picked=SRS.pickNext(cards,Date.now(),Math.random,{excludeIds:SRS.deferredIds(deferred),maxNew:SRS.MAX_NEW_PER_SESSION,sessionNewCount:sessionNewCount});
    SRS.tickDeferred(deferred); /* this served prompt counts one off every deferral */
    if(!picked){ promptEl.textContent="🎉"; msgEl.textContent="Everything in this selection is mastered. Tick more sets above, switch tracks or reset progress on the dashboard."; choicesEl.innerHTML=""; if(typedEl) typedEl.hidden=true; stats(s,st.track); return; }
    cur=entries.filter(function(e){return e.id===picked.id;})[0];
    var reverse = st.mode==="romaji-kana";
    promptEl.textContent = reverse ? cur.romaji : cur.kana;
    promptEl.setAttribute("aria-label", reverse ? ("romaji "+cur.romaji) : ("kana "+cur.kana));
    var showChoices = st.mode!=="typed";
    choicesEl.innerHTML=""; typedEl.hidden = showChoices;
    if(showChoices){
      /* Distinct readings only: no distractor may share the target's
         reading, and judgement is keyed to the reading, not the id. */
      var opts=SRS.buildChoices(entries,cur,3);
      opts.forEach(function(o){
        var b=document.createElement("button"); b.type="button"; b.className="choice";
        b.innerHTML='<span class="choice-key" aria-hidden="true">'+(choicesEl.children.length+1)+'</span>'+esc(reverse? o.kana : o.romaji);
        b.addEventListener("click",function(){ answer(SRS.isChoiceCorrect(o,cur), b); }); choicesEl.appendChild(b);
      });
    } else if(typedInput){ typedInput.focus(); }
    stats(s,st.track);
  }
  drillRefresh=next;
  function answer(ok, btn){
    if(answered||!cur) return; answered=true;
    sessTried++; if(ok){sessRight++; sessStreak++;} else sessStreak=0;
    var s=state(); var c=cardFor(s,cur.id); var wasIntroduced=c.introduced;
    var updated=SRS.review(c, ok, Date.now()); s.cards[cur.id]=updated;
    if(!wasIntroduced) sessionNewCount+=1;
    touchStreak(s); save(s);
    msgEl.textContent = ok ? ("✓ Correct — "+cur.kana+" = "+cur.romaji+(updated.mastered?" · MASTERED! It leaves your rotation.":" · Box "+updated.box+" of 5"))
                           : ("✗ "+cur.kana+" = "+cur.romaji+". It drops to box 0 and will resurface in about 10 minutes.");
    msgEl.className = ok?"msg good":"msg bad";
    if(btn) btn.classList.add(ok?"right":"wrong");
    setTimeout(next, ok?900:2200);
    renderSummary();
  }
  function skip(){
    if(cur) SRS.deferSkip(deferred, cur.id, SRS.SKIP_DEFER_PROMPTS);
    next();
  }
  drillEl.querySelector("[data-next]").addEventListener("click",skip);
  document.addEventListener("keydown",function(ev){
    if(answered||curMode==="typed") return;
    var tag=(ev.target&&ev.target.tagName)||"";
    if(tag==="INPUT"||tag==="SELECT"||tag==="TEXTAREA") return;
    var n=parseInt(ev.key,10);
    if(n>=1&&n<=9){ var btns=choicesEl.querySelectorAll(".choice"); if(btns[n-1]) btns[n-1].click(); }
  });
  drillEl.querySelectorAll("[data-track],[data-mode]").forEach(function(el){ el.addEventListener("change",next); });
  if(typedEl) typedEl.addEventListener("submit",function(ev){ ev.preventDefault(); if(!cur) return; answer(SRS.isTypedCorrect(typedInput.value, cur), null); });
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
  var score=0, tried=0, curS=null, timer=null, endsAt=0, running=false, missed=[];
  var sScript=sprintEl.querySelector("[data-sprint-script]"), sBest=sprintEl.querySelector("[data-sprint-best]"),
      sMissed=sprintEl.querySelector("[data-sprint-missed]");
  function bestScore(){ try{return +localStorage.getItem("kanadojo-sprint-best")||0;}catch(e){return 0;} }
  function showBest(){ if(sBest) sBest.textContent=bestScore()>0?("Your best on this device: "+bestScore()+" correct in 60 seconds."):"No sprint finished on this device yet — your best will be saved here."; }
  showBest();
  function newQ(){ var track=sScript?sScript.value:"both";
    var pool=DATA.filter(function(e){return e.kind==="basic"&&(track==="both"||e.script===track);});
    curS=pool[Math.floor(Math.random()*pool.length)]; sPrompt.textContent=curS.kana; sInput.value=""; sInput.focus(); }
  function finish(){ running=false; clearInterval(timer); sTime.textContent="0"; sMsg.textContent="Time! Score: "+score+" correct of "+tried+" tried."+(score>=bestScore()&&score>0?" New best on this device!":" Best on this device: "+bestScore()+".");
    if(sMissed){ sMissed.innerHTML=missed.length?("<strong>Missed this sprint</strong> (the drill will resurface these first): "+missed.map(function(m){return '<span class="miss-chip"><span lang="ja">'+esc(m.kana)+'</span> '+esc(m.romaji)+'</span>';}).join(" ")):"<strong>No misses</strong> — every kana you tried was correct."; }
    try{ var best=bestScore(); if(score>best) localStorage.setItem("kanadojo-sprint-best",String(score)); }catch(e){}
    showBest();
    var s=state(); touchStreak(s); save(s); sStart.disabled=false; sInput.disabled=true; renderSummary(); }
  sStart.addEventListener("click",function(){ score=0; tried=0; missed=[]; if(sMissed)sMissed.innerHTML=""; running=true; sScore.textContent="0 / 0"; sMsg.textContent="Type the romaji for each kana. Go!"; sStart.disabled=true; sInput.disabled=false; endsAt=Date.now()+60000; newQ();
    timer=setInterval(function(){ var left=Math.max(0,Math.ceil((endsAt-Date.now())/1000)); sTime.textContent=String(left); if(left<=0) finish(); },200); });
  sForm.addEventListener("submit",function(ev){ ev.preventDefault(); if(!running||!curS) return; tried++;
    var ok=SRS.isTypedCorrect(sInput.value, curS); if(ok) score++; else missed.push(curS);
    /* Sprint answers are real SRS reviews: a correct answer introduces/
       promotes the card; a miss enters it at box 0, due in 10 minutes,
       so the drill resurfaces missed sprint kana first — as claimed. */
    var s=state(); SRS.recordAnswer(s.cards, curS.id, ok, Date.now()); save(s);
    sScore.textContent=score+" / "+tried; newQ(); });
}
renderSummary();
})();
