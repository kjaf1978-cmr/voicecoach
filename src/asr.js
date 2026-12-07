/* ================= v6.6 Phase 2: on-device Whisper speech recognition (Transformers.js + ONNX Runtime Web) ================= */
const ASR={st:"idle",prog:0,files:{},w:null,device:null,err:null,q:new Map(),id:0,bench:false,busy:0,ready:null};
const ASR_MODELS={tiny:{id:"onnx-community/whisper-tiny",mb:"≈ 40–120"},base:{id:"onnx-community/whisper-base",mb:"≈ 80–220"},small:{id:"onnx-community/whisper-small",mb:"≈ 250–600"}};
const ASR_LANG={en:"english",de:"german",fr:"french"};
function asrCfg(){ SET.asr=SET.asr||{mode:"phone",model:"base",dl:false}; return SET.asr; }
function asrAvail(){ const c=asrCfg(); return !!(c.dl&&c.mode!=="phone"); }
async function asrBase(){ if(ASR.base) return ASR.base;
  const local=/^https?:/.test(location.href)?new URL("tjs/",location.href).href:null;
  for(const b of [local,"https://kjaf1978-cmr.github.io/voicecoach/tjs/"].filter(Boolean)){ try{ const r=await fetch(b+"transformers.min.js",{method:"HEAD",cache:"no-store"}); if(r.ok&&!/text\/html/.test(r.headers.get("content-type")||"")) return ASR.base=b; }catch(e){} }
  return null; }
const ASR_WORKER=`let tr=null,pipe=null;
self.onmessage=async e=>{ const m=e.data;
 try{
  if(m.type==="probe"){ tr=tr||await import(m.base+"transformers.min.js"); self.postMessage({type:"probe",v:tr.env.version}); return; }
  if(m.type==="load"){ tr=tr||await import(m.base+"transformers.min.js"); const {pipeline,env}=tr; env.allowLocalModels=false; env.useBrowserCache=true;
    env.backends.onnx.wasm.wasmPaths=m.base; env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||2):1;
    const cb=p=>self.postMessage({type:"prog",p:{status:p.status,file:p.file,loaded:p.loaded,total:p.total,progress:p.progress}});
    let device=m.device;
    try{ pipe=await pipeline("automatic-speech-recognition",m.model,{device,dtype:device==="webgpu"?{encoder_model:"fp32",decoder_model_merged:"q4"}:"q8",progress_callback:cb}); }
    catch(err){ if(device!=="webgpu") throw err; device="wasm"; pipe=await pipeline("automatic-speech-recognition",m.model,{device,dtype:"q8",progress_callback:cb}); }
    // warm-up so the first real transcription is not slowed down by shader/kernel compilation
    try{ await pipe(new Float32Array(16000),{language:"english",task:"transcribe"}); }catch(e){}
    self.postMessage({type:"ready",device}); return; }
  if(m.type==="run"){ const t0=performance.now(); const out=await pipe(m.pcm,{language:m.lang,task:"transcribe",chunk_length_s:30,stride_length_s:5}); self.postMessage({type:"done",id:m.id,text:String(out&&out.text||"").trim(),ms:performance.now()-t0}); }
 }catch(err){ self.postMessage({type:"err",id:m.id,err:String(err&&err.message||err)}); } };`;
function asrWorker(){ if(ASR.w) return ASR.w; const w=new Worker(URL.createObjectURL(new Blob([ASR_WORKER],{type:"text/javascript"})),{type:"module"});
  w.onmessage=e=>{ const m=e.data;
    if(m.type==="prog"){ const p=m.p; if(p.file&&p.total){ ASR.files[p.file]={l:p.loaded||0,t:p.total}; const F=Object.values(ASR.files), L=F.reduce((a,x)=>a+x.l,0), T=F.reduce((a,x)=>a+x.t,0); ASR.prog=T?Math.round(100*L/T):0; ASR.mb=Math.round(T/1048576); asrUI(); } return; }
    if(m.type==="ready"){ ASR.st="ready"; ASR.device=m.device; ASR.err=null; const c=asrCfg(); if(!c.dl){ c.dl=true; if(c.mode==="phone") c.mode="auto"; } c.device=m.device; save(); ASR._res&&ASR._res(true); asrUI(); return; }
    if(m.type==="probe"){ ASR._probe&&ASR._probe(m.v); return; }
    const q=ASR.q.get(m.id);
    if(m.type==="done"&&q){ ASR.q.delete(m.id); q.res({text:m.text,ms:m.ms}); }
    if(m.type==="err"){ if(q){ ASR.q.delete(m.id); q.rej(new Error(m.err)); } else { ASR.st="error"; ASR.err=m.err; ASR._res&&ASR._res(false); asrUI(); } } };
  w.onerror=e=>{ ASR.st="error"; ASR.err=String(e.message||"worker"); ASR._res&&ASR._res(false); asrUI(); };
  return ASR.w=w; }
