/* ================= v6.4 quick wins: session takeaways · phrase bank (spaced review) · AI sentence correction ================= */
const TK={items:[]};
function tkAdd(o){ if(!o||!(o.said||o.model)) return null; const i=TK.items.findIndex(x=>x.src===o.src&&x.ctx===o.ctx); const it=Object.assign({t:Date.now(),tips:[]},o);
  if(i>=0) TK.items[i]=it; else TK.items.push(it); if(TK.items.length>40) TK.items.shift(); return it; }
function tkTake(src){ const a=TK.items.filter(x=>!src||x.src===src); TK.items=TK.items.filter(x=>src&&x.src!==src); return a; }

/* ---------- phrase bank with Leitner spaced review ---------- */
const PB_INT=[0,1,3,7,16,35,90];
function pb(){ if(!store.phrases) store.phrases=[]; return store.phrases; }
function pbHas(text,lang){ return pb().some(p=>p.lang===lang&&norm(p.text)===norm(text)); }
function pbAdd(text,lang,ctx,src){ text=String(text||"").trim(); if(!text||pbHas(text,lang)) return false;
  pb().push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),text,lang,ctx:String(ctx||"").slice(0,240),src:src||"",added:today(),box:0,due:0,n:0,ok:0});
  if(pb().length>500) pb().shift(); save(); try{ if(curView==="today") renderPB(); }catch(e){} return true; }
function pbDue(lang){ const now=Date.now(); return pb().filter(p=>(!lang||p.lang===lang)&&p.due<=now); }
function pbGrade(p,ok){ p.n++; if(ok){ p.ok++; p.box=Math.min(PB_INT.length-1,p.box===0?2:p.box+1); } else p.box=1; p.due=Date.now()+PB_INT[p.box]*DAY-2*3600e3; p.last=today(); save(); }
function pbCue(text){ return String(text).split(/\s+/).map(w=>{ const m=w.match(/^([«„“"(]*)(\S)(.*?)([.,;:!?»“"”)]*)$/); return m?m[1]+m[2]+m[3].replace(/\p{L}/gu,"·")+m[4]:w; }).join(" "); }

