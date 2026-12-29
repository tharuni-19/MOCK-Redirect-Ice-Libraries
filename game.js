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
      name: "Sunlit Kiln",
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
      name: "Twilight Gallery",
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
        { x: 150, y: 210, w: 160, h: 14 },
        { x: 400, y: 270, w: 160, h: 14 },
        { x: 650, y: 210, w: 160, h: 14 },
        { x: 240, y: 365, w: 480, h: 16 },
      ],
      furnaces: [
        { x: 230, y: 455, r: 80 },
        { x: 730, y: 455, r: 80 },
      ],
    },
    3: {
      name: "Star-Kiln Dome",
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
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let lastTime = performance.now();
  let fpsTimer = 0;
  let frameCount = 0;
  let elapsed = 0;

  function setLevel(lvl) {
    if (!LEVELS[lvl]) return;
    currentLevel = lvl;
    levelButtons.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.level) === lvl);
    });
    resetPlayer();
    statusEl.textContent = LEVELS[lvl].name;
  }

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
      }
    } else if (e.code === "KeyR") {
      resetPlayer();
    } else if (e.key === "1" || e.key === "2" || e.key === "3") {
      setLevel(Number(e.key));
    }
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  function update(dt) {
    elapsed += dt;
    player.animTime += dt;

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
    const cx = LOGICAL_WIDTH / 2;
    const cy = 195;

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

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = cfg.celestial;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.5;

    for (const r of [65, 98, 130]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(elapsed * 0.15);
    ctx.beginPath();
    ctx.moveTo(-130, 0);
    ctx.lineTo(130, 0);
    ctx.moveTo(0, -130);
    ctx.lineTo(0, 130);
    ctx.stroke();
    ctx.restore();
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

    for (const p of cfg.platforms) {
      ctx.fillStyle = cfg.platform;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = cfg.platformGlaze;
      ctx.fillRect(p.x, p.y, p.w, 3);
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

  function render() {
    ctx.save();
    ctx.scale(dpr, dpr);

    drawObservatoryBackground();
    drawCeramicAstronomer();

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