async function asrLoad(){ if(ASR.st==="ready") return true; if(ASR.ready) return ASR.ready;
  ASR.ready=(async()=>{ const base=await asrBase(); if(!base){ ASR.st="error"; ASR.err="nobase"; asrUI(); return false; }
    let device="wasm"; try{ if(navigator.gpu){ const a=await navigator.gpu.requestAdapter(); if(a) device="webgpu"; } }catch(e){}
    ASR.st="loading"; ASR.prog=0; ASR.files={}; asrUI();
    const ok=await new Promise(res=>{ ASR._res=res; asrWorker().postMessage({type:"load",base,model:ASR_MODELS[asrCfg().model||"base"].id,device}); });
    ASR._res=null; if(!ok){ ASR.ready=null; try{ ASR.w.terminate(); }catch(e){} ASR.w=null; } return ok; })();
  return ASR.ready; }
async function asrRun(pcm,lang,{timeout}={}){ if(!(await asrLoad())) return null; const id=++ASR.id, ms=timeout||Math.max(20000,pcm.length/16000*6000);
  ASR.busy++; asrBusyUI();
  try{ return await Promise.race([new Promise((res,rej)=>{ ASR.q.set(id,{res,rej}); ASR.w.postMessage({type:"run",id,pcm,lang:ASR_LANG[lang]||"english"}); }),new Promise(r=>setTimeout(()=>r(null),ms))]); }
  finally{ ASR.busy--; asrBusyUI(); } }
function asrOnset(pcm){ const db=frameDb(pcm); if(!db.length) return {first:null,last:null}; const floor=pctl(db,0.1), thr=Math.max(floor+12,pctl(db,0.95)-25);
  let f=-1,l=-1; for(let i=0;i<db.length;i++) if(db[i]>thr){ if(f<0) f=i; l=i; } return {first:f<0?null:f*0.01,last:l<0?null:l*0.01}; }
async function asrClear(){ try{ await caches.delete("transformers-cache"); }catch(e){} try{ ASR.w&&ASR.w.terminate(); }catch(e){} ASR.w=null; ASR.st="idle"; ASR.ready=null; ASR.device=null; const c=asrCfg(); c.dl=false; c.mode="phone"; save(); asrUI(); }
function asrBusyUI(){ let b=document.getElementById("asrBusy"); if(!ASR.busy){ if(b) b.remove(); return; }
  if(!b){ b=el("div",{id:"asrBusy",role:"status",style:"position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 64px);transform:translateX(-50%);z-index:60;background:var(--ink);color:var(--bg);padding:6px 14px;border-radius:999px;font-size:var(--fs-foot);box-shadow:0 4px 16px rgba(0,0,0,.2)"}); document.body.append(b); }
  b.textContent="📝 "+t("asr_busy"); }

/* ---------- hook: every recording with speech recognition can be (re)transcribed by Whisper ---------- */
{ const _st=startTake; startTake=async function(o){ const h=await _st.apply(this,arguments); const lang=o&&o.lang; if(!lang||ASR.bench) return h; const _stop=h.stop.bind(h);
    h.stop=async function(){ const r=await _stop(); try{ await asrApply(r,lang); }catch(e){} return r; }; return h; }; }
async function asrApply(r,lang){ const c=asrCfg(); if(!r||!r.sr||!asrAvail()||!r.pcm||r.pcm.length<16000*0.4) return;
  const need=c.mode==="whisper"||!r.sr.text||srBroken||!navigator.onLine; if(!need) return;
  const res=await asrRun(r.pcm,lang); if(!res||!res.text) return;
  const sr=r.sr; sr.phone=sr.text; sr.text=res.text.replace(/^[\s.…]+|\s+$/g,""); sr.engine="whisper"; sr.ms=res.ms; sr.err=null;
  if(sr.first==null||!sr.phone){ const o=asrOnset(r.pcm); sr.first=o.first; sr.last=o.last; } }

