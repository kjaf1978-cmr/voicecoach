/* ================= v6.5 Phase 1: placement test · weakness model · adaptive daily plan ================= */

/* ---------- weakness model: every failed/passed criterion from every trainer feeds 15 categories ---------- */
const WK_CATS={ // remedy: what the plan opens for it
 fill:{r:{k:"drill",act:"imp"}}, hedge:{r:{k:"bd",st:"bluf"}}, first:{r:{k:"bd",st:"bluf"}}, evid:{r:{k:"bd",st:"numbers"}}, askdec:{r:{k:"bd",st:"ask"}},
 recip:{r:{k:"fl",st:"hooks"}}, latency:{r:{k:"fl",st:"reflex"}}, fluency:{r:{k:"drill",act:"imp"}}, length:{r:{k:"fl",st:"story"}}, structure:{r:{k:"fl",st:"topics"}},
 content:{r:{k:"talk"}}, composure:{r:{k:"bd",st:"qa"}}, intonation:{r:{k:"drill",act:"into"}}, pace:{r:{k:"drill",act:"pace"}}, pausing:{r:{k:"drill",act:"lesson:pause"}},
 volume:{r:{k:"drill",act:"proj"}}, clarity:{r:{k:"drill",act:"art"}}};
const WK_MAP={
 flow:{fill1:"fill",fill3:"fill",fill4:"fill",ack:"recip",reveal:"recip",ask:"recip",askend:"recip",hook:"recip",open:"recip",lat2:"latency",lat25:"latency",lat3:"latency",in10:"latency",
  nopause:"fluency",pause2:"fluency",pause3:"fluency",wpm:"pace",accept:"content",extend:"length",len530:"length",len640:"length",len645:"length",len835:"length",dur2575:"length",dur3090:"length",dur35:"length",dur5595:"length",
  seq:"structure",spine:"structure",prep:"structure",three:"structure",detail:"evid",feel:"content",tech:"content",move_bridge:"content",move_deep:"content",move_exit:"content",move_switch:"content"},
 board:{first:"first",content:"content",num:"evid",num2:"evid",num3:"evid",evid:"evid",cmp:"evid",impl:"evid",len:"length",dur4080:"length",dur45:"length",dur60:"length",dur75:"length",dur35:"length",hedge:"hedge",lat:"latency",
  prob:"structure",rec:"first",askend:"askdec",askv:"askdec",dead:"askdec",opt:"askdec",fill:"fill",nofill:"fill",ack:"composure",nodef:"composure",own:"composure",plan:"composure",uptalk:"intonation",trail:"volume",rate:"pace",pause:"pausing",melody:"intonation"},
 dims:{pace:"pace",pauses:"pausing",melody:"intonation",projection:"volume",clarity:"clarity",fluency:"fluency"}};
function wk(){ if(!store.weak) store.weak={c:{}}; return store.weak; }
function wkRec(cat,ok,src){ if(!WK_CATS[cat]) return; const c=wk().c[cat]=wk().c[cat]||{w:0.5,n:0,h:[]}; const a=Math.max(0.15,1/(c.n+1)); c.w=c.w*(1-a)+(ok?0:1)*a; c.n++; c.h.push(ok?1:0); if(c.h.length>20) c.h.shift(); c.last=today(); c.src=src||c.src; }
function wkRecCrit(src,crit){ if(!crit) return; const M=WK_MAP[src]||{}, by={}; crit.forEach(x=>{ if(typeof x.ok!=="boolean") return; const k=M[x.key]||(x.key.startsWith("move_")?"content":null); if(!k) return; by[k]=(by[k]!==false)&&x.ok; });
  Object.keys(by).forEach(k=>wkRec(k,by[k],src)); save(); }
function wkRecDims(dims,src){ if(!dims) return; Object.keys(dims).forEach(k=>{ const c=WK_MAP.dims[k]; if(c&&dims[k]!=null) wkRec(c,dims[k]>=0.65,src); }); save(); }
function wkTop(n=3){ return Object.entries(wk().c).filter(([k,c])=>c.n>=3&&c.w>=0.35).sort((a,b)=>b[1].w-a[1].w).slice(0,n).map(([k])=>k); }
function wkTrend(c){ const h=c.h; if(h.length<6) return 0; const a=h.slice(0,Math.floor(h.length/2)), b=h.slice(-Math.floor(h.length/2)); const m=x=>x.reduce((s,y)=>s+y,0)/x.length; return m(b)-m(a); } // >0 = improving (more passes)
const WK={active:null};
function wkGo(cat){ const r=(WK_CATS[cat]||{}).r; if(!r) return; WK.active=cat; const lang=SET.tl;
  if(r.k==="fl"){ show("talk"); FLOW.sel=r.st; setTimeout(()=>{ flRun(flItems(r.st,5,lang),"drill"); scrollToId("flowCard"); },30); return; }
  if(r.k==="bd"){ show("board"); BD.sel=r.st; setTimeout(()=>bdRun(bdItems(r.st,5,lang),"drill"),30); return; }
  if(r.k==="talk"){ const nx=nextScene(); if(nx){ show("talk"); startAttempt(nx.sc,lang,Math.max(2,getConv(nx.sc.id,lang).lvl||2),"level"); } else show("talk"); return; }
  if(r.k==="drill") planGo({k:"drill",act:r.act}); }

