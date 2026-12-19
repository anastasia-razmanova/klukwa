/* Страница проекта (пленэра). Слева текст, аудиогид и места, справа рисованная карта,
   приближенная к району пленэра. Полный набор материалов пока у 2012 года (KLUKWA_PROJECTS),
   у остальных лет: обложка-логотип, текст для карты, аудиогид, точки на карте и участники. */
function klukwaPjMain() {
  const D = window.KLUKWA_DATA.years;
  const PR = window.KLUKWA_PROJECTS || {};
  const PP = window.KLUKWA_PROJECT_PEOPLE || {};
  const L = () => (window.klukwaLang ? window.klukwaLang() : "ru");
  const tx = (o) => (o && (o[L()] || o.ru)) || "";
  const t = (k) => { const I = window.KLUKWA_I18N || {}; return (I[L()] && I[L()][k]) || (I.ru && I.ru[k]) || ""; };
  const y = +(new URLSearchParams(location.search).get("y") || 2012);
  const i = Math.max(0, D.findIndex((d) => d.year === y));
  const d = D[i];
  /* фото лет 2013–2021 упакованы в assets/proj/<год>.js (лимит числа файлов): подменяем пути на данные из пачки */
  const IMG = window.KLUKWA_PJ_IMG || {};
  const P = PR[d.year] ? JSON.parse(JSON.stringify(PR[d.year]), (k, v) => (typeof v === "string" && IMG[v]) || v) : null;
  const $ = (id) => document.getElementById(id);
  // типограф: неразрывный пробел после слов из 1–2 букв, тире вместо дефиса
  const typo = (s) => String(s).replace(/ [-–] /g, "\u00a0— ").replace(/([”"»])- /g, "$1\u00a0— ").replace(/(\d)-(\d)/g, "$1–$2")
    .replace(/(^|[\s(«“"])([A-Za-zА-Яа-яЁёӧӦіІ]{1,2}) /g, "$1$2\u00a0").replace(/(^|[\s(«“"])([A-Za-zА-Яа-яЁёӧӦіІ]{1,2}) /g, "$1$2\u00a0");

  /* у 2012 работы и фото-разделитель свёрстаны в html; у других лет берём их из данных, иначе блоки убираем */
  if (d.year !== 2012) {
    const hs = document.querySelector(".lp-quote--photo"), wl = document.getElementById("pj-works");
    if (hs) { if (P && P.house) hs.querySelector("img").src = P.house; else hs.remove(); }
    if (wl) {
      if (P && P.works && P.works.length) {
        const nm = (n) => (n && (n[L()] || n.ru)) || "";
        const e = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
        wl.innerHTML = P.works.map(([src, id, n]) => `<li><a href="artist.html?id=${id}"><img src="${src}" alt="" loading="lazy"><span>${e(nm(n))}</span></a></li>`).join("");
      } else wl.closest(".lp-works").remove();
    }
  }
  /* ---------- фото справа: листаются на фоне орнамента ---------- */
  const photos = (P && P.photos) || ["assets/img/years/" + d.photo];
  const frame = $("pj-gal-frame"), gal = $("pj-gal");
  frame.innerHTML = photos.map((src, k) => `<img src="${src}" alt="" ${k ? 'loading="lazy"' : 'fetchpriority="high"'} class="${k ? "" : "on"}">`).join("");
  const shots = [...frame.children];
  let cur = 0, timer = null;
  gal.classList.toggle("is-single", photos.length < 2);
  function show(n) {
    shots[cur].classList.remove("on");
    cur = (n + shots.length) % shots.length;
    shots[cur].classList.add("on");
    $("pj-gal-n").textContent = photos.length > 1 ? `${String(cur + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}` : "";
  }
  const auto = () => { clearInterval(timer); if (photos.length > 1) timer = setInterval(() => show(cur + 1), 5000); };
  gal.querySelectorAll("[data-gal]").forEach((b) => b.addEventListener("click", () => { show(cur + +b.dataset.gal); auto(); }));
  let sx = null;
  frame.addEventListener("pointerdown", (e) => (sx = e.clientX));
  frame.addEventListener("pointerup", (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 40) { show(cur + (e.clientX < sx ? 1 : -1)); auto(); } sx = null; });
  gal.addEventListener("mouseenter", () => clearInterval(timer));
  gal.addEventListener("mouseleave", auto);
  show(0); auto();

  /* ---------- аудиогид ---------- */
  const ag = $("pj-ag"), audio = new Audio("assets/audio/ag-" + d.year + ".mp3");
  audio.preload = "metadata";
  const mmss = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); };
  function syncAG() {
    ag.classList.toggle("is-on", !audio.paused);
    ag.querySelector("i").style.width = (audio.duration ? audio.currentTime / audio.duration * 100 : 0) + "%";
    $("pj-ag-time").textContent = !audio.currentTime ? (audio.duration ? mmss(audio.duration) : "") : mmss(audio.currentTime) + " / " + mmss(audio.duration);
  }
  ["timeupdate", "play", "pause", "loadedmetadata", "ended"].forEach((e) => audio.addEventListener(e, syncAG));
  ag.querySelector(".pj-ag__btn").addEventListener("click", () => (audio.paused ? audio.play() : audio.pause()));
  ag.querySelectorAll("[data-skip]").forEach((b) => b.addEventListener("click", () => {   /* назад / вперёд на 15 с */
    audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + +b.dataset.skip)); syncAG(); }));
  $("pj-ag-bar").addEventListener("click", (e) => {
    if (!audio.duration) return; const r = e.currentTarget.getBoundingClientRect();
    audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; if (audio.paused) audio.play();
  });

  /* ---------- панорама 360 (equirectangular, WebGL) ---------- */
  let pano, gl, prog, raf, yaw = 0, pitch = 0, fov = 75;
  function openPano(pl) {
    if (!pl) return;
    if (!pano) {
      pano = document.createElement("div"); pano.className = "pj-pano";
      pano.innerHTML = '<canvas></canvas><p class="pj-pano__hd"></p><button class="pj-pano__x" type="button" aria-label="'+((window.klukwaT && window.klukwaT("ui.close")) || "Закрыть")+'"><img src="assets/img/ui/close-o.svg" alt="" width="32" height="33"></button><div class="pj-pano__hint"></div>';
      document.body.appendChild(pano);
      const close = () => { pano.classList.remove("is-open"); cancelAnimationFrame(raf); document.body.style.overflow = ""; };
      pano.querySelector(".pj-pano__x").onclick = close;
      addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
      initGL(pano.querySelector("canvas"));
    }
    pano.querySelector(".pj-pano__hd").innerHTML = `${pl.geo[0].toFixed(4)}° N, ${pl.geo[1].toFixed(4)}° E<b>${tx(pl.name)}, ${d.year}</b>`;
    pano.querySelector(".pj-pano__hint").textContent = t("pj.drag");
    pano.classList.add("is-open"); document.body.style.overflow = "hidden";
    const im = new Image();
    im.onload = () => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE));
      cancelAnimationFrame(raf); loop();
    };
    im.src = pl.pano;
  }
  function initGL(cv) {
    gl = cv.getContext("webgl");
    const vs = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
    const fs = "precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,f,asp;" +
      "void main(){vec3 d=normalize(vec3(v.x*f*asp,v.y*f,-1.));" +
      "float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);" +
      "float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);" +
      "gl_FragColor=texture2D(t,vec2(atan(d.x,-d.z)/6.2831853+.5,.5-asin(clamp(d.y,-1.,1.))/3.1415927));}";
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    let drag = null;
    cv.addEventListener("pointerdown", (e) => { drag = [e.clientX, e.clientY, yaw, pitch]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => {
      if (!drag) return; const k = Math.tan(fov * Math.PI / 360) * 2 / cv.clientHeight;
      yaw = drag[2] - (e.clientX - drag[0]) * k; pitch = Math.max(-1.4, Math.min(1.4, drag[3] + (e.clientY - drag[1]) * k));
    });
    cv.addEventListener("pointerup", () => (drag = null));
    cv.addEventListener("wheel", (e) => { e.preventDefault(); fov = Math.max(35, Math.min(100, fov + e.deltaY * .05)); }, { passive: false });
  }
  function loop() {
    const cv = gl.canvas, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== cv.clientWidth * dpr) { cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; }
    gl.viewport(0, 0, cv.width, cv.height);
    const u = (n, v) => gl.uniform1f(gl.getUniformLocation(prog, n), v);
    u("yaw", yaw); u("pitch", pitch); u("f", Math.tan(fov * Math.PI / 360)); u("asp", cv.width / cv.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = requestAnimationFrame(loop);
  }
  const ICON360 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><ellipse cx="12" cy="12" rx="10" ry="4.5"/><path d="M12 2.5c-2.6 2.4-4 5.9-4 9.5s1.4 7.1 4 9.5M12 2.5c2.6 2.4 4 5.9 4 9.5s-1.4 7.1-4 9.5"/></svg>';
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pano]"); if (!b) return;
    openPano(places.find((p) => p.id === b.dataset.pano));
  });

  /* ---------- участники года: кружки вразброс по сетке, как на главной ---------- */
  function spreadOrder(cells) {
    const cc = (Math.max(...cells.map((x) => x[0])) + 1) / 2, rc = (Math.max(...cells.map((x) => x[1])) + 1) / 2;
    const left = cells.map((_, i) => i);
    let first = 0, fd = 1e9;
    left.forEach((i) => { const d = (cells[i][0] - cc) ** 2 + (cells[i][1] - rc) ** 2; if (d < fd) { fd = d; first = i; } });
    const out = [left.splice(left.indexOf(first), 1)[0]];
    while (left.length) {
      let best = 0, bd = -1;
      left.forEach((i, j) => {
        const d = Math.min(...out.map((o) => (cells[i][0] - cells[o][0]) ** 2 + ((cells[i][1] - cells[o][1]) * 1.1) ** 2)) + (i * 7 % 5) * 0.01;
        if (d > bd) { bd = d; best = j; }
      });
      out.push(left.splice(best, 1)[0]);
    }
    return out.map((i) => cells[i]);
  }
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function renderPeople() {
    const list = PP[d.year] || [];
    const box = $("pj-people");
    if (!list.length) { box.hidden = true; return; }
    const W = box.clientWidth || innerWidth; let cell = innerWidth <= 760 ? Math.floor((W - 40) / 4) : 147;
    const cols = Math.max(3, Math.min(9, Math.floor((W - 40) / cell)));
    const rows = Math.max(2, Math.ceil(list.length * 1.7 / cols));
    if (innerWidth > 900) {                       /* блок прилипает к линии — сетка целиком в экран */
      const hd = document.getElementById("pj-head"), hh = hd ? hd.offsetHeight : 180;
      cell = Math.max(72, Math.min(147, Math.floor((innerHeight - 94 - hh - 72) / rows)));
    }
    const cells = [];
    for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) cells.push([c, r]);
    const order = spreadOrder(cells);
    box.innerHTML = `<h2 class="pj-pp__label pj-pp__label--m">${t("pj.people")}</h2><div class="pj-pp__grid" style="--cols:${cols};--cell:${cell}px">` + list.map((p, k) => {
      const n = tx(p.n), [c, r] = order[k], st = `grid-column:${c};grid-row:${r}`;
      const face = p.p ? `<img src="${p.p}" alt="" decoding="async" width="121" height="121">` : `<span class="member__ph">${esc(n.split(" ").slice(-1)[0])}</span>`;
      return p.id ? `<a class="member" href="artist.html?id=${p.id}" style="${st}" aria-label="${esc(n)}">${face}<span class="member__name">${esc(n)}</span></a>`
        : `<span class="member" style="${st}">${face}<span class="member__name">${esc(n)}</span></span>`;
    }).join("") + "</div>";
  }
  let rsz; addEventListener("resize", () => { clearTimeout(rsz); rsz = setTimeout(renderPeople, 200); });

  /* ---------- работы: свободная раскладка как в каталоге + параллакс ---------- */
  const works = $("pj-works");
  if (works) {
    const W = [...works.children].map(li => li.outerHTML);
    const PR = ((P && P.process) || []).map(([src]) => src);
    const pr = (i) => PR[i] ? `<figure class="wx__it wx__pr"><div class="wx__m"><img src="${PR[i]}" alt=""></div><figcaption data-i18n="pj.onsite">${t("pj.onsite")}</figcaption></figure>` : "";
    const w = (i) => {
      if (!W[i]) return "";
      const li = document.createElement("div"); li.innerHTML = W[i]; const el = li.firstElementChild;
      const img = el.querySelector("img"), a = el.querySelector("a");
      const alt = (el.querySelector("span") || {}).textContent || "";
      const m = `<div class="wx__m"><img src="${img.getAttribute("src")}" alt="${esc(alt)}"></div>`;
      return `<figure class="wx__it">${a ? `<a href="${a.getAttribute("href")}">${m}</a>` : m}</figure>`;
    };
    /* коллаж-стопка: каждая работа выезжает снизу, прилипает на своём месте, следующие ложатся сверху.
       [что, x — отступ слева в % ширины, w — ширина в vw, t — где прилипает, в vh под шапкой] */
    const L = [
      [pr(0), 0, 26, 4], [w(0), 52, 30, 6], [w(1), 24, 24, 16], [w(2), 58, 40, 30], [w(3), 4, 34, 22],
      [pr(1), 44, 24, 6], [w(4), 2, 26, 44], [w(5), 74, 23, 4], [w(6), 22, 42, 34], [w(7), 58, 36, 16],
      [w(8), 6, 40, 10], [pr(2), 66, 24, 46], [w(9), 30, 24, 4], [w(10), 2, 26, 12], [w(11), 50, 44, 30],
    ].filter(x => x[0]);
    const box = document.createElement("div"); box.className = "wl"; box.id = "pj-works";
    box.innerHTML = L.map(([h]) => h).join("");
    works.replaceWith(box);
    const all = [...box.children];
    all.forEach((f, i) => { f.style.zIndex = i + 1; f.querySelectorAll(".wx__m").forEach(m => m.classList.remove("wx__m")); });
    const MOBX = [0, 1, .1, .9, 0, 1, .2, .8];  /* мобильная: строго слева / справа по очереди */
    const lay = () => {
      const vh = innerHeight, vw = box.clientWidth, mob = innerWidth <= 900, gap = vh * (mob ? .8 : .75);
      let mi = 0;
      all.forEach((f, i) => { let [, x, w, t] = L[i];
        if (mob) { w = Math.min(w * 2.4, 80); x = f.classList.contains("wx__pr") ? 0 : (100 - w) * MOBX[(mi++) % MOBX.length]; t = t * .5; }  
        f.style.width = w / 100 * innerWidth + "px";
        if (mob && f.classList.contains("wx__pr")) f.style.removeProperty("margin-left");  /* фото на мобильной — во всю ширину по CSS */
        else f.style.setProperty("margin-left", Math.max(0, Math.min(x / 100 * vw, vw - w / 100 * innerWidth)) + "px", "important");
        const h = f.offsetHeight;
        f.style.top = Math.max(94 + 8, Math.min(94 + t / 100 * vh, vh - h - 20)) + "px";
        f.style.setProperty("margin-bottom", (i === all.length - 1 ? 0 : gap - h) + "px", "important");
      });
    };
    all.forEach(f => f.querySelectorAll("img").forEach(im => im.complete || im.addEventListener("load", lay)));
    addEventListener("resize", lay); lay(); setTimeout(lay, 400);

    /* нижние слои бледнеют до белого: «возраст» работы = сколько новых работ уже легло сверху (дробно, по ходу скролла).
       Начинает светлеть, когда сверху легли ~2,5 работы (пошёл третий ряд), и исчезает к ~5,5 */
    /* мобильная: работы ложатся по одной — первая бледнеет, пока выезжает третья, и исчезает к её приходу */
    const fadeAB = () => innerWidth <= 900 ? [1, 2] : [2.5, 5.5];
    let fr = 0;
    const fade = () => { fr = 0; const vh = innerHeight;
      const prog = all.map(f => { const r = f.getBoundingClientRect(), st = parseFloat(f.style.top) || 94;
        return Math.max(0, Math.min(1, 1 - (r.top - st) / Math.max(1, vh - st))); });
      let acc = 0; const [FADE_A, FADE_B] = fadeAB();
      for (let i = all.length - 1; i >= 0; i--) {
        const a = acc, o = 1 - Math.max(0, Math.min(1, (a - FADE_A) / (FADE_B - FADE_A)));
        all[i].style.opacity = o.toFixed(3); all[i].style.pointerEvents = o < .15 ? "none" : "";
        acc += prog[i];
      } };
    addEventListener("scroll", () => { if (!fr) fr = requestAnimationFrame(fade); }, { passive: true });
    addEventListener("resize", fade); setTimeout(fade, 450);

    /* клик по работе — попап на весь экран, как на странице художника */
    const items = all.map(f => { const im = f.querySelector("img"), a = f.querySelector("a");
      return { src: im.getAttribute("src"), cap: f.classList.contains("wx__pr") ? t("pj.onsite") : im.alt, href: a ? a.getAttribute("href") : "" }; });
    let lbx = null, cur = 0;
    const fill = () => { const d = items[cur];
      lbx.querySelector(".lbx__pic").innerHTML = `<img src="${d.src}" alt="${esc(d.cap)}" draggable="false">`;
      lbx.querySelector(".lbx__cap").innerHTML = d.href ? `<a href="${d.href}">${esc(d.cap)}</a>` : esc(d.cap); };
    const go = k => { cur = (k + items.length) % items.length; fill(); };
    const close = () => { lbx.classList.remove("is-open"); document.documentElement.classList.remove("lbx-lock"); };
    const open = i => {
      if (!lbx) {
        lbx = document.createElement("div"); lbx.className = "lbx"; lbx.setAttribute("role", "dialog"); lbx.setAttribute("aria-modal", "true");
        lbx.innerHTML = `<button type="button" class="lbx__close" aria-label="${((window.klukwaT && window.klukwaT("ui.close")) || "Закрыть")}"><img src="assets/img/ui/close-o.svg" alt="" width="32" height="33"></button>
          <button type="button" class="lbx__arr lbx__arr--prev" aria-label="${((window.klukwaT && window.klukwaT("ui.prev")) || "Предыдущая")}"><img src="assets/img/ui/arrow-dbl-left.svg" alt="" width="35" height="37"></button>
          <figure class="lbx__fig"><div class="lbx__pic"></div><figcaption class="lbx__cap wk__cap"></figcaption></figure>
          <button type="button" class="lbx__arr lbx__arr--next" aria-label="${((window.klukwaT && window.klukwaT("ui.next")) || "Следующая")}"><img src="assets/img/ui/arrow-dbl-right.svg" alt="" width="35" height="37"></button>`;
        document.body.appendChild(lbx);
        lbx.addEventListener("click", e => { if (e.target === lbx || e.target.closest(".lbx__close")) close(); });
        lbx.querySelector(".lbx__arr--prev").addEventListener("click", () => go(cur - 1));
        lbx.querySelector(".lbx__arr--next").addEventListener("click", () => go(cur + 1));
        let tx = null;
        lbx.addEventListener("touchstart", e => { tx = e.touches[0].clientX; }, { passive: true });
        lbx.addEventListener("touchend", e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
        addEventListener("keydown", e => { if (!lbx.classList.contains("is-open")) return;
          if (e.key === "Escape") close(); if (e.key === "ArrowLeft") go(cur - 1); if (e.key === "ArrowRight") go(cur + 1); });
      }
      cur = i; fill(); lbx.classList.add("is-open"); document.documentElement.classList.add("lbx-lock"); lbx.querySelector(".lbx__close").focus();
    };
    all.forEach((f, i) => f.addEventListener("click", e => { e.preventDefault(); open(i); }));

    /* места наезжают снизу на собранный коллаж и прилипают к шапке, как участники */
    const locs = $("pj-locs");
    if (locs) { const sp = document.createElement("div"); sp.className = "wl__tail"; box.append(locs, sp); box.classList.add("has-locs"); }
  }

  const places = (P && P.places) || [];
  /* ---------- текст, места, выставка ---------- */
  function render() {
    $("lp-year").textContent = d.year;
    $("lp-place").textContent = tx(d.place);
    document.title = `${tx(d.title)}, ${d.year} — Клюква`;
    $("pj-title").textContent = tx(d.title);
    const paras = P && P.intro ? (P.intro[L()] || P.intro.ru) : (d.text[L()] || d.text.ru);
    $("lp-text").innerHTML = paras.map((p) => `<p>${typo(p)}</p>`).join("");
    $("pj-ag-name").textContent = `${tx(d.title)}, ${d.year}`;

    $("pj-locs").hidden = !places.length;
    plBuild();

    if (P && P.quote && $("pj-quote")) { $("pj-quote").textContent = tx(P.quote); $("pj-quote-by").textContent = tx(P.quoteBy); }
    renderPeople();
    const prv = D[(i - 1 + D.length) % D.length], nxt = D[(i + 1) % D.length];
    const a = $("lp-prev"), b = $("lp-next");
    a.href = "location.html?y=" + prv.year; a.querySelector("b").textContent = ` ${prv.year} · ${tx(prv.title)}`;
    b.href = "location.html?y=" + nxt.year; b.querySelector("b").textContent = ` ${nxt.year} · ${tx(nxt.title)}`;
  }

  /* ---------- места: слева карточка как попап пленэра на карте, справа наша карта с метками мест ---------- */
  /* метки ставим схематично вокруг основной точки пленэра (смещения в px карты), направления примерно как на местности */
  const PL_OFF = { koni: [-10, -250], turya: [-150, -125], kozlovka: [0, 0], vym: [-105, 45], onezhye: [-25, 105], "srednyaya-otla": [-190, 165] };
  const plMap = $("pl-map"), plStage = $("pl-stage");
  let plCur = 0, plPins = [];
  function plBuild() {
    plStage.querySelectorAll(".pin").forEach((b) => b.remove());
    const pt = (d.points && d.points[0]) || [50, 50];
    plPins = places.map((p, k) => {
      const o = p.d || PL_OFF[p.id] || [(k - 2) * 70, 120], main = p.d ? k === 0 : (p.id === "kozlovka" || (!PL_OFF[p.id] && k === 0));
      const b = document.createElement("button"); b.type = "button";
      b.className = "pin pl__p" + (main ? " pl__p--main" : "");
      b.style.left = `calc(${pt[0]}% + ${o[0]}px)`; b.style.top = `calc(${pt[1]}% + ${o[1]}px)`;
      b.innerHTML = `<span class="pin__ring"><img src="${p.pic}" alt=""></span><span class="pin__label"><b>${esc(tx(p.name))}</b></span>`;
      b.addEventListener("click", () => { plCur = k; plFill(); });
      plStage.appendChild(b); b._o = o; return b;
    });
    plFill();
  }
  function plFrame() {
    const pt = (d.points && d.points[0]) || [50, 50], cw = plMap.clientWidth, ch = plMap.clientHeight;
    const W = Math.max(cw * 3.2, 2000), H = W * 2643 / 3770, o = (plPins[plCur] && plPins[plCur]._o) || [0, 0];
    plStage.style.width = W + "px"; plStage.style.height = H + "px";
    plStage.style.transform = `translate(${(cw * .5 - W * pt[0] / 100 - o[0]).toFixed(1)}px, ${(ch * .52 - H * pt[1] / 100 - o[1]).toFixed(1)}px)`;
  }
  addEventListener("resize", plFrame);
  function plFill() {
    if (!places.length) return;
    const k = plCur, p = places[k], n = places.length, nn = (i) => String(i + 1).padStart(2, "0");
    $("pl-track").innerHTML = `<img src="${p.pic}" alt="">` + (p.pano ? `<button class="pj-360" type="button" data-pano="${p.id}">${ICON360}360°</button>` : "");
    $("pl-n").textContent = nn(k) + " / " + nn(n - 1);
    $("pl-title").textContent = tx(p.name);
    $("pl-geo").textContent = `${p.geo[0].toFixed(4)}° N, ${p.geo[1].toFixed(4)}° E`;
    $("pl-lead").textContent = typo(tx(p.txt));
    $("pl-more").href = `https://yandex.ru/maps/?pt=${p.geo[1]},${p.geo[0]}&z=13&l=map`;
    $("pl-next").querySelector("span").textContent = tx(places[(k + 1) % n].name);
    plPins.forEach((b, i) => { b.classList.toggle("is-hot", i === k); b.classList.toggle("is-open", i === k); });
    plFrame();
  }
  $("pl-next").addEventListener("click", () => { plCur = (plCur + 1) % places.length; plFill(); });

  /* десктоп: пока блок мест стоит, скролл листает места по порядку */
  let plStep = -1;
  const STEP = 0.55;
  function plTail() {
    const t = document.querySelector(".wl__tail");
    if (t && places.length) t.style.height = ((places.length - 1) * STEP + 0.35) * 100 + "vh";
    return t;
  }
  function plScroll() {
    const t = plTail(), sec = $("pj-locs");
    if (sec) { const lb = sec.querySelector(".pl__label"); if (lb && sec.dataset.label !== lb.textContent) sec.dataset.label = lb.textContent; }
    if (!t || !sec || !places.length) return;
    const vh = innerHeight, gone = vh - t.getBoundingClientRect().top;
    const k = Math.max(0, Math.min(places.length - 1, Math.floor(gone / (vh * STEP))));
    if (k !== plStep) { plStep = k; if (k !== plCur) { plCur = k; plFill(); } }
  }
  plTail(); addEventListener("scroll", plScroll, { passive: true }); addEventListener("resize", () => { plTail(); plScroll(); });

  render();
  document.addEventListener("klukwa:lang", render);

}
/* фото лет 2013–2021 приходят пачкой (assets/proj/<год>.js, несколько МБ). Пока она грузится, сразу показываем
   год, название, место, текст и обложку года, а всё остальное собираем, когда пачка пришла */