/* ---------- recognition check: phone vs Whisper on the same recordings ---------- */
function asrWER(ref,hyp){ const a=norm(ref).split(" ").filter(Boolean), b=norm(hyp||"").split(" ").filter(Boolean); if(!a.length) return null;
  const d=Array.from({length:a.length+1},(_,i)=>{ const r=new Array(b.length+1).fill(0); r[0]=i; return r; }); for(let j=0;j<=b.length;j++) d[0][j]=j;
  for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return Math.min(1,d[a.length][b.length]/a.length); }
function asrSentences(lang){ const s=[]; try{ (BD_PRES[lang]||[]).forEach(x=>s.push(...x.split(/(?<=[.!?])\s+/))); }catch(e){}
  try{ Object.values(PASSAGES[lang]).flat().forEach(p=>s.push(...String(p).split(/(?<=[.!?])\s+/))); }catch(e){}
  return [...new Set(s.map(x=>x.trim()).filter(x=>{ const n=x.split(/\s+/).length; return n>=5&&n<=18; }))]; }
function asrBenchStore(){ if(!store.asrBench) store.asrBench=[]; return store.asrBench; }
function asrBenchSum(lang){ const R=asrBenchStore().filter(x=>x.lang===lang&&x.wW!=null); if(!R.length) return null; const m=k=>R.reduce((a,x)=>a+(x[k]||0),0)/R.length;
  const rtf=R.reduce((a,x)=>a+x.ms/1000,0)/Math.max(0.1,R.reduce((a,x)=>a+x.dur,0));
  return {n:R.length,phone:Math.round(m("wP")*100),whisper:Math.round(m("wW")*100),sec:Math.round(m("ms")/100)/10,rtf:Math.round(rtf*100)/100,device:R[R.length-1].device,model:R[R.length-1].model}; }
function asrBench(){ const box=$("#asrCard"), lang=SET.tl, items=rndPick(asrSentences(lang),10); let i=0; ASR.run=true;
  const close=()=>{ ASR.run=null; ASR.bench=false; if(ASR.rec) ASR.rec.stop(); renderAsr(); };
  const draw=()=>{ const s=items[i]; box.innerHTML=`<div class="row"><h3 class="grow" style="margin:0">🎙️ ${t("asr_check")}</h3><button class="b sm alt" data-x>${t("cancel")}</button></div>
     <p class="muted">${t("fl_item",{i:i+1,n:items.length})} · ${langIn(lang)} · ${t("asr_check_how")}</p><div class="card flat" style="font-size:1.15rem" ${tlAttr(lang)}>${esc(s)}</div><div data-r style="margin-top:6px"></div><div data-o></div>`;
    box.querySelector("[data-x]").onclick=close; const r=box.querySelector("[data-r]");
    r.innerHTML=`<button class="b warm" style="width:100%" data-go>● ${t("asr_read")}</button>`;
    r.querySelector("[data-go]").onclick=()=>{ ASR.bench=true; beep(880,.08,.08);
      ASR.rec=flRecord(r,{max:20,silence:1.6,onDone:async res=>{ ASR.rec=null; ASR.bench=false; if(!res||!res.pcm){ r.innerHTML=`<div class="warnbox">${t("mic_fail")}</div>`; return; }
        const o=box.querySelector("[data-o]"); o.innerHTML=`<p>⏳ ${t("asr_busy")}</p>`; const phone=(res.sr&&res.sr.text)||"";
        const w=await asrRun(res.pcm,lang).catch(()=>null); const dur=res.pcm.length/16000;
        const rec={d:today(),lang,model:asrCfg().model,device:ASR.device,dur:Math.round(dur*10)/10,wP:asrWER(s,phone),wW:w?asrWER(s,w.text):null,ms:w?Math.round(w.ms):null,ref:s,p:phone,w:w?w.text:""};
        asrBenchStore().push(rec); if(asrBenchStore().length>300) asrBenchStore().shift(); save();
        const pc=x=>x==null?"–":Math.round(x*100)+" %";
        o.innerHTML=`<div class="card flat"><p style="margin:2px 0"><b>📱 ${t("asr_phone")}</b> · ${t("asr_err")} ${pc(rec.wP)}<br><span class="muted" ${tlAttr(lang)}>${esc(phone||"–")}</span></p>
          <p style="margin:6px 0 2px"><b>🧠 Whisper</b> · ${t("asr_err")} ${pc(rec.wW)}${rec.ms!=null?` · ${(rec.ms/1000).toFixed(1)} s`:""}<br><span class="muted" ${tlAttr(lang)}>${esc(rec.w||t("asr_fail_short"))}</span></p></div>
          <button class="b" style="width:100%;margin-top:6px" data-nx>${i+1<items.length?t("fl_next"):t("fl_finish")}</button>`;
        o.querySelector("[data-nx]").onclick=()=>{ i++; if(i<items.length) draw(); else { ASR.run=null; logSession(t("asr_check"),3); renderAsr(true); } }; }}); }; };
  draw(); }