/* ---------- placement test ---------- */
const AS={run:null};
function asStore(){ if(!store.assess) store.assess=[]; return store.assess; }
const AS_LEVELS=[[30,"A2"],[45,"B1"],[60,"B2"],[75,"C1"],[101,"C2"]];
const asLevel=L=>AS_LEVELS.find(x=>L<x[0])[1];
function asMATTR(words,win=25){ if(words.length<8) return null; if(words.length<=win) return new Set(words).size/words.length; let s=0,n=0; for(let i=0;i+win<=words.length;i++){ s+=new Set(words.slice(i,i+win)).size/win; n++; } return s/n; }
function asLanguage(texts,lang){ const raw=texts.filter(Boolean).join(" "), tn=norm(raw), w=tn?tn.split(" "):[]; if(w.length<25) return null;
  const fset=new Set(FILLERS[lang].map(norm)), cw=w.filter(x=>!fset.has(x));
  const mattr=asMATTR(cw), wl=cw.reduce((a,x)=>a+x.length,0)/cw.length, R={en:[4.0,5.0],de:[5.0,6.3],fr:[4.3,5.4]}[lang]||[4,5];
  const M=(typeof C2M!=="undefined"&&C2M[lang])||{}, pad=" "+tn+" "; let hits=0, cats=0; Object.keys(M).forEach(k=>{ const h=M[k].filter(p=>pad.includes(" "+norm(p)+" ")).length; hits+=h; if(h) cats++; });
  const div=clamp01(((mattr||0.6)-0.6)/0.22), len=clamp01((wl-R[0])/(R[1]-R[0])), mark=clamp01(0.5*Math.min(1,hits/(w.length/60))+0.5*cats/4);
  return {score:Math.round(100*(0.4*div+0.25*len+0.35*mark)),mattr:Math.round((mattr||0)*100)/100,wl:Math.round(wl*10)/10,markers:hits,words:w.length}; }
function asItems(lang){ const L=q=>q[lang]||q.en;
  const scenes=SCENES.filter(sc=>sc.turns&&sc.turns[lang]&&sc.turns[lang].length>2), sc=rndPick(scenes,2);
  const conv=sc.map(s=>{ const tu=rnd(s.turns[lang].slice(1)), [p,task,model,kw]=tu; return {part:"conv",say:String(p).split("||")[0].trim(),task:(s.turns[SET.ui]&&s.turns[SET.ui][s.turns[lang].indexOf(tu)]||[])[1]||task,model,kw,title:s.title[SET.ui]}; });
  return [{part:"read",read:PASSAGES[lang].cas[1],max:90}]
   .concat(flItems("reflex",3,lang).map(x=>Object.assign(x,{part:"reflex"})))
   .concat(conv)
   .concat(flItems("story",1,lang).map(x=>Object.assign(x,{part:"story",manual:true,max:90})))
   .concat(bdItems("bluf",1,lang).map(x=>Object.assign(x,{part:"board"}))); }
function asStart(){ const box=$("#asCard"), lang=SET.tl, items=asItems(lang), R=[]; let i=0, typed=false; AS.run=true;
  const close=()=>{ AS.run=null; try{ speechSynthesis.cancel(); }catch(e){} if(AS.rec) AS.rec.stop(); renderAssess(); };
  const PARTS=["read","reflex","conv","story","board"];
  const draw=()=>{ const it=items[i], pi=PARTS.indexOf(it.part);
    box.innerHTML=`<div class="row"><h3 class="grow" style="margin:0">🧭 ${t("as_title")}</h3><button class="b sm alt" data-x>${t("cancel")}</button></div>
     <div class="row" style="margin:4px 0"><span class="muted grow">${t("as_part",{i:pi+1,n:PARTS.length})} · ${t("as_p_"+it.part)}</span><span class="dots">${items.map((_,k)=>`<i class="${k<i?"on":""}"></i>`).join("")}</span></div>
     <p class="muted" style="font-size:var(--fs-foot)">${t("as_h_"+it.part)}</p>
     ${it.read?`<div class="card flat" style="font-size:1.1rem;line-height:1.6" ${tlAttr(lang)}>${esc(it.read)}</div>`:`<div class="bubble them" style="font-size:1.08rem" ${tlAttr(lang)}>${esc(it.say||it.show||"")}</div>${it.part==="conv"&&it.task?`<p class="muted" style="font-size:var(--fs-foot)">${esc(it.task)}</p>`:""}`}
     <div data-r style="margin-top:6px"></div>${it.read?"":`<label style="display:block;margin-top:6px;font-size:var(--fs-sub)"><input type="checkbox" data-ty ${typed?"checked":""}> ${t("fl_typed")}</label>`}`;
    box.querySelector("[data-x]").onclick=close; const r=box.querySelector("[data-r]"), ty=box.querySelector("[data-ty]"); if(ty) ty.onchange=e=>{ typed=e.target.checked; draw(); };
    const go=()=>{ if(typed&&!it.read){ r.innerHTML=`<textarea data-ta rows="4" ${tlAttr(lang)} placeholder="${t("fl_type_ph")}"></textarea><button class="b" style="width:100%;margin-top:6px" data-ok>${t("fl_send")}</button>`;
        r.querySelector("[data-ok]").onclick=()=>{ const v=r.querySelector("[data-ta]").value.trim(); if(v) next({text:v,typed:true}); }; return; }
      if(it.read){ r.innerHTML=`<button class="b warm" style="width:100%" data-go>● ${t("as_read_go")}</button>`; r.querySelector("[data-go]").onclick=rec; } else rec(); };
    const rec=()=>{ beep(880,.08,.08); AS.rec=flRecord(r,{max:it.max||(it.part==="conv"?60:it.part==="board"?60:30),manual:!!it.manual||it.part==="read"||it.part==="conv",silence:1.9,onDone:res=>{ AS.rec=null; if(!res){ if(it.read) return next({}); typed=true; return draw(); } next(Object.assign({},res,{text:(res.sr&&res.sr.text)||""})); }}); };
    if(it.say&&!typed){ r.innerHTML=`<p class="muted">🔊 ${t("fl_listen")}</p>`; speak(it.say,lang,()=>{ if(AS.run&&items[i]===it) go(); },1,"partner"); } else go(); };
  const next=res=>{ R[i]=res; i++; if(i<items.length) draw(); else finish(); };
  const finish=async()=>{ box.innerHTML=`<p>⏳ ${t("as_calc")}</p>`; AS.run=null; const out=asScore(items,R,lang);
    const ai=await asAI(items,R,lang).catch(()=>null); if(ai&&ai.cefr){ out.ai=ai; const idx=["A1","A2","B1","B2","C1","C2"].indexOf(String(ai.cefr).toUpperCase().slice(0,2)); if(idx>=0){ const aiL=[15,35,52,67,82,95][idx]; out.L=Math.round((out.L+aiL)/2); out.level=asLevel(out.L); } if(ai.grammar!=null) out.skills.language=Math.round(((out.skills.language??ai.grammar)+ai.grammar)/2); }
    asApply(out,items,R,lang); logSession(t("as_title"),12); try{ markPlan("assess"); }catch(e){} renderAssess(true); };
  draw(); }
