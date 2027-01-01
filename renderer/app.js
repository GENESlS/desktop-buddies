// Main desktop pet controller for Electron overlay (works seamlessly in browser preview too)

(async function () {
  'use strict';

  const canvas = document.getElementById('pet-canvas');
  const ctx = canvas.getContext('2d');
  const chatBubble = document.getElementById('chat-bubble');
  const chatText = document.getElementById('chat-text');
  const chatCta = document.getElementById('chat-cta');
  const contextMenu = document.getElementById('context-menu');
  const minigameHost = document.getElementById('minigame-host');

  const isElectron = !!(window.desktopAPI && window.desktopAPI.isElectron);
  const sound = new SoundEngine();

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pet.x = Math.max(90, Math.min(vw - 90, pet.x));
    pet.y = Math.min(vh - 8, pet.y);
  }

  // Load both uploaded v3 vector skeletal animations
  const [sproutData, wispData] = await Promise.all([
    fetch('../assets/sprout.anim.json').then((r) => r.json()),
    fetch('../assets/wisp.anim.json').then((r) => r.json()),
  ]);

  const avatars = {
    sprout: new AnimCharacter(sproutData, { key: 'sprout', scale: 0.36 }),
    wisp: new AnimCharacter(wispData, { key: 'wisp', scale: 0.38 }),
  };

  // Pet state & physics
  const pet = {
    avatarKey: 'sprout',
    x: Math.max(160, vw * 0.72),
    y: vh - 8,
    vx: 0,
    vy: 0,
    scale: 0.36,
    scaleX: 1,
    scaleY: 1,
    flipX: false,
    rotation: 0,
    dragging: false,
    dragOffsetX: 0,
    dragOffsetY: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    downX: 0,
    downY: 0,
    movedDuringDrag: false,
    hovering: false,
    groundY: vh - 8,
    roaming: true,
    chatter: true,
    stateTimer: 5.5,
    idleWalkTargetX: null,
    returnToIdleTimer: 0,
    pokeTimestamps: [],
    mouseCloseCooldown: 0,
    chatTimer: 0,
    typeTimer: null,
    bobPhase: 0,
    boopHandler: null,
  };

  let cursorX = -999;
  let cursorY = -999;
  let particles = [];
  let currentIgnoreMouse = true;
  let lastWindowReactAt = 0;

  function activeChar() {
    return avatars[pet.avatarKey];
  }

  function syncTray() {
    if (isElectron && window.desktopAPI.syncTrayState) {
      window.desktopAPI.syncTrayState({
        avatar: pet.avatarKey,
        muted: sound.muted,
        roaming: pet.roaming,
        chatter: pet.chatter,
      });
    }
  }

  function setIgnoreMouse(ignore) {
    if (!isElectron) return;
    if (currentIgnoreMouse === ignore) return;
    currentIgnoreMouse = ignore;
    window.desktopAPI.setIgnoreMouse(ignore);
  }

  // Approximate hit box around the drawn avatar
  function getPetHitBox() {
    const ch = activeChar();
    const w = ch.width * pet.scale * 0.92;
    const h = ch.height * pet.scale * 0.94;
    return {
      left: pet.x - w * 0.5,
      right: pet.x + w * 0.5,
      top: pet.y - h,
      bottom: pet.y + 4,
      cx: pet.x,
      cy: pet.y - h * 0.5,
    };
  }

  function pointInPet(px, py) {
    const box = getPetHitBox();
    return px >= box.left && px <= box.right && py >= box.top && py <= box.bottom;
  }

  function isOverInteractiveDOM(px, py) {
    const el = document.elementFromPoint(px, py);
    return !!(el && el.closest && el.closest('[data-interactive="true"]'));
  }

  // Particle effects (hearts, stars, sparkles, confetti)
  function spawnBurst(type = 'sparkle', count = 8) {
    const box = getPetHitBox();
    const colors = {
      heart: ['#ff6b8b', '#ff9bb3', '#ffd1dc'],
      star: ['#ffe066', '#fff3a1', '#ffb703'],
      sparkle: ['#caff85', '#8ce6c8', '#a797ff', '#fff'],
      confetti: ['#ff6b8b', '#ffe066', '#4cba75', '#7954d8', '#53dfc0'],
    };
    const palette = colors[type] || colors.sparkle;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 70 + Math.random() * 140;
      particles.push({
        x: box.cx + (Math.random() - 0.5) * 44,
        y: box.top + 24 + (Math.random() - 0.5) * 32,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0.75 + Math.random() * 0.45,
        maxLife: 1.2,
        size: 6 + Math.random() * 7,
        color: palette[i % palette.length],
        shape: type === 'heart' ? 'heart' : type === 'star' ? 'star' : 'dot',
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  function updateAndDrawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 240 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += 3 * dt;
      const a = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.6)));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'heart') {
        const s = p.size * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, s);
        ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.7, -s * 1.4, 0, -s * 0.5);
        ctx.bezierCurveTo(s * 0.7, -s * 1.4, s * 1.4, -s * 0.2, 0, s);
        ctx.fill();
      } else if (p.shape === 'star') {
        const r = p.size * 0.75;
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a1 = (k * 2 * Math.PI) / 5 - Math.PI / 2;
          const a2 = a1 + Math.PI / 5;
          ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
          ctx.lineTo(Math.cos(a2) * r * 0.45, Math.sin(a2) * r * 0.45);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Chat bubble with typewriter effect + cute lip-sync + cartoon voice blips
  function say(text, opts = {}) {
    if (!pet.chatter && !opts.force) return;
    const duration = opts.duration || Math.max(3.6, Math.min(7, text.length * 0.085));
    if (pet.typeTimer) {
      clearInterval(pet.typeTimer);
      pet.typeTimer = null;
    }

    chatText.textContent = '';
    chatBubble.classList.remove('hidden');
    if (opts.ctaLabel && opts.onCta) {
      chatCta.textContent = opts.ctaLabel;
      chatCta.classList.remove('hidden');
      chatCta.onclick = (e) => {
        e.stopPropagation();
        sound.play('click');
        hideChat();
        opts.onCta();
      };
    } else {
      chatCta.classList.add('hidden');
      chatCta.onclick = null;
    }

    let idx = 0;
    activeChar().triggerTalk(Math.min(2.6, text.length * 0.05));
    pet.typeTimer = setInterval(() => {
      idx += 1;
      chatText.textContent = text.slice(0, idx);
      if (idx % 3 === 0 && /[a-zA-Z0-9]/.test(text[idx - 1] || '')) {
        sound.play('talkBlip');
      }
      if (idx >= text.length) {
        clearInterval(pet.typeTimer);
        pet.typeTimer = null;
      }
    }, 24);

    pet.chatTimer = duration;
    positionChatBubble();
  }

  function hideChat() {
    if (pet.typeTimer) {
      clearInterval(pet.typeTimer);
      pet.typeTimer = null;
    }
    chatBubble.classList.add('hidden');
    pet.chatTimer = 0;
  }

  chatBubble.addEventListener('click', () => {
    sound.play('click');
    hideChat();
  });

  function positionChatBubble() {
    if (chatBubble.classList.contains('hidden')) return;
    const box = getPetHitBox();
    const bw = chatBubble.offsetWidth || 190;
    const bh = chatBubble.offsetHeight || 56;
    const left = Math.max(12, Math.min(vw - bw - 12, box.cx - bw * 0.5));
    const top = Math.max(12, box.top - bh - 16);
    chatBubble.style.left = `${left}px`;
    chatBubble.style.top = `${top}px`;
  }

  function positionMiniGame() {
    if (minigameHost.classList.contains('hidden')) return;
    const box = getPetHitBox();
    const cardW = 272;
    const cardH = 290;
    let left = box.left - cardW - 18;
    if (left < 16) left = Math.min(vw - cardW - 16, box.right + 18);
    let top = Math.max(16, Math.min(vh - cardH - 16, box.cy - cardH * 0.5));
    minigameHost.style.left = `${left}px`;
    minigameHost.style.top = `${top}px`;
  }

  function playAnimation(name, holdSec = 0) {
    const ch = activeChar();
    if (!ch.clipMap.has(name)) {
      name = ch.clipMap.has('Idle') ? 'Idle' : ch.clips[0].name;
    }
    ch.setClip(name, { restart: name !== 'Idle' });
    pet.returnToIdleTimer = holdSec;
    if (name === 'Wave') sound.play('wave');
    else if (name === 'Cheer') sound.play('cheer');
    else if (name === 'Dance') sound.play('sparkle');
  }

  function squash(sx, sy) {
    pet.scaleX = sx;
    pet.scaleY = sy;
  }

  function switchAvatar(key) {
    if (!avatars[key] || pet.avatarKey === key) return;
    pet.avatarKey = key;
    pet.scale = avatars[key].meta.scale;
    sound.setVoice(key);
    sound.play('switchAvatar');
    squash(1.25, 0.72);
    spawnBurst('sparkle', 14);
    playAnimation('Wave', 2.4);
    const profile = PetDialogue.DIALOGUE[key];
    say(PetDialogue.pick(profile.switchIn), { force: true });
    syncTray();
    closeContextMenu();
  }

  function tellFortune() {
    const profile = PetDialogue.DIALOGUE[pet.avatarKey];
    playAnimation('Talk', 3.5);
    sound.play('sparkle');
    spawnBurst('heart', 8);
    say(`🥠 ${PetDialogue.pick(profile.fortunes)}`, { force: true, duration: 6.0 });
  }

  // Mini-game manager
  const miniGames = new MiniGameManager({
    container: minigameHost,
    sound,
    onReact: (ev) => {
      if (ev.type === 'fortune') {
        tellFortune();
        return;
      }
      if (ev.anim) playAnimation(ev.anim, 2.8);
      if (ev.burst) spawnBurst(ev.burst, 12);
      if (ev.text) say(ev.text, { force: true });
    },
    onBoopChallengeChange: (handler) => {
      pet.boopHandler = handler;
    },
    onOpenChange: (open) => {
      if (open) positionMiniGame();
      else setIgnoreMouse(true);
    },
  });

  // Right-click context menu
  function openContextMenu(clientX, clientY) {
    const profile = PetDialogue.DIALOGUE[pet.avatarKey];
    const anims = profile.animations;
    const isWisp = pet.avatarKey === 'wisp';

    contextMenu.innerHTML = `
      <div class="cm-title">Buddy</div>
      <div class="cm-row">
        <button class="cm-pill ${!isWisp ? 'active' : ''}" data-avatar="sprout">🌱 Sprout</button>
        <button class="cm-pill ${isWisp ? 'wisp-active' : ''}" data-avatar="wisp">🌙 Wisp</button>
      </div>
      <div class="cm-sep"></div>
      <div class="cm-title">Animations</div>
      <div class="cm-row">
        ${anims.map((a) => `<button class="cm-pill ${activeChar().currentClipName === a ? (isWisp ? 'wisp-active' : 'active') : ''}" data-anim="${a}">${a}</button>`).join('')}
      </div>
      <div class="cm-sep"></div>
      <button class="cm-item" data-act="minigames">🎮 Mini-Games <span>›</span></button>
      <button class="cm-item" data-act="fortune">🥠 Fortune Cookie <span>›</span></button>
      <div class="cm-sep"></div>
      <button class="cm-item" data-act="roaming">🚶 Auto-Roaming <span>${pet.roaming ? 'ON' : 'OFF'}</span></button>
      <button class="cm-item" data-act="chatter">💬 Chat Bubbles <span>${pet.chatter ? 'ON' : 'OFF'}</span></button>
      <button class="cm-item" data-act="sound">🔊 Sound Effects <span>${sound.muted ? 'OFF' : 'ON'}</span></button>
      <button class="cm-item" data-act="center">🎯 Center Buddy</button>
    `;

    contextMenu.classList.remove('hidden');
    const mw = 212;
    const mh = contextMenu.offsetHeight || 280;
    contextMenu.style.left = `${Math.max(8, Math.min(vw - mw - 8, clientX))}px`;
    contextMenu.style.top = `${Math.max(8, Math.min(vh - mh - 8, clientY))}px`;
    setIgnoreMouse(false);

    contextMenu.querySelectorAll('[data-avatar]').forEach((b) => {
      b.addEventListener('click', () => switchAvatar(b.dataset.avatar));
    });
    contextMenu.querySelectorAll('[data-anim]').forEach((b) => {
      b.addEventListener('click', () => {
        playAnimation(b.dataset.anim, b.dataset.anim === 'Idle' ? 0 : 4.5);
        squash(1.12, 0.88);
        closeContextMenu();
      });
    });
    contextMenu.querySelectorAll('[data-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.act;
        sound.play('click');
        if (act === 'minigames') {
          miniGames.openLauncher();
          positionMiniGame();
        } else if (act === 'fortune') {
          tellFortune();
        } else if (act === 'roaming') {
          pet.roaming = !pet.roaming;
          if (!pet.roaming) pet.idleWalkTargetX = null;
          syncTray();
        } else if (act === 'chatter') {
          pet.chatter = !pet.chatter;
          if (!pet.chatter) hideChat();
          syncTray();
        } else if (act === 'sound') {
          sound.setMuted(!sound.muted);
          syncTray();
        } else if (act === 'center') {
          pet.x = vw * 0.5;
          pet.y = vh * 0.45;
          pet.vy = -120;
          pet.groundY = vh - 8;
        }
        closeContextMenu();
      });
    });
  }

  function closeContextMenu() {
    contextMenu.classList.add('hidden');
  }

  // Handle poke / click interaction
  function handlePoke() {
    const profile = PetDialogue.DIALOGUE[pet.avatarKey];
    squash(1.24, 0.78);
    pet.vy = Math.min(pet.vy, -190);
    spawnBurst('heart', 6);
    activeChar().triggerBlink(0.18);

    // If Boop Rush mini-game is active, hop away playfully!
    if (pet.boopHandler) {
      sound.play('boop');
      const finished = pet.boopHandler();
      if (!finished) {
        pet.x = Math.max(100, Math.min(vw - 100, 120 + Math.random() * (vw - 240)));
        pet.vy = -240;
      }
      return;
    }

    const now = performance.now();
    pet.pokeTimestamps.push(now);
    pet.pokeTimestamps = pet.pokeTimestamps.filter((t) => now - t < 4000);

    if (pet.pokeTimestamps.length >= 5) {
      pet.pokeTimestamps = [];
      sound.play('giggle');
      playAnimation('Dance', 3.5);
      say(PetDialogue.pick(profile.pokeCombo), {
        ctaLabel: 'Play Mini-Game 🎮',
        onCta: () => {
          miniGames.openLauncher();
          positionMiniGame();
        },
      });
    } else {
      sound.play(Math.random() < 0.45 ? 'giggle' : 'boop');
      playAnimation(Math.random() < 0.5 ? 'Wave' : profile.specialAnim, 2.0);
      say(PetDialogue.pick(profile.poke));
    }
  }

  // Pointer & mouse events
  window.addEventListener('pointerdown', (e) => {
    sound.unlock();
    if (e.target.closest && e.target.closest('[data-interactive="true"]')) return;
    closeContextMenu();

    if (e.button === 0 && pointInPet(e.clientX, e.clientY)) {
      pet.dragging = true;
      pet.movedDuringDrag = false;
      pet.downX = e.clientX;
      pet.downY = e.clientY;
      pet.dragOffsetX = pet.x - e.clientX;
      pet.dragOffsetY = pet.y - e.clientY;
      pet.lastPointerX = e.clientX;
      pet.lastPointerY = e.clientY;
      pet.idleWalkTargetX = null;
      pet.vx = 0;
      pet.vy = 0;
      pet.groundY = vh - 8;
      squash(0.9, 1.14);
      sound.play('pickup');
      playAnimation(pet.avatarKey === 'wisp' ? 'Wave' : 'March', 0);
      setIgnoreMouse(false);
    }
  });

  window.addEventListener('pointermove', (e) => {
    cursorX = e.clientX;
    cursorY = e.clientY;

    if (pet.dragging) {
      const dist = Math.hypot(e.clientX - pet.downX, e.clientY - pet.downY);
      if (dist > 6 && !pet.movedDuringDrag) {
        pet.movedDuringDrag = true;
        const profile = PetDialogue.DIALOGUE[pet.avatarKey];
        say(PetDialogue.pick(profile.pickup), { duration: 2.4 });
      }
      pet.vx = (e.clientX - pet.lastPointerX) * 28;
      pet.vy = (e.clientY - pet.lastPointerY) * 22;
      pet.x = Math.max(55, Math.min(vw - 55, e.clientX + pet.dragOffsetX));
      pet.y = Math.max(90, Math.min(vh - 8, e.clientY + pet.dragOffsetY));
      pet.lastPointerX = e.clientX;
      pet.lastPointerY = e.clientY;
      pet.rotation = Math.max(-0.26, Math.min(0.26, pet.vx * 0.0007));
      if (pet.vx < -40) pet.flipX = true;
      else if (pet.vx > 40) pet.flipX = false;
      setIgnoreMouse(false);
      return;
    }

    const overPet = pointInPet(e.clientX, e.clientY);
    const overUI = isOverInteractiveDOM(e.clientX, e.clientY);
    pet.hovering = overPet;
    document.body.style.cursor = overPet ? 'grab' : 'default';
    setIgnoreMouse(!(overPet || overUI));
  });

  window.addEventListener('pointerup', () => {
    if (!pet.dragging) return;
    pet.dragging = false;
    pet.rotation = 0;
    if (!pet.movedDuringDrag) {
      handlePoke();
    } else {
      sound.play('drop');
      const profile = PetDialogue.DIALOGUE[pet.avatarKey];
      if (Math.abs(pet.vx) < 280 && Math.abs(pet.vy) < 280) {
        say(PetDialogue.pick(profile.drop), { duration: 2.4 });
      }
    }
  });

  window.addEventListener('contextmenu', (e) => {
    if (pointInPet(e.clientX, e.clientY)) {
      e.preventDefault();
      sound.play('click');
      openContextMenu(e.clientX, e.clientY);
    }
  });

  window.addEventListener('resize', resize);

  // Electron IPC listeners (real global cursor, real window opens, system tray)
  if (isElectron) {
    window.desktopAPI.onCursorMove((pos) => {
      cursorX = pos.x;
      cursorY = pos.y;
      if (!pet.dragging) {
        const overPet = pointInPet(pos.x, pos.y);
        const overUI = isOverInteractiveDOM(pos.x, pos.y);
        setIgnoreMouse(!(overPet || overUI));
      }
    });

    window.desktopAPI.onWindowOpened((info) => {
      const now = performance.now();
      if (now - lastWindowReactAt < 5000) return;
      lastWindowReactAt = now;
      sound.play('windowNotice');
      playAnimation('Wave', 2.6);
      spawnBurst('sparkle', 8);
      say(PetDialogue.getWindowReaction(pet.avatarKey, info.title), { duration: 4.8 });
    });

    window.desktopAPI.onTrayAction((action) => {
      if (!action) return;
      switch (action.type) {
        case 'avatar': switchAvatar(action.value); break;
        case 'anim': playAnimation(action.value, action.value === 'Idle' ? 0 : 4.5); break;
        case 'minigames': miniGames.openLauncher(); positionMiniGame(); break;
        case 'fortune': tellFortune(); break;
        case 'toggleRoaming': pet.roaming = !pet.roaming; syncTray(); break;
        case 'toggleChatter': pet.chatter = !pet.chatter; if (!pet.chatter) hideChat(); syncTray(); break;
        case 'toggleMute': sound.setMuted(!sound.muted); syncTray(); break;
        case 'resetPos':
          pet.x = vw * 0.5;
          pet.y = vh * 0.45;
          pet.vy = -100;
          break;
        case 'greet':
          playAnimation('Wave', 2.5);
          say(PetDialogue.pick(PetDialogue.DIALOGUE[pet.avatarKey].greetings), { force: true });
          break;
      }
    });

    window.desktopAPI.onBoundsChanged(() => resize());
  }

  // Main 60 FPS loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    pet.bobPhase += dt;
    activeChar().update(dt);

    // Recover squash & stretch smoothly
    pet.scaleX += (1 - pet.scaleX) * Math.min(1, dt * 11);
    pet.scaleY += (1 - pet.scaleY) * Math.min(1, dt * 11);

    // Physics when not dragging
    if (!pet.dragging) {
      pet.vy += 980 * dt;
      pet.x += pet.vx * dt;
      pet.y += pet.vy * dt;

      // Air drag
      pet.vx *= Math.pow(0.28, dt);

      // Horizontal wall bounces
      if (pet.x < 64) {
        pet.x = 64;
        if (Math.abs(pet.vx) > 120) {
          pet.vx = -pet.vx * 0.62;
          squash(0.8, 1.18);
          sound.play('bounce');
        } else pet.vx = 0;
      } else if (pet.x > vw - 64) {
        pet.x = vw - 64;
        if (Math.abs(pet.vx) > 120) {
          pet.vx = -pet.vx * 0.62;
          squash(0.8, 1.18);
          sound.play('bounce');
        } else pet.vx = 0;
      }

      // Ground / taskbar bounce
      if (pet.y >= pet.groundY) {
        const impact = Math.abs(pet.vy);
        pet.y = pet.groundY;
        if (impact > 260) {
          pet.vy = -pet.vy * 0.42;
          squash(1.24, 0.76);
          sound.play('bounce');
          if (impact > 520) {
            say(PetDialogue.pick(PetDialogue.DIALOGUE[pet.avatarKey].bounce));
          }
        } else {
          pet.vy = 0;
          if (impact > 90) squash(1.1, 0.9);
        }
      }
    }

    // Mouse close-up curiosity reaction
    if (pet.mouseCloseCooldown > 0) pet.mouseCloseCooldown -= dt;
    if (!pet.dragging && !pet.boopHandler) {
      const box = getPetHitBox();
      const dist = Math.hypot(cursorX - box.cx, cursorY - box.cy);
      if (dist < 145 && dist > 10) {
        pet.flipX = cursorX < box.cx;
        if (pet.mouseCloseCooldown <= 0 && chatBubble.classList.contains('hidden')) {
          pet.mouseCloseCooldown = 14 + Math.random() * 10;
          activeChar().triggerBlink(0.16);
          if (Math.random() < 0.65) {
            playAnimation('Wave', 2.2);
            say(PetDialogue.pick(PetDialogue.DIALOGUE[pet.avatarKey].mouseClose), { duration: 3.2 });
          }
        }
      }
    }

    // Return to Idle after one-shot reactions
    if (pet.returnToIdleTimer > 0 && !pet.dragging) {
      pet.returnToIdleTimer -= dt;
      if (pet.returnToIdleTimer <= 0 && pet.idleWalkTargetX === null) {
        activeChar().setClip('Idle');
      }
    }

    // Autonomous roaming & little desktop activities
    if (pet.roaming && !pet.dragging && !pet.boopHandler && !miniGames.isOpen()) {
      if (pet.idleWalkTargetX !== null) {
        const dx = pet.idleWalkTargetX - pet.x;
        if (Math.abs(dx) < 10) {
          pet.idleWalkTargetX = null;
          activeChar().setClip('Idle');
        } else {
          const spd = pet.avatarKey === 'wisp' ? 58 : 74;
          pet.x += Math.sign(dx) * spd * dt;
          pet.flipX = dx < 0;
        }
      } else {
        pet.stateTimer -= dt;
        if (pet.stateTimer <= 0) {
          pet.stateTimer = 7 + Math.random() * 9;
          const roll = Math.random();
          const profile = PetDialogue.DIALOGUE[pet.avatarKey];
          if (roll < 0.38) {
            pet.idleWalkTargetX = 110 + Math.random() * Math.max(100, vw - 220);
            activeChar().setClip(profile.specialAnim);
          } else if (roll < 0.58) {
            playAnimation('Dance', 3.4);
            spawnBurst('sparkle', 6);
          } else if (roll < 0.78) {
            playAnimation('Talk', 3.0);
            say(PetDialogue.pick(profile.idle));
          } else {
            playAnimation('Wave', 2.4);
            say(PetDialogue.pick(profile.gameInvite), {
              ctaLabel: 'Let’s Play! 🎮',
              onCta: () => {
                miniGames.openLauncher();
                positionMiniGame();
              },
              duration: 5.5,
            });
          }
        }
      }
    }

    // Chat bubble timer & tracking
    if (pet.chatTimer > 0) {
      pet.chatTimer -= dt;
      positionChatBubble();
      if (pet.chatTimer <= 0) hideChat();
    }
    if (miniGames.isOpen()) positionMiniGame();

    // Draw frame
    ctx.clearRect(0, 0, vw, vh);

    // Soft grounded shadow under the avatar
    const heightAboveGround = Math.max(0, pet.groundY - pet.y);
    const shadowScale = Math.max(0.35, 1 - heightAboveGround / 360);
    ctx.save();
    ctx.fillStyle = `rgba(25, 22, 42, ${0.22 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(pet.x, pet.groundY + 2, 34 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Gentle hover offset for Wisp
    const floatOffset = pet.avatarKey === 'wisp' ? Math.sin(pet.bobPhase * 2.6) * 10 - 12 : 0;

    activeChar().draw(ctx, {
      x: pet.x,
      y: pet.y + floatOffset,
      scale: pet.scale,
      scaleX: pet.scaleX,
      scaleY: pet.scaleY,
      flipX: pet.flipX,
      rotation: pet.rotation,
    });

    updateAndDrawParticles(dt);

    requestAnimationFrame(loop);
  }

  // Boot!
  resize();
  syncTray();
  sound.setVoice(pet.avatarKey);
  playAnimation('Wave', 3.0);
  setTimeout(() => {
    say(PetDialogue.pick(PetDialogue.DIALOGUE.sprout.greetings), {
      ctaLabel: 'Mini-Games 🎮',
      onCta: () => {
        miniGames.openLauncher();
        positionMiniGame();
      },
      duration: 6.5,
      force: true,
    });
  }, 350);

  requestAnimationFrame(loop);
})();
