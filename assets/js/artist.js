/* Страница участника.
   artist.html — Анжела Разманова (вёрстка в самой странице).
   artist.html?id=<id> — любой участник: данные из assets/data/people/<id>.js (window.KLUKWA_PERSON),
   страница собирается по ним, затем запускается карусель работ (works.js). */
(function () {
  const D = window.KLUKWA_DATA.years;
  const L = () => window.klukwaLang ? window.klukwaLang() : "ru";
  const tx = (o) => (o && (o[L()] || o.ru)) || "";
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // типограф: короткие слова (предлоги, союзы, инициалы) не висят в конце строки — на всех языках
  const typo = (t) => esc(t).replace(/(^|[\s(«“])([A-Za-zА-Яа-яЁёӦӧІі]{1,2}\.?)\s/g, "$1$2\u00a0").replace(/\s—/g, "\u00a0—");
  const id = new URLSearchParams(location.search).get("id");
  const dyn = document.documentElement.classList.contains("ap-dyn");
  let P = null;

  const show = () => requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove("is-loading")));
  const fontsReady = () => Promise.race([document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 900))]);

  function plenerYears() {
    if (!P) return D;
    const me = (window.KLUKWA_PEOPLE || []).find((p) => p.id === P.id);
    const ys = P.years || (me && me.y) || [];
    return D.filter((d) => ys.includes(d.year));
  }
  function render() {
    const lang = L();
    if (P) renderPerson(lang);
    document.querySelectorAll("[data-lang-only]").forEach((el) => {
      el.hidden = !el.dataset.langOnly.split(" ").includes(lang);
    });
    const pys = plenerYears();
    document.getElementById("ap-years").closest(".ap-pl").hidden = !pys.length;
    document.getElementById("ap-years").innerHTML = pys.map((d) =>
      `<li><a class="ap-pl__item" href="location.html?y=${d.year}"><span class="ap-pl__pic"><img src="assets/img/years/big/${d.photo}" alt="" loading="lazy" width="440" height="440"><span class="ap-pl__year">${d.year}</span></span><b>${tx(d.title)}</b></a></li>`).join("");
  }

  // ——— участник из файла данных ———
  function renderPerson(lang) {
    const t = (o) => (o && (o[lang] || o.ru)) || "";
    const nm = t(P.name);
    document.title = nm + (lang === "en" ? " — Klukwa" : " — Клюква");
    const ph = document.querySelector(".ap-head__photo img"), box0 = ph.parentNode;
    if (P.photo) { ph.src = P.photo; ph.alt = nm; ph.hidden = false; box0.classList.remove("is-empty"); }
    else { ph.removeAttribute("src"); ph.hidden = true; box0.classList.add("is-empty"); box0.dataset.initials = nm.split(" ").map((w) => w[0]).join(""); }
    [["ap-role", P.role], ["ap-name", P.name], ["ap-meta", P.meta]].forEach(([c, o]) => {
      const el = document.querySelector("." + c); el.removeAttribute("data-i18n"); el.innerHTML = typo(t(o)); el.hidden = !t(o);
    });
    const box = document.querySelector(".ap-head__text");
    box.querySelectorAll(".ap-bio").forEach((el) => el.remove());
    const bio = document.createElement("div"); bio.className = "ap-bio";
    if (lang !== "ru") bio.lang = lang === "kom" ? "kv" : "en";
    bio.innerHTML = (t(P.bio) || []).map((p) => `<p>${typo(p)}</p>`).join("") +
      (t(P.edu) ? `<p class="ap-edu">${t(P.edu).map(typo).join("<br>")}</p>` : "") +
      (t(P.notes) || []).map(([h, lines]) => `<p class="ap-edu">${typo(h)}:<br>${lines.map(typo).join("<br>")}</p>`).join("");
    box.appendChild(bio);
    const ex = document.querySelector(".ap-ex"), list = t(P.ex) || [];
    ex.hidden = !list.length;
    ex.querySelectorAll(".ap-ex__list").forEach((el) => el.remove());
    const ul = document.createElement("ul"); ul.className = "ap-ex__list";
    ul.innerHTML = list.map(([y, b, s]) => `<li><span>${esc(y)}</span><b>${typo(b)}</b>${s ? `<small>${typo(s)}</small>` : ""}</li>`).join("");
    ex.appendChild(ul);
    renderIv(lang, t);
  }
  // интервью: сначала обложка, плеер грузится по клику. Если есть ссылка на VK Видео — играет она (открывается в России), иначе YouTube
  function renderIv(lang, t) {
    let sec = document.querySelector(".ap-iv");
    const iv = P.iv || [];
    if (!sec) {
      sec = document.createElement("section"); sec.className = "ap-iv";
      const ex = document.querySelector(".ap-ex"); ex.parentNode.insertBefore(sec, ex);
    }
    sec.hidden = !iv.length;
    if (!iv.length) return;
    const H = { ru: "интервью", en: "interviews", kom: "интервью" }, Y = { ru: "смотреть на\u00a0YouTube", en: "watch on\u00a0YouTube", kom: "видзӧдны YouTube-ын" };
    sec.innerHTML = `<h2 class="lp-h">${H[lang]}</h2><div class="ap-iv__grid">` + iv.map((v) =>
      `<figure class="ap-iv__item"><button class="ap-iv__play" type="button" data-yt="${esc(v.yt)}" data-vk="${esc(v.vk || "")}" aria-label="${H[lang]}">` +
      `<img src="https://i.ytimg.com/vi/${esc(v.yt)}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()"><span class="ap-iv__btn"></span></button>` +
      `<figcaption>${v.t ? typo(t(v.t)) + " · " : ""}<a href="https://www.youtube.com/watch?v=${esc(v.yt)}" target="_blank" rel="noopener">${Y[lang]}</a></figcaption></figure>`).join("") + `</div>`;
    sec.querySelectorAll(".ap-iv__play").forEach((b) => b.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = b.dataset.vk ? b.dataset.vk + (b.dataset.vk.includes("?") ? "&" : "?") + "autoplay=1" : `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
      f.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture"; f.allowFullscreen = true; f.title = H[L()];
      b.replaceWith(f);
    }));
  }
  // подпись работы на каждом языке: «год · пленэр» (ссылка) и название, если известно
  function caption(w) {
    const d = D.find((x) => x.year === w.y), q = { ru: ["«", "»"], en: ["“", "”"], kom: ["«", "»"] };
    const out = {};
    ["ru", "en", "kom"].forEach((l) => {
      const place = d ? `<a href="location.html?y=${w.y}">${w.y} · ${esc(d.title[l] || d.title.ru)}</a>` : String(w.y);
      const name = w.t && (w.t[l] || w.t.ru);
      out[l] = place + (name ? `. ${q[l][0]}${typo(name)}${q[l][1]}` : "");
    });
    return out;
  }
  // работы лежат пачками: assets/works/<пачка>.json — склеенные webp в base64; у каждой работы смещение и длина.
  // Пачку подгружаем, когда работа появляется на экране (сайт помещается в лимит файлов и остаётся лёгким).
  const PIX = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  const packs = {}, blobs = {};
  const loadPack = (n) => packs[n] || (packs[n] = fetch(`assets/works/${n}.json`).then((r) => r.json()).then((b64) => {
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }).catch(() => null));
  window.klukwaResolve = (el) => el.querySelectorAll("img[data-pk]").forEach((im) => {
    const k = im.dataset.pk + ":" + im.dataset.o;
    if (blobs[k]) { im.src = blobs[k]; return; }
    loadPack(im.dataset.pk).then((buf) => {
      if (!buf) return;
      const o = +im.dataset.o, n = +im.dataset.n;
      im.src = blobs[k] || (blobs[k] = URL.createObjectURL(new Blob([buf.slice(o, o + n)], { type: "image/webp" })));
    });
  });
  function buildWorks() {
    const root = document.getElementById("ap-wk");
    const sec = root.closest(".ap-works");
    if (!P.works || !P.works.length) { sec.hidden = true; return; }
    // у кого есть 3D — сначала 3D-работы (по годам), затем остальные
    const list = P.works.filter((w) => w.glb).concat(P.works.filter((w) => !w.glb));
    root.innerHTML = list.map((w) => {
      const cap = esc(JSON.stringify(caption(w)));
      return w.glb
        ? `<figure data-glb="${w.glb}" data-y="${w.y}"${w.exp ? ` data-exp="${w.exp}"` : ""} data-cap="${cap}"><figcaption></figcaption></figure>`
        : w.pk
          ? `<figure data-y="${w.y}" data-cap="${cap}"><img src="${PIX}" data-pk="${w.pk}" data-o="${w.o}" data-n="${w.n}" alt="" width="${w.w}" height="${w.h}"><figcaption></figcaption></figure>`
          : `<figure data-y="${w.y}" data-cap="${cap}"><img src="${w.src}" alt="" width="${w.w}" height="${w.h}" loading="lazy"><figcaption></figcaption></figure>`;
    }).join("");
    window.klukwaWorks();
  }
  function fixNav() {
    // в конце страницы — ссылка на первый пленэр участника
    const ys = plenerYears(), a = document.querySelector(".lp-years a:last-child");
    if (ys.length && a) { a.href = "location.html?y=" + ys[0].year; a.querySelector("span").textContent = `${ys[0].year} · ${tx(ys[0].title)}`; }
  }

  if (!dyn) {
    render();
    document.addEventListener("klukwa:lang", render);
    fontsReady().then(show);
    return;
  }
  const s = document.createElement("script");
  s.src = "assets/data/people.js?v=1224t";
  s.onload = () => {
    P = (window.KLUKWA_PERSONS || {})[id];
    if (!P || P.id !== id) { location.replace("person.html?id=" + encodeURIComponent(id)); return; }
    render(); buildWorks(); fixNav();
    // остальные пачки этого художника тихо догружаем по одной, чтобы листание не ждало сеть
    const rest = [...new Set((P.works || []).filter((w) => w.pk).map((w) => w.pk))];
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
    idle(() => rest.reduce((p, n) => p.then(() => loadPack(n)), Promise.resolve()));
    document.documentElement.classList.add("ap-ready");
    document.addEventListener("klukwa:lang", () => { render(); fixNav(); });
    fontsReady().then(show);
  };
  setTimeout(() => document.documentElement.classList.add("ap-ready"), 6000);
  s.onerror = () => location.replace("person.html?id=" + encodeURIComponent(id));
  document.body.appendChild(s);
})();