function asScore(items,R,lang){ const sk={}, crit=[], texts=[]; const mean=a=>{ a=a.filter(x=>x!=null&&!isNaN(x)); return a.length?a.reduce((s,x)=>s+x,0)/a.length:null; };
  let read=null, flu=[], spont=[], content=[], struct=[];
  items.forEach((it,k)=>{ const r=R[k]||{}; const an=r.pcm?analyze(r.pcm,{minSpeech:it.part==="reflex"?1:3}):null;
    if(it.part==="read"){ const ds=an&&an.ok?deliveryScores(an):null, cl=srClarity(r.sr&&r.sr.text?r.sr:null,it.read); read={ds,cl:cl?cl.score:null,crisp:r.pcm?(consMetrics(r.pcm)||{}).crisp:null,f0:an&&an.f0med}; return; }
    if(r.text) texts.push(r.text);
    const fpm=()=>{ const fi=fillerInfo(r.text||"",lang).n, s=r.typed?null:Math.max(1,r.speech||0); return s?fi/(s/60):fi; };
    const fluOne=()=>{ if(r.typed||!r.text) return null; const f=fpm(), a=[f<=2?1:f<=4?0.6:0.2]; if(an&&an.ok){ a.push(an.longPauses.length<=1?1:an.longPauses.length<=3?0.6:0.2); const w=r.speech>3?norm(r.text||"").split(" ").length/(r.speech/60):null; if(w) a.push(w>=105&&w<=175?1:0.6); } return mean(a); };
    if(it.part==="reflex"){ const ev=flEval(it,r,lang); spont.push(ev.score); crit.push(["flow",ev.crit]); flu.push(fluOne()); }
    if(it.part==="conv"){ const d={model:it.model,kw:it.kw,groups:parseKW(it.kw)}, cs=convScore({text:r.text||"",d,level:3,lang}); content.push(100*(0.75*cs.content+0.25*cs.complete)); if(r.text) flu.push(fluOne()); crit.push(["conv",cs]); }
    if(it.part==="story"){ const ev=flEval(it,r,lang); struct.push(ev.score); crit.push(["flow",ev.crit]); flu.push(fluOne()); }
    if(it.part==="board"){ const ev=bdEval(it,r,lang); struct.push(ev.score); { const cc=ev.crit.find(c=>c.key==="content"); content.push(cc&&cc.ok?100:40); } crit.push(["board",ev.crit]); }
  });
  if(read&&read.ds){ sk.voice=Math.round(100*mean(Object.values(read.ds))); }
  const clar=mean([read&&read.cl,read&&read.crisp!=null?clamp01(read.crisp/0.6):null]); if(clar!=null) sk.clarity=Math.round(100*clar);
  const f=mean(flu); if(f!=null) sk.fluency=Math.round(100*f);
  const sp=mean(spont); if(sp!=null) sk.spont=Math.round(sp);
  const co=mean(content); if(co!=null) sk.content=Math.round(co);
  const st=mean(struct); if(st!=null) sk.structure=Math.round(st);
  const lg=asLanguage(texts,lang); if(lg) sk.language=lg.score;
  const W={language:0.3,content:0.2,fluency:0.2,spont:0.15,structure:0.15}; let L=0,ws=0; Object.keys(W).forEach(k=>{ if(sk[k]!=null){ L+=W[k]*sk[k]; ws+=W[k]; } }); L=ws?Math.round(L/ws):0;
  return {d:today(),t:Date.now(),lang,L,level:asLevel(L),skills:sk,read,lg,crit}; }
