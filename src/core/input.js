// Input controller: keyboard, mouse, touch & virtual joystick (M0 parity)
import { WALK_RADIUS } from '../config.js';

export function createInputController(ctx) {
  const { THREE, renderer, camera } = ctx;
  const ui = ctx.hud.ui;

  let lmbMode = 'attack'; // attack | move
  let movePointerDown = false;

  const keys = new Set();
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const pointerNdc = new THREE.Vector2();
  const worldCursor = new THREE.Vector3(0, 0, -4);

  const joy = {
    active: false,
    pointerId: null,
    vec: new THREE.Vector2(0, 0),
    maxDist: 38,
  };

  function getLmbMode() {
    return lmbMode;
  }

  function toggleLmbMode() {
    lmbMode = lmbMode === 'attack' ? 'move' : 'attack';
    return lmbMode;
  }

  function getGroundPoint(clientX, clientY) {
    pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hit)) {
      const len = Math.hypot(hit.x, hit.z);
      if (len > WALK_RADIUS) {
        hit.x = (hit.x / len) * WALK_RADIUS;
        hit.z = (hit.z / len) * WALK_RADIUS;
      }
      return hit;
    }
    return null;
  }

  function clampToArena(pos) {
    const len = Math.hypot(pos.x, pos.z);
    if (len > WALK_RADIUS) {
      pos.x = (pos.x / len) * WALK_RADIUS;
      pos.z = (pos.z / len) * WALK_RADIUS;
    }
    // Keep out of boss torso wall
    if (pos.z < -10.8 && Math.abs(pos.x) < 6.4) {
      const dx = pos.x;
      const dz = pos.z + 12.6;
      const d = Math.hypot(dx, dz);
      if (d < 3.6 && d > 0.01) {
        pos.x = (dx / d) * 3.6;
        pos.z = -12.6 + (dz / d) * 3.6;
      }
    }
  }

  function getAimDirection() {
    const targets = ctx.combat.getBossHitTargets();
    let best = null;
    let bestDist = Infinity;
    for (const t of targets) {
      const d = Math.hypot(t.x - ctx.player.root.position.x, t.z - ctx.player.root.position.z);
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    if (best && bestDist < 12) {
      return Math.atan2(best.x - ctx.player.root.position.x, best.z - ctx.player.root.position.z);
    }
    return ctx.player.facing;
  }

  function getMoveInputVector() {
    const v = new THREE.Vector2(0, 0);
    if (keys.has('KeyW') || keys.has('ArrowUp')) v.y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) v.y += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) v.x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) v.x += 1;
    if (joy.active) {
      v.x += joy.vec.x;
      v.y += joy.vec.y;
    }
    if (v.lengthSq() > 1) v.normalize();
    return v;
  }

  function updateJoystickFromEvent(e) {
    const rect = ui.joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > joy.maxDist) {
      dx = (dx / dist) * joy.maxDist;
      dy = (dy / dist) * joy.maxDist;
    }
    joy.vec.set(dx / joy.maxDist, dy / joy.maxDist);
    ui.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    ctx.player.moveTarget = null;
  }

  function bindEvents() {
    ui.joyZone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      ctx.sfx.init();
      joy.active = true;
      joy.pointerId = e.pointerId;
      ui.joyZone.classList.add('active');
      ui.joyZone.setPointerCapture(e.pointerId);
      updateJoystickFromEvent(e);
    });
    ui.joyZone.addEventListener('pointermove', (e) => {
      if (!joy.active || e.pointerId !== joy.pointerId) return;
      e.stopPropagation();
      updateJoystickFromEvent(e);
    });
    const endJoy = (e) => {
      if (!joy.active || (e.pointerId !== undefined && e.pointerId !== joy.pointerId)) return;
      joy.active = false;
      joy.pointerId = null;
      joy.vec.set(0, 0);
      ui.joyZone.classList.remove('active');
      ui.joyKnob.style.transform = 'translate(0px, 0px)';
    };
    ui.joyZone.addEventListener('pointerup', endJoy);
    ui.joyZone.addEventListener('pointercancel', endJoy);

    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    renderer.domElement.addEventListener('pointermove', (e) => {
      const pt = getGroundPoint(e.clientX, e.clientY);
      if (pt) worldCursor.copy(pt);
      if (movePointerDown && ctx.gameState === 'playing') {
        if (pt) ctx.player.moveTarget = pt;
      }
    });
    renderer.domElement.addEventListener('pointerdown', (e) => {
      if (ctx.gameState !== 'playing') return;
      ctx.sfx.init();
      const pt = getGroundPoint(e.clientX, e.clientY);
      if (pt) worldCursor.copy(pt);

      if (e.pointerType === 'touch') {
        if (pt) {
          ctx.player.moveTarget = pt;
          ctx.vfx.spawnShockwave(pt.x, pt.z, 0.2, 0.9, 0x8beeff, 0.28);
        }
        return;
      }

      if (e.button === 2 || (e.button === 0 && lmbMode === 'move')) {
        movePointerDown = true;
        if (pt) {
          ctx.player.moveTarget = pt;
          ctx.vfx.spawnShockwave(pt.x, pt.z, 0.2, 0.95, 0x8beeff, 0.28);
        }
      } else if (e.button === 0 && lmbMode === 'attack') {
        if (pt) {
          ctx.player.facing = Math.atan2(pt.x - ctx.player.root.position.x, pt.z - ctx.player.root.position.z);
        }
        ctx.combat.triggerSkill(0);
      }
    });
    window.addEventListener('pointerup', () => {
      movePointerDown = false;
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      keys.add(code);
      if (ctx.gameState !== 'playing') {
        if (code === 'Enter' || code === 'Space') {
          ctx.combat.startBattle();
        }
        return;
      }
      ctx.sfx.init();
      if (code === 'Digit1') ctx.combat.triggerSkill(0);
      else if (code === 'Digit2') ctx.combat.triggerSkill(1);
      else if (code === 'Digit3') ctx.combat.triggerSkill(2);
      else if (code === 'Digit4') ctx.combat.triggerSkill(3);
      else if (code === 'Space') ctx.combat.triggerDodge();
    });
    window.addEventListener('keyup', (e) => keys.delete(e.code));

    ui.skillBtns.forEach((btn, idx) => {
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (ctx.gameState !== 'playing') return;
        ctx.sfx.init();
        ctx.combat.triggerSkill(idx);
      });
    });
    ui.dodgeBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (ctx.gameState !== 'playing') return;
      ctx.sfx.init();
      ctx.combat.triggerDodge();
    });
  }

  return {
    keys,
    joy,
    worldCursor,
    getLmbMode,
    toggleLmbMode,
    getGroundPoint,
    clampToArena,
    getAimDirection,
    getMoveInputVector,
    bindEvents,
  };
}
