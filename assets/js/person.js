/* Личная страница участника (заготовка): всё строится из базы KLUKWA_PEOPLE по ?id= */
(function () {
  const P = window.KLUKWA_PEOPLE || [];
  const D = window.KLUKWA_DATA.years;
  const L = () => window.klukwaLang ? window.klukwaLang() : "ru";
  const tx = (o) => (o && (o[L()] || o.ru)) || "";
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const id = new URLSearchParams(location.search).get("id");
  const p = P.find((x) => x.id === id) || P[0];
  const yearsWord = (n) => (n % 10 === 1 && n % 100 !== 11) ? "пленэр" : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? "пленэра" : "пленэров";
  document.title = p.n + " — Клюква";
  document.getElementById("pp-name").textContent = p.n;
  document.getElementById("pp-meta").textContent = p.y.length ? `${p.y.length} ${yearsWord(p.y.length)}: ${p.y.join(", ")}` : "";
  document.getElementById("pp-photo").innerHTML = p.p
    ? `<img src="${typeof p.p === "string" ? p.p : "assets/img/people/" + p.id + ".webp"}" alt="${esc(p.n)}" width="300" height="300">`
    : `<span class="pp-ph">${esc(p.n.split(" ")[0])}</span>`;
  function render() {
    const mine = p.y.map((y) => D.find((d) => d.year === y) || { year: y });
    document.getElementById("ap-years").innerHTML = mine.map((d) => d.logo
      ? `<li><a href="location.html?y=${d.year}"><img src="assets/img/logos/${d.logo}" alt="" loading="lazy"><span>${d.year}</span><b>${tx(d.title)}</b></a></li>`
      : `<li><a href="map.html"><span>${d.year}</span><b></b></a></li>`).join("");
    // работы по годам: пока пустые места, подпись — год и название пленэра
    document.getElementById("pp-works").innerHTML = mine.map((d) =>
      `<figure><div class="pp-slot"></div><figcaption><a href="${d.logo ? "location.html?y=" + d.year : "map.html"}">${d.year}${d.title ? " · " + tx(d.title) : ""}</a></figcaption></figure>`).join("");
  }
  render();
  document.addEventListener("klukwa:lang", render);
})();