const PB={run:null};
function renderPB(){ const box=$("#pbCard"); if(!box||PB.run) return; const L=pb(), due=pbDue(SET.tl), all=pbDue();
  const by={}; L.forEach(p=>{ (by[p.lang]=by[p.lang]||[]).push(p); });
  const next=L.filter(p=>p.due>Date.now()).sort((a,b)=>a.due-b.due)[0];
  box.innerHTML=`<div class="row"><h2 class="grow" style="margin:0">⭐ ${t("pb_title")}</h2><span class="tag">${L.length}</span></div><p class="muted">${t("pb_desc")}</p>
   ${L.length?`<div class="${all.length?"warnbox":"okbox"}" style="margin:6px 0">${all.length?t("pb_due",{n:all.length}):t("pb_none")+(next?" "+t("pb_next",{d:new Date(next.due).toLocaleDateString(LOCALE[SET.ui])}):"")}</div>`:""}
   ${all.length?`<button class="b" style="width:100%" data-rev>▶ ${t("pb_review")} (${due.length||all.length})</button>`:""}
   <details style="margin-top:6px"><summary>${t("pb_list")}</summary>
    <div class="row" style="margin:6px 0"><input type="text" data-new style="flex:1" placeholder="${t("pb_add_ph")}" ${tlAttr(SET.tl)}><button class="b sm" data-add>${t("pb_add")}</button></div>
    ${Object.keys(by).map(l=>`<p style="margin:8px 0 2px"><b>${langIn(l)}</b></p>`+by[l].slice().reverse().map(p=>`<div class="row" style="padding:4px 0;border-bottom:1px solid var(--sep)"><span class="grow" ${tlAttr(l)}>${esc(p.text)}<br><span class="muted" style="font-size:var(--fs-cap)">${"●".repeat(p.box)}${"○".repeat(PB_INT.length-1-p.box)} · ${t("pb_src_"+(p.src||"own"))}</span></span><button class="b sm alt" data-say="${p.id}" aria-label="${t("hig_play")}">🔊</button><button class="b sm alt" data-del="${p.id}" aria-label="${t("pb_del")}">✕</button></div>`).join("")).join("")||`<p class="muted">${t("pb_empty")}</p>`}
   </details>`;
  const q=s=>box.querySelector(s);
  if(q("[data-rev]")) q("[data-rev]").onclick=()=>pbReview(due.length?due:all);
  q("[data-add]").onclick=()=>{ const v=q("[data-new]").value.trim(); if(!v) return; if(pbAdd(v,SET.tl,"","own")) toast("⭐ "+t("tk_saved")); renderPB(); };
  box.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>{ const p=L.find(x=>x.id===b.dataset.say); if(p) speak(p.text,p.lang,null,0.95,"model"); });
  box.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{ store.phrases=L.filter(x=>x.id!==b.dataset.del); save(); renderPB(); });
}
function pbReview(list){ const box=$("#pbCard"), items=list.slice().sort((a,b)=>a.box-b.box||a.due-b.due).slice(0,10); let i=0, good=0; PB.run=true;
  const close=()=>{ PB.run=null; try{ speechSynthesis.cancel(); }catch(e){} if(PB.rec) PB.rec.stop(); renderPB(); };
  const draw=()=>{ const p=items[i]; box.innerHTML=`<div class="row"><h3 class="grow" style="margin:0">⭐ ${t("pb_review")}</h3><button class="b sm alt" data-x>${t("fl_back")}</button></div>
     <p class="muted">${t("fl_item",{i:i+1,n:items.length})} · ${langIn(p.lang)}</p>
     ${p.ctx?`<div class="bubble them" ${tlAttr(p.lang)}>${esc(p.ctx)}</div>`:""}
     <p class="muted" style="font-size:var(--fs-foot)">${t("pb_task")}</p>
     <div class="card flat" style="font-size:1.1rem;letter-spacing:.02em" ${tlAttr(p.lang)} data-cue>${esc(pbCue(p.text))}</div>
     <div data-r class="row" style="margin-top:6px"><button class="b warm grow" data-sp>● ${t("pb_say")}</button><button class="b alt" data-sh>👁 ${t("pb_show")}</button></div><div data-o></div>`;
    box.querySelector("[data-x]").onclick=close;
    const reveal=(heard)=>{ const r=box.querySelector("[data-r]"), o=box.querySelector("[data-o]"); r.innerHTML=""; const acc=heard!=null?wordAcc(p.text,heard):null, sug=acc!=null&&acc>=0.8;
      box.querySelector("[data-cue]").innerHTML=`${esc(p.text)} <button class="b sm alt" data-l aria-label="${t("hig_play")}">🔊</button>`; box.querySelector("[data-l]").onclick=()=>speak(p.text,p.lang,null,0.95,"model");
      o.innerHTML=`${heard!=null?`<p class="muted">${esc(t("fl_heard",{t:heard||"–"}))}</p><p><b>${t("pb_acc",{p:Math.round((acc||0)*100)})}</b></p>`:""}
       <div class="row"><button class="b ${sug||acc==null?"":"alt "}grow" data-ok>✓ ${t("pb_knew")}</button><button class="b ${sug?"alt ":""}grow" data-no>↻ ${t("pb_again")}</button></div>`;
      const nx=ok=>{ pbGrade(p,ok); if(ok) good++; i++; if(i<items.length) draw(); else done(); };
      o.querySelector("[data-ok]").onclick=()=>nx(true); o.querySelector("[data-no]").onclick=()=>nx(false); };
    box.querySelector("[data-sh]").onclick=()=>reveal(null);
    box.querySelector("[data-sp]").onclick=()=>{ const r=box.querySelector("[data-r]"); beep(880,.08,.08);
      PB.rec=flRecord(r,{max:20,silence:1.6,onDone:res=>{ PB.rec=null; const h=res&&res.sr&&res.sr.text; reveal(h==null&&(!res||srBroken)?null:(h||"")); }}); };
  };
  const done=()=>{ PB.run=null; logSession(t("pb_title"),Math.max(1,items.length*0.4)); try{ markPlan("phr"); }catch(e){}
    box.innerHTML=`<h3 style="margin:0">⭐ ${t("pb_review")}</h3><div class="okbox" style="margin-top:8px">${t("pb_done",{k:good,n:items.length})}</div><button class="b" style="width:100%;margin-top:8px" data-bk>${t("fl_back")}</button>`;
    box.querySelector("[data-bk]").onclick=()=>renderPB(); };
  draw(); }

