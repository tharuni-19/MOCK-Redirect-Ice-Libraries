(() => {
  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;
  const GRAVITY = 1350;
  const JUMP_VELOCITY = -560;

  const stage = document.getElementById("canvasStage");
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const fpsEl = document.getElementById("fps-counter");
  const statusEl = document.getElementById("status-text");
  const hudLevelEl = document.getElementById("hud-level");
  const hudHealthEl = document.getElementById("hud-health");
  const hudTimerEl = document.getElementById("hud-timer");
  const hudScoreEl = document.getElementById("hud-score");
  const hudRingsEl = document.getElementById("hud-rings");
  const hudTokensEl = document.getElementById("hud-tokens");
  const hudObjectiveEl = document.getElementById("hud-objective");
  const victoryOverlay = document.getElementById("victory-overlay");
  const victoryTitleEl = document.getElementById("victory-title");
  const victoryTimeEl = document.getElementById("victory-time");
  const victoryScoreEl = document.getElementById("victory-score");
  const nextLevelBtn = document.getElementById("next-level-btn");
  const menuOverlay = document.getElementById("menu-overlay");
  const startGameBtn = document.getElementById("start-game-btn");
  const victoryMenuBtn = document.getElementById("victory-menu-btn");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const gameoverReasonEl = document.getElementById("gameover-reason");
  const gameoverScoreEl = document.getElementById("gameover-score");
  const retryBtn = document.getElementById("retry-btn");
  const gameoverMenuBtn = document.getElementById("gameover-menu-btn");
  const soundToggleBtn = document.getElementById("sound-toggle-btn");
  const volumeSlider = document.getElementById("volume-slider");
  const menuLevelButtons = Array.from(document.querySelectorAll(".menu-lvl-btn"));
  const levelButtons = Array.from(document.querySelectorAll(".lvl-btn"));

  const keys = new Set();

  const chamber = {
    left: 110,
    right: 850,
    top: 90,
    bottom: 460,
  };

  const player = {
    x: LOGICAL_WIDTH / 2,
    y: 412,
    width: 28,
    height: 48,
    vx: 0,
    vy: 0,
    speed: 260,
    facing: 1,
    onGround: false,
    state: "idle", // "idle" | "walk" | "jump"
    animTime: 0,
  };

  const LEVELS = {
    1: {
      name: "Beginner's Kiln",
      ringCount: 2,
      nodeCount: 2,
      alignTolerance: 0.22,
      skyTop: "#3b1d12",
      skyBottom: "#7c3219",
      terracotta: "#8f3f24",
      mortar: "#4a1f12",
      platform: "#c97a4b",
      platformGlaze: "#fef3c7",
      furnaceCore: "#fef08a",
      furnaceGlow: "#f97316",
      celestial: "#fbbf24",
      stars: false,
      platforms: [
        { x: 180, y: 240, w: 180, h: 14 },
        { x: 600, y: 240, w: 180, h: 14 },
        { x: 330, y: 345, w: 300, h: 16 },
      ],
      furnaces: [{ x: 480, y: 455, r: 95 }],
    },
    2: {
      name: "Advanced Winding Kiln",
      ringCount: 3,
      nodeCount: 3,
      alignTolerance: 0.12,
      targetBearings: [-Math.PI * 0.75, Math.PI * 0.35, -Math.PI * 0.15],
      skyTop: "#171c3a",
      skyBottom: "#5b2a35",
      terracotta: "#7a3526",
      mortar: "#381612",
      platform: "#9c563a",
      platformGlaze: "#bae6fd",
      furnaceCore: "#fde68a",
      furnaceGlow: "#ea580c",
      celestial: "#e0f2fe",
      stars: true,
      platforms: [
        { x: 160, y: 385, w: 120, h: 12 },
        { x: 420, y: 335, w: 115, h: 12 },
        { x: 670, y: 280, w: 120, h: 12 },
        { x: 220, y: 225, w: 115, h: 12 },
      ],
      furnaces: [
        { x: 230, y: 455, r: 80 },
        { x: 730, y: 455, r: 80 },
      ],
    },
    3: {
      name: "Final Celestial Kiln",
      ringCount: 4,
      nodeCount: 4,
      alignTolerance: 0.09,
      countdown: 90,
      windStrength: 560,
      windCalm: 4.5,
      crackDormant: 3.0,
      crackWarning: 1.3,
      targetBearings: [-Math.PI * 0.85, Math.PI * 0.42, -Math.PI * 0.12, Math.PI * 0.78],
      skyTop: "#070b1e",
      skyBottom: "#1e1b4b",
      terracotta: "#612922",
      mortar: "#29100e",
      platform: "#7c4738",
      platformGlaze: "#7dd3fc",
      furnaceCore: "#e0f2fe",
      furnaceGlow: "#38bdf8",
      celestial: "#fcd34d",
      stars: true,
      platforms: [
        { x: 160, y: 350, w: 170, h: 14 },
        { x: 630, y: 350, w: 170, h: 14 },
        { x: 360, y: 245, w: 240, h: 14 },
        { x: 280, y: 410, w: 400, h: 16 },
      ],
      furnaces: [
        { x: 195, y: 455, r: 75 },
        { x: 480, y: 455, r: 105 },
        { x: 765, y: 455, r: 75 },
      ],
    },
  };

  let currentLevel = 1;
  let unlockedLevel = 1;
  let gameState = "menu"; // "menu" | "playing" | "victory" | "gameover"
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Web Audio API Synthesizer (SFX + Ambient Music)
  let audioCtx = null;
  let soundEnabled = true;
  let masterVolume = 0.4;
  let bgmTimer = 0;
  let bgmStep = 0;
  const BGM_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66];

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function playTone(freq, duration, type = "sine", vol = 0.2) {
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol * masterVolume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function playJumpSfx() { playTone(320, 0.14, "triangle", 0.22); }
  function playTokenSfx() { playTone(660, 0.12, "sine", 0.25); }
  function playAlignSfx() { playTone(523.25, 0.25, "sine", 0.25); }
  function playVictorySfx() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.3, "sine", 0.25), i * 110);
    });
  }

  // Particle System
  const particles = [];
  function spawnParticles(x, y, color, count = 8, speed = 80) {
    if (particles.length > 120) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 20,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8,
        color,
        size: 2 + Math.random() * 2.5,
      });
    }
  }
  let lastTime = performance.now();
  let fpsTimer = 0;
  let frameCount = 0;
  let elapsed = 0;

  const astrolabeNodes = [
    { id: 0, x: 260, y: 240, label: "Sol", tokenId: null, active: false },
    { id: 1, x: 480, y: 345, label: "Luna", tokenId: null, active: false },
    { id: 2, x: 690, y: 240, label: "Stella", tokenId: null, active: false },
    { id: 3, x: 480, y: 245, label: "Nova", tokenId: null, active: false },
  ];

  let triangulationCount = 0;
  let triangulationComplete = false;
  let health = 100;
  let timeLeft = 120;
  let score = 0;
  let triangulationAwarded = false;

  const wind = {
    phase: "calm", // "calm" | "warning" | "gust"
    timer: 7,
    dir: 1,
    strength: 360,
  };

  const thermalCrack = {
    phase: "dormant", // "dormant" | "warning" | "active"
    timer: 5,
    platformIdx: 0,
    spread: 0,
  };

  function recoverLooseTokens() {
    let recovered = 0;
    getActiveTokens().forEach((t, idx) => {
      if (!t.carried && t.nodeId === null) {
        t.x = 200 + idx * 240;
        t.y = chamber.bottom - t.radius;
        t.vx = 0;
        t.vy = 0;
        t.onGround = true;
        recovered += 1;
      }
    });
    if (recovered > 0) {
      statusEl.textContent = `Recovered ${recovered} Token(s)`;
    }
  }

  const ceramicTokens = [
    { id: 0, x: 200, y: 448, vx: 0, vy: 0, radius: 11, color: "#f59e0b", symbol: "☀", carried: false, nodeId: null, onGround: true },
    { id: 1, x: 480, y: 448, vx: 0, vy: 0, radius: 11, color: "#38bdf8", symbol: "☽", carried: false, nodeId: null, onGround: true },
    { id: 2, x: 760, y: 448, vx: 0, vy: 0, radius: 11, color: "#a78bfa", symbol: "★", carried: false, nodeId: null, onGround: true },
    { id: 3, x: 620, y: 448, vx: 0, vy: 0, radius: 11, color: "#f472b6", symbol: "✦", carried: false, nodeId: null, onGround: true },
  ];

  function getActiveRings() {
    return astrolabe.rings.slice(0, LEVELS[currentLevel].ringCount);
  }

  function getActiveNodes() {
    return astrolabeNodes.slice(0, LEVELS[currentLevel].nodeCount);
  }

  function getActiveTokens() {
    return ceramicTokens.slice(0, LEVELS[currentLevel].nodeCount);
  }

  function getCarriedToken() {
    return getActiveTokens().find((t) => t.carried) || null;
  }

  function handleTokenAction() {
    const carried = getCarriedToken();
    const px = player.x;
    const py = player.y + player.height / 2;

    if (carried) {
      // Check if near an empty astrolabe node
      const nearNode = getActiveNodes().find(
        (n) => n.tokenId === null && Math.hypot(px - n.x, py - n.y) < 46
      );
      carried.carried = false;
      if (nearNode) {
        carried.x = nearNode.x;
        carried.y = nearNode.y - 12;
        carried.nodeId = nearNode.id;
        nearNode.tokenId = carried.id;
        playTokenSfx();
        spawnParticles(nearNode.x, nearNode.y - 12, "#4ade80", 12, 90);
        statusEl.textContent = `Placed on ${nearNode.label} Node`;
      } else {
        carried.x = player.x + player.facing * 14;
        carried.y = player.y + player.height - 16;
        carried.vx = player.vx * 0.4;
        carried.vy = -120;
        carried.nodeId = null;
        carried.onGround = false;
        statusEl.textContent = "Token Dropped";
      }
      return;
    }

    // Pick up nearest loose or placed token
    let nearest = null;
    let bestDist = 48;
    for (const t of getActiveTokens()) {
      const d = Math.hypot(px - t.x, py - t.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = t;
      }
    }

    if (nearest) {
      if (nearest.nodeId !== null) {
        const prevNode = astrolabeNodes.find((n) => n.id === nearest.nodeId);
        if (prevNode) prevNode.tokenId = null;
        nearest.nodeId = null;
      }
      nearest.carried = true;
      statusEl.textContent = `Carrying ${nearest.symbol} Token`;
    }
  }

  const ALIGN_TOLERANCE = 0.14;

  const astrolabe = {
    cx: LOGICAL_WIDTH / 2,
    cy: 195,
    selectedRing: 0,
    dragging: false,
    dragStartMouseAngle: 0,
    dragStartRingAngle: 0,
    allAligned: false,
    rings: [
      { name: "Inner", radius: 65, angle: 0.3, starOffset: 0.5, targetBearing: -Math.PI / 2, aligned: false },
      { name: "Middle", radius: 98, angle: 1.8, starOffset: 2.1, targetBearing: -Math.PI / 4, aligned: false },
      { name: "Outer", radius: 130, angle: 3.4, starOffset: 4.0, targetBearing: Math.PI / 6, aligned: false },
      { name: "Zenith", radius: 156, angle: 5.0, starOffset: 1.2, targetBearing: Math.PI * 0.75, aligned: false },
    ],
  };

  function normalizeAngleDiff(a, b) {
    let diff = (a - b) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  function syncLevelButtons() {
    levelButtons.forEach((btn) => {
      const btnLvl = Number(btn.dataset.level);
      btn.classList.toggle("active", btnLvl === currentLevel);
      btn.disabled = btnLvl > unlockedLevel;
    });
    menuLevelButtons.forEach((btn) => {
      const btnLvl = Number(btn.dataset.level);
      btn.classList.toggle("active", btnLvl === currentLevel);
      btn.disabled = btnLvl > unlockedLevel;
    });
  }

  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.textContent = soundEnabled ? "🔊 Sound: ON" : "🔇 Sound: OFF";
    if (soundEnabled) ensureAudio();
  });

  volumeSlider.addEventListener("input", (e) => {
    masterVolume = Number(e.target.value);
  });

  menuLevelButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const lvl = Number(btn.dataset.level);
      if (lvl <= unlockedLevel) {
        currentLevel = lvl;
        syncLevelButtons();
      }
    });
  });

  function showMenu() {
    gameState = "menu";
    menuOverlay.classList.remove("hidden");
    victoryOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
  }

  function triggerGameOver(reason) {
    gameState = "gameover";
    gameoverReasonEl.textContent = reason;
    gameoverScoreEl.textContent = String(score);
    gameoverOverlay.classList.remove("hidden");
    statusEl.textContent = "Game Over";
  }

  function setLevel(lvl) {
    if (!LEVELS[lvl] || lvl > unlockedLevel) return;
    currentLevel = lvl;
    gameState = "playing";
    levelButtons.forEach((btn) => {
      const btnLvl = Number(btn.dataset.level);
      btn.classList.toggle("active", btnLvl === lvl);
      btn.disabled = btnLvl > unlockedLevel;
    });
    syncLevelButtons();
    hudLevelEl.textContent = `Lvl ${lvl}: ${LEVELS[lvl].name}`;
    const bearings = LEVELS[lvl].targetBearings;
    if (bearings) {
      astrolabe.rings.forEach((r, i) => {
        if (bearings[i] !== undefined) r.targetBearing = bearings[i];
      });
    }
    timeLeft = LEVELS[lvl].countdown || 120;
    health = 100;
    triangulationAwarded = false;
    triangulationComplete = false;
    astrolabeNodes.forEach((n) => {
      n.tokenId = null;
      n.active = false;
    });
    ceramicTokens.forEach((t, idx) => {
      t.carried = false;
      t.nodeId = null;
      t.x = 200 + idx * 140;
      t.y = chamber.bottom - t.radius;
      t.vx = 0;
      t.vy = 0;
      t.onGround = true;
    });
    menuOverlay.classList.add("hidden");
    victoryOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    resetPlayer();
    statusEl.textContent = LEVELS[lvl].name;
  }

  startGameBtn.addEventListener("click", () => setLevel(currentLevel));
  retryBtn.addEventListener("click", () => setLevel(currentLevel));
  victoryMenuBtn.addEventListener("click", showMenu);
  gameoverMenuBtn.addEventListener("click", showMenu);

  nextLevelBtn.addEventListener("click", () => {
    if (currentLevel < 3) {
      setLevel(currentLevel + 1);
    } else {
      setLevel(1);
    }
  });

  levelButtons.forEach((btn) => {
    btn.addEventListener("click", () => setLevel(Number(btn.dataset.level)));
  });

  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    const targetAspect = LOGICAL_WIDTH / LOGICAL_HEIGHT;
    let displayWidth = rect.width;
    let displayHeight = displayWidth / targetAspect;

    if (displayHeight > rect.height) {
      displayHeight = rect.height;
      displayWidth = displayHeight * targetAspect;
    }

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = `${Math.floor(displayWidth)}px`;
    canvas.style.height = `${Math.floor(displayHeight)}px`;
    canvas.width = Math.floor(LOGICAL_WIDTH * dpr);
    canvas.height = Math.floor(LOGICAL_HEIGHT * dpr);
  }

  function resetPlayer() {
    player.x = LOGICAL_WIDTH / 2;
    player.y = chamber.bottom - player.height;
    player.vx = 0;
    player.vy = 0;
    player.onGround = true;
    player.state = "idle";
    statusEl.textContent = "Reset";
  }

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      if (player.onGround) {
        player.vy = JUMP_VELOCITY;
        player.onGround = false;
        playJumpSfx();
        spawnParticles(player.x, player.y + player.height, "#d97706", 6, 60);
      }
    } else if (e.code === "Tab") {
      e.preventDefault();
      const count = getActiveRings().length;
      astrolabe.selectedRing = (astrolabe.selectedRing + 1) % count;
      statusEl.textContent = `${astrolabe.rings[astrolabe.selectedRing].name} Ring`;
    } else if (e.code === "KeyF") {
      handleTokenAction();
    } else if (e.code === "KeyT") {
      recoverLooseTokens();
    } else if (e.code === "KeyR") {
      resetPlayer();
    } else if (e.key === "1" || e.key === "2" || e.key === "3") {
      setLevel(Number(e.key));
    }
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });
  window.addEventListener("blur", () => {
    keys.clear();
  });

  function getLogicalPointer(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
    };
  }

  canvas.addEventListener("mousedown", (e) => {
    const pt = getLogicalPointer(e);
    const dx = pt.x - astrolabe.cx;
    const dy = pt.y - astrolabe.cy;
    const dist = Math.hypot(dx, dy);

    let bestIdx = -1;
    let bestDiff = 18;
    astrolabe.rings.forEach((ring, idx) => {
      const diff = Math.abs(dist - ring.radius);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = idx;
      }
    });

    if (bestIdx !== -1) {
      astrolabe.selectedRing = bestIdx;
      astrolabe.dragging = true;
      astrolabe.dragStartMouseAngle = Math.atan2(dy, dx);
      astrolabe.dragStartRingAngle = astrolabe.rings[bestIdx].angle;
      statusEl.textContent = `${astrolabe.rings[bestIdx].name} Ring`;
    }
  });

  window.addEventListener("mousemove", (e) => {
    if (!astrolabe.dragging) return;
    const pt = getLogicalPointer(e);
    const angle = Math.atan2(pt.y - astrolabe.cy, pt.x - astrolabe.cx);
    const ring = astrolabe.rings[astrolabe.selectedRing];
    ring.angle = astrolabe.dragStartRingAngle + (angle - astrolabe.dragStartMouseAngle);
  });

  window.addEventListener("mouseup", () => {
    astrolabe.dragging = false;
  });

  function update(dt) {
    elapsed += dt;

    // Update particles & furnace embers
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    if (Math.random() < 0.25) {
      const f = LEVELS[currentLevel].furnaces[0];
      if (f) spawnParticles(f.x + (Math.random() - 0.5) * 30, f.y - 10, "#fbbf24", 1, 35);
    }

    if (gameState !== "playing") return;

    // Ambient background music chime
    bgmTimer -= dt;
    if (bgmTimer <= 0) {
      bgmTimer = 0.85;
      playTone(BGM_NOTES[bgmStep % BGM_NOTES.length], 0.65, "sine", 0.08);
      bgmStep += 1;
    }

    player.animTime += dt;

    // Independent ring rotation via Q / E (with interconnected coupling on Level 3)
    const ringRotSpeed = 1.8;
    let rotDelta = 0;
    if (keys.has("KeyQ")) rotDelta -= ringRotSpeed * dt;
    if (keys.has("KeyE")) rotDelta += ringRotSpeed * dt;
    if (rotDelta !== 0) {
      astrolabe.rings[astrolabe.selectedRing].angle += rotDelta;
      if (currentLevel === 3 && astrolabe.selectedRing === 0) {
        astrolabe.rings[3].angle -= rotDelta * 0.25;
      }
    }

    // Star-bearing alignment detection
    const activeRings = getActiveRings();
    const activeNodes = getActiveNodes();
    const tol = LEVELS[currentLevel].alignTolerance || ALIGN_TOLERANCE;
    let alignedCount = 0;
    for (const ring of activeRings) {
      const bearing = ring.angle + ring.starOffset;
      const diff = Math.abs(normalizeAngleDiff(bearing, ring.targetBearing));
      ring.aligned = diff <= tol;
      if (ring.aligned) alignedCount += 1;
    }
    astrolabe.allAligned = alignedCount === activeRings.length;

    // Node activation & star triangulation
    triangulationCount = 0;
    for (const node of activeNodes) {
      const ring = activeRings[node.id];
      node.active = node.tokenId !== null && Boolean(ring && ring.aligned);
      if (node.active) triangulationCount += 1;
    }
    triangulationComplete = triangulationCount === activeNodes.length;

    if (triangulationComplete) {
      if (!triangulationAwarded) {
        gameState = "victory";
        playVictorySfx();
        score += 500 + Math.floor(timeLeft) * 5;
        triangulationAwarded = true;
        if (currentLevel < 3 && unlockedLevel < currentLevel + 1) {
          unlockedLevel = currentLevel + 1;
          syncLevelButtons();
        }
        const totalTime = LEVELS[currentLevel].countdown || 120;
        const used = Math.max(0, totalTime - timeLeft);
        const uMins = String(Math.floor(used / 60)).padStart(2, "0");
        const uSecs = String(Math.floor(used % 60)).padStart(2, "0");
        victoryTitleEl.textContent = `Level ${currentLevel} Complete!`;
        victoryTimeEl.textContent = `${uMins}:${uSecs}`;
        victoryScoreEl.textContent = String(score);
        nextLevelBtn.textContent = currentLevel < 3 ? "Next Level →" : "Replay Level 1";
        victoryOverlay.classList.remove("hidden");
      }
      statusEl.textContent = "Triangulation Complete!";
    } else {
      timeLeft = Math.max(0, timeLeft - dt);
      if (timeLeft <= 0) {
        triggerGameOver("Countdown expired!");
        return;
      }
      if (astrolabe.allAligned) {
        statusEl.textContent = `Stars Aligned! Nodes: ${triangulationCount}/${activeNodes.length}`;
      }
    }

    // Update HUD telemetry
    const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
    const secs = String(Math.floor(timeLeft % 60)).padStart(2, "0");
    hudHealthEl.textContent = `HP: ${Math.ceil(health)}`;
    hudTimerEl.textContent = timeLeft > 0 ? `Time: ${mins}:${secs}` : "Time Up!";
    hudScoreEl.textContent = `Score: ${score}`;

    const deg = (rad) => `${Math.round((((rad * 180) / Math.PI) % 360 + 360) % 360)}°`;
    hudRingsEl.textContent = `Rings: I ${deg(astrolabe.rings[0].angle)} | M ${deg(astrolabe.rings[1].angle)} | O ${deg(astrolabe.rings[2].angle)}`;

    const placedCount = activeNodes.filter((n) => n.tokenId !== null).length;
    const totalCount = activeNodes.length;
    const carried = getCarriedToken();
    hudTokensEl.textContent = carried
      ? `Carrying ${carried.symbol} (${placedCount}/${totalCount} Placed)`
      : `Tokens: ${placedCount}/${totalCount} Placed`;

    hudObjectiveEl.textContent = triangulationComplete
      ? "Objective Complete! Switch level (1-3)"
      : `Objective: Align rings (${alignedCount}/${totalCount}) & place tokens (${placedCount}/${totalCount})`;

    let moveDir = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) moveDir -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) moveDir += 1;

    if (moveDir !== 0) {
      player.facing = moveDir;
    }

    player.vx = moveDir * player.speed;
    player.vy += GRAVITY * dt;

    const prevBottom = player.y + player.height;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Horizontal chamber bounds
    const halfW = player.width / 2;
    player.x = Math.max(chamber.left + halfW, Math.min(chamber.right - halfW, player.x));

    // Platform collisions (top-surface landing)
    player.onGround = false;
    const platforms = LEVELS[currentLevel].platforms;
    if (player.vy >= 0) {
      for (const p of platforms) {
        const withinX = player.x + halfW > p.x && player.x - halfW < p.x + p.w;
        const crossedTop = prevBottom <= p.y + 4 && player.y + player.height >= p.y;
        if (withinX && crossedTop) {
          player.y = p.y - player.height;
          player.vy = 0;
          player.onGround = true;
          break;
        }
      }
    }

    // Floor collision
    if (player.y + player.height >= chamber.bottom) {
      player.y = chamber.bottom - player.height;
      player.vy = 0;
      player.onGround = true;
    }

    // Furnace thermal updraft on player
    for (const f of LEVELS[currentLevel].furnaces) {
      if (Math.abs(player.x - f.x) < f.r * 0.45 && player.y + player.height > 340) {
        player.vy -= 260 * dt;
      }
    }

    // Periodic thermal crack hazard cycle
    thermalCrack.timer -= dt;
    if (thermalCrack.timer <= 0) {
      if (thermalCrack.phase === "dormant") {
        thermalCrack.phase = "warning";
        thermalCrack.timer = LEVELS[currentLevel].crackWarning || 2.0;
        thermalCrack.platformIdx = Math.floor(Math.random() * platforms.length);
        thermalCrack.spread = 0;
      } else if (thermalCrack.phase === "warning") {
        thermalCrack.phase = "active";
        thermalCrack.timer = 4.5;
      } else {
        thermalCrack.phase = "dormant";
        thermalCrack.timer = LEVELS[currentLevel].crackDormant || 5.0;
        thermalCrack.spread = 0;
      }
    }

    if (thermalCrack.phase === "active") {
      const spreadRate = currentLevel === 3 ? 1.5 : 0.9;
      thermalCrack.spread = Math.min(1, thermalCrack.spread + dt * spreadRate);
      const hazardPlat = platforms[thermalCrack.platformIdx];
      if (
        hazardPlat &&
        player.onGround &&
        Math.abs(player.y + player.height - hazardPlat.y) < 3 &&
        player.x + halfW > hazardPlat.x &&
        player.x - halfW < hazardPlat.x + hazardPlat.w
      ) {
        health = Math.max(0, health - 28 * dt);
        statusEl.textContent = "Thermal Burn!";
        if (health <= 0) {
          triggerGameOver("Overheated on thermal crack!");
          return;
        }
      }
    }

    // Periodic wind gust cycle
    wind.timer -= dt;
    if (wind.timer <= 0) {
      if (wind.phase === "calm") {
        wind.phase = "warning";
        wind.timer = 2.5;
        wind.dir = Math.random() < 0.5 ? -1 : 1;
      } else if (wind.phase === "warning") {
        wind.phase = "gust";
        wind.timer = 3.0;
      } else {
        wind.phase = "calm";
        wind.timer = LEVELS[currentLevel].windCalm || 7.0;
      }
    }

    // Token object physics, gravity, and platform/player collisions
    for (const token of ceramicTokens) {
      if (token.carried || token.nodeId !== null) {
        token.vx = 0;
        token.vy = 0;
        continue;
      }

      if (wind.phase === "gust") {
        const wStrength = LEVELS[currentLevel].windStrength || wind.strength;
        token.vx += wind.dir * wStrength * dt;
      }

      token.vy += GRAVITY * dt;
      token.vx *= token.onGround ? 0.88 : 0.98;

      const prevTokenBottom = token.y + token.radius;
      token.x += token.vx * dt;
      token.y += token.vy * dt;

      // Chamber wall bounce
      if (token.x - token.radius < chamber.left) {
        token.x = chamber.left + token.radius;
        token.vx = Math.abs(token.vx) * 0.4;
      } else if (token.x + token.radius > chamber.right) {
        token.x = chamber.right - token.radius;
        token.vx = -Math.abs(token.vx) * 0.4;
      }

      // Platform collisions for tokens
      token.onGround = false;
      if (token.vy >= 0) {
        for (const p of platforms) {
          const withinX = token.x + token.radius > p.x && token.x - token.radius < p.x + p.w;
          const crossedTop = prevTokenBottom <= p.y + 4 && token.y + token.radius >= p.y;
          if (withinX && crossedTop) {
            token.y = p.y - token.radius;
            token.vy = token.vy > 140 ? -token.vy * 0.25 : 0;
            token.onGround = true;
            break;
          }
        }
      }

      // Floor collision for tokens
      if (token.y + token.radius >= chamber.bottom) {
        token.y = chamber.bottom - token.radius;
        token.vy = token.vy > 140 ? -token.vy * 0.25 : 0;
        token.onGround = true;
      }

      // Player nudges loose tokens
      const distToPlayer = Math.hypot(player.x - token.x, player.y + player.height - 14 - token.y);
      if (distToPlayer < halfW + token.radius && Math.abs(player.vx) > 5) {
        token.vx += player.vx * 0.35;
      }
    }

    // Animation state
    if (!player.onGround) {
      player.state = "jump";
      statusEl.textContent = "Jumping";
    } else if (moveDir !== 0) {
      player.state = "walk";
      statusEl.textContent = "Walking";
    } else {
      player.state = "idle";
      if (statusEl.textContent === "Walking" || statusEl.textContent === "Jumping") {
        statusEl.textContent = LEVELS[currentLevel].name;
      }
    }
  }

  function drawTerracottaBricks(x, y, w, h, brickW, brickH, fill, mortar) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = mortar;
    ctx.lineWidth = 2;
    for (let row = 0; row * brickH < h; row++) {
      const py = y + row * brickH;
      const offset = (row % 2) * (brickW / 2);
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();

      for (let col = -brickW; col < w + brickW; col += brickW) {
        const px = x + col + offset;
        if (px > x && px < x + w) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px, Math.min(py + brickH, y + h));
          ctx.stroke();
        }
      }
    }
  }

  function drawCelestialDecorations(cfg) {
    const cx = astrolabe.cx;
    const cy = astrolabe.cy;

    if (cfg.stars) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      for (let i = 0; i < 32; i++) {
        const sx = 140 + ((i * 197) % 680);
        const sy = 95 + ((i * 89) % 190);
        const twinkle = 1 + 0.5 * Math.sin(elapsed * 2 + i);
        ctx.beginPath();
        ctx.arc(sx, sy, twinkle, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Independent celestial altitude rings with star markings & alignment indicators
    getActiveRings().forEach((ring, idx) => {
      const isSelected = idx === astrolabe.selectedRing;

      // Target star reticle at targetBearing (fixed in world space)
      const tx = cx + Math.cos(ring.targetBearing) * ring.radius;
      const ty = cy + Math.sin(ring.targetBearing) * ring.radius;
      ctx.save();
      ctx.strokeStyle = ring.aligned ? "#4ade80" : "#f87171";
      ctx.lineWidth = ring.aligned ? 2.5 : 1.5;
      ctx.setLineDash(ring.aligned ? [] : [3, 3]);
      ctx.beginPath();
      ctx.arc(tx, ty, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ring.angle);

      ctx.strokeStyle = ring.aligned ? "#4ade80" : cfg.celestial;
      ctx.globalAlpha = isSelected || ring.aligned ? 0.88 : 0.4;
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Altitude degree ticks
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const inner = ring.radius - (i % 3 === 0 ? 7 : 4);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * ring.radius, Math.sin(a) * ring.radius);
        ctx.stroke();
      }

      // Star marking on ring
      const sx = Math.cos(ring.starOffset) * ring.radius;
      const sy = Math.sin(ring.starOffset) * ring.radius;
      ctx.globalAlpha = 1;
      ctx.fillStyle = ring.aligned ? "#4ade80" : isSelected ? "#fef08a" : cfg.celestial;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 6.5 : 2.8;
        const a = (i / 8) * Math.PI * 2;
        const px = sx + Math.cos(a) * r;
        const py = sy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    });

    // Alignment beam when all 3 stars are aligned
    if (astrolabe.allAligned) {
      ctx.save();
      ctx.strokeStyle = "rgba(74, 222, 128, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      astrolabe.rings.forEach((ring, i) => {
        const bx = cx + Math.cos(ring.targetBearing) * ring.radius;
        const by = cy + Math.sin(ring.targetBearing) * ring.radius;
        if (i === 0) ctx.moveTo(bx, by);
        else ctx.lineTo(bx, by);
      });
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawObservatoryBackground() {
    const cfg = LEVELS[currentLevel];

    const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    skyGrad.addColorStop(0, cfg.skyTop);
    skyGrad.addColorStop(1, cfg.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    drawTerracottaBricks(0, 0, 110, LOGICAL_HEIGHT, 44, 22, cfg.terracotta, cfg.mortar);
    drawTerracottaBricks(850, 0, 110, LOGICAL_HEIGHT, 44, 22, cfg.terracotta, cfg.mortar);
    drawTerracottaBricks(110, 0, 740, 82, 48, 22, cfg.terracotta, cfg.mortar);

    ctx.save();
    ctx.strokeStyle = cfg.mortar;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(chamber.left, chamber.bottom);
    ctx.lineTo(chamber.left, 160);
    ctx.quadraticCurveTo(LOGICAL_WIDTH / 2, 30, chamber.right, 160);
    ctx.lineTo(chamber.right, chamber.bottom);
    ctx.stroke();
    ctx.restore();

    drawCelestialDecorations(cfg);

    for (let idx = 0; idx < cfg.platforms.length; idx++) {
      const p = cfg.platforms[idx];
      ctx.fillStyle = cfg.platform;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = cfg.platformGlaze;
      ctx.fillRect(p.x, p.y, p.w, 3);

      if (idx === thermalCrack.platformIdx && thermalCrack.phase !== "dormant") {
        ctx.save();
        if (thermalCrack.phase === "warning") {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 12);
          ctx.strokeStyle = `rgba(251, 146, 60, ${0.4 + pulse * 0.6})`;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(p.x - 2, p.y - 2, p.w + 4, p.h + 4);
        } else if (thermalCrack.phase === "active") {
          const halfSpan = (p.w * 0.45) * thermalCrack.spread;
          const midX = p.x + p.w / 2;
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(midX - halfSpan, p.y + 4);
          ctx.lineTo(midX - halfSpan * 0.4, p.y + p.h - 3);
          ctx.lineTo(midX, p.y + 3);
          ctx.lineTo(midX + halfSpan * 0.5, p.y + p.h - 3);
          ctx.lineTo(midX + halfSpan, p.y + 4);
          ctx.stroke();

          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    const pulse = 1 + 0.08 * Math.sin(elapsed * 4);
    for (const f of cfg.furnaces) {
      const grad = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, f.r * pulse);
      grad.addColorStop(0, cfg.furnaceCore);
      grad.addColorStop(0.4, cfg.furnaceGlow);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    drawTerracottaBricks(0, chamber.bottom, LOGICAL_WIDTH, LOGICAL_HEIGHT - chamber.bottom, 48, 22, cfg.terracotta, cfg.mortar);
  }

  function drawCeramicAstronomer() {
    const cx = player.x;
    const bottomY = player.y + player.height;
    const t = player.animTime;

    const bob = player.state === "idle" ? Math.sin(t * 3.5) * 1.8 : 0;
    const walkCycle = player.state === "walk" ? Math.sin(t * 14) : 0;
    const legSwing = player.state === "jump" ? 5 : walkCycle * 6;
    const armSwing = player.state === "jump" ? -8 : walkCycle * 5;

    ctx.save();
    ctx.translate(cx, bottomY + bob);
    ctx.scale(player.facing, 1);

    // Legs
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(-5 + legSwing, 0);
    ctx.moveTo(5, -14);
    ctx.lineTo(5 - legSwing, 0);
    ctx.stroke();

    // Glazed ceramic robe / torso
    ctx.fillStyle = "#0ea5e9";
    ctx.beginPath();
    ctx.moveTo(-11, -12);
    ctx.lineTo(11, -12);
    ctx.lineTo(8, -32);
    ctx.lineTo(-8, -32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Astrolabe staff
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(9, -24 + armSwing * 0.4);
    ctx.lineTo(14, -44 + armSwing * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14, -46 + armSwing * 0.4, 4, 0, Math.PI * 2);
    ctx.stroke();

    // Ceramic head & astronomer hood
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.arc(0, -39, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(3.5, -39.5, 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTokensAndNodes() {
    // Astrolabe node pedestals
    for (const node of getActiveNodes()) {
      ctx.save();
      ctx.fillStyle = node.tokenId !== null ? "#4ade80" : "#fbbf24";
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.roundRect(node.x - 16, node.y - 6, 32, 6, 3);
      ctx.fill();

      ctx.font = "10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef3c7";
      ctx.fillText(node.label, node.x, node.y + 12);
      ctx.restore();
    }

    // Ceramic tokens
    for (const token of getActiveTokens()) {
      const tx = token.carried ? player.x + player.facing * 16 : token.x;
      const ty = token.carried ? player.y + 12 : token.y;

      ctx.save();
      ctx.beginPath();
      ctx.arc(tx, ty, 11, 0, Math.PI * 2);
      ctx.fillStyle = token.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fef3c7";
      ctx.stroke();

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(token.symbol, tx, ty + 0.5);
      ctx.restore();
    }
  }

  function drawTriangulation() {
    const cx = astrolabe.cx;
    const cy = astrolabe.cy;

    // Rays from activated nodes to their aligned ring stars
    for (const node of astrolabeNodes) {
      if (!node.active) continue;
      const ring = astrolabe.rings[node.id];
      const sx = cx + Math.cos(ring.targetBearing) * ring.radius;
      const sy = cy + Math.sin(ring.targetBearing) * ring.radius;

      ctx.save();
      ctx.strokeStyle = "rgba(74, 222, 128, 0.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(node.x, node.y - 12);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      ctx.restore();
    }

    // Complete triangulation polygon connecting all active nodes
    if (triangulationComplete) {
      ctx.save();
      ctx.strokeStyle = "#4ade80";
      ctx.fillStyle = "rgba(74, 222, 128, 0.12)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      getActiveNodes().forEach((n, i) => {
        if (i === 0) ctx.moveTo(n.x, n.y - 12);
        else ctx.lineTo(n.x, n.y - 12);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // On-canvas triangulation progress indicator
    const activeNodes = getActiveNodes();
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
    ctx.strokeStyle = triangulationComplete ? "#4ade80" : "rgba(245, 158, 11, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(LOGICAL_WIDTH / 2 - 115, 16, 230, 28, 14);
    ctx.fill();
    ctx.stroke();

    ctx.font = "12px system-ui, sans-serif";
    ctx.fillStyle = triangulationComplete ? "#4ade80" : "#fef3c7";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`Triangulation: ${triangulationCount}/${activeNodes.length}`, LOGICAL_WIDTH / 2 - 98, 30);

    activeNodes.forEach((n, i) => {
      ctx.beginPath();
      ctx.arc(LOGICAL_WIDTH / 2 + 45 + i * 20, 30, 5, 0, Math.PI * 2);
      ctx.fillStyle = n.active ? "#4ade80" : n.tokenId !== null ? "#fbbf24" : "#475569";
      ctx.fill();
    });
    ctx.restore();
  }

  function drawWindEffects() {
    if (wind.phase === "warning") {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 10);
      ctx.save();
      ctx.fillStyle = `rgba(251, 191, 36, ${0.65 + pulse * 0.35})`;
      ctx.font = "bold 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      const arrow = wind.dir > 0 ? "→" : "←";
      ctx.fillText(`⚠ Wind Gust Incoming ${arrow}`, LOGICAL_WIDTH / 2, 66);
      ctx.restore();
    } else if (wind.phase === "gust") {
      ctx.save();
      ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const y = 110 + i * 36;
        const speed = 420 * wind.dir;
        const x = (((elapsed * speed + i * 130) % 740) + 740) % 740 + chamber.left;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 45 * wind.dir, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    ctx.scale(dpr, dpr);

    drawObservatoryBackground();
    drawWindEffects();
    drawTriangulation();
    drawTokensAndNodes();
    drawCeramicAstronomer();
    drawParticles();

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    frameCount += 1;
    fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      const fps = Math.round(frameCount / fpsTimer);
      fpsEl.textContent = `FPS: ${fps}`;
      frameCount = 0;
      fpsTimer = 0;
    }

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  resizeCanvas();
  requestAnimationFrame(loop);
})();
