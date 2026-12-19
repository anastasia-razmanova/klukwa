/* Общие шапка, подвал и плеер для всех страниц */
(function () {
  const root = document.documentElement.dataset.root || ".";
  const page = document.body.dataset.page || "";
  const links = [
    ["main", "index.html#top"], ["members", "index.html#members"], ["map", "map.html"], ["media", "media.html"],
    ["team", "team.html"], ["merch", "merch.html"], ["contacts", "contacts.html"]
  ];
  const nav = links.map(([k, href]) =>
    `<a href="${root}/${href}" data-i18n="nav.${k}"${page === k ? ' aria-current="page"' : ""}></a>`).join("");

  const header = document.querySelector("[data-layout=header]");
  if (header) header.outerHTML = `
  <header class="header">
    <a class="header__logo" href="${root}/index.html" data-i18n-attr="aria-label:nav.home">
      <img src="${root}/assets/img/main/turi.webp" alt="" width="42" height="70">
    </a>
    <button class="burger" aria-expanded="false" aria-controls="site-nav" data-i18n-attr="aria-label:nav.menu"><span></span><span></span><span></span></button>
    <nav class="nav" id="site-nav">
      ${nav}
      <div class="lang" role="group" aria-label="Language">
        <button data-lang="ru">RU</button><button data-lang="en">EN</button><button data-lang="kom">KOM</button>
      </div>
    </nav>
  </header>`;

  const footer = document.querySelector("[data-layout=footer]");
  if (footer) footer.outerHTML = `
  <footer class="footer" data-dark>
    <div class="footer__grid">
      <div class="footer__partners">
        <h3 data-i18n="footer.partners"></h3>
        <ul class="partners">
          ${[["logo_minkult_komi","Министерство культуры Республики Коми"],["logo_ugor","ЦКИ «Югор»"],["logo_rgo","Русское географическое общество"],["logo_gazprom_transgaz","Газпром трансгаз Ухта"],["logo_shr","Союз художников России"]]
            .map(([f, a]) => `<li><img src="${root}/assets/img/partners/${f}.webp" alt="${a}" data-i18n-attr="alt:partner.${f}" loading="lazy"></li>`).join("")}
        </ul>
      </div>
      <div>
        <h3 data-i18n="footer.about"></h3>
        <ul>
          <li><a href="${root}/map.html" data-i18n="nav.map"></a></li>
          <li><a href="${root}/index.html#members" data-i18n="nav.members"></a></li>
          <li><a href="${root}/media.html" data-i18n="nav.media"></a></li>
          <li><a href="${root}/team.html" data-i18n="nav.team"></a></li>
        </ul>
      </div>
      <div>
        <h3 data-i18n="footer.contacts"></h3>
        <ul>
          <li><a href="tel:+79042705242">+7 (904) 270 52 42</a></li>
          <li><a href="mailto:klukwa.gallery@gmail.com">klukwa.gallery@gmail.com</a></li>
          <li data-i18n="footer.address"></li>
        </ul>
      </div>
    </div>
    <p class="footer__copy" data-i18n="footer.copy"></p>
  </footer>
  <div class="player">
    <button type="button" aria-label="">▶</button>
    <span class="player__title">Jazz do eat — AfroBlue</span>
    <audio preload="none"></audio>
  </div>`;
})();