/* ---------- UI (Progress tab) ---------- */
function asrUI(){ if(curView==="progress"&&!ASR.run) renderAsr(); }
function renderAsr(fresh){ const box=$("#asrCard"); if(!box||ASR.run) return; const c=asrCfg(), S=asrBenchSum(SET.tl), phoneOk=!!(typeof SR!=="undefined"&&SR&&!srBroken);
  const st=ASR.st==="loading"?`⏳ ${t("asr_loading",{p:ASR.prog,m:ASR.mb||"…"})}`:ASR.st==="ready"?`✅ ${t("asr_ready",{d:ASR.device==="webgpu"?"WebGPU":"WASM",m:c.model})}`:ASR.st==="error"?`⚠️ ${ASR.err==="nobase"?t("asr_nobase"):t("asr_error")} <span class="muted" style="font-size:var(--fs-cap)">${esc(ASR.err&&ASR.err!=="nobase"?ASR.err.slice(0,140):"")}</span>`:c.dl?`💾 ${t("asr_cached",{m:c.model})}`:t("asr_notdl");
  let verdict=""; if(S){ const better=S.whisper<=S.phone, fast=S.sec<=4; verdict=`<div class="${better&&fast?"okbox":"warnbox"}" style="margin-top:6px"><b>${t("asr_sum",{n:S.n,p:S.phone,w:S.whisper,s:S.sec,r:S.rtf})}</b><br>${better&&fast?t("asr_v_good"):!better?t("asr_v_worse"):t("asr_v_slow")}${S.n<30?"<br>"+t("asr_more",{k:30-S.n}):""}</div>`; }
  box.innerHTML=`<h2>🎙️ ${t("asr_title")}</h2><p class="muted">${t("asr_desc")}</p>
   <p style="font-size:var(--fs-sub);margin:4px 0">📱 ${t("asr_phone")}: <b>${phoneOk?t("asr_on"):t("asr_off")}</b></p>
   <p style="font-size:var(--fs-sub);margin:4px 0">🧠 Whisper: ${st}</p>
   ${ASR.st==="loading"?`<div class="bar" style="margin:6px 0"><i style="width:${ASR.prog}%"></i></div>`:""}
   <p style="margin:8px 0 2px"><b>${t("asr_model")}</b></p><div class="chips" data-m></div><p class="muted" style="font-size:var(--fs-cap);margin:2px 0">${t("asr_model_note",{m:ASR_MODELS[c.model||"base"].mb})}</p>
   ${ASR.st!=="ready"&&ASR.st!=="loading"?`<button class="b" style="width:100%;margin-top:6px" data-dl>⬇ ${c.dl?t("asr_load"):t("asr_dl")}</button>`:""}
   <p style="margin:10px 0 2px"><b>${t("asr_mode")}</b></p><div class="chips" data-mode></div><p class="muted" style="font-size:var(--fs-cap);margin:2px 0">${t("asr_mode_"+c.mode)}</p>
   ${verdict}
   <button class="b ${c.dl||ASR.st==="ready"?"":"alt"}" style="width:100%;margin-top:8px" data-ck ${c.dl||ASR.st==="ready"?"":"disabled"}>🎙️ ${t("asr_check")} (10)</button>
   ${c.dl?`<button class="b sm alt" style="margin-top:6px" data-clr>🗑 ${t("asr_clear")}</button>`:""}`;
  const q=s=>box.querySelector(s);
  chipSet(q("[data-m]"),Object.keys(ASR_MODELS).map(k=>[k,k]),c.model||"base",v=>{ if(v===c.model) return; c.model=v; c.dl=false; c.mode="phone"; save(); try{ ASR.w&&ASR.w.terminate(); }catch(e){} ASR.w=null; ASR.st="idle"; ASR.ready=null; renderAsr(); });
  chipSet(q("[data-mode]"),[["phone",t("asr_m_phone")],["auto",t("asr_m_auto")],["whisper",t("asr_m_whisper")]],c.mode,v=>{ if(v!=="phone"&&!c.dl){ toast(t("asr_need_dl")); renderAsr(); return; } c.mode=v; save(); renderAsr(); });
  if(q("[data-dl]")) q("[data-dl]").onclick=()=>{ asrLoad(); renderAsr(); };
  if(q("[data-ck]")) q("[data-ck]").onclick=()=>asrBench();
  if(q("[data-clr]")) q("[data-clr]").onclick=()=>asrClear(); }
