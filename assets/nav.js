/* 모든 페이지 오른쪽 아래: ⛶ 전체보기 (F) · ◀ 이전 화면 (Ctrl+Q) · 다음 화면 ▶ (Ctrl+E) · ▲ 맨 위로
   Ctrl+W는 브라우저가 ‘탭 닫기’로 쓰는 키라서 웹페이지가 가로챌 수 없어요. 그래서 다음 화면은 Ctrl+E예요. */
(function () {
  if (window.__siteNav) return; window.__siteNav = 1;
  const css = `#siteNav{position:fixed;right:14px;bottom:14px;z-index:9000;display:flex;gap:6px;align-items:center}
#siteNav button{width:42px;height:42px;border-radius:50%;border:2.5px solid #3b2f2a;background:#fff8e6;color:#3b2f2a;font:17px/1 "Jua","Apple SD Gothic Neo","Malgun Gothic",sans-serif;box-shadow:0 3px 0 #3b2f2a;cursor:pointer;position:relative;padding:0;display:inline-flex;align-items:center;justify-content:center;transition:transform .15s,opacity .2s}
#siteNav button:hover{transform:translateY(-2px)}#siteNav button:active{transform:translateY(2px);box-shadow:0 1px 0 #3b2f2a}
#siteNav .ic{display:inline-flex}#siteNav button:disabled{opacity:.35;cursor:default;transform:none}
#siteNav button.dim{opacity:.45}
#siteNav .tip{position:absolute;right:0;bottom:52px;white-space:nowrap;background:#3b2f2a;color:#fff;font:13px/1.45 "Jua","Apple SD Gothic Neo",sans-serif;padding:6px 10px;border-radius:10px;pointer-events:none;opacity:0;transform:translateY(4px);transition:.15s;text-align:left}
#siteNav .tip kbd{display:inline-block;background:#fff;color:#3b2f2a;border-radius:5px;padding:0 5px;margin:0 1px;font:12px/1.5 ui-monospace,Consolas,monospace}
#siteNav button:hover .tip,#siteNav button:focus-visible .tip{opacity:1;transform:none}
@media (max-width:600px){#siteNav{right:10px;bottom:10px;gap:5px}#siteNav button{width:38px;height:38px;font-size:15px}}
@media print{#siteNav{display:none}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const nav = window.navigation;
  const same = u => { try { return new URL(u).origin === location.origin } catch (_) { return false } };
  function canBack() {
    if (nav && nav.entries) { try { const i = nav.currentEntry.index, L = nav.entries(); return i > 0 && same(L[i - 1].url) } catch (_) { } }
    return history.length > 1 && !!document.referrer && same(document.referrer);
  }
  function canFwd() {
    if (nav && nav.entries) { try { const i = nav.currentEntry.index, L = nav.entries(); return i < L.length - 1 && same(L[i + 1].url) } catch (_) { } }
    return true;
  }
  const back = () => { if (canBack()) history.back() }, fwd = () => { if (canFwd()) history.forward() };
  const top = () => window.scrollTo({ top: 0, behavior: "smooth" });
  /* ⛶ 전체보기: 어느 메뉴에서든 화면 전체를 써요 (F 키로 켜고 끄기 — 글을 쓰는 칸에서는 그냥 글자가 써져요) */
  const de = document.documentElement;
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const fsOk = () => !!(de.requestFullscreen || de.webkitRequestFullscreen);
  function fsToggle() {
    try {
      if (fsEl()) { const x = document.exitFullscreen || document.webkitExitFullscreen; if (x) { const q = x.call(document); if (q && q.catch) q.catch(() => { }) } return }
      const r = de.requestFullscreen || de.webkitRequestFullscreen; if (!r) { fsMsg(); return }
      const q = r.call(de); if (q && q.catch) q.catch(() => fsMsg());
    } catch (_) { fsMsg() }
  }
  function fsMsg() {
    let t = document.getElementById("siteFsMsg");
    if (!t) { t = document.createElement("div"); t.id = "siteFsMsg"; t.style.cssText = "position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:9100;background:#3b2f2a;color:#fff;padding:9px 14px;border-radius:12px;font:14px/1.5 'Jua','Apple SD Gothic Neo',sans-serif;max-width:90vw;text-align:center"; document.body.appendChild(t) }
    t.textContent = "이 브라우저에서는 전체보기를 쓸 수 없어요. (아이폰은 공유 → 홈 화면에 추가로 열면 화면 전체로 볼 수 있어요)";
    clearTimeout(t._h); t.style.display = "block"; t._h = setTimeout(() => { t.style.display = "none" }, 3500);
  }
  const FS_ON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    FS_OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  function fsUpd() {
    const b = document.getElementById("navFs"); if (!b) return; const on = !!fsEl();
    b.querySelector(".ic").innerHTML = on ? FS_OFF : FS_ON; b.setAttribute("aria-label", (on ? "전체보기 끝내기" : "전체보기") + " (F)");
    b.querySelector(".tip").innerHTML = (on ? "전체보기 끝내기 " : "전체보기 ") + "<kbd>F</kbd>";
  }
  document.addEventListener("fullscreenchange", fsUpd); document.addEventListener("webkitfullscreenchange", fsUpd);
  function build() {
    if (document.getElementById("siteNav")) return;
    const w = document.createElement("div"); w.id = "siteNav"; w.setAttribute("aria-label", "화면 이동");
    w.innerHTML = '<button type="button" id="navFs" aria-label="전체보기 (F)"><span class="ic"></span><span class="tip">전체보기 <kbd>F</kbd></span></button>' +
      '<button type="button" id="navBack" aria-label="이전 화면 (Ctrl+Q)">◀<span class="tip">이전 화면으로 <kbd>Ctrl</kbd>+<kbd>Q</kbd></span></button>' +
      '<button type="button" id="navFwd" aria-label="다음 화면 (Ctrl+E)">▶<span class="tip">다시 앞 화면으로 <kbd>Ctrl</kbd>+<kbd>E</kbd><br><small style="opacity:.75">Ctrl+W는 브라우저의 ‘탭 닫기’ 키라 쓸 수 없어요</small></span></button>' +
      '<button type="button" id="navTop" aria-label="맨 위로">▲<span class="tip">맨 위로 <kbd>Home</kbd></span></button>';
    document.body.appendChild(w);
    w.querySelector("#navFs").onclick = fsToggle; if (!fsOk()) w.querySelector("#navFs").classList.add("dim"); fsUpd();
    w.querySelector("#navBack").onclick = back; w.querySelector("#navFwd").onclick = fwd; w.querySelector("#navTop").onclick = top;
    upd(); addEventListener("scroll", upd, { passive: true });
    if (nav && nav.addEventListener) nav.addEventListener("currententrychange", upd);
    addEventListener("pageshow", upd);
  }
  function upd() {
    const w = document.getElementById("siteNav"); if (!w) return;
    w.querySelector("#navBack").disabled = !canBack(); w.querySelector("#navFwd").disabled = !canFwd();
    w.querySelector("#navTop").classList.toggle("dim", (window.scrollY || document.documentElement.scrollTop) < 120);
  }
  addEventListener("keydown", e => {
    if (!e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.repeat && !e.isComposing && (e.code === "KeyF" || (e.key || "").toLowerCase() === "f")) {
      const a = document.activeElement, tag = a && a.tagName;
      if (!(a && (a.isContentEditable || tag === "TEXTAREA" || tag === "SELECT" || (tag === "INPUT" && !/^(button|checkbox|radio|range|color|submit|reset)$/i.test(a.type))))) { e.preventDefault(); e.stopPropagation(); fsToggle(); return }
    }
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return; const k = (e.key || "").toLowerCase();
    if (k === "q" || e.code === "KeyQ") { e.preventDefault(); back() }
    else if (k === "e" || e.code === "KeyE") { e.preventDefault(); fwd() }
  }, true);
  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();
/* 📱 레크리에이션: 휴대폰을 가로로 돌리면 노트북과 같은 화면(폭 1280)으로 보여요.
   그대로 TV에 미러링하면 노트북으로 띄운 것과 같은 모습이 돼요. 세로로 돌리면 원래 휴대폰 화면으로 돌아와요. */
(function () {
  if (window.__siteFit) return; window.__siteFit = 1;
  const REC = /\/(worldcup|tele|yut|paul|harvest|liar|race|barrel|teams|rank|debate|silence|curl|ladder|goldenbell|bingo)\/?/;
  if (!REC.test(location.pathname)) return;
  const vp = document.querySelector('meta[name="viewport"]'); if (!vp) return;
  const ORIG = vp.getAttribute("data-orig") || vp.getAttribute("content") || "width=device-width, initial-scale=1, viewport-fit=cover";
  const sc = () => (Math.max(screen.width, screen.height) / 1280).toFixed(4);
  const laptop = () => "width=1280, initial-scale=" + sc() + ", minimum-scale=" + sc() + ", viewport-fit=cover";
  const phone = () => Math.min(screen.width, screen.height) < 600 && (matchMedia("(pointer:coarse)").matches || "ontouchstart" in window);
  const land = () => { try { if (screen.orientation && screen.orientation.type) return screen.orientation.type.indexOf("landscape") === 0 } catch (_) { }
    if (typeof window.orientation === "number") return Math.abs(window.orientation) === 90; return screen.width > screen.height };
  let cur = vp.getAttribute("content");
  function apply() {
    const L = phone() && land(), want = L ? laptop() : ORIG; if (want === cur) return; cur = want;
    /* 돌렸을 때 배율이 남아 있지 않도록 잠깐 고정했다가 풀어요 (아이폰 사파리) */
    vp.setAttribute("content", want + (L ? ", maximum-scale=" + sc() : ", maximum-scale=1")); setTimeout(() => { if (cur === want) vp.setAttribute("content", want) }, 350);
    document.documentElement.classList.toggle("laptop-view", L);
    setTimeout(() => { try { dispatchEvent(new Event("resize")) } catch (_) { } }, 120);
  }
  apply();
  addEventListener("orientationchange", () => setTimeout(apply, 60));
  try { screen.orientation && screen.orientation.addEventListener("change", () => setTimeout(apply, 60)) } catch (_) { }
  addEventListener("resize", () => { clearTimeout(apply._t); apply._t = setTimeout(apply, 150) });
  /* 세로로 볼 때 한 번 안내 */
  function hint() {
    if (!phone() || land()) return; try { if (sessionStorage.getItem("landHint")) return; sessionStorage.setItem("landHint", "1") } catch (_) { }
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:9100;background:#3b2f2a;color:#fff;padding:9px 14px;border-radius:12px;font:14px/1.5 'Jua','Apple SD Gothic Neo',sans-serif;max-width:90vw;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.25)";
    d.innerHTML = "📱↻ 휴대폰을 <b>가로로 돌리면</b> 노트북 화면처럼 크게 보여요<br><small style='opacity:.8'>TV에 연결할 때는 가로로 돌리고 ⛶ 전체보기를 눌러 주세요</small>";
    d.onclick = () => d.remove(); document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
  }
  if (document.body) setTimeout(hint, 800); else document.addEventListener("DOMContentLoaded", () => setTimeout(hint, 800));
})();

/* 🌐 카톡·인스타 같은 앱 안 브라우저로 열리면 휴대폰의 기본 브라우저(크롬·사파리)로 넘겨요.
   앱마다 화면과 저장 기록이 따로라서, 어디서 링크를 눌러도 같은 기기면 같은 화면·같은 기록이 되도록 해요. */
(function () {
  if (window.__siteInApp) return; window.__siteInApp = 1;
  function detect(ua) {
    ua = ua || navigator.userAgent || "";
    const android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    let app = "";
    if (/KAKAOTALK/i.test(ua)) app = "카카오톡";
    else if (/Instagram/i.test(ua)) app = "인스타그램";
    else if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) app = "페이스북";
    else if (/ Line\//i.test(ua)) app = "라인";
    else if (/NAVER\(inapp/i.test(ua)) app = "네이버 앱";
    else if (/DaumApps/i.test(ua)) app = "다음 앱";
    else if (/band\//i.test(ua)) app = "밴드";
    else if (/everytimeApp/i.test(ua)) app = "에브리타임";
    else if (/Threads/i.test(ua)) app = "스레드";
    else if (android && /; wv\)/.test(ua)) app = "앱";
    return { app, android, ios, kakao: /KAKAOTALK/i.test(ua) };
  }
  const url = () => location.href;
  function openOut(d) {
    if (d.kakao) { location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(url()); return }
    if (d.android) { location.href = "intent://" + location.host + location.pathname + location.search + location.hash.replace(/^#/, "#") + "#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=" + encodeURIComponent(url()) + ";end"; return }
    if (d.ios) { location.href = "x-safari-" + url(); }
  }
  function banner(d) {
    if (document.getElementById("inappBar")) return;
    const b = document.createElement("div"); b.id = "inappBar";
    b.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);width:min(560px,calc(100vw - 16px));box-sizing:border-box;word-break:keep-all;top:calc(8px + env(safe-area-inset-top,0px));z-index:9500;background:#3b2f2a;color:#fff;border-radius:14px;padding:10px 12px;font:14px/1.5 'Jua','Apple SD Gothic Neo','Malgun Gothic',sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:8px";
    const how = d.ios ? "오른쪽 아래(또는 위) <b>⋯ / 공유</b> → <b>Safari로 열기 · 외부 브라우저로 열기</b>를 눌러 주세요" : "오른쪽 위 <b>⋮</b> → <b>다른 브라우저로 열기 · Chrome으로 열기</b>를 눌러 주세요";
    b.innerHTML = `<div>🌐 지금 <b>${d.app}</b> 안에서 열려 있어요. 화면과 저장한 기록이 앱마다 달라질 수 있어서, <b>기본 브라우저</b>로 열면 어디서 들어와도 똑같아요.<br><small style="opacity:.85">${how}</small></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" data-a="open" style="flex:1;min-width:120px;border:0;border-radius:10px;padding:8px;background:#fee9a8;color:#3b2f2a;font:inherit;cursor:pointer">🌐 브라우저로 열기</button><button type="button" data-a="copy" style="border:0;border-radius:10px;padding:8px 12px;background:#fff;color:#3b2f2a;font:inherit;cursor:pointer">🔗 링크 복사</button><button type="button" data-a="x" style="border:0;border-radius:10px;padding:8px 12px;background:rgba(255,255,255,.15);color:#fff;font:inherit;cursor:pointer">닫기</button></div>`;
    b.addEventListener("click", async e => {
      const a = e.target.closest("button"); if (!a) return;
      if (a.dataset.a === "open") openOut(d);
      else if (a.dataset.a === "copy") { try { await navigator.clipboard.writeText(url()); a.textContent = "✓ 복사했어요" } catch (_) { prompt("이 링크를 복사해서 브라우저에 붙여 넣어 주세요", url()) } }
      else { b.remove(); try { sessionStorage.setItem("inappBarX", "1") } catch (_) { } }
    });
    document.body.appendChild(b);
  }
  function run(ua) {
    const d = detect(ua); if (!d.app) return d;
    /* 카톡·안드로이드는 한 번 저절로 넘겨요 (돌아왔을 때 다시 넘기지 않도록 기억) */
    let tried = false; try { tried = !!sessionStorage.getItem("inappTried") } catch (_) { }
    if (!tried && !ua && (d.kakao || d.android)) { try { sessionStorage.setItem("inappTried", "1") } catch (_) { } openOut(d) }
    let x = false; try { x = !!sessionStorage.getItem("inappBarX") } catch (_) { }
    if (!x) { if (document.body) setTimeout(() => banner(d), 600); else document.addEventListener("DOMContentLoaded", () => setTimeout(() => banner(d), 600)) }
    return d;
  }
  window.__inAppTest = ua => { const d = detect(ua); if (d.app) banner(d); return d };
  run();
})();