/* ---------- AI correction (uses the same engines as the live conversation: Claude in the artifact, API key, or on-device AI) ---------- */
async function tkEngine(){ try{ const e=await pickEngine(); return e&&e!=="offline"?e:null; }catch(e){ return null; } }
async function tkLLM(kind,sys,user){ const c=lvCfg(), tmo=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),ms))]);
  if(kind==="claude"){ const r=await tmo(LV_CLAUDE([{role:"user",content:sys+"\n\n"+user}],{modelTier:"quick",cache:false}),30000); return r.text; }
  if(kind==="browser"){ const s=await tmo(LanguageModel.create({initialPrompts:[{role:"system",content:sys}]}),15000); try{ return await tmo(s.prompt(user),30000); } finally{ try{ s.destroy(); }catch(e){} } }
  if(kind==="api"){ const P=LV_PROV[c.prov]||LV_PROV.custom, base=(c.base||P.base).replace(/\/+$/,""), model=c.model||P.model, ctl=new AbortController(), to=setTimeout(()=>ctl.abort(),30000);
    try{ if(c.prov==="anthropic"){ const r=await fetch(base+"/messages",{method:"POST",signal:ctl.signal,headers:{"content-type":"application/json","x-api-key":c.key,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model,max_tokens:600,system:sys,messages:[{role:"user",content:user}]})});
        if(!r.ok) throw new Error(r.status); const j=await r.json(); return (j.content||[]).map(x=>x.text||"").join(""); }
      const r=await fetch(base+"/chat/completions",{method:"POST",signal:ctl.signal,headers:Object.assign({"content-type":"application/json"},c.key?{authorization:"Bearer "+c.key}:{}),body:JSON.stringify({model,temperature:0.2,messages:[{role:"system",content:sys},{role:"user",content:user}]})});
      if(!r.ok) throw new Error(r.status); const j=await r.json(); return j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content; } finally{ clearTimeout(to); } }
  throw new Error("no engine"); }
async function tkCorrect(it){ const kind=await tkEngine(); if(!kind) throw new Error("no engine");
  const lang=it.lang||SET.tl, cefr=(SET.cefr||"c2").toUpperCase();
  const sys=`You are a precise ${LANG_FULL[lang]} language coach for an advanced learner (target level ${cefr}). The learner's words come from speech recognition, so ignore missing punctuation and obvious recognition slips. Correct grammar, word choice, collocations and register; keep the learner's meaning and roughly their length – do not add new content. Return ONLY JSON: {"better":"corrected, natural version in ${LANG_FULL[lang]} (identical text if already correct)","errors":[{"was":"exact words the learner used","fix":"corrected words","why":"very short reason in ${LANG_FULL[SET.ui]}"}],"tip":"one concrete tip in ${LANG_FULL[SET.ui]} (empty if none)"} – at most 4 errors, only real ones.`;
  const user=(it.ctx?`Context / question the learner answered: ${it.ctx}\n`:"")+`Learner said: ${it.said}`;
  const txt=await tkLLM(kind,sys,user), m=String(txt||"").match(/\{[\s\S]*\}/); if(!m) throw new Error("bad answer");
  const j=JSON.parse(m[0]); it.better=String(j.better||"").trim(); it.errors=Array.isArray(j.errors)?j.errors.slice(0,4):[]; it.aiTip=String(j.tip||"").trim(); return it; }
function tkCorrView(it){ const same=!it.better||norm(it.better)===norm(it.said);
  return `<div style="font-size:var(--fs-sub)">${same?`<p>✅ ${t("tk_ai_ok")}</p>`:`<p><b>${t("tk_better")}</b> <span ${tlAttr(it.lang)}>${lvDiff(it.said,it.better)}</span></p>`}
   ${it.errors&&it.errors.length?`<ul class="list">${it.errors.map(e=>`<li><s>${esc(e.was||"")}</s> → <b ${tlAttr(it.lang)}>${esc(e.fix||"")}</b>${e.why?` <span class="muted">– ${esc(e.why)}</span>`:""}</li>`).join("")}</ul>`:""}
   ${it.aiTip?`<p class="muted">💡 ${esc(it.aiTip)}</p>`:""}</div>`; }