// warm the model in the background after start if the user already downloaded it
setTimeout(()=>{ try{ if(asrAvail()) asrLoad(); }catch(e){} },6000);

Object.assign(T.en,{asr_title:"Speech recognition",asr_desc:"The app turns your speech into text to score content, fillers and clarity. Besides your phone's built-in recognition you can download Whisper (an open speech-recognition model by OpenAI) once; it then runs entirely on the phone – offline, and more tolerant of accents.",asr_phone:"Phone recognition",asr_on:"available",asr_off:"not available",
 asr_notdl:"not downloaded",asr_loading:"downloading / starting… {p} % of {m} MB",asr_ready:"ready on this phone ({d}, model {m})",asr_cached:"downloaded (model {m}) – starts on first use",asr_error:"could not start",asr_nobase:"only available in the installed app (GitHub Pages version), not inside the preview",
 asr_model:"Model size",asr_model_note:"Download {m} MB once (Wi-Fi recommended). tiny = fastest, base = balanced, small = most accurate but slow on the phone's processor.",asr_dl:"Download Whisper",asr_load:"Start Whisper",asr_clear:"Delete downloaded model",asr_need_dl:"Download Whisper first.",
 asr_mode:"Use",asr_m_phone:"Phone only",asr_m_auto:"Automatic",asr_m_whisper:"Always Whisper",asr_mode_phone:"Only the phone's recognition (needs an internet connection on most phones).",asr_mode_auto:"Phone recognition first; Whisper takes over when the phone returns nothing, fails, or you are offline.",asr_mode_whisper:"Every recording is transcribed by Whisper (a few seconds of processing after each answer).",
 asr_busy:"Transcribing…",asr_check:"Recognition check",asr_check_how:"read the sentence aloud; both engines transcribe the same recording",asr_read:"Read aloud",asr_err:"word errors",asr_fail_short:"(no result)",
 asr_sum:"{n} recordings · word errors: phone {p} %, Whisper {w} % · Whisper {s} s per recording (×{r} of speaking time)",asr_v_good:"Whisper is at least as accurate and fast enough – “Automatic” or “Always Whisper” is recommended.",asr_v_worse:"Whisper makes more errors than the phone here – keep “Phone only” or “Automatic”, or try a larger model.",asr_v_slow:"Whisper is accurate but slow on this phone – use “Automatic” (only as a fallback) or a smaller model.",asr_more:"Record {k} more sentences for a reliable comparison (target: 30)."});
Object.assign(T.de,{asr_title:"Spracherkennung",asr_desc:"Die App wandelt deine Sprache in Text um, um Inhalt, Füllwörter und Deutlichkeit zu bewerten. Neben der eingebauten Erkennung des Telefons kannst du einmalig Whisper herunterladen (ein offenes Spracherkennungsmodell von OpenAI); es läuft dann vollständig auf dem Telefon – offline und toleranter gegenüber Akzenten.",asr_phone:"Erkennung des Telefons",asr_on:"verfügbar",asr_off:"nicht verfügbar",
 asr_notdl:"nicht heruntergeladen",asr_loading:"Download / Start… {p} % von {m} MB",asr_ready:"bereit auf diesem Telefon ({d}, Modell {m})",asr_cached:"heruntergeladen (Modell {m}) – startet bei der ersten Nutzung",asr_error:"konnte nicht starten",asr_nobase:"nur in der installierten App (GitHub-Pages-Version) verfügbar, nicht in der Vorschau",
 asr_model:"Modellgröße",asr_model_note:"Einmaliger Download von {m} MB (WLAN empfohlen). tiny = am schnellsten, base = ausgewogen, small = am genauesten, aber langsam auf dem Prozessor des Telefons.",asr_dl:"Whisper herunterladen",asr_load:"Whisper starten",asr_clear:"Heruntergeladenes Modell löschen",asr_need_dl:"Lade zuerst Whisper herunter.",
 asr_mode:"Verwenden",asr_m_phone:"Nur Telefon",asr_m_auto:"Automatisch",asr_m_whisper:"Immer Whisper",asr_mode_phone:"Nur die Erkennung des Telefons (braucht auf den meisten Telefonen Internet).",asr_mode_auto:"Zuerst die Erkennung des Telefons; Whisper übernimmt, wenn das Telefon nichts liefert, ausfällt oder du offline bist.",asr_mode_whisper:"Jede Aufnahme wird von Whisper umgeschrieben (nach jeder Antwort einige Sekunden Verarbeitung).",
 asr_busy:"Wird umgeschrieben…",asr_check:"Erkennungs-Check",asr_check_how:"lies den Satz laut vor; beide Verfahren schreiben dieselbe Aufnahme um",asr_read:"Vorlesen",asr_err:"Wortfehler",asr_fail_short:"(kein Ergebnis)",
 asr_sum:"{n} Aufnahmen · Wortfehler: Telefon {p} %, Whisper {w} % · Whisper {s} s pro Aufnahme (×{r} der Sprechzeit)",asr_v_good:"Whisper ist mindestens so genau und schnell genug – „Automatisch“ oder „Immer Whisper“ wird empfohlen.",asr_v_worse:"Whisper macht hier mehr Fehler als das Telefon – bleib bei „Nur Telefon“ oder „Automatisch“, oder probiere ein größeres Modell.",asr_v_slow:"Whisper ist genau, aber auf diesem Telefon langsam – nutze „Automatisch“ (nur als Ersatz) oder ein kleineres Modell.",asr_more:"Nimm noch {k} Sätze auf für einen verlässlichen Vergleich (Ziel: 30)."});
