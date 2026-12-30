// HUD controller, event banner & floating damage numbers
import { QUALITY_ORDER, QUALITY_PRESETS } from '../config.js';
import { saveSettings } from '../core/storage.js';

export function createHudController(ctx) {
  const { THREE } = ctx;
  const partMaxHp = ctx.bossConfig.parts[0].maxHp;

  const dmgLayer = document.getElementById('damage-layer');
  const floatingNums = [];
  const projVec = new THREE.Vector3();

  function spawnDamageNumber(worldPos, text, kind = 'normal', tag = '') {
    const el = document.createElement('div');
    el.className = `dmg-num ${kind}`;
    if (tag) {
      el.innerHTML = `<span class="dmg-tag">${tag}</span>${text}`;
    } else {
      el.textContent = String(text);
    }
    dmgLayer.appendChild(el);
    floatingNums.push({
      el,
      pos: worldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.1, 0.8 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6)),
      vy: kind === 'crit' ? 4.2 : 3.0,
      vx: (Math.random() - 0.5) * 1.6,
      life: kind === 'crit' ? 1.05 : 0.78,
      maxLife: kind === 'crit' ? 1.05 : 0.78,
    });
  }

  // =========================================================================
  // UI REFERENCES & HELPERS
  // =========================================================================
  const ui = {
    hud: document.getElementById('hud'),
    portraitImg: document.getElementById('player-portrait-img'),
    classNameEl: document.getElementById('player-class-name'),
    classLvEl: document.getElementById('player-class-lv'),
    helpSkillList: document.getElementById('help-skill-list'),
    classCards: Array.from(document.querySelectorAll('.class-card')),
    hpFill: document.getElementById('hp-fill'),
    hpLag: document.getElementById('hp-lag'),
    hpText: document.getElementById('hp-text'),
    mpFill: document.getElementById('mp-fill'),
    mpText: document.getElementById('mp-text'),
    bossHpFill: document.getElementById('boss-hp-fill'),
    bossHpLag: document.getElementById('boss-hp-lag'),
    bossHpText: document.getElementById('boss-hp-text'),
    bossPhaseBadge: document.getElementById('boss-phase-badge'),
    partRightBox: document.getElementById('part-right-box'),
    partRightFill: document.getElementById('part-right-fill'),
    partRightStatus: document.getElementById('part-right-status'),
    partLeftBox: document.getElementById('part-left-box'),
    partLeftFill: document.getElementById('part-left-fill'),
    partLeftStatus: document.getElementById('part-left-status'),
    banner: document.getElementById('event-banner'),
    vignette: document.getElementById('damage-vignette'),
    startOverlay: document.getElementById('start-overlay'),
    resultOverlay: document.getElementById('result-overlay'),
    resultCard: document.getElementById('result-card'),
    resultKicker: document.getElementById('result-kicker'),
    resultTitle: document.getElementById('result-title'),
    resultSub: document.getElementById('result-sub'),
    statTime: document.getElementById('stat-time'),
    statParts: document.getElementById('stat-parts'),
    statDmg: document.getElementById('stat-dmg'),
    btnLmbMode: document.getElementById('btn-lmb-mode'),
    btnQuality: document.getElementById('btn-quality'),
    btnSound: document.getElementById('btn-sound'),
    btnHelp: document.getElementById('btn-help'),
    helpPopover: document.getElementById('help-popover'),
    skillBtns: [
      document.getElementById('skill-0'),
      document.getElementById('skill-1'),
      document.getElementById('skill-2'),
      document.getElementById('skill-3'),
    ],
    dodgeBtn: document.getElementById('skill-dodge'),
    joyZone: document.getElementById('joystick-zone'),
    joyKnob: document.getElementById('joystick-knob'),
  };

  let bannerTimer = 0;
  function showBanner(msg, danger = false, duration = 2.2) {
    ui.banner.textContent = msg;
    ui.banner.classList.toggle('danger', danger);
    ui.banner.classList.add('show');
    bannerTimer = duration;
  }

  function applyClassUI(classConfig) {
    if (!classConfig) return;
    document.documentElement.style.setProperty('--class-accent', classConfig.accentHex || '#6be4ff');
    document.querySelectorAll('.player-portrait[data-class]').forEach((img) => {
      img.classList.toggle('active', img.dataset.class === classConfig.id);
    });
    if (ui.classNameEl) ui.classNameEl.textContent = classConfig.name;
    if (ui.classLvEl) ui.classLvEl.textContent = `LV.${classConfig.level ?? 24}`;

    for (let i = 0; i < 4; i++) {
      const btn = ui.skillBtns[i];
      const spec = classConfig.skills[i];
      if (!btn || !spec) continue;
      btn.setAttribute('aria-label', spec.name);
      btn.querySelectorAll('.skill-icon[data-class]').forEach((img) => {
        img.classList.toggle('active', img.dataset.class === classConfig.id);
      });
      const nameEl = btn.querySelector('.skill-name');
      const mpEl = btn.querySelector('.skill-mp');
      if (nameEl) nameEl.textContent = spec.name;
      if (mpEl) {
        mpEl.textContent = spec.mp > 0 ? String(spec.mp) : '';
        mpEl.classList.toggle('empty', !(spec.mp > 0));
      }
    }

    if (ui.dodgeBtn) {
      const dName = classConfig.dodgeName || '回避';
      ui.dodgeBtn.setAttribute('aria-label', dName);
      const dLabel = ui.dodgeBtn.querySelector('.skill-name');
      if (dLabel) dLabel.textContent = dName;
    }

    if (ui.helpSkillList) {
      const items = [
        '<li>移動: <strong>WASD / 矢印</strong>、右クリック、地面タップ、左下スティック</li>',
        ...classConfig.skills.map((s, idx) => `<li>${s.name}: <strong>${idx === 0 ? '左クリック / 1' : s.key}</strong>（${s.desc || ''}）</li>`),
        `<li>${classConfig.dodgeName || '回避'}: <strong>Space</strong>（素早い無敵ステップ）</li>`,
        '<li>地面に落ちている<strong>右手/左手</strong>を集中攻撃すると部位破壊＆大ダウン！</li>',
      ];
      ui.helpSkillList.innerHTML = items.join('');
    }

    ui.classCards.forEach((card) => {
      const active = card.dataset.class === classConfig.id;
      card.classList.toggle('selected', active);
      card.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function updateHUD() {
    const hpPct = Math.max(0, (ctx.player.hp / ctx.classConfig.maxHp) * 100);
    ui.hpFill.style.width = hpPct + '%';
    ui.hpLag.style.width = hpPct + '%';
    ui.hpText.textContent = `${Math.ceil(Math.max(0, ctx.player.hp))} / ${ctx.classConfig.maxHp}`;

    const mpPct = Math.max(0, (ctx.player.mp / ctx.classConfig.maxMp) * 100);
    ui.mpFill.style.width = mpPct + '%';
    ui.mpText.textContent = `${Math.floor(Math.max(0, ctx.player.mp))} / ${ctx.classConfig.maxMp}`;

    const bPct = Math.max(0, (ctx.boss.hp / ctx.boss.maxHp) * 100);
    ui.bossHpFill.style.width = bPct + '%';
    ui.bossHpLag.style.width = bPct + '%';
    ui.bossHpText.textContent = `${Math.ceil(Math.max(0, ctx.boss.hp)).toLocaleString()} / ${ctx.boss.maxHp.toLocaleString()}`;
    ui.bossHpFill.classList.toggle('enraged', ctx.boss.phase === 2);
    ui.bossPhaseBadge.classList.toggle('visible', ctx.boss.phase === 2);

    // Parts (viewer-left is rightHand, viewer-right is leftHand)
    const rPct = ctx.boss.hands.right.broken ? 0 : Math.max(0, Math.round((ctx.boss.hands.right.hp / partMaxHp) * 100));
    ui.partRightFill.style.width = rPct + '%';
    ui.partRightStatus.textContent = ctx.boss.hands.right.broken ? 'BREAK!' : `${rPct}%`;
    ui.partRightBox.classList.toggle('broken', ctx.boss.hands.right.broken);

    const lPct = ctx.boss.hands.left.broken ? 0 : Math.max(0, Math.round((ctx.boss.hands.left.hp / partMaxHp) * 100));
    ui.partLeftFill.style.width = lPct + '%';
    ui.partLeftStatus.textContent = ctx.boss.hands.left.broken ? 'BREAK!' : `${lPct}%`;
    ui.partLeftBox.classList.toggle('broken', ctx.boss.hands.left.broken);

    // Skill cooldowns & MP availability
    for (let i = 0; i < 4; i++) {
      const btn = ui.skillBtns[i];
      const cd = ctx.player.cooldowns[i];
      const maxCd = ctx.classConfig.skills[i].cd;
      const overlay = btn.querySelector('.skill-cd-overlay');
      const text = btn.querySelector('.skill-cd-text');
      if (cd > 0.01) {
        btn.classList.add('on-cd');
        overlay.style.height = Math.min(100, (cd / maxCd) * 100) + '%';
        text.textContent = cd.toFixed(1);
      } else {
        btn.classList.remove('on-cd');
        overlay.style.height = '0%';
        text.textContent = '';
      }
      btn.classList.toggle('no-mp', ctx.player.mp < ctx.classConfig.skills[i].mp);
    }

    const dOv = ui.dodgeBtn.querySelector('.skill-cd-overlay');
    const dTxt = ui.dodgeBtn.querySelector('.skill-cd-text');
    if (ctx.player.dodgeCd > 0.01) {
      ui.dodgeBtn.classList.add('on-cd');
      dOv.style.height = Math.min(100, (ctx.player.dodgeCd / ctx.classConfig.dodgeCd) * 100) + '%';
      dTxt.textContent = ctx.player.dodgeCd.toFixed(1);
    } else {
      ui.dodgeBtn.classList.remove('on-cd');
      dOv.style.height = '0%';
      dTxt.textContent = '';
    }
  }

  function flashBtn(el) {
    el.classList.add('pressed');
    setTimeout(() => el.classList.remove('pressed'), 120);
  }

  function updateBanner(dt) {
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) ui.banner.classList.remove('show');
    }
  }

  function updateFloatingNums(dt) {
    const camera = ctx.camera;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    for (let i = floatingNums.length - 1; i >= 0; i--) {
      const n = floatingNums[i];
      n.life -= dt;
      n.pos.y += n.vy * dt;
      n.pos.x += n.vx * dt;
      n.vy *= 0.92;

      projVec.copy(n.pos).project(camera);
      const sx2 = (projVec.x * 0.5 + 0.5) * vw;
      const sy2 = (-projVec.y * 0.5 + 0.5) * vh;
      const t = 1 - Math.max(0, n.life / n.maxLife);
      const pop = t < 0.14 ? 0.65 + (t / 0.14) * 0.65 : 1.3 - (t - 0.14) * 0.35;
      n.el.style.transform = `translate(${sx2.toFixed(1)}px, ${sy2.toFixed(1)}px) translate(-50%, -50%) scale(${pop.toFixed(2)})`;
      n.el.style.opacity = t > 0.6 ? String(Math.max(0, (1 - t) / 0.4)) : '1';

      if (n.life <= 0) {
        n.el.remove();
        floatingNums.splice(i, 1);
      }
    }
  }

  function clearFloatingNums() {
    for (const n of floatingNums) n.el.remove();
    floatingNums.length = 0;
  }

  function bindToolbarButtons() {
    const initPreset = QUALITY_PRESETS[ctx.quality] || QUALITY_PRESETS.hd;
    ui.btnQuality.textContent = initPreset.label;
    ui.btnSound.textContent = ctx.sfx.enabled ? '🔊 音 ON' : '🔇 音 OFF';

    ui.btnLmbMode.addEventListener('click', () => {
      const mode = ctx.input.toggleLmbMode();
      ui.btnLmbMode.textContent = mode === 'attack' ? '左クリック: 攻撃' : '左クリック: 移動';
      ui.btnLmbMode.classList.toggle('active-alt', mode === 'move');
      saveSettings({ lmbMode: mode });
    });
    ui.btnQuality.addEventListener('click', () => {
      const idx = QUALITY_ORDER.indexOf(ctx.quality);
      const nextKey = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length];
      ctx.quality = nextKey;
      ctx.pipeline.setQuality(nextKey);
      ctx.env.setQuality(nextKey);
      ui.btnQuality.textContent = QUALITY_PRESETS[nextKey].label;
      saveSettings({ quality: nextKey });
    });
    ui.btnSound.addEventListener('click', () => {
      ctx.sfx.init();
      const on = ctx.sfx.toggle();
      ui.btnSound.textContent = on ? '🔊 音 ON' : '🔇 音 OFF';
      saveSettings({ soundEnabled: on });
    });
    ui.btnHelp.addEventListener('click', () => {
      ui.helpPopover.classList.toggle('open');
    });

    ui.classCards.forEach((card) => {
      card.addEventListener('click', () => {
        ctx.sfx.init();
        ctx.combat.selectClass(card.dataset.class);
      });
    });

    document.getElementById('btn-start').addEventListener('click', () => {
      ctx.sfx.init();
      ctx.combat.startBattle();
    });
    document.getElementById('btn-retry').addEventListener('click', () => {
      ctx.sfx.init();
      ctx.combat.startBattle();
    });
    const changeClassBtn = document.getElementById('btn-change-class');
    if (changeClassBtn) {
      changeClassBtn.addEventListener('click', () => {
        ctx.sfx.init();
        ctx.combat.openClassSelect();
      });
    }
  }

  return {
    ui,
    showBanner,
    applyClassUI,
    updateBanner,
    updateHUD,
    flashBtn,
    spawnDamageNumber,
    updateFloatingNums,
    clearFloatingNums,
    bindToolbarButtons,
  };
}
