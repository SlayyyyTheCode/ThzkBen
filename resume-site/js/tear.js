/* ==========================================================================
   Torn-paper sky — one hand-written WebGL fragment shader, no libraries.
   mode "hero": sky tears open in the middle onto a painting, with a hand.
   mode "band": sky is torn away along a slanted line onto a starry night.
   ========================================================================== */
(function () {
  "use strict";

  var MAX_TEARS = 18;

  var VERT =
    "attribute vec2 aPos;" +
    "void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }";

  var FRAG = [
    "precision highp float;",
    "uniform vec2 uRes;",
    "uniform float uTime, uOpen, uHandT, uMode, uSplit, uHasHand;",
    "uniform float uSkyA, uUnderA;",
    "uniform vec2 uPtr;",
    "uniform sampler2D uSky, uUnder, uHand;",
    "uniform vec3 uTears[" + (MAX_TEARS + 1) + "];",

    "float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }",
    "float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);",
    "  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), u.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), u.x), u.y)*2.0-1.0; }",
    "float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03+17.1; a *= 0.5; } return s; }",
    "float smax(float a, float b, float k){ float h = clamp(0.5+0.5*(a-b)/k, 0.0, 1.0); return mix(b, a, h) + k*h*(1.0-h); }",

    "vec2 cover(vec2 uv, float imgA, float zoom, vec2 off){",
    "  float A = uRes.x/uRes.y; vec2 s = uv-0.5;",
    "  if (A > imgA) s.y *= imgA/A; else s.x *= A/imgA;",
    "  return s/zoom + 0.5 + off; }",

    "vec4 handAt(vec2 huv){",
    "  if (huv.x < 0.0 || huv.y < 0.0 || huv.x > 1.0 || huv.y > 1.0) return vec4(0.0);",
    "  vec4 c = texture2D(uHand, huv);",
    // wrist corner (top-right) melts away over the inner half of the image
    "  c.a *= smoothstep(0.12, 0.58, length(huv-vec2(1.0)));",
    "  return c; }",

    "void main(){",
    "  vec2 frag = gl_FragCoord.xy;",
    "  vec2 uv = frag/uRes;",
    "  vec2 p = (frag-0.5*uRes)/uRes.y;",
    "  float px = 1.5/uRes.y;",
    "  float t = uTime;",
    "  vec2 hc = vec2(0.0, -0.03);",

    // ---- hole field: positive where the paper is torn away
    "  float f = -10.0;",
    "  if (uMode < 0.5) {",
    "    if (uOpen > 0.001) {",
    "      vec2 q = p-hc; q.x *= 1.14;",
    "      f = 0.235*uOpen - length(q) + fbm(q*2.2+3.7)*0.08;",
    "    }",
    "  } else {",
    "    float lineX = uSplit + p.y*0.12 + fbm(vec2(p.y*2.2, 1.3))*0.17;",
    "    f = p.x - lineX;",
    "  }",
    "  for (int i=0; i<" + (MAX_TEARS + 1) + "; i++) {",
    "    vec3 tr = uTears[i];",
    "    if (tr.z > 0.0005) f = smax(f, tr.z-length(p-tr.xy), 0.045);",
    "  }",
    "  f += 0.05*noise(p*13.0) + 0.022*noise(p*42.0) + 0.006*noise(p*120.0);",

    // ---- textures
    "  vec2 drift = vec2(sin(t*6.2831853/120.0)*0.012, 0.0);",
    "  vec2 flow = vec2(noise(uv*2.0+t*0.03), noise(uv*2.0-t*0.03+5.0))*0.006;",
    "  vec3 sky = texture2D(uSky, cover(uv, uSkyA, 1.06, drift+flow+uPtr*0.006)).rgb;",
    "  vec3 under = texture2D(uUnder, cover(uv, uUnderA, 1.10, -uPtr*0.016)).rgb;",

    // ---- inside the hole: painting with the paper's shadow at the rim
    "  vec3 holeCol = under*mix(0.42, 1.0, smoothstep(0.0, 0.075, f));",

    // ---- paper edge
    "  float d = -f;",
    "  float w = mix(0.007, 0.023, noise(p*7.0+11.0)*0.5+0.5);",
    "  float fiber = noise(p*vec2(380.0, 90.0))*0.5 + noise(p*600.0)*0.5;",
    "  vec3 core = vec3(0.984, 0.980, 0.965)*(1.0+fiber*0.025);",
    "  core *= mix(0.86, 1.0, smoothstep(0.0, w*0.7, d));",
    "  float lip = 1.0-smoothstep(w, w+0.05, d);",
    "  vec3 paper = sky*(1.0-0.13*lip);",
    "  paper += vec3(0.07)*smoothstep(w+0.009, w+0.002, d)*smoothstep(w-0.001, w+0.002, d);",
    "  vec3 outside = mix(paper, core, 1.0-smoothstep(w-px, w+px, d));",
    "  float holeMask = smoothstep(-px, px, f);",

    "  vec3 col;",
    "  if (uHasHand > 0.5) {",
    "    vec2 hcen = hc + vec2(0.045, -0.165 + 0.05*(1.0-uHandT));",
    "    vec2 huv = (p-hcen)/0.5 + 0.5;",
    // soft offset shadow on the paper
    "    vec2 so = (p-vec2(0.014, -0.022)-hcen)/0.5 + 0.5;",
    "    float sa = 0.0;",
    "    sa += handAt(so).a*0.36;",
    "    sa += handAt(so+vec2(0.012, 0.0)).a*0.16;",
    "    sa += handAt(so-vec2(0.012, 0.0)).a*0.16;",
    "    sa += handAt(so+vec2(0.0, 0.012)).a*0.16;",
    "    sa += handAt(so-vec2(0.0, 0.012)).a*0.16;",
    "    outside *= 1.0 - 0.42*sa*uHandT;",
    "    col = mix(outside, holeCol, holeMask);",
    "    vec4 h = handAt(huv);",
    "    float shade = mix(1.0, 0.62, smoothstep(-0.01, 0.03, f));",
    "    col = mix(col, h.rgb*shade, h.a*uHandT);",
    "  } else {",
    "    col = mix(outside, holeCol, holeMask);",
    "  }",

    // ---- film grain
    "  col += (hash(frag + fract(t*7.13)*100.0)-0.5)*0.018;",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  function easeOutQuart(t) { return 1 - Math.pow(1 - t, 4); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smoothstep(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }

  function TearScene(canvas, opts) {
    this.canvas = canvas;
    this.host = opts.host || canvas.parentNode;
    this.mode = opts.mode === "band" ? 1 : 0;
    this.tearLife = opts.tearLife || 2.8;
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.onFirstMove = opts.onFirstMove || null;
    this.tears = [];
    this.cursor = null;      // {x, y} in aspect units while pointer is over host
    this.cursorAmt = 0;      // eased 0..1 presence of the live-cursor tear
    this.lastTearPos = null;
    this.ptr = [0, 0];       // smoothed pointer for parallax (-1..1)
    this.ptrTarget = [0, 0];
    this.open = 0;
    this.handT = 0;
    this.split = 1.6;
    this.visible = false;
    this.running = false;
    this.startTime = performance.now();
    this.openStart = null;
    this.ready = false;

    var gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false })
          || canvas.getContext("experimental-webgl");
    if (!gl) { canvas.style.display = "none"; return; }
    this.gl = gl;
    if (!this._build()) { canvas.style.display = "none"; this.gl = null; return; }

    var self = this;
    var urls = [opts.sky, opts.under];
    if (opts.hand) urls.push(opts.hand);
    Promise.all(urls.map(function (u) { return self._loadTex(u); })).then(function (tx) {
      self.tex = { sky: tx[0], under: tx[1], hand: tx[2] || self._emptyTex() };
      self.ready = true;
      canvas.classList.add("is-ready");
      if (self.reduced) {
        self.open = 1; self.handT = 1; self.split = self._splitTarget();
      } else {
        self.openStart = performance.now() + 350;
      }
      self._kick();
    }).catch(function () { canvas.style.display = "none"; });

    this._bindEvents();
    this._resize();
  }

  TearScene.prototype._build = function () {
    var gl = this.gl;
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    var pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return false; }
    gl.useProgram(pr);
    this.prog = pr;

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var names = ["uRes", "uTime", "uOpen", "uHandT", "uMode", "uSplit", "uHasHand", "uSkyA", "uUnderA",
                 "uPtr", "uSky", "uUnder", "uHand", "uTears"];
    this.u = {};
    for (var i = 0; i < names.length; i++) this.u[names[i]] = gl.getUniformLocation(pr, names[i]);
    gl.uniform1i(this.u.uSky, 0);
    gl.uniform1i(this.u.uUnder, 1);
    gl.uniform1i(this.u.uHand, 2);
    this.tearBuf = new Float32Array((MAX_TEARS + 1) * 3);
    return true;
  };

  TearScene.prototype._loadTex = function (url) {
    var gl = this.gl;
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        var t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        resolve({ tex: t, aspect: img.naturalWidth / img.naturalHeight });
      };
      img.onerror = reject;
      img.src = url;
    });
  };

  TearScene.prototype._emptyTex = function () {
    var gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return { tex: t, aspect: 1 };
  };

  TearScene.prototype._splitTarget = function () {
    var a = this.canvas.width / Math.max(1, this.canvas.height);
    return (0.6 - 0.5) * a;
  };

  TearScene.prototype._toAspect = function (clientX, clientY) {
    var r = this.canvas.getBoundingClientRect();
    if (!r.height) return null;
    return { x: (clientX - r.left - r.width / 2) / r.height, y: -(clientY - r.top - r.height / 2) / r.height,
             nx: ((clientX - r.left) / r.width) * 2 - 1, ny: ((clientY - r.top) / r.height) * 2 - 1 };
  };

  TearScene.prototype._bindEvents = function () {
    var self = this, host = this.host;
    function move(cx, cy) {
      var a = self._toAspect(cx, cy);
      if (!a) return;
      if (self.onFirstMove) { self.onFirstMove(); self.onFirstMove = null; }
      self.cursor = { x: a.x, y: a.y };
      self.ptrTarget = [a.nx, -a.ny];
      if (self.reduced) return;
      var lp = self.lastTearPos;
      if (!lp || Math.hypot(a.x - lp.x, a.y - lp.y) > 0.055) {
        self._addTear(a.x, a.y, 0.085 + Math.random() * 0.03, self.tearLife);
        self.lastTearPos = { x: a.x, y: a.y };
      }
      self._kick();
    }
    host.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") move(e.clientX, e.clientY); });
    host.addEventListener("touchmove", function (e) {
      var tc = e.touches[0]; if (tc) move(tc.clientX, tc.clientY);
    }, { passive: true });
    host.addEventListener("touchstart", function (e) {
      var tc = e.touches[0]; if (tc) { self.lastTearPos = null; move(tc.clientX, tc.clientY); }
    }, { passive: true });
    host.addEventListener("touchend", function () { self.cursor = null; });
    host.addEventListener("pointerleave", function () { self.cursor = null; self.lastTearPos = null; });
    host.addEventListener("pointerdown", function (e) {
      if (e.target.closest("a, button, input, nav")) return;
      if (self.reduced) return;
      var a = self._toAspect(e.clientX, e.clientY);
      if (a) { self._addTear(a.x, a.y, 0.17, 4.2); self._kick(); }
    });

    window.addEventListener("resize", function () {
      self._resize();
      if (self.ready && !self.running) self._frame(performance.now()); // resizing clears the canvas
      self._kick();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        self.visible = en[0].isIntersecting;
        if (self.visible) self._kick();
      }).observe(this.canvas);
    } else { this.visible = true; }
    document.addEventListener("visibilitychange", function () { if (!document.hidden) self._kick(); });
  };

  TearScene.prototype._addTear = function (x, y, r, life) {
    this.tears.push({ x: x, y: y, r: r, life: life, born: performance.now() });
    if (this.tears.length > MAX_TEARS) this.tears.shift();
  };

  TearScene.prototype._resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    var h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w; this.canvas.height = h;
      if (this.reduced && this.ready) this.split = this._splitTarget();
    }
  };

  TearScene.prototype._kick = function () {
    if (!this.gl || !this.ready || this.running) return;
    if (this.reduced) { this._frame(performance.now()); return; }
    if (!this.visible || document.hidden) return;
    this.running = true;
    var self = this;
    requestAnimationFrame(function loop(now) {
      if (!self.visible || document.hidden) { self.running = false; return; }
      self._frame(now);
      requestAnimationFrame(loop);
    });
  };

  TearScene.prototype._frame = function (now) {
    var gl = this.gl;
    this._resize();
    var t = (now - this.startTime) / 1000;

    // opening animation (quartic ease-out with a slight overshoot)
    if (!this.reduced && this.openStart !== null) {
      var k = clamp01((now - this.openStart) / 1500);
      var e = easeOutQuart(k) + Math.sin(Math.PI * k) * 0.07 * k;
      if (this.mode === 0) {
        this.open = now < this.openStart ? 0 : e;
        this.handT = easeOutQuart(clamp01((this.open - 0.5) / 0.5));
      } else {
        var tgt = this._splitTarget(), start = tgt + 1.4;
        this.split = now < this.openStart ? start : start + (tgt - start) * e;
      }
    }

    // pointer parallax smoothing
    this.ptr[0] += (this.ptrTarget[0] - this.ptr[0]) * 0.06;
    this.ptr[1] += (this.ptrTarget[1] - this.ptr[1]) * 0.06;

    // tears
    var buf = this.tearBuf, i, n = 0;
    buf.fill(0);
    this.tears = this.tears.filter(function (tr) { return (now - tr.born) / 1000 < tr.life; });
    for (i = 0; i < this.tears.length; i++) {
      var tr = this.tears[i];
      var u = (now - tr.born) / 1000 / tr.life;
      var r = tr.r * smoothstep(0, 0.07, u) * (1 - smoothstep(0.07, 1, u));
      buf[n * 3] = tr.x; buf[n * 3 + 1] = tr.y; buf[n * 3 + 2] = r; n++;
    }
    this.cursorAmt += ((this.cursor && !this.reduced ? 1 : 0) - this.cursorAmt) * 0.15;
    if (this.cursor) { this._lastCursor = this.cursor; }
    if (this._lastCursor && this.cursorAmt > 0.002) {
      var c = MAX_TEARS * 3;
      buf[c] = this._lastCursor.x; buf[c + 1] = this._lastCursor.y; buf[c + 2] = 0.075 * this.cursorAmt;
    }

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.uTime, this.reduced ? 0 : t);
    gl.uniform1f(this.u.uOpen, this.open);
    gl.uniform1f(this.u.uHandT, this.handT);
    gl.uniform1f(this.u.uMode, this.mode);
    gl.uniform1f(this.u.uSplit, this.split);
    gl.uniform1f(this.u.uHasHand, this.mode === 0 ? 1 : 0);
    gl.uniform1f(this.u.uSkyA, this.tex.sky.aspect);
    gl.uniform1f(this.u.uUnderA, this.tex.under.aspect);
    gl.uniform2f(this.u.uPtr, this.reduced ? 0 : this.ptr[0], this.reduced ? 0 : this.ptr[1]);
    gl.uniform3fv(this.u.uTears, buf);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex.sky.tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex.under.tex);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tex.hand.tex);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  window.TearScene = TearScene;
})();