Object.assign(T.fr,{asr_title:"Reconnaissance vocale",asr_desc:"L'application transforme votre parole en texte pour évaluer le contenu, les mots de remplissage et la netteté. En plus de la reconnaissance intégrée du téléphone, vous pouvez télécharger une fois Whisper (un modèle ouvert de reconnaissance vocale d'OpenAI) ; il fonctionne alors entièrement sur le téléphone – hors ligne et plus tolérant aux accents.",asr_phone:"Reconnaissance du téléphone",asr_on:"disponible",asr_off:"non disponible",
 asr_notdl:"non téléchargé",asr_loading:"téléchargement / démarrage… {p} % de {m} Mo",asr_ready:"prêt sur ce téléphone ({d}, modèle {m})",asr_cached:"téléchargé (modèle {m}) – démarre à la première utilisation",asr_error:"impossible de démarrer",asr_nobase:"disponible uniquement dans l'application installée (version GitHub Pages), pas dans l'aperçu",
 asr_model:"Taille du modèle",asr_model_note:"Téléchargement unique de {m} Mo (Wi-Fi conseillé). tiny = le plus rapide, base = équilibré, small = le plus précis mais lent sur le processeur du téléphone.",asr_dl:"Télécharger Whisper",asr_load:"Démarrer Whisper",asr_clear:"Supprimer le modèle téléchargé",asr_need_dl:"Téléchargez d'abord Whisper.",
 asr_mode:"Utiliser",asr_m_phone:"Téléphone seul",asr_m_auto:"Automatique",asr_m_whisper:"Toujours Whisper",asr_mode_phone:"Uniquement la reconnaissance du téléphone (nécessite Internet sur la plupart des téléphones).",asr_mode_auto:"D'abord le téléphone ; Whisper prend le relais quand le téléphone ne renvoie rien, échoue ou que vous êtes hors ligne.",asr_mode_whisper:"Chaque enregistrement est transcrit par Whisper (quelques secondes de traitement après chaque réponse).",
 asr_busy:"Transcription…",asr_check:"Test de reconnaissance",asr_check_how:"lisez la phrase à voix haute ; les deux moteurs transcrivent le même enregistrement",asr_read:"Lire à voix haute",asr_err:"erreurs de mots",asr_fail_short:"(aucun résultat)",
 asr_sum:"{n} enregistrements · erreurs de mots : téléphone {p} %, Whisper {w} % · Whisper {s} s par enregistrement (×{r} du temps de parole)",asr_v_good:"Whisper est au moins aussi précis et assez rapide – « Automatique » ou « Toujours Whisper » est recommandé.",asr_v_worse:"Whisper fait ici plus d'erreurs que le téléphone – gardez « Téléphone seul » ou « Automatique », ou essayez un modèle plus grand.",asr_v_slow:"Whisper est précis mais lent sur ce téléphone – utilisez « Automatique » (seulement en secours) ou un modèle plus petit.",asr_more:"Enregistrez encore {k} phrases pour une comparaison fiable (objectif : 30)."});
