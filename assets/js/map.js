/* Карта: метки пленэров, маршрут, круглая карточка локации */
(function () {
  const DATA = window.KLUKWA_DATA, D = DATA.years;
  const L = () => window.klukwaLang ? window.klukwaLang() : "ru";
  const tx = (o) => (o && (o[L()] || o.ru)) || "";
  const stage = document.getElementById("stage");
  const yearsRow = document.getElementById("years");
  const modal = document.getElementById("modal");
  const K = 37.7, KY = 26.43; // % → координаты viewBox 3770×2643

  // маршрут экспедиций — красный пунктир из точек
  // каждая линия рисуется дважды: снизу синяя обводка (halo), сверху красные точки — так маршрут читается поверх рек
  const line = (seg, i, halo) => `<polyline class="${i >= (DATA.routeDashFrom ?? 3) ? "sea" : ""}${halo ? " halo" : ""}" points="${seg.map((p) => `${p[0] * K},${p[1] * KY}`).join(" ")}"/>`;
  document.getElementById("route").innerHTML =
    DATA.route.map((seg, i) => line(seg, i, true)).join("") + DATA.route.map((seg, i) => line(seg, i, false)).join("");

  // подписи городов, морей и островов, как в макете (не кликаются); маленькие точки городов без пленэров
  (DATA.cityDots || []).forEach((p) => {
    const s = document.createElement("span");
    s.className = "mapp__dot"; s.style.left = p[0] + "%"; s.style.top = p[1] + "%";
    stage.appendChild(s);
  });
  const placeEls = (DATA.places || []).map((p) => {
    const s = document.createElement("span");
    s.className = "mapp__place"; s.style.left = p.at[0] + "%"; s.style.top = p.at[1] + "%";
    stage.appendChild(s);
    return [s, p];
  });
  const placeText = () => placeEls.forEach(([s, p]) => { s.textContent = tx(p); });
  placeText();
  document.addEventListener("klukwa:lang", placeText);
  // размер подписей — от ширины карты (как в макете: 16px при ширине картинки 1572px)
  new ResizeObserver(() => stage.style.setProperty("--sw", stage.offsetWidth)).observe(stage);

  const markers = [];
  D.forEach((d) => {
    d.points.forEach((p, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pin" + (i ? " pin--sub" : "");
      b.style.left = p[0] + "%";
      b.style.top = p[1] + "%";
      b.dataset.year = d.year;
      b.innerHTML = `<span class="pin__ring"><svg class="pin__ph" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="ph${d.year}${i}"><circle cx="50" cy="50" r="${i ? 37 : 36}"/></clipPath><image href="assets/img/years/pin/${d.photo}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice" clip-path="url(#ph${d.year}${i})"/></svg></span>` +
        (i ? "" : `<span class="pin__label"><b></b></span>`);
      b.addEventListener("click", () => open(d, b));
      b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hover = d.year; apply(); } });
      // увели мышь с метки в пустое место — сброс к стартовому кадру, где год ещё не выбран
      b.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hover = null; apply(); resetYear(); } });
      b.addEventListener("focus", () => { if (b.matches(":focus-visible")) { hover = d.year; apply(); } });
      b.addEventListener("blur", () => { hover = null; apply(); });
      stage.appendChild(b);
      markers.push(b);
    });
    const c = document.createElement("button");
    c.type = "button"; c.className = "mapp__year"; c.dataset.year = d.year;
    c.textContent = d.year;
    c.addEventListener("click", () => pickYear(d.year));
    // наведение — только мышью: на телефоне касание не должно «залипать» подсветкой поверх скролла
    // наведение мышью на год = как будто до него доскроллили (только мышь: на телефоне касание — это нажатие)
    c.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && c.getAttribute("aria-current") !== "true") pickYear(d.year); });
    yearsRow.appendChild(c);
  });

  function labels() {
    markers.forEach((b) => {
      const d = D.find((x) => x.year == b.dataset.year);
      b.setAttribute("aria-label", `${d.year} — ${tx(d.title)}. ${tx(d.place)}`);
      const l = b.querySelector(".pin__label");
      if (l) l.querySelector("b").textContent = tx(d.title);
    });
  }
  labels();
  document.addEventListener("klukwa:lang", () => { labels(); if (modal.open && current) fill(current); });

  // подсветка года: наведение на метку/год → открытая локация → год, до которого доскроллили (или выбранный нажатием)
  let hover = null, scrollYear = null;
  function apply() {
    const y = hover != null ? hover : (modal.open && current ? current.year : scrollYear);
    markers.forEach((b) => b.classList.toggle("is-hot", y != null && b.dataset.year == y));
    // метка открытого места — в «раскрытом» виде: фото в кольце из красных точек, как при наведении
    markers.forEach((b) => b.classList.toggle("is-open", !!(modal.open && current && b.dataset.year == current.year && !b.classList.contains("pin--sub"))));
    yearsRow.querySelectorAll(".mapp__year").forEach((c) => c.setAttribute("aria-current", String(y != null && c.dataset.year == y)));
  }
  const wide = () => innerWidth > 1200;
  let drag = null, dragged = false, two = null;
  const mpin = document.getElementById("mpin");
  // на телефоне высота окна «дышит», когда прячется адресная строка, — шаги считаем от запомненной высоты, иначе карта дёргается
  let VH = innerHeight, VW = innerWidth;
  const geo = () => ({ appear: VH * 0.3, step: VH * 1.0 }); // шаг между годами — целый экран скролла, переключение спокойнее
  function resetYear() {
    if (scrollYear == null || modal.open || drag) return;
    scrollTo({ top: mpin.getBoundingClientRect().top + scrollY, behavior: "instant" });
  }
  function pickYear(year) {
    // нажатие на год = страница сразу оказывается там, куда бы мы до него доскроллили; дальше скролл идёт от этого места.
    // Карта при этом плавно переезжает к метке года
    const i = D.findIndex((d) => d.year == year), { appear, step } = geo();
    hover = null;
    scrollTo({ top: mpin.getBoundingClientRect().top + scrollY + appear + step * (i + 0.5), behavior: "instant" });
  }
  // плавный сдвиг карты (своя анимация, мягче встроенной): ~1.1 с, ease-in-out; новый год подхватывает движение с места
  let gl = null;
  function glide(x, y) {
    const sc = stage.parentElement;
    x = Math.max(0, Math.min(x, sc.scrollWidth - sc.clientWidth));
    y = Math.max(0, Math.min(y, sc.scrollHeight - sc.clientHeight));
    if (gl) cancelAnimationFrame(gl.raf);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { sc.scrollLeft = x; sc.scrollTop = y; return; }
    const x0 = sc.scrollLeft, y0 = sc.scrollTop, t0 = performance.now(), T = 1400;
    const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    gl = {};
    const step = (now) => {
      const k = ease(Math.min(1, (now - t0) / T));
      sc.scrollLeft = x0 + (x - x0) * k; sc.scrollTop = y0 + (y - y0) * k;
      if (k < 1) gl.raf = requestAnimationFrame(step); else gl = null;
    };
    gl.raf = requestAnimationFrame(step);
  }
  function focusPin(year) {
    const pin = markers.find((b) => b.dataset.year == year);
    const sc = stage.parentElement;
    // на узких экранах карта плавно сдвигается вбок, чтобы метка года встала по центру экрана
    if (pin && (sc.scrollWidth > sc.clientWidth || sc.scrollHeight > sc.clientHeight)) {
      const r = sc.getBoundingClientRect();
      glide(stage.offsetLeft + pin.offsetLeft - (innerWidth / 2 - r.left), stage.offsetTop + pin.offsetTop - (sc.clientHeight + box.querySelector('.mapp__label').getBoundingClientRect().bottom - r.top) / 2);
    }
  }

  // карточка места: панель справа (десктоп) или шторка снизу (адаптив). Карта и годы остаются видны и синхронны с карточкой
  let current = null, opener = null;
  const $ = (id) => document.getElementById(id);
  const track = $("m-track");
  const photosOf = (d) => ["years/" + d.photo].concat(d.photos || []);
  function fill(d) {
    const ph = photosOf(d);
    track.innerHTML = ph.map((src, i) => `<img src="assets/img/${src}" alt="" ${i ? 'loading="lazy"' : ""} decoding="async">`).join("");
    track.scrollLeft = 0;
    modal.classList.toggle("is-single", ph.length < 2);
    $("m-dots").innerHTML = ph.length > 1 ? ph.map(() => "<b></b>").join("") : "";
    carState();
    $("m-year").textContent = d.year;
    $("modal-title").textContent = tx(d.title);
    $("m-place").textContent = tx(d.place);
    $("m-lead").textContent = tx(d.lead);
    $("m-more").href = "location.html?y=" + d.year;
    const i = D.indexOf(d), pv = D[i - 1], nx = D[i + 1];
    $("m-yprev").hidden = !pv; $("m-ynext").hidden = !nx;
    if (pv) { $("m-yprev").querySelector("span").textContent = pv.year; $("m-yprev").setAttribute("aria-label", pv.year + " — " + tx(pv.title)); }
    if (nx) { $("m-ynext").querySelector("span").textContent = nx.year; $("m-ynext").setAttribute("aria-label", nx.year + " — " + tx(nx.title)); }
  }
  // карусель фото: листается пальцем/тачпадом (scroll-snap) и стрелками; счётчик и точки следят за прокруткой
  const slideW = () => (track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 12 : 1);
  function carState() {
    const n = track.children.length, k = Math.min(n - 1, Math.round(track.scrollLeft / slideW()));
    $("m-count").textContent = n > 1 ? (k + 1) + " / " + n : "";
    $("m-dots").querySelectorAll("b").forEach((b, i) => b.classList.toggle("on", i === k));
    $("m-prev").disabled = k <= 0; $("m-next").disabled = k >= n - 1;
  }
  track.addEventListener("scroll", carState, { passive: true });
  $("m-prev").addEventListener("click", () => track.scrollBy({ left: -slideW(), behavior: "smooth" }));
  $("m-next").addEventListener("click", () => track.scrollBy({ left: slideW(), behavior: "smooth" }));
  // соседние годы в карточке = как будто доскроллили до них: годы слева, метка и карта переключаются вместе
  $("m-yprev").addEventListener("click", () => { const i = D.indexOf(current); if (D[i - 1]) show(D[i - 1]); });
  $("m-ynext").addEventListener("click", () => { const i = D.indexOf(current); if (D[i + 1]) show(D[i + 1]); });
  function show(d) {
    current = d; fill(d); apply();
    if (scrollYear != d.year) pickYear(d.year);
    centerOn(d);
  }
  function placeModal() {
    if (wide()) { const h = document.querySelector(".header"); modal.style.top = Math.round(h ? h.getBoundingClientRect().bottom : 94) + "px"; } else modal.style.top = "";
    const sc2 = modal.querySelector(".lp__scroll"); if (sc2) sc2.scrollTop = 0;   // карточка без прокрутки: всегда с самого верха
  }
  function open(d, from) {
    opener = opener || from;
    // на десктопе карточка начинается по верху карты (вровень с первым годом) и не перекрывает меню
    placeModal();
    if (!modal.open) { modal.show(); document.documentElement.classList.add("lp-open"); }
    if (!hRaf) hideUnder();
    show(d);
    modal.focus({ preventScroll: true });
  }
  // карточка снизу: годы, которые оказались под ней, прячем целиком, чтобы ничего не торчало над её краем
  let hRaf = 0;
  function hideUnder() {
    // карточка снизу (мобильный и планшет): колонку годов вместе с пунктиром прячем целиком
    const on = modal.open && !wide();
    yearsRow.style.visibility = on ? "hidden" : ""; yearsRow.style.clipPath = "";
    yearsRow.querySelectorAll(":scope > :not(.sr-only)").forEach((e) => { e.style.visibility = on ? "hidden" : ""; });
    hRaf = modal.open ? requestAnimationFrame(hideUnder) : 0;
  }
  function closePanel() { if (modal.open) modal.close(); }
  modal.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closePanel(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.open) closePanel(); });
  modal.addEventListener("close", () => {
    document.documentElement.classList.remove("lp-open");
    cancelAnimationFrame(hRaf); hRaf = 0; hideUnder();
    stage.style.transform = ""; current = null;
    opener && opener.focus({ preventScroll: true }); opener = null;
    apply(); tick();
  });
  // карта встаёт так, чтобы метка открытого места оказалась в центре свободной части экрана
  function centerOn(d) {
    const pt = d.points[0];
    if (wide()) {
      // размеры панели берём без учёта анимации выезда (offsetWidth), иначе центр считается по ещё не выехавшей панели
      const yr = yearsRow.getBoundingClientRect();
      const free = { l: yr.right + 24, r: innerWidth - modal.offsetWidth, t: 94, b: innerHeight };
      const S = 2, sr = sc.getBoundingClientRect();
      const x0 = sr.left + stage.offsetLeft - sc.scrollLeft, y0 = sr.top + stage.offsetTop - sc.scrollTop;
      const px = stage.offsetWidth * pt[0] / 100, py = stage.offsetHeight * pt[1] / 100;
      // точка зума постоянная (0 0), иначе при смене года origin прыгает мгновенно и карта дёргается
      stage.style.transformOrigin = "0 0";
      stage.style.transform = `translate(${((free.l + free.r) / 2 - x0 - px * S).toFixed(1)}px, ${((free.t + free.b) / 2 - y0 - py * S).toFixed(1)}px) scale(${S})`;
    } else {
      const r = sc.getBoundingClientRect(), top = box.querySelector(".mapp__label").getBoundingClientRect().bottom;
      const sheet = innerHeight - modal.offsetHeight;
      glide(stage.offsetLeft + stage.offsetWidth * pt[0] / 100 - (innerWidth / 2 - r.left),
            stage.offsetTop + stage.offsetHeight * pt[1] / 100 - ((top + sheet) / 2 - r.top));
    }
  }

  // раскладка: годы — столбиком под логотипом, по высоте карты; на узких экранах карта во всю высоту блока
  const sc = stage.parentElement, box = mpin.querySelector(".mapp__box");
  const ZOOM = 1.3; // карта на узких экранах — на весь экран (под заголовком и годами)
  function layout() {
    const logo = document.querySelector(".header__logo");
    if (logo) { const r = logo.getBoundingClientRect(); box.style.setProperty("--lx", (r.left + r.width / 2).toFixed(1) + "px"); }
    // на экранах с бургер-меню годы стоят справа, по центру под бургером
    const bg = document.querySelector(".burger");
    if (bg && bg.offsetWidth) { const r = bg.getBoundingClientRect(); box.style.setProperty("--bx", (innerWidth - r.left - r.width / 2).toFixed(1) + "px"); }
    if (wide()) {
      /* большие экраны: карта целиком по высоте.
         Если по ширине не влезает — обрезаем левую часть (там нет мест проекта, не дальше 28% ширины карты) */
      const ar = sc.parentElement.getBoundingClientRect(), A = 3770 / 2643, Y0 = 0, Y1 = 1, XL = .28;
      const PAD = 32;                                     // отступ карты (и годов) от низа экрана
      const W = Math.min(ar.width / (1 - XL), (ar.height - PAD) * A), H = W / A;
      stage.style.width = W + "px";
      stage.style.top = "0px"; stage.style.left = "0px";
      const nr = stage.getBoundingClientRect();          // где карта стоит без сдвига
      const want = ar.top + Math.max(0, (ar.height - PAD - H) / 2);
      stage.style.top = (want - nr.top).toFixed(1) + "px";
      stage.style.left = ((W > ar.width ? ar.right - W : ar.left + (ar.width - W) / 2) - nr.left).toFixed(1) + "px";
      const sr = stage.getBoundingClientRect(), br = box.getBoundingClientRect();
      const t = Math.max(sr.top, ar.top), b = Math.min(sr.bottom, ar.bottom);
      box.style.setProperty("--gt", (t - br.top).toFixed(1) + "px");
      box.style.setProperty("--gh", (b - t).toFixed(1) + "px");
    } else {
      // на узких экранах карта крупнее блока (зум) — двигается к выбранному году по обеим осям
      stage.style.top = ""; stage.style.left = "";
      stage.style.width = Math.round(sc.clientHeight * ZOOM * 3770 / 2643) + "px";
    }
  }
  // узкие экраны: карта едет ровно вместе со скроллом (без запаздывания) и замирает на каждом годе
  function pinTarget(year) {
    const pin = markers.find((b) => b.dataset.year == year), r = sc.getBoundingClientRect();
    const lb = box.querySelector(".mapp__label").getBoundingClientRect().bottom;
    return { x: stage.offsetLeft + pin.offsetLeft - (innerWidth / 2 - r.left), y: stage.offsetTop + pin.offsetTop - (sc.clientHeight + lb - r.top) / 2 };
  }
  // большие экраны: сдвиг карты по вертикали, чтобы метка года встала по центру области (в пределах краёв карты)
  let WB = null;
  function wTarget(year) {
    if (!WB) return 0;
    const d = D.find((x) => x.year == year), py = d.points.reduce((a, p) => a + p[1], 0) / d.points.length / 100;
    const { ar, H, nt } = WB;
    return Math.min(ar.top, Math.max(ar.bottom - H, ar.top + ar.height / 2 - H * py)) - nt;
  }
  let wAim = null, wRaf = 0, wCur = null;
  function followW(into) {
    const { appear, step } = geo(), hold = step * 0.25;
    const keys = [{ s: 0, p: wTarget(D[0].year), h: 0 }].concat(D.map((d, i) => ({ s: appear + step * (i + 0.5), p: wTarget(d.year), h: hold })));
    let p = keys[keys.length - 1].p;
    for (let k = 0; k < keys.length - 1; k++) {
      const A = keys[k], B = keys[k + 1];
      if (into < B.s) { const a = A.s + A.h, b = B.s - B.h; p = A.p + (B.p - A.p) * ease(Math.max(0, Math.min(1, (into - a) / Math.max(1, b - a)))); break; }
    }
    wAim = p; if (!wRaf) wRaf = requestAnimationFrame(wChase);
  }
  function wChase() {
    wRaf = 0; if (wAim == null || modal.open) { wCur = null; return; }
    if (wCur == null) wCur = parseFloat(stage.style.top) || 0;
    wCur += (wAim - wCur) * 0.12; if (Math.abs(wAim - wCur) < 0.5) wCur = wAim;
    stage.style.top = wCur.toFixed(1) + "px";
    if (wCur !== wAim) wRaf = requestAnimationFrame(wChase); else wCur = null;
  }
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function follow(into) {
    const { appear, step } = geo(), hold = step * 0.25; // на каждом годе карта стоит половину шага, другую половину — переезд
    const keys = [{ s: 0, p: startTarget(), h: 0 }].concat(D.map((d, i) => ({ s: appear + step * (i + 0.5), p: pinTarget(d.year), h: hold })));
    let p = keys[keys.length - 1].p;
    for (let k = 0; k < keys.length - 1; k++) {
      const A = keys[k], B = keys[k + 1];
      if (into < B.s) {
        const a = A.s + A.h, b = B.s - B.h, t = ease(Math.max(0, Math.min(1, (into - a) / Math.max(1, b - a))));
        p = { x: A.p.x + (B.p.x - A.p.x) * t, y: A.p.y + (B.p.y - A.p.y) * t };
        break;
      }
    }
    // колесо мыши двигает страницу рывками по ~100px — карта не прыгает за ними, а мягко догоняет цель (≈0.15 с)
    aim = p;
    if (!raf) raf = requestAnimationFrame(chase);
  }
  let aim = null, raf = 0, cx = null, cy = null;
  function chase() {
    raf = 0;
    if (!aim || drag || two) { cx = cy = null; return; }
    if (cx == null) { cx = sc.scrollLeft; cy = sc.scrollTop; }
    cx += (aim.x - cx) * 0.22; cy += (aim.y - cy) * 0.22;
    if (Math.abs(aim.x - cx) < 0.5 && Math.abs(aim.y - cy) < 0.5) { cx = aim.x; cy = aim.y; }
    sc.scrollLeft = cx; sc.scrollTop = cy;
    if (cx !== aim.x || cy !== aim.y) raf = requestAnimationFrame(chase); else cx = cy = null;
  }
  function tick() {
    const into = -mpin.getBoundingClientRect().top, { appear, step } = geo();
    const i = into > appear ? Math.min(D.length - 1, Math.floor((into - appear) / step)) : -1;
    const y = i >= 0 ? D[i].year : null;
    if (y !== scrollYear) {
      scrollYear = y;
      if (modal.open && y != null && (!current || current.year != y)) { current = D[i]; fill(current); centerOn(current); }
      apply();
    }
    if (!wide() && !drag && !two && !modal.open) follow(into);
  }
  layout();
  // стартовый кадр на узких экранах: от верхней метки 2014 до «Нити» внизу, «Книга художника» чуть правее и ниже центра
  function startTarget() {
    const k = D.find((d) => d.year == 2013).points[0];
    return { x: stage.offsetLeft + stage.offsetWidth * k[0] / 100 - sc.clientWidth * 0.505,
             y: stage.offsetTop + stage.offsetHeight * k[1] / 100 - sc.clientHeight * 0.643 };
  }
  function startFrame() { const t = startTarget(); sc.scrollLeft = t.x; sc.scrollTop = t.y; }
  addEventListener("load", () => { layout(); tick(); });
  addEventListener("resize", () => {
    if (innerWidth === VW && Math.abs(innerHeight - VH) < 160) return; // только адресная строка — ничего не пересчитываем
    VW = innerWidth; VH = innerHeight; layout(); tick();
    if (modal.open && current) { placeModal(); centerOn(current); }   // размер окна поменялся при открытой карточке — заново ставим карту к метке
  });
  addEventListener("scroll", tick, { passive: true });
  tick();

  // карту двигаем только перетаскиванием: зажатой левой кнопкой мыши или пальцем.
  // Колесо и обычный скролл страницы над картой листают годы (вложенной прокрутки у карты нет)
  drag = null; dragged = false;
  sc.addEventListener("pointerdown", (e) => {
    if (wide() || e.pointerType !== "mouse" || e.button !== 0) return; // палец — см. ниже: двумя пальцами
    if (gl) { cancelAnimationFrame(gl.raf); gl = null; }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop };
    dragged = false;
  });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragged && Math.hypot(dx, dy) > 5) { dragged = true; sc.classList.add("is-drag"); try { sc.setPointerCapture(e.pointerId); } catch (_) {} }
    if (dragged) { sc.scrollLeft = drag.l - dx; sc.scrollTop = drag.t - dy; }
  });
  const end = () => { drag = null; sc.classList.remove("is-drag"); };
  addEventListener("pointerup", end); addEventListener("pointercancel", end);
  // на телефоне: один палец — обычный скролл страницы (листает годы), два пальца — двигают карту
  two = null;
  const mid = (t) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
  sc.addEventListener("touchstart", (e) => {
    if (wide() || e.touches.length !== 2) return;
    if (gl) { cancelAnimationFrame(gl.raf); gl = null; }
    const m = mid(e.touches); two = { x: m.x, y: m.y, l: sc.scrollLeft, t: sc.scrollTop }; dragged = false;
    e.preventDefault();
  }, { passive: false });
  sc.addEventListener("touchmove", (e) => {
    if (!two || e.touches.length !== 2) return;
    e.preventDefault();
    const m = mid(e.touches), dx = m.x - two.x, dy = m.y - two.y;
    if (Math.hypot(dx, dy) > 5) dragged = true;
    sc.scrollLeft = two.l - dx; sc.scrollTop = two.t - dy;
  }, { passive: false });
  sc.addEventListener("touchend", (e) => { if (e.touches.length < 2) two = null; });
  sc.addEventListener("touchcancel", () => { two = null; });
  // после перетаскивания клик по метке не открывает карточку
  sc.addEventListener("click", (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);

  const y = new URLSearchParams(location.search).get("y");
  const start = D.find((d) => d.year == y);
  if (start) open(start, null);
})();
