/* Главная: параллакс по скроллу — небо с пароходом, море поднимается и прячет пароход наполовину */
(function () {
  const hero = document.querySelector(".hero");
  const porthole = null; /* иллюминатор теперь живёт в своём скрипте ниже */
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = (t) => 1 - Math.pow(1 - t, 2);
  // ---- участники: сетка собирается из базы assets/js/people.js ----
  const PEOPLE = window.KLUKWA_PEOPLE || [];
  // точки сетки 9×5: сначала расстановка из макета, потом остальные клетки вразброс
  const SLOTS = [[4,1],[2,2],[4,2],[5,2],[4,4],[1,3],[3,3],[6,3],[2,4],[7,4],[1,5],[5,5],[1,1],[1,2],[5,1],[6,5],[7,5],[7,2],[6,1],[8,4],[9,5],[9,2],
    [3,1],[8,3],[3,5],[9,1],[2,3],[8,5],[3,4],[6,2],[9,4],[2,5],[7,1],[5,3],[8,2],[1,4],[6,4],[4,5],[7,3],[2,1],[9,3],[3,2],[8,1],[5,4],[4,3]];
  // порядок клеток «каждая следующая — дальше всех от уже занятых»: любое число людей ложится равномерно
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
  // сетка: клетка всегда 147px, фото 121px. Меняется только число колонок и рядов — сколько влезает на экран
  let COLS = 9, ROWS = 5, CELL = 147, H_ = 0;
  const MAXN = Math.max(22, ...[2012,2013,2014,2015,2016,2017,2018,2019,2020,2021,2022].map((y) => PEOPLE.filter((p) => p.y.includes(y)).length));
  function gridDims() {
    let cols, rows;
    if (innerWidth <= 1200) {
      // экраны с бургер-меню: блок = высота экрана. Размер клетки считаем по самому большому году (2013),
      // чтобы его сетка уместилась от верха 2012 до низа 2022; с этим же размером показываем и все остальные годы
      const mem = mgrid.closest(".members"), yrs = mem.querySelector(".members__years");
      const cs = getComputedStyle(mem), ys = getComputedStyle(yrs);
      const W = mem.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - yrs.offsetWidth - parseFloat(ys.marginLeft) - parseFloat(ys.marginRight) - parseFloat(cs.columnGap);
      const H = mem.clientHeight - parseFloat(cs.paddingBottom) - yrs.offsetTop;
      let best = [2, 1, 0];
      for (let c = 2; c <= 9; c++) {
        const r = Math.ceil(MAXN / c), cell = Math.floor(Math.min(W / c, H / r, 147));
        if (cell > best[2]) best = [c, r, cell];
      }
      H_ = H;
      return best;
    }
    cols = Math.max(3, Math.min(9, Math.floor((innerWidth - 127 - 130) / 147)));
    rows = Math.max(3, Math.min(5, Math.floor((innerHeight - 140 - 16) / 147)));
    return [cols, rows];
  }
  function cellsFor(n) {
    let rows = ROWS;
    while (COLS * rows < n) rows++;           // людей больше, чем клеток на экране — добавляем ряд
    const cells = [];
    for (let r = 1; r <= rows; r++) for (let c = 1; c <= COLS; c++) cells.push([c, r]);
    // на всех экранах — вразброс по всей сетке, как на большом экране (на адаптивах сетка рассчитана под 2013 год)
    return spreadOrder(cells);
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // страница каждого участника — artist.html?id=<id>, данные в assets/data/people/<id>.js
  const href = (p) => "artist.html?id=" + p.id;
  // имя на языке сайта: в английской версии — латиницей
  const nm = (p) => ((window.klukwaLang && window.klukwaLang() === "en" && p.e) || p.n || "");
  function memberHTML(p, cell) {
    const [c, r] = cell;
    const sur = (p.n || "").split(" ")[0];
    if (p.img) return p.id
      ? `<a class="member" href="${href(p)}" style="grid-column:${c};grid-row:${r}" aria-label="${esc(nm(p))}"><img src="${p.img}" alt="" loading="lazy" width="121" height="121"><span class="member__name">${esc(nm(p))}</span></a>`
      : `<span class="member" style="grid-column:${c};grid-row:${r}"><img src="${p.img}" alt="" loading="lazy" width="121" height="121"></span>`;
    const face = p.p ? `<img src="${typeof p.p === "string" ? p.p : "assets/img/people/" + p.id + ".webp"}" alt="" loading="lazy" width="121" height="121">`
                     : `<span class="member__ph">${esc(sur)}</span>`;
    return `<a class="member" href="${href(p)}" style="grid-column:${c};grid-row:${r}" aria-label="${esc(nm(p))}">${face}<span class="member__name">${esc(nm(p))}</span></a>`;
  }
  // без выбранного года — расстановка и фото из эскиза (members/m01–m22); кого узнали — ссылка на его страницу
  const SKETCH = ["orlova-olga","razmanova-anzhela","maslova-asya","karpacheva-olga","aksenovskiy-andrey","kozhevnikova-nadezhda","gesh-taras","zaroslov-pavel","sizonenko-oleg","vityazev-maksim","sivakova-marina","razmanova-anastasiya","aprasidi-mariya","belolipetskikh-anastasiya","antipin-aleks","vologzhannikova-veronika","novikov-ivan","razmanov-sergey","soloveva-natalya","lyantsevich-aneliya","samolet-igor","shuchalin-kirill"];
  const featured = SKETCH.map((id, k) => Object.assign({}, PEOPLE.find((p) => p.id === id) || { n: "" }, { img: `assets/img/members/m${String(k + 1).padStart(2, "0")}.webp` }));
  function membersHTML(year) {
    const list = year ? PEOPLE.filter((p) => p.y.includes(year)) : featured;
    // полная сетка 9×5 без выбранного года — расстановка из эскиза; иначе равномерно по доступным клеткам
    const cells = !year && COLS >= 9 && ROWS >= 5 ? SLOTS : cellsFor(list.length);
    return list.map((p, k) => memberHTML(p, cells[k])).join("");
  }
  function swapMembers(grid, year) {
    if (grid._year === year) return;
    grid._year = year;
    clearTimeout(grid._t);
    grid.classList.add("is-swap");
    grid._t = setTimeout(() => { grid.innerHTML = membersHTML(year); grid.classList.remove("is-swap"); }, 220);
  }
  const mgrid = document.querySelector(".members__grid");
  function layoutMembers(force) {
    if (!mgrid) return;
    const [c, r, cell = 147] = gridDims();
    if (!force && c === COLS && r === ROWS && cell === CELL) return;
    COLS = c; ROWS = r; CELL = cell;
    const yrs = mgrid.closest(".members").querySelector(".members__years");
    if (innerWidth <= 1200) {
      const ph = Math.round(cell * 121 / 147), off = (cell - ph) / 2;
      mgrid.style.setProperty("grid-template-columns", `repeat(${c}, ${cell}px)`, "important");
      mgrid.style.setProperty("grid-auto-rows", cell + "px", "important");
      mgrid.style.setProperty("--ph", ph + "px");
      // верх 2012 — на уровне верха фото первого ряда, низ 2022 — на уровне низа фото последнего ряда 2013 года
      const pb = Math.max(0, H_ - r * cell + off);
      yrs.style.setProperty("padding-top", off + "px", "important");
      yrs.style.setProperty("padding-bottom", pb + "px", "important");
      // пунктир между годами — только от 2012 до 2022, без хвоста ниже
      yrs.style.setProperty("--ypt", off + "px"); yrs.style.setProperty("--ypb", pb + "px");
    } else {
      ["grid-template-columns", "grid-auto-rows", "--ph"].forEach((k) => mgrid.style.removeProperty(k));
      ["padding-top", "padding-bottom", "--ypt", "--ypb"].forEach((k) => yrs.style.removeProperty(k));
      mgrid.style.gridTemplateColumns = `repeat(${c}, 147px)`;
      mgrid.style.gridAutoRows = "147px";
    }
    mgrid.innerHTML = membersHTML(mgrid._year || 0);
  }
  if (mgrid) { mgrid._year = 0; layoutMembers(true); addEventListener("resize", () => layoutMembers(false)); }

  function tick() {
    const stage = hero.querySelector(".hero__stage");
    const hold = innerHeight * 0.5; // после захвата кораблика всё уезжает вверх медленнее скролла
    const span = Math.max(1, hero.offsetHeight - stage.offsetHeight - hold);
    const d = reduce ? 0 : Math.min(hold, Math.max(0, scrollY - span));
    stage.style.transform = d ? `translateY(${(-d * 0.55).toFixed(1)}px)` : "";
    const p = reduce ? 1 : ease(Math.min(1, Math.max(0, scrollY / span)));
    hero.style.setProperty("--p", p.toFixed(4));
    const q = reduce ? 0 : Math.min(1, Math.max(0, (scrollY - span) / (innerHeight * 1.4)));
    hero.style.setProperty("--q", q.toFixed(4));
    hero.style.setProperty("--f", (q > 0 ? 1 - q * 0.85 : p).toFixed(4));
    // надпись: доходит до середины экрана и стоит, пока не покажется нижний край моря
    const sea = hero.querySelector(".hero__sea");
    const yn = sea.getBoundingClientRect().top + innerHeight * 0.22;
    const lift = Math.max(0, innerHeight - stage.getBoundingClientRect().bottom);
    const y = Math.max(yn, innerHeight * 0.5 - lift);
    sea.style.setProperty("--lg", (reduce ? 0 : y - yn).toFixed(1) + "px");
    // манифест: надпись доезжает до середины экрана и стоит, пока не покажется низ фото с оленем;
    // за это время край фото доезжает до правого края фото с лестницей
    const man = document.querySelector(".manifesto");
    const mt = man && man.querySelector(".manifesto__title");
    if (man && innerWidth > 760 && !reduce) {
      const ph = man.querySelector(".manifesto__photo"), lad = document.querySelector(".about__ladder");
      mt.style.transform = "";
      const tr = mt.getBoundingClientRect(), pr = ph.getBoundingClientRect();
      const lift = Math.max(0, innerHeight - pr.bottom);
      // заголовок стоит по центру экрана; подпись куратора доезжает до него снизу и дальше стоит вместе с ним
      // подпись куратора целиком помещается над низом фото и экрана (иначе синий блок наезжает на неё) — тогда вся сцена встаёт выше
      const cEl = man.querySelector(".manifesto__cite"), ch = cEl ? cEl.offsetHeight + 85 + 24 : 0;
      const want = Math.min(innerHeight / 2 - tr.height / 2 - lift, Math.min(innerHeight, pr.bottom) - ch - tr.height);
      const dy = want > tr.top ? want - tr.top : 0;
      mt.style.transform = dy ? `translateY(${dy.toFixed(1)}px)` : "";
      const cite = man.querySelector(".manifesto__cite");
      const rest = Math.max(0, pr.bottom - innerHeight);     // растяжка доходит до максимума, когда показался низ фото
      if (cite) {
        cite.style.transform = "";
        const ct = cite.getBoundingClientRect().top, target = tr.bottom + dy + 85;
        cite.style.transform = ct < target ? `translateY(${(target - ct).toFixed(1)}px)` : "";

      }
      const mr = man.getBoundingClientRect();
      const start = innerHeight * 0.75 - mr.top;               // >0 когда блок вошёл
      const span = Math.max(1, rest + start);
      const k = Math.min(1, Math.max(0, start / span));
      const kk = k * k * (3 - 2 * k);
      const cite0 = man && man.querySelector(".manifesto__cite");
      // сколько места до подписи куратора: фото расширяется не дальше, оставляя зазор 24px
      const citeRoom = (c) => {
        const ph = man.querySelector(".manifesto__photo");
        const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sx")) || 0;
        const cap = c.querySelector("figcaption") || c;
        return cap.getBoundingClientRect().left - (ph.getBoundingClientRect().right - cur) - 24;
      };
      document.documentElement.style.setProperty("--sx", (kk * Math.max(0, Math.min(lad ? lad.offsetWidth * 0.76 : 0, cite0 ? citeRoom(cite0) : 1e9))).toFixed(1) + "px");
      // граница перекраски букв = правый край фото оленя (считаем по факту, а не по формуле из макета)
      { const ph = man.querySelector(".manifesto__photo"), tl = mt.getBoundingClientRect().left;
        mt.style.setProperty("--cx", (ph.getBoundingClientRect().right - tl).toFixed(1) + "px"); }
    } else {
      document.documentElement.style.removeProperty("--sx");
      if (mt) mt.style.transform = "";
      const cite = man && man.querySelector(".manifesto__cite"); if (cite) cite.style.transform = "";
    }
    // участники: залипание и появление годов
    const pin = document.querySelector(".members-pin");
    if (pin) {
      const mem = pin.querySelector(".members");
      pin.style.setProperty("--mh", mem.offsetHeight + "px");
      // залипает, когда сетка с фото встаёт под шапкой (~140px от верха экрана)
      const grid = mem.querySelector(".members__grid");
      // если в году людей больше, чем клеток на экране, сетка получила лишние ряды — только тогда чуть уменьшаем её, чтобы влезла
      const fitH = innerWidth <= 1200 ? mem.clientHeight - grid.offsetTop - 24 : innerHeight - 140 - 16;
      const gs = innerWidth > 1200 && grid.offsetHeight > fitH ? fitH / grid.offsetHeight : 1;
      grid.style.transform = gs < 1 ? `scale(${gs.toFixed(3)})` : "";
      grid.style.transformOrigin = "50% 0";
      const gridTop = grid.offsetTop;
      const mt = innerWidth <= 1200 ? 0 : Math.min(0, 140 - gridTop);
      pin.style.setProperty("--mt", mt + "px");
      // столбик годов — по центру под логотипом-клюковкой
      const logo = document.querySelector(".header__logo");
      if (logo) { const lr0 = logo.getBoundingClientRect(); pin.style.setProperty("--lx", (lr0.left + lr0.width / 2).toFixed(1) + "px"); }
      // на экранах с бургер-меню годы стоят справа, по центру под бургером
      const bg = document.querySelector(".burger");
      if (bg && bg.offsetWidth) { const br0 = bg.getBoundingClientRect(); pin.style.setProperty("--bx", (innerWidth - br0.left - br0.width / 2).toFixed(1) + "px"); }
      // шкала годов по высоте совпадает с вертикальной надписью «участники»
      const lab = mem.querySelector(".members__label");
      const lr = lab.getBoundingClientRect(), mr = mem.getBoundingClientRect();
      // …но не выходит за экран в залипшем положении (на низких экранах надпись выше окна)
      const lt = mt + (lr.top - mr.top);
      const yt = mt + grid.offsetTop + 13 * gs,  // верх 2012 — на уровне верха первого ряда фото
         yb2 = Math.min(mt + grid.offsetTop + (grid.offsetHeight - 13) * gs, innerHeight - 24);  // низ 2022 — на уровне низа последнего ряда фото
      pin.style.setProperty("--gt", (yt - mt).toFixed(1) + "px");
      pin.style.setProperty("--gh", Math.max(0, yb2 - yt).toFixed(1) + "px");
      pin.style.setProperty("--yb", Math.max(24, mem.offsetHeight + mt - innerHeight + 28) + "px");
      const pr2 = pin.getBoundingClientRect();
      const hold = pin.offsetHeight - mem.offsetHeight;
      const into = mt - pr2.top;   // сколько прокручено с момента залипания
      // на телефоне высота окна «дышит» (адресная строка) — шаги годов считаем от запомненной высоты
      if (innerWidth !== pin._vw || Math.abs(innerHeight - (pin._vh || 0)) > 160) { pin._vw = innerWidth; pin._vh = innerHeight; }
      // на телефоне и планшете — по целому экрану скролла на год, чтобы один свайп давал один год
      const appear = pin._vh * 0.6, step = pin._vh * (innerWidth <= 1200 ? 1 : 0.4);

      pin._geo = { mt, appear, step };
      const yp = reduce ? 1 : Math.min(1, Math.max(0, into / appear));
      pin.style.setProperty("--yp", yp.toFixed(3));
      const chips = pin.querySelectorAll(".members__year");
      const idx = into > appear ? Math.min(chips.length - 1, Math.floor((into - appear) / step)) : -1;
      if (pin._idx !== idx) {
        pin._idx = idx;
        const y = idx >= 0 ? chips[idx].textContent.trim() : "";
        chips.forEach((c, i) => c.setAttribute("aria-current", i === idx ? "true" : "false"));
        swapMembers(grid, y ? +y : 0);
      }
    }
    if (porthole) {
      const r = porthole.getBoundingClientRect();
      const q = reduce ? 1 : Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height * 0.7)));
      porthole.style.setProperty("--r", (30 + q * 20).toFixed(1) + "%");
    }
  }
  // годы: нажатие = страница сразу встаёт туда, куда бы мы до этого года доскроллили; дальше скролл идёт от этого места
  document.querySelectorAll(".members__year").forEach((chip, i) => {
    const go = () => {
      const pin = document.querySelector(".members-pin");
      if (!pin._geo) return;
      const { mt, appear, step } = pin._geo;
      scrollTo({ top: pin.getBoundingClientRect().top + scrollY - mt + appear + step * (i + 0.5), behavior: "instant" });
    };
    chip.addEventListener("click", go);
    // наведение мышью = то же, что доскроллить до года
    chip.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && chip.getAttribute("aria-current") !== "true") go(); });
  });
  // адаптивы: после каждого жеста страница доезжает до ближайшего года — но не дальше чем на один год от того,
  // с которого начали (один свайп = один год, без перескоков)
  (function settleYears() {
    const pin = document.querySelector(".members-pin");
    if (!pin) return;
    let from = null, timer = 0, touching = false, auto = false;
    const pos = () => { const g = pin._geo; return g ? -pin.getBoundingClientRect().top + g.mt : null; };
    const idxAt = (into) => { const { appear, step } = pin._geo; return Math.round((into - appear) / step - 0.5); };
    const mark = () => { if (from == null && pin._geo) { const p = pos(); from = p; } };
    addEventListener("touchstart", () => { touching = true; auto = false; from = null; mark(); }, { passive: true });
    addEventListener("touchend", () => { touching = false; arm(); }, { passive: true });
    addEventListener("wheel", () => { if (auto) { auto = false; from = null; } mark(); arm(); }, { passive: true });
    addEventListener("scroll", () => { if (!auto) arm(); }, { passive: true });
    function arm() { clearTimeout(timer); timer = setTimeout(settle, 160); }
    function settle() {
      if (touching || innerWidth > 1200 || !pin._geo) { from = null; return; }
      const { appear, step, mt } = pin._geo, into = pos(), n = 11;
      const last = appear + step * (n - 0.5);
      if (into < -step * 0.2 || into > last + step * 0.5) { from = null; return; } // блок не на экране — не трогаем
      const start = from == null ? into : from;
      let k = Math.round((into - appear) / step - 0.5);
      const k0 = start < appear * 0.5 ? -1 : Math.round((start - appear) / step - 0.5);
      k = Math.max(k0 - 1, Math.min(k0 + 1, k));
      k = Math.max(-1, Math.min(n - 1, k));
      const target = k < 0 ? 0 : appear + step * (k + 0.5);
      from = null;
      if (Math.abs(target - into) < 2) return;
      auto = true;
      scrollTo({ top: pin.getBoundingClientRect().top + scrollY - mt + target, behavior: "smooth" });
      setTimeout(() => { auto = false; }, 700);
    }
  })();
  addEventListener("scroll", tick, { passive: true });
  addEventListener("resize", tick);
  tick();
  // «назад» со страницы художника: index.html#members — встаём на начало блока участников, без выбранного года
  if (location.hash === "#members") {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const toMembers = () => {
      const pin = document.querySelector(".members-pin");
      if (!pin) return;
      tick();
      const mt = pin._geo ? pin._geo.mt : 0;
      scrollTo({ top: pin.getBoundingClientRect().top + scrollY - mt + 1, behavior: "instant" });
      tick();
    };
    toMembers();
    requestAnimationFrame(toMembers);
    addEventListener("load", () => { toMembers(); setTimeout(toMembers, 150); }, { once: true });
  }
})();