async function asAI(items,R,lang){ if(typeof tkEngine!=="function") return null; const kind=await tkEngine(); if(!kind) return null;
  const qa=items.map((it,k)=>it.part==="read"?null:`Q: ${it.say||it.show||""}\nA: ${(R[k]&&R[k].text)||"(no answer)"}`).filter(Boolean).join("\n\n");
  const sys=`You are a certified ${LANG_FULL[lang]} speaking examiner. The answers below are speech-recognition transcripts of a learner (ignore punctuation and obvious recognition slips). Rate only their spoken language. Return ONLY JSON: {"cefr":"A1|A2|B1|B2|C1|C2","grammar":0-100,"vocab":0-100,"note":"one sentence in ${LANG_FULL[SET.ui]}"}`;
  const txt=await tkLLM(kind,sys,qa), m=String(txt||"").match(/\{[\s\S]*\}/); return m?JSON.parse(m[0]):null; }
function asApply(out,items,R,lang){ const prev=asStore().filter(x=>x.lang===lang).slice(-1)[0]; out.prev=prev?{d:prev.d,L:prev.L,level:prev.level,skills:prev.skills}:null;
  const keep=Object.assign({},out); delete keep.crit; delete keep.read; asStore().push(keep); if(asStore().length>30) asStore().shift();
  // 1) level setting for conversations
  SET.cefr=["C1","C2"].includes(out.level)?"c2":"std";
  // 2) voice profile (same shape as the voice test → feeds the existing daily focus)
  const r=out.read, dims={}; if(r&&r.ds) Object.assign(dims,r.ds); if(out.skills.clarity!=null) dims.clarity=out.skills.clarity/100; if(out.skills.fluency!=null) dims.fluency=out.skills.fluency/100;
  if(Object.keys(dims).length){ const ranked=Object.entries(dims).sort((a,b)=>b[1]-a[1]); const pr={d:today(),t:Date.now(),score:avgScore(dims),dims,f0:(r&&r.f0)||0,strengths:ranked.slice(0,2).map(x=>x[0]),focus:ranked.slice(-2).reverse().map(x=>x[0]),src:"assess"}; store.profile=pr; store.tests.push(pr); wkRecDims(dims,"assess"); }
  // 3) speak-spontaneously start stage (only forward)
  const sp=out.skills.spont??0, st=out.skills.structure??0, f=fl(); const idx=sp>=80&&st>=75?3:sp>=70?2:sp>=55?1:0;
  if(FLOW_ST.indexOf(f.cur)<idx){ for(let k=0;k<idx;k++) f.passed[FLOW_ST[k]]=true; f.cur=FLOW_ST[idx]; } f.placed=true;
  // 4) board path
  const bdS=(out.crit.find(c=>c[0]==="board")||[])[1]; if(bdS){ const b=bd(), sc=bdS.filter(c=>c.ok).length/Math.max(1,bdS.length); if(sc>=0.8&&b.cur==="bluf"){ b.passed.bluf=true; b.cur="scqa"; } }
  // 5) seed the weakness model
  out.crit.forEach(([src,c])=>{ if(src==="conv"){ wkRec("content",c.content>=0.6,"assess"); wkRec("fill",!(c.fillers&&c.fillers.length),"assess"); } else wkRecCrit(src,c); });
  const td=store.plan[today()]; if(td&&!Object.keys(td.done).length) delete store.plan[today()];
  save(); try{ renderPlan(); }catch(e){} }

/* ---------- UI ---------- */
const AS_SK=["language","content","fluency","spont","structure","voice","clarity"];
function asBars(sk,prev){ return AS_SK.filter(k=>sk[k]!=null).map(k=>{ const v=sk[k], d=prev&&prev[k]!=null?v-prev[k]:null;
  return `<div class="sc"><span>${t("as_sk_"+k)}</span><div class="bar"><i style="width:${v}%;background:${v>=75?'var(--ok)':v>=50?'var(--accent2)':'var(--warn)'}"></i></div><b>${v}${d!=null&&Math.abs(d)>=1?`<span class="muted" style="font-size:var(--fs-cap)"> ${d>0?"+":""}${d}</span>`:""}</b></div>`; }).join(""); }
function wkHtml(n){ const top=wkTop(n); if(!top.length) return `<p class="muted">${t("wk_none")}</p>`;
  return top.map(k=>{ const c=wk().c[k], tr=wkTrend(c); return `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--sep)"><span class="grow"><b>${t("wk_"+k)}</b> <span class="muted" style="font-size:var(--fs-cap)">${Math.round(c.w*100)} % ${t("wk_missrate")}${tr>0.15?" · ↗ "+t("wk_better"):tr<-0.15?" · ↘ "+t("wk_worse"):""}</span><br><span class="muted" style="font-size:var(--fs-foot)">${t("wkt_"+k)}</span></span><button class="b sm" data-wk="${k}">▶ ${t("wk_train")}</button></div>`; }).join(""); }