function tkSaveBtn(text,it,lab){ const b=el("button",{class:"b sm alt"},pbHas(text,it.lang)?"⭐ "+t("tk_saved"):"☆ "+(lab||t("tk_save"))); b.onclick=()=>{ if(pbAdd(text,it.lang,it.ctx,it.src)) toast("⭐ "+t("tk_saved")); b.textContent="⭐ "+t("tk_saved"); b.disabled=true; }; if(pbHas(text,it.lang)) b.disabled=true; return b; }
// per-answer row: "✍️ Correct my wording" (only shown when an AI engine is available) + save model phrase
function tkFixRow(host,it){ if(!host||!it) return; const row=el("div",{class:"row",style:"margin-top:6px;flex-wrap:wrap;gap:6px"}), out=el("div",{}); host.append(row,out);
  if(it.model) row.append(tkSaveBtn(it.model,it,t("tk_save_model")));
  if(it.said&&it.said.split(/\s+/).length>=3) tkEngine().then(k=>{ if(!k||!row.isConnected) return; const b=el("button",{class:"b sm"},"✍️ "+t("tk_ai")); row.prepend(b);
    b.onclick=async()=>{ b.disabled=true; b.textContent="⏳ "+t("tk_ai_busy"); try{ await tkCorrect(it); out.innerHTML=`<div class="card flat" style="margin-top:6px;border-left:3px solid var(--accent)">${tkCorrView(it)}</div>`; if(it.better&&norm(it.better)!==norm(it.said)) out.firstChild.append(tkSaveBtn(it.better,it)); b.remove(); }
      catch(e){ b.disabled=false; b.textContent="✍️ "+t("tk_ai"); out.innerHTML=`<p class="muted">${t("tk_ai_fail")}</p>`; } }; }); }
// end-of-session summary: what to take away, ready to save to the phrase bank
function tkPanel(host,items,{before}={}){ if(!host) return; items=(items||[]).filter(x=>x&&(x.said||x.model)); if(!items.length) return;
  const weak=items.filter(x=>x.score==null||x.score<80||(x.better&&norm(x.better)!==norm(x.said||""))).sort((a,b)=>(a.score??50)-(b.score??50)).slice(0,6);
  const tipCount={}; items.forEach(x=>(x.tips||[]).forEach(tp=>{ tipCount[tp]=(tipCount[tp]||0)+1; }));
  const pats=Object.entries(tipCount).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const card=el("div",{class:"card flat tk-panel",style:"margin-top:10px;border-left:4px solid var(--accent)"});
  card.innerHTML=`<h3 style="margin:0 0 4px">📌 ${t("tk_title")}</h3>
   ${pats.length?`<p style="margin:4px 0"><b>${t("tk_patterns")}</b></p><ul class="list">${pats.map(([k,n])=>`<li>${esc(k)}${n>1?` <span class="tag">${n}×</span>`:""}</li>`).join("")}</ul>`:""}
   ${weak.length?`<p style="margin:8px 0 2px"><b>${t("tk_phrases")}</b></p><div data-l></div>`:`<p class="muted">${t("tk_allgood")}</p>`}
   <div class="row" style="margin-top:6px;flex-wrap:wrap;gap:6px" data-b></div>`;
  const list=card.querySelector("[data-l]");
  const drawIt=(x,div)=>{ const best=x.better&&norm(x.better)!==norm(x.said||"")?x.better:x.model;
    div.innerHTML=`${x.ctx?`<p class="muted" style="margin:2px 0;font-size:var(--fs-foot)">${esc(x.ctx)}</p>`:""}${x.said?`<p style="margin:2px 0"><span class="muted">${t("tk_you")}</span> <span ${tlAttr(x.lang)}>${esc(x.said)}</span>${x.score!=null?` <b class="muted">· ${x.score}</b>`:""}</p>`:""}
     ${x.errors?tkCorrView(x):best?`<p style="margin:2px 0"><span class="muted">${x.better?t("tk_better"):t("tk_model")}</span> <span ${tlAttr(x.lang)}>${esc(best)}</span></p>`:""}<div class="row" style="gap:6px;flex-wrap:wrap" data-a></div>`;
    const a=div.querySelector("[data-a]"); if(best){ const sp=el("button",{class:"b sm alt","aria-label":t("hig_play")},"🔊"); sp.onclick=()=>speak(best,x.lang,null,0.95,"model"); a.append(sp,tkSaveBtn(best,x)); }
    if(x.errors&&x.model&&x.model!==x.better) a.append(tkSaveBtn(x.model,x,t("tk_save_model"))); };
  if(list) weak.forEach(x=>{ const div=el("div",{style:"padding:6px 0;border-bottom:1px solid var(--sep)"}); drawIt(x,div); list.append(div); x._div=div; });
  const bar=card.querySelector("[data-b]");
  if(weak.length){ const all=el("button",{class:"b sm"},"⭐ "+t("tk_saveall")); all.onclick=()=>{ let n=0; weak.forEach(x=>{ const best=x.better&&norm(x.better)!==norm(x.said||"")?x.better:x.model; if(best&&pbAdd(best,x.lang,x.ctx,x.src)) n++; }); toast("⭐ "+t("tk_saved_n",{n})); all.disabled=true; card.querySelectorAll("[data-a] button:not([aria-label])").forEach(b=>{ b.textContent="⭐ "+t("tk_saved"); b.disabled=true; }); }; bar.append(all);
    const todo=weak.filter(x=>x.said&&x.said.split(/\s+/).length>=3&&!x.errors);
    if(todo.length) tkEngine().then(k=>{ if(!k||!card.isConnected) return; const b=el("button",{class:"b sm alt"},"✍️ "+t("tk_ai_all")); bar.prepend(b);
      b.onclick=async()=>{ b.disabled=true; let k2=0; for(const x of todo){ b.textContent=`⏳ ${++k2}/${todo.length}`; try{ await tkCorrect(x); drawIt(x,x._div); }catch(e){} } b.remove(); }; }); }
  if(pb().length||weak.length){ const go=el("button",{class:"b sm alt"},"→ "+t("pb_title")); go.onclick=()=>{ show("today"); setTimeout(()=>scrollToId("pbCard"),50); }; bar.append(go); }
  if(before&&before.parentNode===host) host.insertBefore(card,before); else host.append(card); }

