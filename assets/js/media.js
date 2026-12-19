/* 3D-модели: .glb упакованы в .js (base64), подгружаем по мере появления на экране */
(function () {
  const load = (mv) => {
    const n = mv.dataset.glb;
    const done = () => {
      const bin = atob(window.KLUKWA_GLB[n]);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      mv.src = URL.createObjectURL(new Blob([u8], { type: "model/gltf-binary" }));
    };
    if (window.KLUKWA_GLB && window.KLUKWA_GLB[n]) return done();
    const s = document.createElement("script");
    s.src = `assets/models/${n}.js`; s.onload = done;
    document.body.appendChild(s);
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { io.unobserve(e.target); load(e.target); }
  }), { rootMargin: "200px" });
  document.querySelectorAll("model-viewer[data-glb]").forEach((mv) => io.observe(mv));
})();
