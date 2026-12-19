(function () {
  const dict = window.KLUKWA_I18N;
  const LANGS = ["ru", "en", "kom"];
  const params = new URLSearchParams(location.search);
  let saved = null; try { saved = localStorage.getItem("klukwa-lang"); } catch (e) {}
  let lang = params.get("lang") || saved || "ru";
  if (!LANGS.includes(lang)) lang = "ru";

  const t = (key) => (dict[lang] && dict[lang][key]) ?? dict.ru[key] ?? "";
  window.klukwaT = t;
  window.klukwaLang = () => lang;

  // коми длиннее русского: в коми уменьшаем шрифт короткой надписи ровно до ширины русской (только уменьшение, только коми)
  const textW = (el) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return /^vertical/.test(getComputedStyle(el).writingMode) ? b.height : b.width; };
  function fitKom() {
    document.querySelectorAll("[data-kfit]").forEach((el) => { el.style.removeProperty("font-size"); el.removeAttribute("data-kfit"); });
    if (lang !== "kom") return;
    const els = [...document.querySelectorAll("[data-i18n]")].filter((el) => {
      const ru = dict.ru[el.dataset.i18n] || "";
      return ru && ru.length <= 48 && !/^nav\./.test(el.dataset.i18n) && !el.closest(".nav, .footer, footer") && el.offsetParent !== null && !el.children.length;
    });
    const meas = els.map((el) => {
      const kom = el.textContent; el.textContent = dict.ru[el.dataset.i18n];
      const w1 = textW(el); el.textContent = kom; const w2 = textW(el);
      return [el, w1, w2];
    });
    // строки манифеста уменьшаем одинаково, по самой длинной
    const grp = new Map();
    meas.forEach(([el, w1, w2]) => { const g = el.closest(".manifesto__title"); if (g && w1 > 0) grp.set(g, Math.min(grp.get(g) || 1, w1 / w2)); });
    meas.forEach(([el, w1, w2]) => {
      const g = el.closest(".manifesto__title"), k = g ? grp.get(g) : (w1 > 0 ? w1 / w2 : 1);
      if (k < 0.995) {
        const fs = parseFloat(getComputedStyle(el).fontSize);
        el.style.setProperty("font-size", (fs * k).toFixed(2) + "px", "important"); el.setAttribute("data-kfit", "");
      }
    });
  }
  let fitT = 0; addEventListener("resize", () => { if (lang !== "kom") return; clearTimeout(fitT); fitT = setTimeout(fitKom, 200); });
  addEventListener("load", () => { if (lang === "kom") fitKom(); });

  function applyLang() {
    document.documentElement.lang = lang === "kom" ? "kv" : lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    // почта в текстах — выделенной ссылкой
    document.querySelectorAll(".support__body [data-i18n]").forEach((el) => {
      const s = el.textContent, m = s.match(/[\w.+-]+@[\w-]+\.[\w.]+[a-z]/i); if (!m) return;
      const a = document.createElement("a"); a.className = "mail-hl"; a.href = "mailto:" + m[0]; a.textContent = m[0];
      el.textContent = s.slice(0, m.index); el.append(a, s.slice(m.index + m[0].length));
    });
    document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
      el.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":");
        el.setAttribute(attr, t(key));
      });
    });
    fitKom();
    document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
    document.dispatchEvent(new CustomEvent("klukwa:lang", { detail: lang }));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".lang button");
    if (!b) return;
    lang = b.dataset.lang;
    try { localStorage.setItem("klukwa-lang", lang); } catch (e) {}
    applyLang();
  });

  // header: solid after scroll, dark variant over navy sections
  const header = document.querySelector(".header");
  const darkSections = [...document.querySelectorAll("[data-dark]")];
  function onScroll() {
    if (!header) return;
    const heroEl = document.querySelector(".hero, .lp-hero");
    const overHero = heroEl && heroEl.getBoundingClientRect().bottom > 94;
    header.classList.toggle("is-solid", scrollY > 40 && !overHero);
    header.classList.toggle("is-blur", scrollY > 4 && !header.classList.contains("is-solid"));
    const y = 47;
    const overDark = darkSections.some((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom >= y; });
    header.classList.toggle("on-dark", overDark);
  }
  addEventListener("scroll", onScroll, { passive: true });

  // burger
  const burger = document.querySelector(".burger");
  const nav = document.querySelector(".nav");
  burger && burger.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", String(open));
  });

  // reveal on scroll
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // tabs
  document.querySelectorAll("[role=tablist]").forEach((list) => {
    const tabs = [...list.querySelectorAll("[role=tab]")];
    tabs.forEach((tab) => tab.addEventListener("click", () => {
      tabs.forEach((x) => {
        const on = x === tab;
        x.setAttribute("aria-selected", String(on));
        x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
      });
      const im = list.parentNode.querySelector("img[data-tab-src]");
      if (im) { const s = im.dataset.tabSrc.split("|")[tabs.indexOf(tab)]; if (s && !im.src.endsWith(s)) im.src = s; }
    }));
    list.addEventListener("keydown", (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0 || !["ArrowRight", "ArrowLeft"].includes(e.key)) return;
      const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); n.click();
    });
  });

  // music player: never autoplays
  const player = document.querySelector(".player");
  if (player) {
    const audio = player.querySelector("audio");
    const btn = player.querySelector("button");
    btn.addEventListener("click", () => {
      if (audio.paused) { audio.play().catch(() => {}); } else { audio.pause(); }
    });
    const sync = () => {
      const playing = !audio.paused;
      btn.textContent = playing ? "❚❚" : "▶";
      btn.setAttribute("data-i18n-attr", "aria-label:" + (playing ? "player.pause" : "player.play"));
      btn.setAttribute("aria-label", t(playing ? "player.pause" : "player.play"));
    };
    audio.addEventListener("play", sync); audio.addEventListener("pause", sync);
    if (!audio.querySelector("source")) player.hidden = true;
  }

  applyLang();
  onScroll();
})();

