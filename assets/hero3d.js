/* Climon – Hero mit räumlicher Tiefe und bewegter Luft (WebGL). Ohne WebGL bleibt das Foto stehen. */
(function () {
  var box = document.getElementById('h3d'); if (!box) return;
  var foto = box.querySelector('img'), ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ruhig || (navigator.connection && navigator.connection.saveData)) return;
  var c = document.createElement('canvas'), gl = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }); if (!gl) return;
  /* Ohne echte Grafikkarte würde die Animation den Prozessor belasten */
  var info = gl.getExtension('WEBGL_debug_renderer_info');
  if (/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return;
  function lade(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); }
  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FS = 'precision highp float;varying vec2 v;uniform sampler2D f,d;uniform vec2 s,o,m;uniform float t;' +
    'float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}' +
    'float n(vec2 a){vec2 i=floor(a),q=fract(a);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}' +
    'void main(){vec2 u=vec2(v.x,1.-v.y)*s+o;' +
    /* Tiefe in mehreren Schritten suchen: nahe Dinge wandern stärker als die Wand */
    'vec2 q=u;for(int i=0;i<5;i++){q=u+m*(texture2D(d,q).r-.42);}' +
    'vec3 k=texture2D(d,q).rgb;' +
    /* Luft: Koordinaten strahlenförmig vom Gerät weg */
    'vec2 a=(q-vec2(.523,.06))*vec2(1.778,1.);float w=atan(a.x,a.y),l=length(a);' +
    'float z1=n(vec2(w*34.,l*7.-t*.95))*.6+n(vec2(w*80.,l*13.-t*1.6))*.4;' +
    'vec2 b=(q-vec2(.634,.06))*vec2(1.778,1.);float w2=atan(b.x,b.y),l2=length(b);' +
    'float z2=n(vec2(w2*34.,l2*7.-t*.95))*.6+n(vec2(w2*80.,l2*13.-t*1.6))*.4;' +
    'vec3 r=texture2D(f,q).rgb;' +
    'r+=k.g*(z1-.46)*vec3(.62,.36,.12)+k.b*(z2-.46)*vec3(.12,.36,.62);' +
    'gl_FragColor=vec4(r,1.);}';
  Promise.all([foto.decode().then(function () { return lade(foto.currentSrc || foto.src); }), lade(box.dataset.tiefe)]).then(function (b) {
    var P = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(P, s); });
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return; gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'p'), 2, gl.FLOAT, false, 0, 0);
    b.forEach(function (i, k) {
      gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE); });
    });
    var U = function (n) { return gl.getUniformLocation(P, n); }, us = U('s'), uo = U('o'), um = U('m'), ut = U('t'); gl.uniform1i(U('f'), 0); gl.uniform1i(U('d'), 1);
    function groesse() {
      var w = box.clientWidth, h = box.clientHeight, r = Math.min(devicePixelRatio || 1, 1.5), z = 1.045, ar = w / h, ia = 16 / 9;
      c.width = Math.round(w * r); c.height = Math.round(h * r); gl.viewport(0, 0, c.width, c.height);
      var pos = getComputedStyle(foto).objectPosition.split(' '), px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1]) / 100;
      var sx = Math.min(1, ar / ia) / z, sy = Math.min(1, ia / ar) / z; gl.uniform2f(us, sx, sy);
      gl.uniform2f(uo, Math.min(1 - sx - .012, Math.max(.012, (1 - sx) * px)), Math.min(1 - sy - .012, Math.max(.012, (1 - sy) * py)));
    }
    var zx = 0, zy = 0, x = 0, y = 0, vor = 0, lahm = 0, n = 0, an = false, sicht = true, t0 = performance.now(), maus = false;
    addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; maus = true; zx = e.clientX / innerWidth * 2 - 1; zy = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    function bild(t) {
      if (!sicht || document.hidden) { an = false; return; }
      /* Ruckelt es dauerhaft, zurück zum Foto */
      if (vor && t - vor < 400 && n++ < 120 && t - vor > 45 && ++lahm > 25) { sicht = false; c.remove(); io.disconnect(); return; }
      vor = t; var s = (t - t0) / 1000; if (!maus) { zx = Math.sin(s * .45) * .85; zy = Math.cos(s * .33) * .5; }
      x += (zx - x) * .045; y += (zy - y) * .045; gl.uniform2f(um, x * .03, y * .018); gl.uniform1f(ut, s % 600); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!c.parentNode) { c.setAttribute('aria-hidden', 'true'); box.appendChild(c); } requestAnimationFrame(bild);
    }
    function los() { if (!an && sicht && !document.hidden) { an = true; requestAnimationFrame(bild); } }
    c.addEventListener('webglcontextlost', function () { sicht = false; c.remove(); });
    new ResizeObserver(groesse).observe(box); groesse(); var io = new IntersectionObserver(function (e) { sicht = e[0].isIntersecting; vor = 0; los(); }); io.observe(box); document.addEventListener('visibilitychange', function () { vor = 0; if (c.parentNode) los(); }); los();
  }).catch(function () {});
})();