/* ---------- hooks into the existing trainers ---------- */
// classic scene conversations
{ const _tr=turnResult; turnResult=function(res,take){ _tr.apply(this,arguments); try{ const A=ATT; if(!A||!A.res[turnData().ti]) return; const d=turnData(), r=A.res[d.ti];
    const tips=[]; if(r.hits) d.groups.forEach((g,k)=>{ if(!r.hits[k]) tips.push(t("tk_missed",{k:g[0].trim()})); }); if(r.fillers&&r.fillers.length) tips.push(t("fb_fillers",{w:r.fillers.join(", ")}));
    const it=tkAdd({src:"talk",lang:A.lang,ctx:d.partner,said:r.text||"",model:d.model,score:r.score,tips}); tkFixRow($("#answerBox"),it); }catch(e){} };
  const _fa=finishAttempt; finishAttempt=function(){ _fa.apply(this,arguments); try{ tkPanel($("#cpBody"),tkTake("talk"),{before:$("#resBtns")}); }catch(e){} }; }
// live conversation: keep the AI's better versions/tips, summarise at the end
{  const _el=endLive; endLive=function(chat){ _el.apply(this,arguments); try{ tkPanel(chat.querySelector("[data-in]"),tkTake("live")); }catch(e){} }; }

/* ---------- texts ---------- */
Object.assign(T.en,{tk_title:"Your takeaways",tk_patterns:"What came up most",tk_phrases:"Phrases worth keeping",tk_allgood:"Nothing to fix – well done!",tk_you:"You:",tk_better:"Better:",tk_model:"Model:",tk_save:"Save phrase",tk_save_model:"Save model answer",tk_saved:"Saved",tk_saved_n:"{n} phrases saved to your phrase bank",tk_saveall:"Save all to phrase bank",tk_ai:"Correct my wording (AI)",tk_ai_all:"Correct all my sentences (AI)",tk_ai_busy:"checking…",tk_ai_fail:"The AI correction is not available right now – check your connection or the AI settings in “Live conversation”.",tk_ai_ok:"Correct and natural – nothing to change.",tk_missed:"Missing point: {k}",
 pb_title:"Phrase bank",pb_desc:"Phrases you saved from your sessions – reviewed at growing intervals (1, 3, 7, 16, 35, 90 days) so they become automatic. Say each one from memory.",pb_due:"{n} phrases due for review",pb_none:"Nothing due.",pb_next:"Next review: {d}.",pb_review:"Review phrases",pb_list:"All phrases",pb_empty:"No phrases yet – save them from the takeaways after a session or add your own.",pb_add:"Add",pb_add_ph:"Add a phrase you want to own…",pb_del:"Delete",pb_task:"Say the phrase from memory – the first letters are your cue.",pb_say:"Say it",pb_show:"Show",pb_knew:"I knew it",pb_again:"Not yet",pb_acc:"{p} % of the words matched",pb_done:"{k} of {n} phrases recalled. The others come back tomorrow.",pb_src_talk:"conversation",pb_src_live:"live conversation",pb_src_flow:"speak spontaneously",pb_src_board:"board",pb_src_own:"own"});