function renderAssess(fresh){ const box=$("#asCard"); if(!box||AS.run) return; const A=asStore().filter(x=>x.lang===SET.tl), last=A[A.length-1];
  if(!last){ box.innerHTML=`<div class="row"><h2 class="grow" style="margin:0">🧭 ${t("as_title")}</h2></div><p>${t("as_intro")}</p><ul class="list" style="font-size:var(--fs-sub)">${["read","reflex","conv","story","board"].map(p=>`<li><b>${t("as_p_"+p)}</b> – ${t("as_h_"+p)}</li>`).join("")}</ul>
    <p class="muted" style="font-size:var(--fs-foot)">${t("as_lang",{l:langIn(SET.tl)})}</p><button class="b" style="width:100%" data-go>▶ ${t("as_start")}</button>`; box.querySelector("[data-go]").onclick=asStart; return; }
  const P=last.prev, same=P&&P.level===last.level, dL=P?last.L-P.L:null;
  box.innerHTML=`<div class="row"><h2 class="grow" style="margin:0">🧭 ${t("as_profile")}</h2><span class="tag" style="font-size:1rem;font-weight:700">${last.level}</span></div>
   <p class="muted" style="font-size:var(--fs-foot)">${t("as_last",{d:last.d,l:langIn(last.lang),s:last.L})}${last.ai?" · "+t("as_ai_used"):""}</p>
   ${fresh?`<div class="okbox">${t("as_placed",{l:last.level,c:SET.cefr==="c2"?"C2":t("c2_std"),f:flLearn(fl().cur).t,b:bdLearn(bd().cur).t})}</div>`:""}
   ${P?`<div class="${same||Math.abs(dL)<=8?"okbox":"warnbox"}" style="margin-top:6px">${same?t("as_same",{d:P.d,x:(dL>0?"+":"")+dL}):t("as_changed",{a:P.level,b:last.level,d:P.d,x:(dL>0?"+":"")+dL})}</div>`:""}
   ${last.ai&&last.ai.note?`<p style="font-size:var(--fs-sub)">🤖 ${esc(last.ai.note)}</p>`:""}
   <details ${fresh?"open":""}><summary>${t("as_skills")}</summary>${asBars(last.skills,P&&P.skills)}${last.lg?`<p class="muted" style="font-size:var(--fs-cap)">${t("as_lg_detail",{m:last.lg.mattr,w:last.lg.wl,k:last.lg.markers})}</p>`:""}<p class="muted" style="font-size:var(--fs-cap)">${t("as_note")}</p></details>
   <h3 style="margin:10px 0 2px">🎯 ${t("wk_title")}</h3><p class="muted" style="font-size:var(--fs-foot);margin:0 0 4px">${t("wk_desc")}</p>${wkHtml(3)}
   <button class="b alt" style="width:100%;margin-top:8px" data-go>↻ ${t("as_retake")}</button>`;
  box.querySelector("[data-go]").onclick=asStart; box.querySelectorAll("[data-wk]").forEach(b=>b.onclick=()=>wkGo(b.dataset.wk)); }
function renderWeakFull(){ const box=$("#wkCard"); if(!box) return; const all=Object.entries(wk().c).filter(([k,c])=>c.n>=1).sort((a,b)=>b[1].w-a[1].w);
  const A=asStore().filter(x=>x.lang===SET.tl);
  box.innerHTML=`<h2>🎯 ${t("wk_all")}</h2><p class="muted">${t("wk_desc")}</p>${all.length?all.map(([k,c])=>{ const p=Math.round((1-c.w)*100), tr=wkTrend(c); return `<div class="sc"><span>${t("wk_"+k)}</span><div class="bar"><i style="width:${p}%;background:${p>=75?'var(--ok)':p>=55?'var(--accent2)':'var(--warn)'}"></i></div><b>${p}${tr>0.15?" ↗":tr<-0.15?" ↘":""}</b></div>`; }).join("")+`<p class="muted" style="font-size:var(--fs-cap)">${t("wk_scale")}</p>`:`<p class="muted">${t("wk_none")}</p>`}
   ${A.length?`<details><summary>${t("as_hist")}</summary><table style="width:100%;font-size:var(--fs-sub)">${A.slice().reverse().map(x=>`<tr><td>${x.d}</td><td><b>${x.level}</b></td><td>${x.L}</td><td class="muted">${AS_SK.filter(k=>x.skills[k]!=null).map(k=>t("as_sk_"+k).slice(0,4)+" "+x.skills[k]).join(" · ")}</td></tr>`).join("")}</table></details>`:""}`; }

/* ---------- hooks ---------- */
{ const _fl=flEval; flEval=function(it,res,lang){ const ev=_fl.apply(this,arguments); if(!AS.run) try{ wkRecCrit("flow",ev.crit); }catch(e){} return ev; };
  const _bd=bdEval; bdEval=function(it,res,lang){ const ev=_bd.apply(this,arguments); if(!AS.run) try{ wkRecCrit("board",ev.crit); }catch(e){} return ev; };
  const _cs=convScore; convScore=function(o){ const r=_cs.apply(this,arguments); if(!AS.run&&ATT&&o&&o.d) try{ wkRec("content",r.content>=0.6,"talk"); if(o.text) wkRec("fill",!(r.fillers&&r.fillers.length),"talk"); if(r.dims) wkRecDims(r.dims,"talk"); else save(); }catch(e){} return r; };
  const _rv=replayView; replayView=function(take,opts){ try{ if(take&&take.scores&&!take._wk&&!(opts&&opts.saved)&&take.blob&&!take.id){ take._wk=1; wkRecDims(take.scores,take.kind||"rec"); } }catch(e){} return _rv.apply(this,arguments); };
  // plan: weaknesses become plan items, refreshed after every session
  const _ls=logSession; logSession=function(){ _ls.apply(this,arguments); try{ if(WK.active){ markPlan("fix",WK.active); WK.active=null; } wkPlanRefresh(); }catch(e){} };
}
function wkPlanRefresh(){ const p=store.plan&&store.plan[today()]; if(!p||p.goal) return; const top=wkTop(2), have=p.items.filter(x=>x.k==="fix").map(x=>x.w); let ch=false;
  top.forEach(k=>{ if(!have.includes(k)&&p.items.filter(x=>x.k==="fix").length<3){ p.items.splice(1,0,{k:"fix",w:k}); ch=true; } });
  if(ch){ save(); try{ renderPlan(); }catch(e){} } }

