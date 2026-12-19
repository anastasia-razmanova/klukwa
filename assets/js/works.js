/* Карусель работ художника (по принципу старого эскиза):
   в центре — выбранная работа с подписью, по бокам — соседние поменьше и ниже, дальние уходят за край.
   Работа может быть 3D-моделью: <figure data-glb="имя"> (файл assets/models/имя.js, как на странице медиа). */
window.klukwaWorks = function () {
  const root = document.getElementById("ap-wk");
  if (!root) return;
  const figs = [...root.querySelectorAll(":scope > figure")];
  const n = figs.length;
  if (!n) return;

  // 3D: подключаем model-viewer только если на странице есть модели
  const has3d = figs.some((f) => f.dataset.glb);
  if (has3d && !customElements.get("model-viewer")) {
    const s = document.createElement("script");
    s.type = "module"; s.src = "assets/vendor/model-viewer.min.js";
    document.head.appendChild(s);
  }
  const loadGlb = (mv) => {
    if (mv._loaded) return; mv._loaded = 1;
    const name = mv.dataset.glb;
    const done = () => {
      const bin = atob(window.KLUKWA_GLB[name]);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      // модели сжаты meshopt — декодер лежит рядом с сайтом, без внешних CDN
      customElements.whenDefined("model-viewer").then(() => {
        const MV = customElements.get("model-viewer");
        if (!MV._meshopt) { MV.meshoptDecoderLocation = "assets/vendor/meshopt_decoder.js"; MV._meshopt = 1; }
        mv.src = URL.createObjectURL(new Blob([u8], { type: "model/gltf-binary" }));
      });
    };
    if (window.KLUKWA_GLB && window.KLUKWA_GLB[name]) return done();
    const s = document.createElement("script");
    s.src = `assets/models/${name}.js`; s.onload = done;
    document.body.appendChild(s);
  };

  // данные работ (ряд по годам)
  const data = figs.map((f) => {
    const c = f.querySelector("figcaption"), img = f.querySelector("img");
    return Object.assign(f.dataset.glb
      ? { glb: f.dataset.glb, ar: 1, cap: c ? c.innerHTML : "", capL: f.dataset.cap ? JSON.parse(f.dataset.cap) : null }
      : { img: img.outerHTML, ar: (+img.getAttribute("width") || 1) / (+img.getAttribute("height") || 1), cap: c ? c.innerHTML : "", capL: f.dataset.cap ? JSON.parse(f.dataset.cap) : null }, { y: f.dataset.y || "", exp: f.dataset.exp || "" });
  });
  const curLang = () => (window.klukwaLang ? window.klukwaLang() : "ru");
  const capOf = (d) => (d.capL ? d.capL[curLang()] || d.capL.ru : d.cap);
  const stage = document.createElement("div"); stage.className = "wk__stage";
  const cap = document.createElement("p"); cap.className = "wk__cap"; cap.setAttribute("aria-live", "polite");
  const mk = (dir) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = `wk__arr wk__arr--${dir}`;
    b.setAttribute("aria-label", dir === "prev" ? ((window.klukwaT && window.klukwaT("ui.prevWork")) || "предыдущая работа") : ((window.klukwaT && window.klukwaT("ui.nextWork")) || "следующая работа"));
    b.innerHTML = `<img src="assets/img/ui/arrow-dbl-${dir === "prev" ? "left" : "right"}.svg" alt="" width="35" height="37">`;
    b.addEventListener("click", () => go(cur + (dir === "prev" ? -1 : 1)));
    return b;
  };
  const prev = mk("prev"), next = mk("next");
  stage.append(prev, next, cap);
  root.replaceChildren(stage);
  // тонкая строка с годами над каруселью: клик — перемотка к первой работе этого года
  let yNav = root.previousElementSibling && root.previousElementSibling.classList.contains("wk__years") ? root.previousElementSibling : null;
  const years = [...new Set(data.map((d) => d.y).filter(Boolean))].sort();
  if (yNav) yNav.remove(), (yNav = null);
  if (years.length > 1) {
    yNav = document.createElement("nav"); yNav.className = "wk__years"; yNav.setAttribute("aria-label", ((window.klukwaT && window.klukwaT("ui.years")) || "годы"));
    yNav.innerHTML = years.map((y) => `<button type="button" data-y="${y}">${y}</button>`).join("");
    yNav.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const i = data.findIndex((d) => d.y === b.dataset.y), m = ((cur % n) + n) % n;
      let dlt = i - m; if (dlt > n / 2) dlt -= n; if (dlt < -n / 2) dlt += n;
      go(cur + dlt);
    });
    root.before(yNav);
  }
  root.classList.add("is-ready");
  if (n < 2) { prev.hidden = next.hidden = true; }

  // бесконечная галерея: место p (любое целое) показывает работу p mod n.
  // На экране места cur−2…cur+2, места ±3 — за краем (скрыты); новая карточка рождается за краем и въезжает,
  // ушедшая за край — удаляется. Так при 4 работах одна и та же работа незаметно уходит с одной стороны и выходит с другой.
  let cur = 0;
  const slots = new Map();
  const R = n < 2 ? 0 : 3;
  function mkSlot(p) {
    const d = data[((p % n) + n) % n];
    const it = document.createElement("button");
    it.type = "button"; it.className = "wk__item";
    if (d.glb) {
      it.classList.add("wk__item--3d");
      it.innerHTML = `<model-viewer data-glb="${d.glb}" camera-controls touch-action="pan-y" auto-rotate auto-rotate-delay="0" rotation-per-second="18deg" shadow-intensity="1" exposure="${d.exp || "0.4"}" tone-mapping="aces" environment-image="legacy" interaction-prompt="none"></model-viewer><span class="wk__3d">3D</span>`;
    } else { it.innerHTML = d.img; if (window.klukwaResolve) window.klukwaResolve(it); }
    it._ar = d.ar; it._d = d; it._p = p;
    it.addEventListener("click", () => { if (it._p !== cur) go(it._p); else if (!d.glb) openLbx(); });
    stage.insertBefore(it, prev);
    return it;
  }

  let hcNow = 0, wcNow = 0;  // высота выбранной работы: соседние встают относительно неё
  function geo(k, ar) {
    const W = stage.clientWidth, mob = W < 760;
    root.classList.toggle("is-mob", mob);
    // на десктопе блок во всю высоту экрана: центральная работа занимает всё, что осталось под заголовком, минус подпись
    const avail = root.clientHeight;
    const H0 = mob ? Math.min(W * 1.3, 520) : Math.max(260, Math.min(avail - 56, avail / 1.1)), W0max = mob ? W : Math.min(W * 0.42, W * 0.54 - 168);  // между выбранной и соседними — место под стрелки с зазором
    // боковые — по ширине экрана, чтобы не налезать на центральную при высоком блоке
    const H1 = Math.min(H0 * 0.34, W * 0.13), H2 = Math.min(H0 * 0.26, W * 0.095);
    const DX = [0, 0.34, 0.455, 0.6], DY = [0, 0.6, 0.96, 0.96];
    const a = Math.min(Math.abs(k), 3), s = Math.sign(k);
    let h, w, x, y, o = 1;
    if (k === 0) {
      h = H0; w = h * ar; if (w > W0max) { w = W0max; h = w / ar; }
      x = (W - w) / 2; y = (H0 - h) / 2;  // выбранная центрирована по линии стрелок
    } else {
      h = a === 1 ? H1 : H2; w = Math.min(h * ar, a === 1 ? W * 0.14 : W * 0.11); h = w / ar;
      x = W / 2 + s * W * DX[a] - w / 2;
      if (a <= 2) x = Math.max(0, Math.min(W - w, x));   // видимые — целиком внутри блока
      else x = s > 0 ? Math.max(x, W + 10) : Math.min(x, -w - 10);  // скрытые — за краем
      const hc = hcNow || H0;
      const y1 = Math.max(hc * 0.6, H1 / 2), y2 = Math.max(hc * 0.96, y1 + H1 / 2 + 24 + H2 / 2);  // дальние всегда ниже ближних, без наложения
      y = (H0 - hc) / 2 + (a === 1 ? y1 : y2) - h / 2;  // относительно верха выбранной, как раньше
      if (a >= 3 || mob) o = 0;
    }
    return { x, y, w, h, o, a, H0, W, mob };
  }
  function place(it, g) {
    it.style.width = g.w + "px"; it.style.height = g.h + "px";
    it.style.transform = `translate(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px)`;
    it.style.opacity = g.o;
    it.style.zIndex = 10 - g.a;
  }

  function layout() {
    { const c0 = slots.get(cur); if (c0) { const g0 = geo(0, c0._ar); hcNow = g0.h; wcNow = g0.w; } }
    // недостающие места создаём сразу на их месте (за краем, невидимыми), без анимации
    for (let p = cur - R; p <= cur + R; p++) if (!slots.has(p)) {
      const it = mkSlot(p); slots.set(p, it);
      it.style.transition = "none"; place(it, geo(p - cur > 0 ? 4 : p - cur < 0 ? -4 : 0, it._ar));
    }
    { const g0 = geo(0, slots.get(cur)._ar); hcNow = g0.h; wcNow = g0.w; }
    stage.offsetWidth;  // применить стартовое положение до анимации
    let G = null;
    slots.forEach((it, p) => {
      it.style.transition = "";
      const k = p - cur, g = geo(k, it._ar);
      place(it, g);
      it.classList.toggle("is-cur", k === 0);
      it.tabIndex = k === 0 || g.o === 0 ? -1 : 0;
      it.setAttribute("aria-hidden", g.o === 0 ? "true" : "false");
      if (k === 0) { G = g; it._box = g; }
      const mv = it.querySelector("model-viewer");
      if (mv && g.a <= 2) loadGlb(mv);
      if (Math.abs(k) > R) { clearTimeout(it._rm); it._rm = setTimeout(() => { if (Math.abs(it._p - cur) > R) { it.remove(); slots.delete(it._p); } }, 700); }
    });
    const c = slots.get(cur), mob = G.mob, W = G.W;
    if (yNav) yNav.querySelectorAll("button").forEach((b) => b.classList.toggle("is-on", b.dataset.y === c._d.y));
    const capTop = G.y + G.h + 14;
    cap.innerHTML = capOf(c._d);
    cap.style.transform = `translate(${G.x.toFixed(1)}px, ${capTop.toFixed(1)}px)`;
    cap.style.maxWidth = Math.max(G.w, 260) + "px";
    const ay = G.H0 / 2 - 18.5, gap = mob ? 0 : 16;
    const lx = mob ? G.x + 8 : Math.max(0, G.x - gap - 35), rx = mob ? G.x + G.w - 35 - 8 : Math.min(W - 35, G.x + G.w + gap);
    prev.style.transform = `translate(${lx}px, ${ay}px)`;
    next.style.transform = `translate(${rx}px, ${ay}px)`;
    stage.style.height = mob ? (capTop + 56) + "px" : "";
  }
  function go(p) { if (n < 2) return; cur = p; layout(); }

  // клавиши и свайп
  root.tabIndex = -1;
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { go(cur - 1); e.preventDefault(); }
    if (e.key === "ArrowRight") { go(cur + 1); e.preventDefault(); }
  });
  let sx = null, sy = 0;
  stage.addEventListener("touchstart", (e) => { if (e.target.closest("model-viewer")) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });


  // увеличение выбранной работы попапом
  let lbx = null;
  function lbxFill() {
    const d = data[((cur % n) + n) % n];
    lbx.querySelector(".lbx__pic").innerHTML = d.img;
    if (window.klukwaResolve) window.klukwaResolve(lbx.querySelector(".lbx__pic"));
    const im = lbx.querySelector(".lbx__pic img"); im.removeAttribute("loading"); im.draggable = false;
    lbx.querySelector(".lbx__cap").innerHTML = capOf(d);
  }
  function openLbx() {
    if (!lbx) {
      lbx = document.createElement("div"); lbx.className = "lbx"; lbx.setAttribute("role", "dialog"); lbx.setAttribute("aria-modal", "true");
      lbx.innerHTML = `<button type="button" class="lbx__close" aria-label="${((window.klukwaT && window.klukwaT("ui.close")) || "Закрыть")}"><img src="assets/img/ui/close-o.svg" alt="" width="32" height="33"></button>
        <button type="button" class="lbx__arr lbx__arr--prev" aria-label="${((window.klukwaT && window.klukwaT("ui.prevWork")) || "Предыдущая работа")}"><img src="assets/img/ui/arrow-dbl-left.svg" alt="" width="35" height="37"></button>
        <figure class="lbx__fig"><div class="lbx__pic"></div><figcaption class="lbx__cap wk__cap"></figcaption></figure>
        <button type="button" class="lbx__arr lbx__arr--next" aria-label="${((window.klukwaT && window.klukwaT("ui.nextWork")) || "Следующая работа")}"><img src="assets/img/ui/arrow-dbl-right.svg" alt="" width="35" height="37"></button>`;
      document.body.appendChild(lbx);
      lbx.addEventListener("click", (e) => { if (e.target === lbx || e.target.closest(".lbx__close")) closeLbx(); });
      lbx.querySelector(".lbx__arr--prev").addEventListener("click", () => { go(cur - 1); lbxFill(); });
      lbx.querySelector(".lbx__arr--next").addEventListener("click", () => { go(cur + 1); lbxFill(); });
      lbx.querySelectorAll(".lbx__arr").forEach((b) => (b.hidden = n < 2));
      let tx = null;
      lbx.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; }, { passive: true });
      lbx.addEventListener("touchend", (e) => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40 && n > 1) { go(cur + (dx < 0 ? 1 : -1)); lbxFill(); } }, { passive: true });
    }
    lbxFill(); lbx.classList.add("is-open"); document.documentElement.classList.add("lbx-lock");
    lbx.querySelector(".lbx__close").focus();
  }
  function closeLbx() { if (!lbx) return; lbx.classList.remove("is-open"); document.documentElement.classList.remove("lbx-lock"); }
  addEventListener("keydown", (e) => {
    if (!lbx || !lbx.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLbx();
    if (e.key === "ArrowLeft" && n > 1) { go(cur - 1); lbxFill(); }
    if (e.key === "ArrowRight" && n > 1) { go(cur + 1); lbxFill(); }
  });

  // защита от скачивания: без контекстного меню, перетаскивания и долгого нажатия на картинках
  const guard = (e) => { if (e.target.closest(".wk, .lbx")) e.preventDefault(); };
  document.addEventListener("contextmenu", guard);
  document.addEventListener("dragstart", guard);

  addEventListener("resize", layout);
  document.addEventListener("klukwa:lang", () => { layout(); if (lbx && lbx.classList.contains("is-open")) lbxFill(); });
  layout();
};
if (document.querySelector("#ap-wk > figure") && !document.documentElement.classList.contains("ap-dyn")) window.klukwaWorks();