Object.assign(T.de,{tk_title:"Deine Erkenntnisse",tk_patterns:"Was am häufigsten auffiel",tk_phrases:"Formulierungen zum Merken",tk_allgood:"Nichts zu verbessern – sehr gut!",tk_you:"Du:",tk_better:"Besser:",tk_model:"Muster:",tk_save:"Formulierung merken",tk_save_model:"Musterantwort merken",tk_saved:"Gemerkt",tk_saved_n:"{n} Formulierungen in deiner Phrasenbank gespeichert",tk_saveall:"Alle in die Phrasenbank",tk_ai:"Formulierung korrigieren (KI)",tk_ai_all:"Alle Sätze korrigieren (KI)",tk_ai_busy:"prüfe…",tk_ai_fail:"Die KI-Korrektur ist gerade nicht verfügbar – prüfe die Verbindung oder die KI-Einstellungen unter „Live-Gespräch“.",tk_ai_ok:"Korrekt und natürlich – nichts zu ändern.",tk_missed:"Fehlender Punkt: {k}",
 pb_title:"Phrasenbank",pb_desc:"Formulierungen, die du aus deinen Übungen gespeichert hast – in wachsenden Abständen wiederholt (1, 3, 7, 16, 35, 90 Tage), bis sie automatisch sitzen. Sprich jede aus dem Gedächtnis.",pb_due:"{n} Formulierungen zur Wiederholung fällig",pb_none:"Nichts fällig.",pb_next:"Nächste Wiederholung: {d}.",pb_review:"Formulierungen wiederholen",pb_list:"Alle Formulierungen",pb_empty:"Noch keine Formulierungen – speichere sie nach einer Übung aus den Erkenntnissen oder füge eigene hinzu.",pb_add:"Hinzufügen",pb_add_ph:"Formulierung, die du beherrschen willst…",pb_del:"Löschen",pb_task:"Sprich die Formulierung aus dem Gedächtnis – die Anfangsbuchstaben helfen dir.",pb_say:"Sprechen",pb_show:"Zeigen",pb_knew:"Gewusst",pb_again:"Noch nicht",pb_acc:"{p} % der Wörter stimmten",pb_done:"{k} von {n} Formulierungen abgerufen. Die anderen kommen morgen wieder.",pb_src_talk:"Gespräch",pb_src_live:"Live-Gespräch",pb_src_flow:"Spontan sprechen",pb_src_board:"Vorstand",pb_src_own:"eigene"});
Object.assign(T.fr,{tk_title:"Ce qu'il faut retenir",tk_patterns:"Ce qui revient le plus",tk_phrases:"Formulations à retenir",tk_allgood:"Rien à corriger – bravo !",tk_you:"Vous :",tk_better:"Mieux :",tk_model:"Modèle :",tk_save:"Retenir la formulation",tk_save_model:"Retenir la réponse modèle",tk_saved:"Retenue",tk_saved_n:"{n} formulations ajoutées à votre banque de phrases",tk_saveall:"Tout ajouter à la banque de phrases",tk_ai:"Corriger ma formulation (IA)",tk_ai_all:"Corriger toutes mes phrases (IA)",tk_ai_busy:"vérification…",tk_ai_fail:"La correction par IA n'est pas disponible pour le moment – vérifiez la connexion ou les réglages IA dans « Conversation en direct ».",tk_ai_ok:"Correct et naturel – rien à changer.",tk_missed:"Point manquant : {k}",
 pb_title:"Banque de phrases",pb_desc:"Les formulations enregistrées pendant vos séances – révisées à intervalles croissants (1, 3, 7, 16, 35, 90 jours) jusqu'à devenir automatiques. Dites chacune de mémoire.",pb_due:"{n} formulations à réviser",pb_none:"Rien à réviser.",pb_next:"Prochaine révision : {d}.",pb_review:"Réviser les formulations",pb_list:"Toutes les formulations",pb_empty:"Aucune formulation pour l'instant – enregistrez-les depuis le bilan d'une séance ou ajoutez les vôtres.",pb_add:"Ajouter",pb_add_ph:"Une formulation à maîtriser…",pb_del:"Supprimer",pb_task:"Dites la formulation de mémoire – les premières lettres vous aident.",pb_say:"Dire",pb_show:"Afficher",pb_knew:"Je savais",pb_again:"Pas encore",pb_acc:"{p} % des mots correspondent",pb_done:"{k} formulations sur {n} retrouvées. Les autres reviennent demain.",pb_src_talk:"conversation",pb_src_live:"conversation en direct",pb_src_flow:"parler spontanément",pb_src_board:"conseil",pb_src_own:"personnelle"});
