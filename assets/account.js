/* 👤 구글 로그인 (선택) — 로그인하면 개인 기록이 내 구글 계정에 저장돼서
   휴대폰·노트북·카톡/크롬 어디서 열어도 같은 기록을 이어서 볼 수 있어요.
   로그인하지 않으면 지금처럼 이 기기(브라우저)에만 저장돼요.
   저장 위치: Firestore users/{내 uid}/kv/{저장 이름} — 보안 규칙으로 나만 읽고 쓸 수 있어요. */
(function () {
  if (window.__siteAccount) return; window.__siteAccount = 1;
  const ROOT = (() => { try { return new URL("../", document.currentScript.src).href } catch (_) { return "/" } })();
  const CFG = { apiKey: "AIzaSyApRyYIDC1-c9OwtAaEKKM04L67UTSDAf4", authDomain: "chiyoung-church.firebaseapp.com", projectId: "chiyoung-church", storageBucket: "chiyoung-church.firebasestorage.app", messagingSenderId: "952146259627", appId: "1:952146259627:web:cd9d29c1b4cf0c5df411ee" };
  const V = "10.12.2";
  /* 계정에 저장하는 개인 기록 (방·게임 진행 상태나 화면 설정은 빼요) */
  const KEYS = ["thanks-v1", "gakkawo-v1", "gakkawo-bg", "confess-v1", "bmbti-v1", "bible-sheep", "bible-marks", "bible-mcolor", "bible-reader", "bible-lamb-fold",
    "copy-trees", "prayer-grapes", "meditations", "words-album", "words-hist", "lifestory", "brain-v1", "pcard-v1", "mindmap-v1", "cell4", "praise-worldcup-v1"];
  const PREFIX = ["copy-tx:"];
  const isSync = k => typeof k === "string" && (KEYS.includes(k) || PREFIX.some(p => k.indexOf(p) === 0));
  const LS = window.localStorage; let ok = true; try { LS.getItem("x") } catch (_) { ok = false }
  if (!ok) return;
  const rawSet = Storage.prototype.setItem, rawDel = Storage.prototype.removeItem;
  const META = "__syncMeta", ON = "__acctOn";
  const meta = () => { try { return JSON.parse(rawGet(META) || "{}") || {} } catch (_) { return {} } };
  function rawGet(k) { return Storage.prototype.getItem.call(LS, k) }
  const setMeta = m => { try { rawSet.call(LS, META, JSON.stringify(m)) } catch (_) { } };
  /* 기록이 바뀌면 시간을 적어 두고, 로그인 중이면 잠시 뒤 계정에 올려요 */
  const dirty = new Set(); let pushT = null;
  Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === LS && isSync(k)) { const m = meta(); m[k] = Date.now(); setMeta(m); dirty.add(k); schedule() } };
  Storage.prototype.removeItem = function (k) { rawDel.call(this, k); if (this === LS && isSync(k)) { const m = meta(); m[k] = Date.now(); setMeta(m); dirty.add(k); schedule() } };
  const schedule = () => { if (!USER) return; clearTimeout(pushT); pushT = setTimeout(push, 1500) };

  let FB = null, USER = null, DB = null, lastSync = 0, busy = false;
  const load = src => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("로그인 도구를 불러오지 못했어요")); document.head.appendChild(s) });
  async function sdk() {
    if (FB) return FB;
    if (!window.firebase) await load("https://cdn.jsdelivr.net/npm/firebase@" + V + "/firebase-app-compat.js");
    if (!firebase.auth) await load("https://cdn.jsdelivr.net/npm/firebase@" + V + "/firebase-auth-compat.js");
    if (!firebase.firestore) await load("https://cdn.jsdelivr.net/npm/firebase@" + V + "/firebase-firestore-compat.js");
    if (!firebase.apps.length) firebase.initializeApp(CFG);
    DB = firebase.firestore(); FB = firebase; return FB;
  }
  const col = () => DB.collection("users").doc(USER.uid).collection("kv");
  const docId = k => encodeURIComponent(k).replace(/\./g, "%2E");

  /* 계정 → 이 기기: 더 새 기록을 받아요. 이 기기 → 계정: 더 새 기록을 올려요 */
  async function pull(first) {
    if (!USER || busy) return false; busy = true; let changed = false;
    try {
      const snap = await col().get(), m = meta(), remote = {};
      snap.forEach(d => { const x = d.data(); if (x && typeof x.k === "string") remote[x.k] = x });
      for (const k in remote) {
        const r = remote[k], lt = m[k] || 0; if (!isSync(k) || !(r.t > lt)) continue;
        const cur = rawGet(k);
        if (r.del) { if (cur != null) { rawDel.call(LS, k); changed = true } }
        else if (cur !== r.v) {
          /* 이 기기에만 있던 기록을 덮기 전에 따로 보관해요 */
          if (cur != null && !m[k]) try { rawSet.call(LS, "__syncBackup:" + k, cur) } catch (_) { }
          try { rawSet.call(LS, k, r.v); changed = true } catch (_) { }
        }
        m[k] = r.t;
      }
      /* 계정에 없거나 이 기기가 더 새로운 기록은 올려요 */
      for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (!isSync(k)) continue; if (!m[k]) m[k] = Date.now(); const r = remote[k]; if (!r || m[k] > r.t) dirty.add(k) }
      for (const k in m) if (isSync(k) && rawGet(k) == null && remote[k] && !remote[k].del && m[k] > remote[k].t) dirty.add(k);
      setMeta(m); lastSync = Date.now();
    } catch (e) { busy = false; note(e); return false }
    busy = false; if (dirty.size) await push();
    paint(); return changed;
  }
  let warned = false;
  async function push() {
    if (!USER || !dirty.size) return; const keys = [...dirty]; dirty.clear(); const m = meta();
    try {
      const b = DB.batch();
      keys.forEach(k => { const v = rawGet(k), t = m[k] || Date.now(), ref = col().doc(docId(k));
        if (v == null) b.set(ref, { k, del: true, t }); else if (v.length > 900000) { if (!warned) { warned = true; toast("기록이 너무 커서 일부는 계정에 저장하지 못했어요") } } else b.set(ref, { k, v, t }) });
      await b.commit(); lastSync = Date.now(); paint();
    } catch (e) { keys.forEach(k => dirty.add(k)); note(e) }
  }
  function note(e) { const c = String(e && (e.code || e.message) || e); if (/permission/i.test(c)) toast("계정 저장소 설정이 아직 안 되어 있어요 (관리자에게 알려 주세요)"); else if (!navigator.onLine) toast("인터넷이 끊겨서 나중에 다시 저장할게요") }

  /* ---------- 로그인 · 로그아웃 ---------- */
  const inApp = () => /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB| Line\/|NAVER\(inapp|DaumApps|band\/|everytimeApp|Threads|; wv\)/i.test(navigator.userAgent);
  async function login() {
    if (inApp()) { toast("앱 안의 브라우저에서는 구글 로그인이 막혀 있어요. 크롬이나 사파리로 열어 주세요", 4200); return }
    try {
      await sdk(); const p = new FB.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
      try { await FB.auth().signInWithPopup(p); try { rawSet.call(LS, ON, "1") } catch (_) { } }
      catch (e) { if (/popup-blocked|operation-not-supported/.test(e.code || "")) { try { sessionStorage.setItem("acctRedirect", "1") } catch (_) { } await FB.auth().signInWithRedirect(p) } else if (!/popup-closed|cancelled-popup/.test(e.code || "")) throw e }
      start().catch(() => { });
    } catch (e) { toast(/unauthorized-domain|operation-not-allowed|configuration-not-found/.test(e.code || "") ? "이 주소에서는 아직 로그인을 쓸 수 없어요 (관리자 설정 필요)" : "로그인하지 못했어요. 잠시 뒤 다시 해 주세요", 4000) }
  }
  /* 로그아웃: 공용 기기라면 이 기기에 내려받은 내 기록도 지울 수 있어요 (계정에는 그대로 남아요) */
  async function logout(wipe) {
    if (!FB) return;
    if (!confirm(wipe ? "로그아웃하고 이 기기에서 내 기록을 지울까요? 구글 계정에는 그대로 남아서 다시 로그인하면 돌아와요." :"로그아웃할까요? 이 기기에 있는 기록은 그대로 남아요.")) return;
    try { if (dirty.size) await push() } catch (_) { }
    await FB.auth().signOut(); try { rawDel.call(LS, ON) } catch (_) { }
    if (wipe) {
      const ks = []; for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (isSync(k) || k === META || (k || "").indexOf("__syncBackup:") === 0) ks.push(k) }
      ks.forEach(k => { try { rawDel.call(LS, k) } catch (_) { } }); dirty.clear();
      toast("이 기기에서 내 기록을 지웠어요"); setTimeout(() => location.reload(), 900);
    }
  }
  let started = null;
  function start() { return started || (started = (async () => {
    await sdk();
    FB.auth().onAuthStateChanged(async u => {
      USER = u; paint();
      if (!u) { try { rawDel.call(LS, ON) } catch (_) { } return }
      try { rawSet.call(LS, ON, "1") } catch (_) { }
      memberPing(u); checkAdmin();
      const changed = await pull(true);
      /* 계정의 기록을 받았으면 화면을 한 번 새로 그려요 */
      if (changed) { let r = 0; try { r = +sessionStorage.getItem("acctReload") || 0 } catch (_) { } if (Date.now() - r > 15000) { try { sessionStorage.setItem("acctReload", String(Date.now())) } catch (_) { } location.reload() } }
    });
  })().catch(e => { started = null; throw e })) }
  /* 회원현황용: 이름·이메일·가입일·마지막 접속만 적어요 (관리자만 읽을 수 있어요). 하루 한 번 */
  async function memberPing(u) {
    const day = new Date().toISOString().slice(0, 10), k = "__memberPing:" + u.uid;
    try { if (rawGet(k) === day) return } catch (_) { }
    try {
      await DB.collection("members").doc(u.uid).set({ n: u.displayName || "", e: u.email || "", p: u.photoURL || "", c: Date.parse(u.metadata.creationTime) || Date.now(), l: Date.now(), v: FB.firestore.FieldValue.increment(1) }, { merge: true });
      rawSet.call(LS, k, day);
    } catch (_) { }
  }
  /* 관리자인지: 회원 명단을 읽을 수 있으면 관리자예요 (관리자 이메일은 Firebase 규칙에만 있어요) */
  let ADMIN = false;
  async function checkAdmin() { try { await DB.collection("members").limit(1).get(); ADMIN = true } catch (_) { ADMIN = false } paint() }
  /* 다른 기기에서 바뀐 기록: 이 화면으로 돌아오면 받아서 알려 줘요 */
  document.addEventListener("visibilitychange", async () => { if (document.visibilityState !== "visible" || !USER || Date.now() - lastSync < 20000) return; if (await pull()) toast("다른 기기의 기록을 받았어요 · 눌러서 새로 보기", 6000, () => location.reload()) });
  addEventListener("pagehide", () => { if (USER && dirty.size) push() });

  /* ---------- 화면: 오른쪽 아래 버튼 모음 맨 앞에 👤 ---------- */
  const css = `#acctBtn{width:42px;height:42px;border-radius:50%;border:2.5px solid #3b2f2a;background:#fff8e6;box-shadow:0 3px 0 #3b2f2a;cursor:pointer;padding:0;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;font-size:19px;position:relative}
#acctBtn img{width:100%;height:100%;object-fit:cover}#acctBtn .dot{position:absolute;right:1px;bottom:1px;width:10px;height:10px;border-radius:50%;background:#3f9a55;border:2px solid #fff}
@media (max-width:600px){#acctBtn{width:38px;height:38px;font-size:17px}}
#acctPop{position:fixed;right:12px;bottom:66px;z-index:9200;width:min(320px,calc(100vw - 24px));background:#fffaf0;border:3px solid #3b2f2a;border-radius:18px;box-shadow:0 8px 24px rgba(0,0,0,.25);padding:14px;font:15px/1.55 "Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#3b2f2a}
#acctPop h4{margin:0 0 6px;font:19px "Jua",sans-serif}#acctPop p{margin:0 0 10px;font-size:13.5px;color:#6b5a4c;word-break:keep-all}
#acctPop button{font:15px "Jua",sans-serif;border:2px solid #3b2f2a;border-radius:12px;padding:8px 12px;background:#fff;cursor:pointer;box-shadow:0 2px 0 #3b2f2a}
#acctPop .g{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;background:#fff}
#acctPop .me{display:flex;align-items:center;gap:10px;margin-bottom:8px}#acctPop .me img{width:44px;height:44px;border-radius:50%;border:2px solid #3b2f2a}
#acctPop .x{position:absolute;right:10px;top:6px;border:0;box-shadow:none;background:none;font-size:18px;padding:2px 6px}
#acctToast{position:fixed;left:50%;bottom:72px;transform:translateX(-50%);z-index:9300;background:#3b2f2a;color:#fff;padding:9px 14px;border-radius:12px;font:14px/1.5 "Jua","Apple SD Gothic Neo",sans-serif;max-width:90vw;text-align:center;cursor:default}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const G = '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  let tt; function toast(msg, ms, onClick) { let t = document.getElementById("acctToast"); if (!t) { t = document.createElement("div"); t.id = "acctToast"; document.body.appendChild(t) } t.textContent = msg; t.style.display = "block"; t.style.cursor = onClick ? "pointer" : "default"; t.onclick = onClick || null; clearTimeout(tt); tt = setTimeout(() => t.style.display = "none", ms || 3000) }
  const esc = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ago = t => { if (!t) return "아직"; const s = (Date.now() - t) / 1000; return s < 60 ? "방금" : s < 3600 ? Math.floor(s / 60) + "분 전" : Math.floor(s / 3600) + "시간 전" };
  function paint() {
    const b = document.getElementById("acctBtn"); if (b) { b.innerHTML = USER ? (USER.photoURL ? `<img src="${esc(USER.photoURL)}" alt="" referrerpolicy="no-referrer">` : "🙂") + '<span class="dot"></span>' : "👤"; b.title = USER ? (USER.displayName || "로그인됨") + " · 기록이 계정에 저장돼요" : "구글로 로그인하면 기록을 어느 기기에서든 이어 봐요"; b.setAttribute("aria-label", b.title) }
    const p = document.getElementById("acctPop"); if (p) fill(p);
  }
  function fill(p) {
    p.innerHTML = '<button class="x" aria-label="닫기">✕</button>' + (USER
      ? `<div class="me">${USER.photoURL ? `<img src="${esc(USER.photoURL)}" alt="" referrerpolicy="no-referrer">` : ""}<div><b>${esc(USER.displayName || "로그인됨")}</b><br><small>${esc(USER.email || "")}</small></div></div>
        <p>☁️ 감사일기·가까워톡·성경 읽기·묵상·작정기도·필사 같은 개인 기록이 이 구글 계정에 저장돼요.<br>마지막 저장: ${ago(lastSync)}</p>
        <div style="display:flex;gap:8px"><button data-a="sync" style="flex:1">🔄 지금 맞추기</button><button data-a="out">로그아웃</button></div>
        <button data-a="wipe" style="width:100%;margin-top:8px;font-size:13.5px;background:#fff4f0">🧹 로그아웃하고 이 기기에서 내 기록 지우기<br><small style="font-family:inherit;opacity:.75">교회·학교 공용 컴퓨터라면 눌러 주세요</small></button>${ADMIN ? `<a href="${ROOT}admin/" style="display:block;margin-top:8px;text-align:center;font:15px Jua,sans-serif;color:#fff;background:#2f6fb0;border:2px solid #3b2f2a;border-radius:12px;padding:8px;text-decoration:none">📊 회원현황 보기 (관리자)</a>` : ""}`
      : `<h4>👤 로그인 (선택)</h4><p>구글 계정으로 로그인하면 감사일기·가까워톡·성경 읽기·묵상 같은 <b>개인 기록이 계정에 저장</b>돼요. 휴대폰·노트북·다른 브라우저 어디서 열어도 같은 기록을 이어서 볼 수 있어요.<br>로그인하지 않아도 지금처럼 모두 쓸 수 있어요.</p>
        <p style="font-size:12.5px;background:#f3efe6;border-radius:10px;padding:7px 9px">🔒 저장된 기록은 로그인한 본인만 읽고 쓸 수 있어요. 사이트 관리자는 기록을 열어 보지 않고, 가입 현황(이름·이메일·가입일·마지막 접속일)만 확인해요. 죄 고백에 적은 글은 계정에도 저장되지 않아요.</p>
        <button class="g" data-a="in">${G} Google 계정으로 로그인</button>`);
    p.querySelector(".x").onclick = () => p.remove();
    p.querySelectorAll("[data-a]").forEach(x => x.onclick = async () => { const a = x.dataset.a;
      if (a === "in") { p.remove(); login() } else if (a === "out") { p.remove(); logout(false) } else if (a === "wipe") { p.remove(); logout(true) }
      else if (a === "sync") { x.disabled = true; x.textContent = "맞추는 중…"; const ch = await pull(); if (ch) { toast("계정의 기록을 받았어요 · 새로 볼게요"); setTimeout(() => location.reload(), 900) } else toast("모두 맞춰져 있어요") } });
  }
  function openPop() { let p = document.getElementById("acctPop"); if (p) { p.remove(); return } p = document.createElement("div"); p.id = "acctPop"; document.body.appendChild(p); fill(p);
    if (!FB && rawGet(ON)) start().catch(() => { }) }
  function mount() {
    if (document.getElementById("acctBtn")) return true; const nav = document.getElementById("siteNav"); if (!nav) return false;
    const b = document.createElement("button"); b.type = "button"; b.id = "acctBtn"; b.onclick = openPop; nav.insertBefore(b, nav.firstChild); paint(); return true;
  }
  if (!mount()) { const iv = setInterval(() => { if (mount()) clearInterval(iv) }, 200); setTimeout(() => clearInterval(iv), 10000) }
  /* 처음 온 사람에게 오른쪽 위에서 구글 로그인을 권해요 (나중에: 7일 뒤 다시 · 다시 보지 않기: 그만) */
  const NUDGE = "__acctNudge";
  function nudge() {
    if (USER || rawGet(ON) || inApp() || document.getElementById("acctNudge")) return;
    const n = rawGet(NUDGE); if (n === "never" || (n && Date.now() - (+n || 0) < 7 * 864e5)) return;
    if (/\/(admin|camp\/apply)\/?$/.test(location.pathname)) return;
    sdk().catch(() => { });   /* 누르자마자 로그인 창이 열리도록 미리 불러 둬요 */
    const c = document.createElement("div"); c.id = "acctNudge";
    c.innerHTML = `<button class="x" aria-label="닫기">✕</button><div class="hd">${G}<b>Google 계정으로 로그인할까요?</b></div>
      <p>감사일기·가까워톡·성경 읽기 같은 기록이 내 계정에 저장돼서, 휴대폰·노트북 어디서든 이어서 볼 수 있어요. 로그인하지 않아도 모두 쓸 수 있어요.</p>
      <button class="go">Google 계정으로 계속하기</button><div class="ft"><button data-n="later">나중에</button><button data-n="never">다시 보지 않기</button></div>`;
    document.body.appendChild(c); requestAnimationFrame(() => c.classList.add("on"));
    const close = v => { try { rawSet.call(LS, NUDGE, v) } catch (_) { } c.classList.remove("on"); setTimeout(() => c.remove(), 300) };
    c.querySelector(".x").onclick = () => close(String(Date.now()));
    c.querySelector('[data-n="later"]').onclick = () => close(String(Date.now()));
    c.querySelector('[data-n="never"]').onclick = () => close("never");
    c.querySelector(".go").onclick = () => { c.remove(); login() };
  }
  const nst = document.createElement("style"); nst.textContent = `#acctNudge{position:fixed;right:12px;top:calc(58px + env(safe-area-inset-top,0px));z-index:9150;width:min(330px,calc(100vw - 24px));background:#fff;border:2.5px solid #3b2f2a;border-radius:18px;box-shadow:0 10px 28px rgba(0,0,0,.22);padding:14px 14px 10px;font:14px/1.55 "Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#3b2f2a;opacity:0;transform:translateY(-10px);transition:opacity .3s,transform .3s}