/* ---------- texts ---------- */
Object.assign(T.en,{as_title:"Placement test",as_profile:"Your speaking profile",as_intro:"About 12 minutes, 8 short tasks in five parts. The result sets your level for the conversations, your starting stages in “Speak spontaneously” and “Board”, your voice profile, and seeds your personal focus areas. Repeat it every few weeks to see your progress.",as_lang:"Test language: {l} (change it with the language button at the top).",as_start:"Start the placement test",as_retake:"Retake the placement test",as_part:"Part {i} of {n}",
 as_p_read:"Read aloud",as_p_reflex:"Quick reactions",as_p_conv:"Open questions",as_p_story:"Tell a story",as_p_board:"Answer first",
 as_h_read:"Read the text aloud at a natural pace – voice, pace, pauses, melody, clarity.",as_h_reflex:"Three small-talk lines – react naturally, add something and ask back.",as_h_conv:"Two questions from real conversations – answer fully, up to a minute each.",as_h_story:"A short story of 30–60 seconds with a beginning, a detail and an end.",as_h_board:"One board question – the answer in the first sentence.",
 as_read_go:"Start reading",as_calc:"Evaluating…",as_last:"Test of {d} · {l} · overall {s}/100",as_ai_used:"AI examiner included",
 as_placed:"Your estimated speaking level is {l}. Set: conversation level {c} · Speak spontaneously from “{f}” · Board from “{b}” · voice profile updated.",
 as_same:"Same level as on {d} ({x} points) – the result is consistent.",as_changed:"Level changed from {a} to {b} since {d} ({x} points).",
 as_skills:"Skills",as_note:"Estimated speaking level from your recordings – not an official certificate. Differences of up to about 8 points between two tests are normal day-to-day variation.",
 as_lg_detail:"Vocabulary variety {m} · average word length {w} · advanced phrases {k}",as_hist:"Placement history",
 as_sk_language:"Language range",as_sk_content:"Content",as_sk_fluency:"Fluency",as_sk_spont:"Spontaneity",as_sk_structure:"Structure",as_sk_voice:"Voice & delivery",as_sk_clarity:"Clarity",
 wk_title:"Your focus areas",wk_all:"Strengths and weaknesses",wk_desc:"Built from every exercise you do: each criterion you miss or meet updates these areas, and the top ones become items in your daily plan.",wk_none:"Not enough data yet – do the placement test or a few exercises.",wk_missrate:"missed",wk_better:"improving",wk_worse:"getting worse",wk_train:"Train",wk_scale:"100 = criterion always met · ↗ improving · ↘ getting worse",pk_fix:"Focus",
 wk_fill:"Filler words",wk_hedge:"Hedging",wk_first:"Answer first",wk_evid:"Numbers & evidence",wk_askdec:"Clear ask",wk_recip:"Engaging the other person",wk_latency:"Reaction time",wk_fluency:"Fluency",wk_length:"Answer length",wk_structure:"Structure",wk_content:"Content / key points",wk_composure:"Composure under questions",wk_intonation:"Intonation",wk_pace:"Pace",wk_pausing:"Pauses",wk_volume:"Volume & projection",wk_clarity:"Clarity of articulation",
 wkt_fill:"Replace “um” with a short silent pause.",wkt_hedge:"Drop “maybe”, “I think”, “kind of”.",wkt_first:"Put the answer or recommendation in the first sentence.",wkt_evid:"Back statements with a number or a concrete reason.",wkt_askdec:"End with what you want decided, and by when.",wkt_recip:"Pick up a detail and ask a question back.",wkt_latency:"Start within 2–3 seconds – a bridge phrase buys time.",wkt_fluency:"Fewer long breaks inside sentences.",wkt_length:"Aim for the target length – neither one-liners nor monologues.",wkt_structure:"Use a frame: beginning–middle–end, or point–reason–example–point.",wkt_content:"Cover the key points of the question.",wkt_composure:"Acknowledge, then answer with evidence – no defending.",wkt_intonation:"Let statements fall at the end and vary your melody.",wkt_pace:"Calm pace: about 4–5 syllables per second.",wkt_pausing:"Pause before and after key points.",wkt_volume:"Speak from the belly and keep energy to the last word.",wkt_clarity:"Articulate consonants and word endings."});
