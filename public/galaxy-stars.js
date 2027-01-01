/* =====================================================================
   galaxy-stars.js — the SpacePortfolio star field in plain WebGL
   A 1:1 port of components/main/star-background.tsx (three.js + drei):

     points    1666  (Float32Array(5000) / 3), maath random.inSphere
     radius    1.2
     camera    perspective, fov 75, at z = 1
     size      0.002 with size attenuation, soft round points, white
     tilt      45deg on Z (parent group)
     motion    rotation.x -= dt/10,  rotation.y -= dt/15   (rad per second)
     colour    ACES tone mapping + sRGB, as react-three-fiber renders it

   No libraries, one draw call per frame.
   ===================================================================== */
(function () {
  'use strict';
  var canvas = document.getElementById('galaxy-stars');
  if (!canvas) return;
  var gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true,
                                         powerPreference: 'high-performance' });
  if (!gl) return; // very old browsers: plain background, page still works

  var FLOATS = 5000, COUNT = Math.floor(FLOATS / 3), RADIUS = 1.2, SIZE = 0.002;

  /* maath random.inSphere, unchanged (including its cube-direction bias) */
  function inSphere() {
    var b = new Float32Array(FLOATS);
    for (var i = 0; i < FLOATS; i += 3) {
      var u = Math.cbrt(Math.random());
      var x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, z = Math.random() * 2 - 1;
      var k = u * RADIUS / Math.sqrt(x * x + y * y + z * z);
      b[i] = x * k; b[i + 1] = y * k; b[i + 2] = z * k;
    }
    return b;
  }

  var VS = [
    '#version 300 es',
    'in vec3 position;',
    'uniform float rx, ry, aspect, size, scale;',
    'void main() {',
    '  vec3 p = position;',
    '  float c = cos(ry), s = sin(ry);',            // Ry
    '  p = vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z);',
    '  c = cos(rx); s = sin(rx);',                  // Rx
    '  p = vec3(p.x, c*p.y - s*p.z, s*p.y + c*p.z);',
    '  const float q = 0.70710678118;',             // group Rz(45deg)
    '  p = vec3(q*(p.x - p.y), q*(p.x + p.y), p.z);',
    '  p.z -= 1.0;',                                // camera at z = 1
    '  const float f = 1.30322537284;',             // 1 / tan(75deg / 2)
    '  const float near = 0.1, far = 1000.0;',
    '  gl_Position = vec4(p.x*f/aspect, p.y*f, (p.z*(far+near) + 2.0*far*near)/(near-far), -p.z);',
    '  gl_PointSize = size * (scale / -p.z);',
    '}'
  ].join('\n');

  /* drei <PointMaterial> runs tone mapping + sRGB twice (once in its injected
     chunk, once in three's own). Repeated here so the brightness matches. */
  var FS = [
    '#version 300 es',
    'precision highp float;',
    'out vec4 color;',
    'vec3 fit(vec3 v) {',
    '  vec3 a = v * (v + 0.0245786) - 0.000090537;',
    '  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;',
    '  return a / b;',
    '}',
    'vec3 aces(vec3 c) {',
    '  const mat3 IN = mat3(0.59719, 0.07600, 0.02840,  0.35458, 0.90834, 0.13383,  0.04823, 0.01566, 0.83777);',
    '  const mat3 OUT = mat3(1.60475, -0.10208, -0.00327,  -0.53108, 1.10813, -0.07276,  -0.07367, -0.00605, 1.07602);',
    '  return clamp(OUT * fit(IN * (c / 0.6)), 0.0, 1.0);',
    '}',
    'vec3 srgb(vec3 c) {',
    '  return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));',
    '}',
    'void main() {',
    '  vec2 cxy = 2.0 * gl_PointCoord - 1.0;',
    '  float r = dot(cxy, cxy);',
    '  float d = fwidth(r);',
    '  float mask = 1.0 - smoothstep(1.0 - d, 1.0 + d, r);',
    '  vec3 c = srgb(aces(srgb(aces(vec3(1.0)))));',
    '  color = vec4(c, mask);',
    '}'
  ].join('\n');

  var positions = inSphere();
  var u = {}, rx = 0, ry = 0, last = 0, raf = 0, cssH = 0;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    return s;
  }

  function init() {
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'position');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    ['rx', 'ry', 'aspect', 'size', 'scale'].forEach(function (n) { u[n] = gl.getUniformLocation(prog, n); });
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
  }

  function resize() {
    var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    var dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
    cssH = h;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(u.aspect, w / h);
    gl.uniform1f(u.size, SIZE * dpr);
    gl.uniform1f(u.scale, cssH * 0.5);
    draw();
  }

  function draw() {
    gl.uniform1f(u.rx, rx);
    gl.uniform1f(u.ry, ry);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, COUNT);
  }

  function frame(now) {
    var dt = last ? (now - last) / 1000 : 0;
    last = now;
    rx -= dt / 10;
    ry -= dt / 15;
    draw();
    raf = requestAnimationFrame(frame);
  }

  function start() { if (!raf && !still) { last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  init();
  resize();
  start();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stop(); });
  canvas.addEventListener('webglcontextrestored', function () { init(); resize(); start(); });
})();