/* иллюминатор → карта: на скролле круг растёт, потом сжимается в точку Козловки, вокруг проявляются карта, маршрут и пленэры */
(function () {
  const sec = document.querySelector(".phx"), DATA = window.KLUKWA_DATA;
  if (!sec || !DATA) return;
  const box = sec.querySelector(".phx__sticky"), stage = document.getElementById("phx-stage"), lens = document.getElementById("phx-lens");
  const svg = sec.querySelector(".phx__route");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const K = 37.7, KY = 26.43;
  const line = (seg, i, halo) => `<polyline class="${i >= (DATA.routeDashFrom ?? 3) ? "sea" : ""}${halo ? " halo" : ""}" points="${seg.map((p) => `${p[0] * K},${p[1] * KY}`).join(" ")}"/>`;
  svg.innerHTML = DATA.route.map((s, i) => line(s, i, true)).join("") + DATA.route.map((s, i) => line(s, i, false)).join("");
  const L = () => (window.klukwaLang ? window.klukwaLang() : "ru");
  const D = DATA.years, main = D[0];
  // как стартовый кадр основной карты: точки городов, подписи мест, метки пленэров и доп. локаций (разметка как в map.js)
  const tx = (o) => (o && (o[L()] || o.ru)) || "";
  (DATA.cityDots || []).forEach((p) => { const s = document.createElement("span"); s.className = "mapp__dot"; s.style.left = p[0] + "%"; s.style.top = p[1] + "%"; stage.appendChild(s); });
  const places = (DATA.places || []).map((p) => { const s = document.createElement("span"); s.className = "mapp__place"; s.style.left = p.at[0] + "%"; s.style.top = p.at[1] + "%"; stage.appendChild(s); return [s, p]; });
  const markers = [];
  D.forEach((d) => d.points.forEach((p, i) => {
    const b = document.createElement("a");
    b.className = "pin phx__pin" + (i ? " pin--sub" : ""); b.href = "map.html?y=" + d.year; b.dataset.year = d.year;
    b.style.left = p[0] + "%"; b.style.top = p[1] + "%";
    b.innerHTML = `<span class="pin__ring"><svg class="pin__ph" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="hph${d.year}${i}"><circle cx="50" cy="50" r="${i ? 37 : 36}"/></clipPath><image href="assets/img/years/pin/${d.photo}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice" clip-path="url(#hph${d.year}${i})"/></svg></span>` + (i ? "" : `<span class="pin__label"><b></b></span>`);
    b.addEventListener("pointerenter", () => b.classList.add("is-hot")); b.addEventListener("pointerleave", () => { b.classList.remove("is-hot"); b.classList.remove("is-open"); req(); });
    stage.appendChild(b); markers.push(b);
  }));
  const lab = () => {
    places.forEach(([s, p]) => { s.textContent = tx(p); });
    markers.forEach((b) => { const d = D.find((x) => x.year == b.dataset.year); b.setAttribute("aria-label", `${d.year} — ${tx(d.title)}`); const l = b.querySelector(".pin__label b"); if (l) l.textContent = tx(d.title); });
  };
  lab(); document.addEventListener("klukwa:lang", lab);

  let W = 0, H = 0, bw = 0, bh = 0;
  const size = () => {
    bw = box.clientWidth; bh = box.clientHeight;
    const wide = bw > 760;                              // десктоп: карта ровно во всю ширину
    W = wide ? bw : Math.max(bw * 4.19, bh * 1.426); H = W / 1.426;   // мобилка: ракурс как на старте страницы карты
    stage.style.width = W + "px"; stage.style.height = H + "px"; stage.style.setProperty("--sw", W);
    stage.style.left = (wide ? 0 : Math.min(0, Math.max(bw - W, bw * .077 - .4162 * W))) + "px";
    stage.style.top = Math.min(0, Math.max(bh - H, wide ? bh / 2 - .53 * H : bh * .46 - .593 * H)) + "px";
  };
  const cl = (v) => Math.max(0, Math.min(1, v));
  const ease = (t) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  let raf = 0;
  const go = () => { raf = 0;
    const r = sec.getBoundingClientRect(), vh = innerHeight;
    const enter = reduce ? 1 : cl((vh - r.top) / (vh * .8));
    const p = reduce ? 1 : cl((94 - r.top) / Math.max(1, r.height - bh));
    sec.style.setProperty("--r", (34 + 16 * enter).toFixed(1) + "%");
    const e = ease(cl((p - .12) / .5));                 // сжатие круга и проявление карты
    const Dpx = lens.offsetWidth || 1;
    const px = parseFloat(stage.style.left) + main.points[0][0] / 100 * W, py = parseFloat(stage.style.top) + main.points[0][1] / 100 * H;
    const cx = bw / 2, cy = bh / 2 - 30, s = 1 + (54 / Dpx - 1) * e;
    lens.style.transform = `translate(-50%, -50%) translate(${((px - cx) * e).toFixed(1)}px, ${((py - cy) * e).toFixed(1)}px) scale(${s.toFixed(4)})`;
    lens.style.opacity = (1 - cl((p - .6) / .06)).toFixed(3);
    sec.style.setProperty("--lb", (56 * e).toFixed(1) + "px");  /* кнопка поднимается, когда круг сжимается, и уходит от волны внизу */
    sec.style.setProperty("--mp", "1");  /* карта лежит фоном с самого начала */
    sec.style.setProperty("--tt", (1 - cl(e * 2.2)).toFixed(3));
    const t = cl((p - .4) / .18);                       // метки проявляются, когда круг «сел» на Козловку
    sec.style.setProperty("--po", t.toFixed(3)); sec.classList.toggle("is-pins", t > .5);
    // сначала все метки проектов «активные» (фото в красном кольце), дальше по скроллу по очереди становятся обычными
    const back = cl((p - .84) / .12);
    let mi = 0;
    markers.forEach((b) => { if (b.classList.contains("pin--sub")) return;
      const on = t > .02 && back * 10 < (mi + 1) * .999 && !(back >= 1); mi++;
      if (!b.matches(":hover")) { b.classList.toggle("is-hot", on); b.classList.toggle("is-open", on); } });
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(go); };
  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", () => { size(); go(); });
  size(); go();
})();

/* при смене языка — имена участников на главной меняются сразу */
document.addEventListener("klukwa:lang", () => {
  const P = window.KLUKWA_PEOPLE || [], en = window.klukwaLang && window.klukwaLang() === "en";
  document.querySelectorAll("a.member[href*='id=']").forEach((a) => {
    const p = P.find((x) => x.id === new URL(a.href).searchParams.get("id")); if (!p) return;
    const n = (en && p.e) || p.n, s = a.querySelector(".member__name");
    if (s) s.textContent = n; a.setAttribute("aria-label", n);
  });
});