#acctNudge.on{opacity:1;transform:none}
#acctNudge .hd{display:flex;align-items:center;gap:8px;margin-right:22px}#acctNudge .hd b{font:17px "Jua",sans-serif;font-weight:400}
#acctNudge p{margin:8px 0 10px;color:#6b5a4c;font-size:13.5px;word-break:keep-all}
#acctNudge .go{width:100%;font:16px "Jua",sans-serif;border:2px solid #3b2f2a;border-radius:12px;padding:9px;background:#2f6fb0;color:#fff;cursor:pointer;box-shadow:0 3px 0 #3b2f2a}
#acctNudge .ft{display:flex;justify-content:space-between;margin-top:8px}#acctNudge .ft button{border:0;background:none;color:#8a7a6a;font-size:13px;cursor:pointer;padding:4px 2px}
#acctNudge .x{position:absolute;right:8px;top:6px;border:0;background:none;font-size:17px;cursor:pointer;color:#8a7a6a}`;
  document.head.appendChild(nst);
  setTimeout(nudge, 1800);
  /* 전에 로그인했던 기기면 조용히 이어서 연결해요 */
  if (rawGet(ON)) start().catch(() => { });
  /* 리다이렉트 로그인에서 돌아온 경우 */
  else { let rd = false; try { rd = !!sessionStorage.getItem("acctRedirect") } catch (_) { } if (rd) { try { sessionStorage.removeItem("acctRedirect") } catch (_) { } start().catch(() => { }) } }
  /* 로그인 상태가 바뀔 때마다 알려 줘요 (회원현황 화면이 써요) */
  const ready = async cb => { await start(); FB.auth().onAuthStateChanged(cb) };
  window.__acct = { ready, login, logout, pull, push, isSync, state: () => ({ user: USER && USER.email, lastSync, dirty: [...dirty] }) };
})();