/* Типограф: неразрывные пробелы, чтобы предлоги, союзы и короткие слова не висели в конце строки,
   а тире, частицы «же/ли/бы» и единицы не отрывались от своих слов. Работает на всех страницах,
   в том числе на тексте, который появляется позже (переключение языка, карточки, карусели). */
(function () {
  const NB = "\u00A0";
  const L = "A-Za-zА-Яа-яЁёӦӧІі";
  // короткие слова: все из 1–3 букв (в, на, для, или, the, and…) + сокращения с точкой (г., им., ул.)
  const shortWord = new RegExp(`(^|[\\s(«„"“—–-])([${L}]{1,3}\\.?)[ \\t]+(?=[^\\s])`, "g");
  const particle = new RegExp(`([${L}0-9»"”)])[ \\t]+(же|ли|ль|бы|б)(?=[\\s.,!?;:…)»]|$)`, "g");
  const dash = /[ \t]+([—–])/g;
  const numWord = new RegExp(`(\\d)[ \\t]+(?=[${L}%№×x]|\\d{3}\\b)`, "g");
  const numSign = /(№|§)[ \t]+(?=\d)/g;
  const fix = (s) => {
    let r = s;
    for (let i = 0; i < 2; i++) r = r.replace(shortWord, (m, a, w) => a + w + NB);
    return r.replace(particle, (m, a, p) => a + NB + p).replace(dash, NB + "$1").replace(numWord, "$1" + NB).replace(numSign, "$1" + NB);
  };
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE|PRE|NOSCRIPT)$/;
  const run = (root) => {
    if (root.nodeType === 3) { const p = root.parentNode; if (p && !SKIP.test(p.nodeName)) { const v = fix(root.data); if (v !== root.data) root.data = v; } return; }
    if (root.nodeType !== 1 || SKIP.test(root.nodeName)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentNode && SKIP.test(n.parentNode.nodeName) ? 2 : 1 });
    let n; while ((n = w.nextNode())) { if (/\s/.test(n.data)) { const v = fix(n.data); if (v !== n.data) n.data = v; } }
  };
  window.klukwaTypo = fix;
  const start = () => {
    run(document.body);
    new MutationObserver((ms) => ms.forEach((m) => {
      if (m.type === "characterData") run(m.target);
      else m.addedNodes.forEach(run);
    })).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