Object.assign(T.de,{as_title:"Einstufungstest",as_profile:"Dein Sprechprofil",as_intro:"Etwa 12 Minuten, 8 kurze Aufgaben in fünf Teilen. Das Ergebnis legt dein Niveau für die Gespräche fest, deine Einstiegsstufen in „Spontan sprechen“ und „Vorstand“, dein Stimmprofil und bildet den Startpunkt deiner persönlichen Schwerpunkte. Wiederhole ihn alle paar Wochen, um deinen Fortschritt zu sehen.",as_lang:"Testsprache: {l} (änderbar über die Sprachtaste oben).",as_start:"Einstufungstest starten",as_retake:"Einstufungstest wiederholen",as_part:"Teil {i} von {n}",
 as_p_read:"Vorlesen",as_p_reflex:"Schnelle Reaktionen",as_p_conv:"Offene Fragen",as_p_story:"Eine Geschichte erzählen",as_p_board:"Ergebnis zuerst",
 as_h_read:"Lies den Text in natürlichem Tempo laut vor – Stimme, Tempo, Pausen, Melodie, Deutlichkeit.",as_h_reflex:"Drei Small-Talk-Sätze – reagiere natürlich, ergänze etwas und frag zurück.",as_h_conv:"Zwei Fragen aus echten Gesprächen – antworte vollständig, je bis zu einer Minute.",as_h_story:"Eine kurze Geschichte von 30–60 Sekunden mit Anfang, Detail und Ende.",as_h_board:"Eine Vorstandsfrage – die Antwort im ersten Satz.",
 as_read_go:"Vorlesen starten",as_calc:"Auswertung…",as_last:"Test vom {d} · {l} · gesamt {s}/100",as_ai_used:"mit KI-Prüfer",
 as_placed:"Dein geschätztes Sprechniveau ist {l}. Eingestellt: Gesprächsniveau {c} · Spontan sprechen ab „{f}“ · Vorstand ab „{b}“ · Stimmprofil aktualisiert.",
 as_same:"Gleiches Niveau wie am {d} ({x} Punkte) – das Ergebnis ist stabil.",as_changed:"Niveau seit {d} von {a} auf {b} geändert ({x} Punkte).",
 as_skills:"Fähigkeiten",as_note:"Geschätztes Sprechniveau aus deinen Aufnahmen – kein offizielles Zertifikat. Unterschiede bis etwa 8 Punkte zwischen zwei Tests sind normale Tagesschwankungen.",
 as_lg_detail:"Wortschatzvielfalt {m} · durchschnittliche Wortlänge {w} · gehobene Wendungen {k}",as_hist:"Verlauf der Einstufungen",
 as_sk_language:"Sprachliche Bandbreite",as_sk_content:"Inhalt",as_sk_fluency:"Flüssigkeit",as_sk_spont:"Spontaneität",as_sk_structure:"Struktur",as_sk_voice:"Stimme & Vortrag",as_sk_clarity:"Deutlichkeit",
 wk_title:"Deine Schwerpunkte",wk_all:"Stärken und Schwächen",wk_desc:"Gebildet aus jeder Übung: Jedes erfüllte oder verfehlte Kriterium aktualisiert diese Bereiche, und die wichtigsten landen in deinem Tagesplan.",wk_none:"Noch zu wenige Daten – mach den Einstufungstest oder einige Übungen.",wk_missrate:"verfehlt",wk_better:"wird besser",wk_worse:"wird schlechter",wk_train:"Üben",wk_scale:"100 = Kriterium immer erfüllt · ↗ wird besser · ↘ wird schlechter",pk_fix:"Schwerpunkt",
 wk_fill:"Füllwörter",wk_hedge:"Weichmacher",wk_first:"Ergebnis zuerst",wk_evid:"Zahlen & Belege",wk_askdec:"Klare Bitte",wk_recip:"Auf das Gegenüber eingehen",wk_latency:"Reaktionszeit",wk_fluency:"Flüssigkeit",wk_length:"Antwortlänge",wk_structure:"Struktur",wk_content:"Inhalt / Kernpunkte",wk_composure:"Souveränität bei Fragen",wk_intonation:"Satzmelodie",wk_pace:"Tempo",wk_pausing:"Pausen",wk_volume:"Lautstärke & Tragfähigkeit",wk_clarity:"Deutliche Artikulation",
 wkt_fill:"Ersetze „ähm“ durch eine kurze stille Pause.",wkt_hedge:"Streiche „vielleicht“, „ich glaube“, „irgendwie“.",wkt_first:"Antwort oder Empfehlung in den ersten Satz.",wkt_evid:"Untermauere Aussagen mit einer Zahl oder einem konkreten Grund.",wkt_askdec:"Schließe mit dem, was entschieden werden soll – und bis wann.",wkt_recip:"Greif ein Detail auf und frag zurück.",wkt_latency:"Beginne innerhalb von 2–3 Sekunden – eine Brückenformulierung verschafft Zeit.",wkt_fluency:"Weniger lange Unterbrechungen im Satz.",wkt_length:"Triff die Ziellänge – weder Einzeiler noch Monologe.",wkt_structure:"Nutze ein Gerüst: Anfang–Mitte–Ende oder These–Grund–Beispiel–These.",wkt_content:"Decke die Kernpunkte der Frage ab.",wkt_composure:"Erst anerkennen, dann mit Belegen antworten – nicht rechtfertigen.",wkt_intonation:"Lass Aussagen am Ende fallen und variiere die Melodie.",wkt_pace:"Ruhiges Tempo: etwa 4–5 Silben pro Sekunde.",wkt_pausing:"Pausen vor und nach Kernaussagen.",wkt_volume:"Sprich aus dem Bauch und halte die Energie bis zum letzten Wort.",wkt_clarity:"Artikuliere Konsonanten und Wortendungen."});
