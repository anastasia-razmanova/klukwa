/* Дым на фото с оленем: WebGL — светлые (дымные) места фото медленно «текут» вверх,
   поверх идут едва заметные клубы. Без WebGL или при reduced-motion остаётся обычное фото. */
(function () {
  const img = document.querySelector(".manifesto__photo");
  if (!img || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas");
  cv.className = "manifesto__photo manifesto__smoke";
  cv.setAttribute("aria-hidden", "true");
  const gl = cv.getContext("webgl", { premultipliedAlpha: false, antialias: false });
  if (!gl) return;

  const vs = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; v.y = 1.-v.y; gl_Position = vec4(p,0.,1.); }`;
  const fs = `precision mediump float;
  varying vec2 v; uniform sampler2D tex; uniform float t; uniform vec2 scale, off;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float s=0., a=.5; for(int k=0;k<5;k++){ s+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
  void main(){
    vec2 uv = v*scale + off;                       // object-fit: cover
    vec3 base = texture2D(tex, uv).rgb;
    float lum = dot(base, vec3(.299,.587,.114));
    float warm = clamp(base.r - base.b, 0., 1.);   // огонь не трогаем
    float m = smoothstep(.28, .62, lum) * (1. - smoothstep(.05, .25, warm));
    vec2 q = uv*vec2(3.,2.2) + vec2(0., t*.11);
    vec2 w = vec2(fbm(q + vec2(t*.05, 0.)), fbm(q + vec2(5.2, 1.3) - vec2(0., t*.08))) - .5;
    vec2 duv = uv + w * .05 * m + vec2(0., .01 * m);   // дым поднимается и колышется
    vec3 col = texture2D(tex, duv).rgb;
    float wisp = fbm(uv*vec2(2.4,1.6) + vec2(t*.03, t*.14) + w*1.5);
    float area = smoothstep(.95, .35, uv.y) * smoothstep(.0, .35, uv.y) * smoothstep(.95, .45, abs(uv.x-.45)*2.);
    col += vec3(.55,.75,.95) * pow(wisp, 2.5) * .38 * area;
    gl_FragColor = vec4(col, 1.);
  }`;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uT = gl.getUniformLocation(pr, "t"), uS = gl.getUniformLocation(pr, "scale"), uO = gl.getUniformLocation(pr, "off");

  let ready = false, visible = false, raf = 0, t0 = performance.now();
  function size() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    gl.viewport(0, 0, cv.width, cv.height);
    const ia = img.naturalWidth / img.naturalHeight, ca = r.width / Math.max(1, r.height);
    let sx = 1, sy = 1; if (ca > ia) sy = ia / ca; else sx = ca / ia;
    gl.uniform2f(uS, sx, sy); gl.uniform2f(uO, (1 - sx) / 2, (1 - sy) / 2);
  }
  function frame(now) {
    gl.uniform1f(uT, (now - t0) / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }
  function start() {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    img.after(cv); ready = true; size();
    img.style.visibility = "hidden";
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }, { rootMargin: "200px" }).observe(cv);
    addEventListener("resize", () => { size(); if (!raf) frame(performance.now()); });
    frame(performance.now());
  }
  img.loading = "eager";
  if (img.complete && img.naturalWidth) start(); else img.addEventListener("load", start, { once: true });
})();