(function () {
  if (!window.KLUKWA_PJ_WAIT || window.KLUKWA_PJ_IMG) { klukwaPjMain(); return; }
  const D = window.KLUKWA_DATA.years, y = +(new URLSearchParams(location.search).get("y") || 2012);
  const d = D.find((x) => x.year === y) || D[0], PR = (window.KLUKWA_PROJECTS || {})[d.year];
  const L = () => (window.klukwaLang ? window.klukwaLang() : "ru"), tx = (o) => (o && (o[L()] || o.ru)) || "";
  const $ = (id) => document.getElementById(id);
  const pre = () => {
    $("lp-year").textContent = d.year; $("pj-title").textContent = tx(d.title); $("lp-place").textContent = tx(d.place);
    const paras = PR && PR.intro ? (PR.intro[L()] || PR.intro.ru) : (d.text[L()] || d.text.ru);
    $("lp-text").innerHTML = paras.map((p) => `<p>${String(p).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("");
    $("pj-ag-name").textContent = `${tx(d.title)}, ${d.year}`;
  };
  pre(); document.addEventListener("klukwa:lang", pre);
  $("pj-gal-frame").innerHTML = `<img src="assets/img/years/${d.photo}" alt="" class="on" fetchpriority="high">`;
  const go = () => { document.removeEventListener("klukwa:lang", pre); klukwaPjMain(); };
  if (window.KLUKWA_PJ_IMG) go(); else addEventListener("klukwa:pj", go, { once: true });
})();

/* десктоп: колёсико сначала докручивает текст слева, заголовок и фото стоят на месте */
(function () {
  const top = document.querySelector(".pj-top"), col = document.querySelector(".pj-l");
  if (!top || !col) return;
  const upd = () => col.classList.toggle("is-end", col.scrollTop + col.clientHeight >= col.scrollHeight - 2);
  col.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); setTimeout(upd, 300);
  top.addEventListener("wheel", e => {
    if (innerWidth <= 900 || e.ctrlKey) return;
    if (scrollY > 2) return;                            // страница уже поехала
    const dy = e.deltaY * (e.deltaMode === 1 ? 32 : 1);
    const max = col.scrollHeight - col.clientHeight;
    if ((dy > 0 && col.scrollTop < max - 1) || (dy < 0 && col.scrollTop > 0 && scrollY < 2)) {
      e.preventDefault(); col.scrollTop += dy;
    }
  }, { passive: false });
})();

/* десктоп: верх стоит, участники выплывают снизу; вместо аудиогида — «участники» */
(function () {
  const head = document.getElementById("pj-head"), pp = document.getElementById("pj-people"), st = document.getElementById("pj-stage");
  if (!head || !pp || !st) return;
  const setH = () => st.style.setProperty("--hh", head.offsetHeight + "px");
  new ResizeObserver(setH).observe(head); setH();
  let raf = 0;
  const chk = () => { raf = 0;
    const pt = pp.getBoundingClientRect().top;
    const on = innerWidth > 900 && pt < innerHeight * .55;
    head.classList.toggle("is-pp", on);
    /* когда участники отлипают — заголовок уезжает вместе с ними */
    const d = innerWidth > 900 ? 94 + head.offsetHeight - pt : 0;
    head.style.transform = d > 0.5 ? `translateY(${-d}px)` : ""; };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(chk); }, { passive: true });
  addEventListener("resize", chk); chk();
})();

/* фото-разделитель: картинка едет медленнее страницы */
(function () {
  const sec = document.querySelector(".lp-quote--photo"); if (!sec || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const img = sec.querySelector("img"); let raf = 0;
  const go = () => { raf = 0; const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const c = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight)); img.style.transform = `translate3d(0,${(c * 12).toFixed(2)}%,0)`; };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(go); }, { passive: true }); go();
})();

// высота полосы аудиогида внизу экрана: блок мест встаёт над ней, ничего не перекрывается
(function () {
  const ag = document.getElementById("pj-ag"); if (!ag) return;
  const set = () => document.documentElement.style.setProperty("--agh", ag.offsetHeight + "px");
  set(); if (window.ResizeObserver) new ResizeObserver(set).observe(ag); addEventListener("resize", set);
})();