Object.assign(T.fr,{as_title:"Test de positionnement",as_profile:"Votre profil d'expression orale",as_intro:"Environ 12 minutes, 8 tâches courtes en cinq parties. Le résultat fixe votre niveau pour les conversations, vos étapes de départ dans « Parler spontanément » et « Conseil », votre profil vocal, et initialise vos axes de travail personnels. Refaites-le toutes les quelques semaines pour mesurer vos progrès.",as_lang:"Langue du test : {l} (modifiable avec le bouton de langue en haut).",as_start:"Lancer le test de positionnement",as_retake:"Refaire le test de positionnement",as_part:"Partie {i} sur {n}",
 as_p_read:"Lecture à voix haute",as_p_reflex:"Réactions rapides",as_p_conv:"Questions ouvertes",as_p_story:"Raconter une histoire",as_p_board:"La conclusion d'abord",
 as_h_read:"Lisez le texte à voix haute à un rythme naturel – voix, débit, pauses, mélodie, netteté.",as_h_reflex:"Trois répliques de small talk – réagissez naturellement, ajoutez quelque chose et relancez.",as_h_conv:"Deux questions tirées de vraies conversations – répondez complètement, jusqu'à une minute chacune.",as_h_story:"Une courte histoire de 30 à 60 secondes avec un début, un détail et une fin.",as_h_board:"Une question de conseil – la réponse dans la première phrase.",
 as_read_go:"Commencer la lecture",as_calc:"Évaluation…",as_last:"Test du {d} · {l} · global {s}/100",as_ai_used:"avec examinateur IA",
 as_placed:"Votre niveau oral estimé est {l}. Réglé : niveau de conversation {c} · Parler spontanément à partir de « {f} » · Conseil à partir de « {b} » · profil vocal mis à jour.",
 as_same:"Même niveau que le {d} ({x} points) – le résultat est stable.",as_changed:"Niveau passé de {a} à {b} depuis le {d} ({x} points).",
 as_skills:"Compétences",as_note:"Niveau oral estimé à partir de vos enregistrements – pas un certificat officiel. Des écarts d'environ 8 points entre deux tests sont des variations normales d'un jour à l'autre.",
 as_lg_detail:"Variété du vocabulaire {m} · longueur moyenne des mots {w} · tournures avancées {k}",as_hist:"Historique des positionnements",
 as_sk_language:"Richesse de la langue",as_sk_content:"Contenu",as_sk_fluency:"Aisance",as_sk_spont:"Spontanéité",as_sk_structure:"Structure",as_sk_voice:"Voix et diction",as_sk_clarity:"Netteté",
 wk_title:"Vos axes de travail",wk_all:"Points forts et points faibles",wk_desc:"Construits à partir de chaque exercice : chaque critère atteint ou manqué met ces axes à jour, et les principaux entrent dans votre plan du jour.",wk_none:"Pas encore assez de données – faites le test de positionnement ou quelques exercices.",wk_missrate:"manqué",wk_better:"en progrès",wk_worse:"en recul",wk_train:"S'entraîner",wk_scale:"100 = critère toujours atteint · ↗ en progrès · ↘ en recul",pk_fix:"Axe",
 wk_fill:"Mots de remplissage",wk_hedge:"Atténuations",wk_first:"La conclusion d'abord",wk_evid:"Chiffres et preuves",wk_askdec:"Demande claire",wk_recip:"Rebondir sur l'autre",wk_latency:"Temps de réaction",wk_fluency:"Aisance",wk_length:"Longueur des réponses",wk_structure:"Structure",wk_content:"Contenu / points clés",wk_composure:"Maîtrise face aux questions",wk_intonation:"Intonation",wk_pace:"Débit",wk_pausing:"Pauses",wk_volume:"Volume et portée",wk_clarity:"Articulation",
 wkt_fill:"Remplacez « euh » par une courte pause silencieuse.",wkt_hedge:"Supprimez « peut-être », « je pense », « un peu ».",wkt_first:"Mettez la réponse ou la recommandation dans la première phrase.",wkt_evid:"Appuyez vos propos sur un chiffre ou une raison concrète.",wkt_askdec:"Terminez par ce qui doit être décidé, et pour quand.",wkt_recip:"Reprenez un détail et posez une question en retour.",wkt_latency:"Commencez en 2 à 3 secondes – une formule de transition fait gagner du temps.",wkt_fluency:"Moins de longues interruptions dans la phrase.",wkt_length:"Visez la longueur cible – ni réponses d'une ligne ni monologues.",wkt_structure:"Utilisez un cadre : début–milieu–fin, ou idée–raison–exemple–idée.",wkt_content:"Couvrez les points clés de la question.",wkt_composure:"Accueillez, puis répondez avec des preuves – sans vous justifier.",wkt_intonation:"Faites descendre l'intonation en fin d'affirmation et variez la mélodie.",wkt_pace:"Débit posé : environ 4 à 5 syllabes par seconde.",wkt_pausing:"Pause avant et après les points clés.",wkt_volume:"Parlez avec le ventre et gardez l'énergie jusqu'au dernier mot.",wkt_clarity:"Articulez les consonnes et les fins de mots."});
