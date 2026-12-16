import { Euler, MathUtils, Quaternion, Raycaster, Sphere, Vector3 as V } from 'three';
import { createWorlds } from './worlds';
import { trackPlanet } from '../analytics';

const PI = Math.PI,
  tau = 2 * PI;

// React owns the portfolio and the controls. Only the canvas and the moving HUD
// are updated every frame. All listeners belong to this single mounted scene.
export function mountFlight(space, onSelection, initialIndex = 0, initialProfile = false) {
  const $ = (id) => space.querySelector('#' + id);
  const canvas = $('sky');
  const {
    scene,
    cam,
    renderer,
    models,
    ember,
    groups,
    routes,
    paths,
    satellites,
    sun,
    time,
    updateSand,
    radii,
    dispose,
  } = createWorlds(canvas);
  const abort = new AbortController();
  const { signal } = abort;
  let animationFrame;
  let W,
    H,
    focusId = -1,
    active = initialIndex,
    profile = initialProfile;
  const tmp = new V(),
    dims = [],
    labels = [...space.querySelectorAll('[data-world]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const preference = { yaw: 0, pitch: 0.38, d: 24, x: 0.3, y: 0.34 },
    cameraState = { ...preference };
  function redrawLog() {
    onSelection(profile ? -1 : active);
    hints();
  }
  // A continuous zoom coordinate. 0 = the user's overview, 1 = the tracked orbit.
  // Only the UI changes mode at the thresholds. There is no scene/camera cut.
  const flight = { world: active, at: 0, goal: 0, velocity: 0, queued: -1 };
  const orbit = { yaw: 0, pitch: 0 },
    orbitGoal = { ...orbit };
  let manualMap = false;
  const mix = MathUtils.lerp,
    smooth = (a, b, t) => MathUtils.smoothstep(t, a, b);
  function hints() {
    const returning = flight.goal > 0 || flight.at > 0.02;
    $('home').textContent = returning ? '← System map' : 'System map';
    $('controls').textContent =
      focusId >= 0
        ? 'Scroll out to return · Drag to orbit'
        : returning
          ? 'Scroll to approach or pull back'
          : 'Scroll to approach · Drag to orbit';
    $('sandFlow').hidden = focusId !== 3 || profile;
  }
  const shortAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function defaultOrbit(i) {
    // Approach the current longitude of the opening without resetting the planet.
    const yaw = manualMap
      ? preference.yaw
      : i === 2
        ? shortAngle(models[2].rotation.y - 0.12)
        : [-0.58, 0, 0, 0.13][i];
    const pitch = manualMap ? preference.pitch : i === 3 ? 0.29 : 0.115;
    Object.assign(orbitGoal, { yaw, pitch });
  }
  function target(i) {
    if (active !== i || profile) {
      active = i;
      profile = false;
      redrawLog();
    }
    if (flight.world !== i || flight.at <= 0) {
      flight.world = i;
      defaultOrbit(i);
      Object.assign(orbit, orbitGoal);
    }
  }
  function fly(i) {
    if (i < 0) {
      flight.queued = -1;
      flight.goal = 0;
    } else if (i !== flight.world && flight.at > 0.001 && !reduced) {
      // Even changing destinations mid-flight follows the same path via the map.
      flight.queued = i;
      flight.goal = 0;
    } else {
      flight.queued = -1;
      target(i);
      flight.goal = 1;
    }
    hints();
  }
  function gotoWorld(i) {
    resetGesture();
    if (i < 0 && profile) {
      profile = false;
      redrawLog();
    }
    fly(i);
  }
  function resetView() {
    resetGesture();
    if (focusId >= 0 || flight.goal > 0.5) {
      defaultOrbit(flight.world);
      orbit.yaw = orbitGoal.yaw + shortAngle(orbit.yaw - orbitGoal.yaw);
      fly(flight.world);
    } else {
      manualMap = false;
      autoFit = true;
      cameraState.yaw = shortAngle(cameraState.yaw);
      Object.assign(preference, { yaw: 0, pitch: 0.38 });
      gotoWorld(-1);
    }
  }
  function cycle(delta) {
    const count = models.length;
    gotoWorld(((flight.queued >= 0 ? flight.queued : active) + delta + count) % count);
  }
  function showAbout() {
    gotoWorld(-1);
    profile = true;
    redrawLog();
  }
  const ray = new Raycaster(),
    hitPoint = new V();
  const targets = [...models, ember];
  function pick(x, y, assist = false) {
    const r = canvas.getBoundingClientRect();
    x -= r.left;
    y -= r.top;
    ray.setFromCamera({ x: (2 * x) / W - 1, y: 1 - (2 * y) / H }, cam);
    let hit = -1,
      dist = Infinity,
      nearest = -1,
      best = Infinity;
    targets.forEach((m, i) => {
      const id = Math.min(i, models.length - 1);
      if (bodies[id].alpha < 0.3) return;
      const pos = m.getWorldPosition(tmp);
      const h = ray.ray.intersectSphere(new Sphere(pos, m.scale.x * 1.045), hitPoint);
      if (h && h.distanceToSquared(cam.position) < dist) {
        hit = id;
        dist = h.distanceToSquared(cam.position);
      }
      if (assist) {
        pos.project(cam);
        const gap = Math.hypot(x - (pos.x + 1) * W * 0.5, y - (1 - pos.y) * H * 0.5) - (dims[id]?.r || 0);
        if (pos.z < 1 && gap < Math.max(18, W * 0.04) && gap < best) {
          best = gap;
          nearest = id;
        }
      }
    });
    return hit < 0 ? nearest : hit;
  }
  // Freeze the destination for the gesture, even if the planet moves under the pointer.
  const zoomGesture = { stamp: -Infinity, direction: 0, stop: false, world: -1 };
  let settleTimer;
  function resetGesture() {
    zoomGesture.stamp = -Infinity;
    zoomGesture.stop = false;
    clearTimeout(settleTimer);
  }
  function settleZoom() {
    // Snap only on arrival. A slow wheel tick away from either end must stick.
    if (zoomGesture.direction < 0 && flight.goal > 0 && flight.goal < 0.19) flight.goal = 0;
    if (zoomGesture.direction > 0 && flight.goal > 0.81 && flight.goal < 1) flight.goal = 1;
    hints();
  }
  function zoom(delta, id = -1, source = 'button') {
    if (!delta || !Number.isFinite(delta)) return;
    const now = performance.now(),
      direction = Math.sign(delta);
    if (source === 'button' || direction !== zoomGesture.direction || now - zoomGesture.stamp > 210) {
      zoomGesture.stop = false;
      zoomGesture.world = id;
    }
    zoomGesture.stamp = now;
    zoomGesture.direction = direction;
    clearTimeout(settleTimer);
    if (zoomGesture.stop) return;
    flight.queued = -1;
    const prev = flight.goal;
    if (delta > 0 && prev <= 0) {
      id = zoomGesture.world;
      if (flight.at < 0.02 || id === flight.world) target(id < 0 ? active : id);
      else if (id >= 0 && id !== flight.world) {
        fly(id);
        return;
      }
    }
    let next = clamp(prev + delta, -0.42, 1.38);
    // A trackpad's momentum should not overshoot the destination or pull past the map.
    for (const edge of [0, 1]) {
      if ((edge === 1 && prev < edge && next >= edge) || (edge === 0 && prev > edge && next <= edge)) {
        next = edge;
        zoomGesture.stop = source !== 'button';
        break;
      }
    }
    flight.goal = next;
    hints();
    if (source === 'wheel') settleTimer = setTimeout(settleZoom, 185);
    if (source === 'button') settleZoom();
  }
  space.addEventListener(
    'wheel',
    (e) => {
      if (e.target.closest('.visit-counter')) return;
      e.preventDefault();
      const pixels = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? H : 1);
      const id =
        e.target.dataset.world !== undefined ? +e.target.dataset.world : pick(e.clientX, e.clientY, true);
      zoom(-pixels * (e.ctrlKey ? 0.009 : 0.00155), id, 'wheel');
    },
    { passive: false, signal },
  );

  const points = new Map();
  let dragged = false,
    down,
    pressed,
    pinching = false,
    pinchWorld = -1;
  space.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || e.target.closest('.bar, .visit-counter') || points.size >= 2) return;
      resetGesture();
      pressed =
        e.target.dataset.world !== undefined ? +e.target.dataset.world : pick(e.clientX, e.clientY);
      down = [e.clientX, e.clientY];
      points.set(e.pointerId, down);
      canvas.setPointerCapture(e.pointerId);
      pinching = points.size === 2;
      dragged = pinching;
      if (pinching) {
        const [a, b] = points.values();
        pinchWorld = pick((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true);
      }
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!points.has(e.pointerId)) {
        if (e.pointerType === 'mouse')
          canvas.style.cursor = pick(e.clientX, e.clientY) >= 0 ? 'pointer' : 'grab';
        return;
      }
      const old = points.get(e.pointerId),
        now = [e.clientX, e.clientY];
      points.set(e.pointerId, now);
      if (points.size === 2) {
        const other = [...points.values()].find((x) => x !== now);
        const span = (p) => Math.max(6, Math.hypot(other[0] - p[0], other[1] - p[1]));
        zoom(Math.log(span(now) / span(old)) * 0.77, pinchWorld, 'pinch');
        return;
      }
      if (pinching) return;
      if (Math.hypot(now[0] - down[0], now[1] - down[1]) > 4) dragged = true;
      if (!dragged) return;
      canvas.style.cursor = 'grabbing';
      const near = flight.at > 0.42,
        pose = near ? orbitGoal : preference;
      pose.yaw -= ((now[0] - old[0]) * 4.4) / W;
      pose.pitch = clamp(pose.pitch + ((now[1] - old[1]) * 3.2) / H, -1.43, 1.43);
      if (!near) {
        autoFit = false;
        manualMap = true;
        preference.x = 0.48;
        preference.y = 0.423;
        if (flight.at <= 0) defaultOrbit(flight.world);
      }
    },
    { signal },
  );
  function endPointer(e) {
    if (!points.delete(e.pointerId)) return;
    if (points.size) return;
    canvas.style.cursor = 'grab';
    if (pinching) {
      pinching = false;
      settleZoom();
      return;
    }
    if (!dragged && e.type === 'pointerup') {
      if (pressed >= 0) gotoWorld(pressed);
      else if (flight.goal > 0) gotoWorld(-1);
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(type, endPointer, { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === '0') gotoWorld(-1);
      if (k === 'arrowright' || k === 'd') cycle(1);
      if (k === 'arrowleft' || k === 'a') cycle(-1);
      if (/^[1-4]$/.test(k)) gotoWorld(Number(k) - 1);
      if (k === '+' || k === '=') zoom(0.2);
      if (k === '-') zoom(-0.2);
    },
    { signal },
  );
  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    space.style.setProperty('--ty', H * 0.597 + 'px');
    cam.fov = (2 * Math.atan(Math.tan(Math.PI / 9) * Math.max(1, 1.16 / cam.aspect)) * 180) / PI;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(space);
  resize();
  function overlay() {
    const f = H * 0.5 * cam.projectionMatrix.elements[5];
    const occupied = [];
    for (let i = 0; i < models.length; i++) {
      const m = models[i],
        el = labels[i],
        v = m.getWorldPosition(tmp);
      const depth = -v.clone().applyMatrix4(cam.matrixWorldInverse).z;
      v.project(cam);
      const x = (v.x + 1) * W * 0.5,
        y = (1 - v.y) * H * 0.5,
        r = (f * m.scale.x) / Math.max(0.1, depth);
      dims[i] = { x, y, r };
      const off = depth < 0 || x < 0 || x > W || y < 0 || y > H;
      const alpha = bodies[i].alpha * (1 - smooth(0.2, i === flight.world ? 0.52 : 0.76, flight.at));
      el.hidden = alpha <= 0.001 || off;
      el.style.opacity = alpha;
      el.style.pointerEvents = alpha < 0.25 ? 'none' : 'auto';
      if (!el.hidden) {
        const w = el.offsetWidth,
          h = el.offsetHeight;
        const left = clamp(x + 0.33 * r + 0.23 * w, w / 2 + 7, W - w / 2 - 7);
        let top = clamp(y - 0.92 * r - h * 0.65, h + 10, H * 0.69);
        const compact = innerWidth <= 760 || innerHeight <= 680;
        const avoidLeft = left - w / 2 < (compact ? W * 0.29 : Math.max(W * 0.29, 220));
        const minY = avoidLeft
          ? (compact ? H * 0.04 + 24 : H * 0.04 + Math.max(60, innerWidth * 0.036)) + h
          : left + w / 2 > W * 0.61 && !compact
            ? H * 0.04 + Math.max(39, innerWidth * 0.03) + h
            : h + 6;
        const maxY = H * (compact && left - w / 2 < 136 ? 0.57 : 0.73);
        const fits = (y0) =>
          y0 >= minY &&
          y0 <= maxY &&
          !occupied.some((b) => Math.abs(y0 - b.y) < h + 3 && Math.abs(left - b.x) < (w + b.w) / 2 + 4);
        top = clamp(top, minY, maxY);
        for (let j = 1; !fits(top) && j <= 4; j++) {
          const up = top - j * (h + 4),
            down = top + j * (h + 4);
          if (fits(up)) top = up;
          else if (fits(down)) top = down;
        }
        occupied.push({ x: left, y: top, w });
        el.style.left = left + 'px';
        el.style.top = top + 'px';
      }
      if (i === active) {
        const ring = $('reticle');
        ring.style.left = x + 'px';
        ring.style.top = y + 'px';
        ring.style.width = clamp(r * (i === 3 ? 2.35 : 1.65), 36, H * 0.63) + 'px';
        ring.toggleAttribute('hidden', profile || off);
        ring.querySelector('circle').style.opacity = 1 - smooth(0.25, 0.68, flight.at);
      }
    }
  }
  // All durations are in seconds of visible time. No navigation handler restarts the clock.
  // Project order: Giant's Deep, Timber Hearth, Brittle Hollow, Hourglass Twins.
  // Giant's Deep has moving cloud bands but no axial spin. Timber Hearth spins retrograde.
  const orbitSeconds = [1200, 720, 960, 480],
    spinSeconds = [0, -155, 205, 132];
  const twinAxis = new V(0.14, 0.51, 0.85).normalize();
  let paused = reduced,
    autoFit = true;
  const toggle = $('motion');
  function motionUI() {
    toggle.title = paused ? 'Resume motion' : 'Pause motion';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.textContent = paused ? '▶' : 'Ⅱ';
  }
  function toggleMotion() {
    paused = !paused;
    motionUI();
  }
  motionUI();
  let flowDirection;
  function placeWorlds(seconds) {
    time.value = seconds;
    const sandState = updateSand(seconds);
    const direction = sandState.speed < 0.18 ? 0 : sandState.direction;
    if (flowDirection !== direction) {
      flowDirection = direction;
      $('sandFlow').textContent =
        direction === 0
          ? 'Sand flow · Turning'
          : direction > 0
            ? 'Sand flow · Ash → Ember'
            : 'Sand flow · Ember → Ash';
    }
    sun.rotation.y = seconds * 0.018;
    for (let i = 0; i < models.length; i++) {
      paths[i](groups[i].position, (seconds * tau) / orbitSeconds[i]);
      models[i].rotation.y = spinSeconds[i] === 0 ? 0 : (seconds * tau) / spinSeconds[i];
    }
    for (const { moon, offset, side, period } of satellites) {
      const angle = (seconds * tau) / period;
      moon.position.copy(offset).multiplyScalar(Math.cos(angle)).addScaledVector(side, Math.sin(angle));
      moon.rotation.y = angle;
    }
    // Both globes and the sand stream orbit their common center as one assembly.
    groups[3].quaternion.setFromAxisAngle(twinAxis, (seconds * tau) / 160);
    ember.rotation.y = (seconds * tau) / 172;
  }
  // Use the closest viable framing to the original oblique view. Manual zoom/drag takes priority.
  function frameMap() {
    const f = 0.5 / Math.tan((cam.fov * PI) / 360),
      c = Math.cos(0.38),
      s = Math.sin(0.38);
    const top = W < 600 ? 0.115 : 0.166;
    const boundsList = [...models, ember].map((m) => {
      const v = m.getWorldPosition(new V());
      return { x: v.x, y: c * v.y - s * v.z, z: s * v.y + c * v.z, r: m.scale.x * 1.09 };
    });
    function bounds(d) {
      let l = 0.18,
        r = 0.8,
        t = 0.22,
        b = 0.58;
      for (const p of boundsList) {
        const z = d - p.z,
          dx = (f * p.x) / (z * cam.aspect),
          dy = (-f * p.y) / z;
        const radius = (f * p.r) / Math.sqrt(Math.max(1, z * z - p.r * p.r));
        l = Math.max(l, 0.045 + radius / cam.aspect - dx);
        r = Math.min(r, 0.955 - radius / cam.aspect - dx);
        t = Math.max(t, top + radius - dy);
        b = Math.min(b, 0.755 - radius - dy);
      }
      return { l, r, t, b, fits: l <= r && t <= b };
    }
    let d = 24,
      box = bounds(d);
    if (!box.fits) {
      let hi = 61,
        lo = d;
      for (let j = 0; j < 10; j++) {
        const mid = (hi + lo) / 2;
        if (bounds(mid).fits) hi = mid;
        else lo = mid;
      }
      d = hi;
      box = bounds(d);
    }
    preference.d = d;
    preference.x = clamp(0.3, box.l, box.r);
    preference.y = clamp(0.34, box.t, box.b);
  }
  // Damped motion keeps the eye position and velocity continuous when scrolling reverses.
  function advance(dt) {
    const error = flight.at - flight.goal,
      rate = 13;
    const d = (flight.velocity + rate * error) * dt,
      k = Math.exp(-rate * dt);
    flight.at = flight.goal + (error + d) * k;
    flight.velocity = (flight.velocity - rate * d) * k;
    if (reduced || (Math.abs(flight.at - flight.goal) < 0.001 && Math.abs(flight.velocity) < 0.025)) {
      flight.at = flight.goal;
      flight.velocity = 0;
    }
    if (flight.at <= 0 && flight.queued >= 0) {
      const i = flight.queued;
      flight.queued = -1;
      target(i);
      flight.goal = 1;
    }
    // Hysteresis changes the controls only. All models remain in the same scene.
    const next = flight.at >= 0.7 ? flight.world : flight.at < 0.34 ? -1 : focusId;
    if (focusId !== next) {
      focusId = next;
      if (next >= 0) trackPlanet(next);
      hints();
    }
    if (flight.at === 0 && flight.goal === 0 && $('home').textContent !== 'System map') hints();
  }
  const aim = new V(),
    back = new V(),
    eyeAtMap = new V(),
    zAxis = new V(0, 0, 1);
  const orient = new Euler(0, 0, 0, 'YXZ'),
    mapQ = new Quaternion();
  // Occasionally two orbits line up. Fade only a foreground body crossing
  // the line of sight or the camera itself, including its halo and satellites.
  const bodies = [...groups, sun].map((root, i) => {
    const materials = new Map();
    root.traverse(({ material: m }) => {
      if (m) materials.set(m, { opacity: m.opacity, transparent: m.transparent });
    });
    return { root, radius: i === 3 ? 1.8 : radii[i] || sun.scale.x, materials, alpha: 1 };
  });
  function clearSightline(distance, t) {
    const weight = smooth(0.02, 0.38, t),
      width = bodies[flight.world].radius;
    for (const body of bodies) {
      const { root, radius, materials } = body;
      let alpha = 1;
      if (weight && root !== groups[flight.world]) {
        // back is the unit vector from the target to the eye.
        tmp.subVectors(root.position, cam.position);
        const along = clamp(-tmp.dot(back), 0, distance);
        const separation = tmp.addScaledVector(back, along).length();
        const limit = radius * 1.15 + (width * 0.7 * along) / distance;
        alpha = mix(1, smooth(limit, limit + radius * 0.94, separation), weight);
      }
      if (body.alpha === alpha) continue;
      body.alpha = alpha;
      for (const [m, base] of materials) {
        if (m.uniforms?.visibility) m.uniforms.visibility.value = alpha;
        else m.opacity = base.opacity * alpha;
        m.visible = alpha > 0;
        const translucent = base.transparent || alpha < 1;
        if (m.transparent !== translucent) {
          m.transparent = translucent;
          m.needsUpdate = true;
        }
      }
    }
  }
  function flyCamera(dt) {
    if (flight.at >= 1) {
      // A full turn while inspecting a planet must not unwind on departure.
      const turns = Math.round((orbit.yaw - cameraState.yaw) / tau) * tau;
      orbit.yaw -= turns;
      orbitGoal.yaw -= turns;
    }
    advance(dt);
    const step = reduced ? 1 : 1 - Math.exp(-dt * 10.5);
    if (autoFit) frameMap();
    for (const k in preference) cameraState[k] = mix(cameraState[k], preference[k], step);
    for (const k in orbitGoal) orbit[k] = mix(orbit[k], orbitGoal[k], step);
    const { yaw, pitch, d, x, y } = cameraState;
    const i = flight.world,
      t = clamp(flight.at, 0, 1),
      turn = smooth(0, 1, t);
    const startD = d * Math.exp(Math.max(0, -flight.at) * 1.15);
    const endD = i === 3 ? 6.6 : radii[i] * 4.66;
    const extraZoom = Math.exp(-Math.max(0, flight.at - 1) * 1.12);
    // Orient the camera without roll. Interpolate the target's bearing in camera
    // space, then move in log distance so the planet grows smoothly at both ends.
    mapQ.setFromEuler(orient.set(-pitch, yaw, 0));
    eyeAtMap.set(0, 0, startD).applyQuaternion(mapQ);
    aim.copy(groups[i].position);
    back.subVectors(eyeAtMap, aim).applyQuaternion(mapQ.invert());
    const fromD = back.length();
    back.normalize().lerp(zAxis, turn).normalize();
    // On long trips allow more time to see the neighboring orbits before
    // closing in. The correction has zero slope at both ends of the journey.
    const travel = t - 2 * smooth(2, 4, fromD / endD) * t * t * (1 - t) * (1 - t);
    const distance = fromD * Math.pow(endD / fromD, travel) * extraZoom;
    cam.quaternion.setFromEuler(orient.set(-mix(pitch, orbit.pitch, turn), mix(yaw, orbit.yaw, turn), 0));
    cam.position.copy(aim).addScaledVector(back.applyQuaternion(cam.quaternion), distance);
    clearSightline(distance, t);
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = 1 - 2 * mix(x, 0.5, turn);
    cam.projectionMatrix.elements[9] = 2 * mix(y, 0.423, turn) - 1;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    const lines = 1 - smooth(0.1, 0.87, t);
    routes.forEach((r) => {
      r.material.opacity = 0.27 * lines;
    });
  }
  let lastTick;
  document.addEventListener(
    'visibilitychange',
    () => {
      lastTick = undefined;
    },
    { signal },
  );
  function frame(ms) {
    const dt = lastTick === undefined ? 0 : clamp((ms - lastTick) * 0.001, 0, 0.3);
    lastTick = ms;
    if (!paused) placeWorlds(time.value + dt);
    flyCamera(Math.min(dt, 0.065));
    renderer.render(scene, cam);
    overlay();
    animationFrame = requestAnimationFrame(frame);
  }
  placeWorlds(0);
  redrawLog();
  animationFrame = requestAnimationFrame(frame);

  return {
    gotoWorld,
    cycle,
    showAbout,
    zoom,
    resetView,
    toggleMotion,
    destroy() {
      cancelAnimationFrame(animationFrame);
      clearTimeout(settleTimer);
      observer.disconnect();
      abort.abort();
      dispose();
      // A discarded canvas cannot reuse its GPU context. Keep it during a React remount.
      if (!canvas.isConnected) renderer.forceContextLoss();
    },
  };
}
