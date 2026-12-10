/*! Sigma robot: a drop-in <sigma-robot> element. Needs robot.glb next to this file (or pass src="..."). */
(function () {
  var BASE_ = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  // three.js r128 and its loaders ship with the site in vendor/ (MIT licence in vendor/LICENSE).
  var THREE_URL = BASE_ + 'vendor/three.min.js';
  var LOADER_URL = BASE_ + 'vendor/GLTFLoader.js';
  var ENV_URL = BASE_ + 'vendor/RoomEnvironment.js';
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');

  // move id -> animation clip inside robot.glb
  var MOVES = {
    idle: { label: 'Idle', clip: 'Idle' },
    house: { label: 'House', clip: 'House_Dancing' },
    swing: { label: 'Swing', clip: 'Swing_Dancing' },
    thriller: { label: 'Thriller', clip: 'Thriller_Part_3' },
    flair: { label: 'Flair', clip: 'Flair' },
    kick: { label: 'Hurricane kick', clip: 'Hurricane_Kick' },
    box: { label: 'Boxing', clip: 'Boxing' }
  };
  var POKE_CLIP = 'Shoved_Reaction_With_Spin';
  var ROOT_DAMP = 0.35; // share of a clip's sideways travel that is kept

  var libs = null;
  function script(url) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = url; s.onload = res;
      s.onerror = function () { rej(new Error('Could not load ' + url)); }; document.head.appendChild(s);
    });
  }
  function loadLibs() {
    if (libs) return libs;
    libs = (window.THREE ? Promise.resolve() : script(THREE_URL))
      .then(function () { return THREE.GLTFLoader ? null : script(LOADER_URL); })
      .then(function () { return THREE.RoomEnvironment ? null : script(ENV_URL).catch(function () {}); });
    return libs;
  }

  class SigmaRobot extends HTMLElement {
    static get observedAttributes() { return ['move', 'auto-rotate', 'speed']; }
    constructor() {
      super();
      var root = this.attachShadow({ mode: 'open' });
      root.innerHTML = '<style>:host{display:block;position:relative;aspect-ratio:3/4;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none}' +
        ':host([dragging]){cursor:grabbing}canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
        '.msg{position:absolute;inset:0;display:grid;place-items:center;font:13px/1.4 ui-monospace,Menlo,monospace;color:#757272;text-align:center;padding:16px;pointer-events:none}</style>' +
        '<canvas part="canvas"></canvas><div class="msg" part="status">Loading robot…</div>';
      this._canvas = root.querySelector('canvas'); this._msg = root.querySelector('.msg');
      this._yaw = 0; this._target = 0; this._vel = 0; this._actions = {}; this._current = 'idle'; this._ready = false; this._poking = false; this._paused = false;
    }
    get moves() { return Object.keys(MOVES).map(function (id) { return { id: id, label: MOVES[id].label }; }); }
    get ready() { return this._ready; }
    connectedCallback() {
      if (this._started) { this._run(); return; }
      this._started = true; var self = this;
      loadLibs().then(function () { self._init(); }).catch(function (e) { self._msg.textContent = e.message; });
    }
    disconnectedCallback() { cancelAnimationFrame(this._raf); this._raf = 0; if (this._ro) this._ro.disconnect(); }
    attributeChangedCallback(name, _, value) { if (name === 'move' && this._ready && value && value !== this._current) this.play(value); }

    /** Switch to a move by id: idle, house, swing, thriller, flair, kick, box. */
    play(id) {
      if (!this._ready || !this._actions[id]) { this._pending = id; return; }
      var prev = this._poking ? this._poke : this._actions[this._current];
      this._poking = false; this._current = id; this._paused = false;
      if (prev !== this._actions[id]) this._fade(prev, this._actions[id], 0.35);
      if (this.getAttribute('move') !== id) this.setAttribute('move', id);
      this.dispatchEvent(new CustomEvent('movechange', { detail: { id: id, label: MOVES[id].label } }));
    }
    /** Play the shove reaction once, then return to the current move. */
    poke() {
      if (!this._ready || !this._poke) return;
      var from = this._poking ? null : this._actions[this._current];
      this._poking = true; this._paused = false; this._fade(from, this._poke, 0.15);
      this.dispatchEvent(new CustomEvent('poke'));
    }
    pause() { this._paused = true; } resume() { this._paused = false; }
    /** Turn to an angle in degrees: 0 front, 90 left side, 180 back, 270 right side. */
    rotateTo(deg) { var cur = -this._target * 180 / Math.PI, diff = ((deg - cur) % 360 + 540) % 360 - 180; this._vel = 0; this._target -= diff * Math.PI / 180; }

    _fade(from, to, d) { to.reset(); to.setEffectiveTimeScale(1).setEffectiveWeight(1); to.play(); if (from && from !== to) from.crossFadeTo(to, d, false); }
    _init() {
      var self = this, r;
      try { r = new THREE.WebGLRenderer({ canvas: this._canvas, antialias: true, alpha: true }); }
      catch (e) { this._msg.textContent = 'This browser cannot show 3D here (WebGL is off).'; return; }
      this._r = r; r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      var scene = this._scene = new THREE.Scene();
      this._cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
      if (THREE.RoomEnvironment) scene.environment = new THREE.PMREMGenerator(r).fromScene(new THREE.RoomEnvironment(), 0.04).texture;
      scene.add(new THREE.HemisphereLight(0xffffff, 0xffd3e8, 0.35));
      var key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(2.5, 6, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.left = -3; key.shadow.camera.right = 3; key.shadow.camera.top = 4; key.shadow.camera.bottom = -2; key.shadow.radius = 6; key.shadow.bias = -0.0004; scene.add(key);
      var rim = new THREE.DirectionalLight(0xff9ac6, 0.7); rim.position.set(-3, 2, -3); scene.add(rim);
      var floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShadowMaterial({ opacity: 0.14 }));
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
      this._pivot = new THREE.Group(); scene.add(this._pivot);
      if (this.hasAttribute('platform')) this._platform();

      new THREE.GLTFLoader().load(this.getAttribute('src') || BASE + 'robot.glb', function (g) {
        var robot = g.scene; robot.scale.multiplyScalar(2 / 1.8); // model is 1.8 units tall, feet at the origin
        robot.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
        self._pivot.add(robot); self._mixer = new THREE.AnimationMixer(robot);
        g.animations.forEach(function (c) {
          c.tracks.forEach(function (t) {
            if (/Hips\.position$/.test(t.name)) { var v = t.values, x0 = v[0], z0 = v[2]; for (var k = 0; k < v.length; k += 3) { v[k] = x0 + (v[k] - x0) * ROOT_DAMP; v[k + 2] = z0 + (v[k + 2] - z0) * ROOT_DAMP; } }
          });
          var a = self._mixer.clipAction(c);
          if (c.name === POKE_CLIP) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; self._poke = a; }
          else Object.keys(MOVES).forEach(function (id) { if (MOVES[id].clip === c.name) self._actions[id] = a; });
        });
        self._mixer.addEventListener('finished', function (e) { if (e.action === self._poke) { self._poking = false; self._fade(self._poke, self._actions[self._current], 0.4); } });
        var start = self._pending || self.getAttribute('move') || 'idle'; if (!self._actions[start]) start = 'idle';
        self._current = start; self._actions[start].play();
        self._msg.hidden = true; self._msg.style.display = 'none'; self._ready = true;
        self.dispatchEvent(new CustomEvent('ready', { detail: { moves: self.moves } }));
      }, function (e) { if (e.lengthComputable) self._msg.textContent = 'Loading robot… ' + Math.round(e.loaded / e.total * 100) + '%'; },
      function () { self._msg.textContent = 'The robot model could not be loaded. Check the path to robot.glb.'; });

      this._ro = new ResizeObserver(function () { self._resize(); }); this._ro.observe(this); this._resize();
      this._input(); this._clock = new THREE.Clock(); this._run();
    }
    _platform() {
      var plat = this._plat = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }), pink = new THREE.MeshStandardMaterial({ color: 0xff559f, roughness: 0.4 });
      var base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.14, 96), white); base.position.y = -0.07; base.receiveShadow = true; plat.add(base);
      var ring = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.06, 96), pink); ring.position.y = -0.14; plat.add(ring);
      for (var s = 0; s < 16; s++) { var st = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 24), s % 4 ? white : pink), a = s / 16 * Math.PI * 2; st.position.set(Math.cos(a) * 1.52, 0.025, Math.sin(a) * 1.52); plat.add(st); }
      this._scene.add(plat);
    }
    _resize() {
      var w = this.clientWidth, h = this.clientHeight; if (!w || !h || !this._r) return;
      this._r.setSize(w, h, false); var c = this._cam; c.aspect = w / h;
      var z = this.hasAttribute('platform') ? 8.6 : 7.4; if (c.aspect < 0.9) z = z * 0.9 / Math.max(c.aspect, 0.45);
      c.position.set(0, 1.35, z); c.lookAt(0, 1.0, 0); c.updateProjectionMatrix();
    }
    _input() {
      var self = this, down = false, moved = 0, lastX = 0, noDrag = this.hasAttribute('no-drag'), noPoke = this.hasAttribute('no-poke');
      this.addEventListener('pointerdown', function (e) { down = true; moved = 0; lastX = e.clientX; self._vel = 0; if (!noDrag) { self.setAttribute('dragging', ''); try { self.setPointerCapture(e.pointerId); } catch (_) {} } });
      this.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); if (moved > 6 && !noDrag) { self._vel = dx * 0.008; self._target += self._vel; self._yaw = self._target; } });
      this.addEventListener('pointerup', function () { var was = down; down = false; self.removeAttribute('dragging'); if (was && moved <= 6 && !noPoke) self.poke(); });
      this.addEventListener('pointercancel', function () { down = false; self.removeAttribute('dragging'); });
      this._isDown = function () { return down; };
    }
    _run() {
      if (this._raf || !this._clock) return; var self = this;
      (function frame() {
        self._raf = requestAnimationFrame(frame);
        var dt = Math.min(self._clock.getDelta(), 0.05);
        if (self.hasAttribute('auto-rotate') && !self._isDown()) { self._target -= dt * 0.6; self._yaw = self._target; }
        else if (!self._isDown()) { if (Math.abs(self._vel) > 0.0005) { self._target += self._vel; self._vel *= 0.93; self._yaw = self._target; } else self._yaw += (self._target - self._yaw) * Math.min(1, dt * 9); }
        self._pivot.rotation.y = self._yaw; if (self._plat) self._plat.rotation.y = self._yaw;
        if (self._mixer && !self._paused) self._mixer.update(dt * (parseFloat(self.getAttribute('speed')) || 1));
        self._r.render(self._scene, self._cam);
      })();
    }
  }
  if (!customElements.get('sigma-robot')) customElements.define('sigma-robot', SigmaRobot);
})();
