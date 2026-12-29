(() => {
  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;

  const stage = document.getElementById("canvasStage");
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const fpsEl = document.getElementById("fps-counter");
  const statusEl = document.getElementById("status-text");

  const keys = new Set();

  // Inner kiln chamber playable bounds (in logical coordinates)
  const chamber = {
    left: 190,
    right: 770,
    top: 120,
    bottom: 430,
  };

  const player = {
    x: LOGICAL_WIDTH / 2,
    y: 300,
    radius: 16,
    speed: 250,
  };

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let lastTime = performance.now();
  let fpsTimer = 0;
  let frameCount = 0;
  let elapsed = 0;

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
    player.y = 300;
    statusEl.textContent = "Reset";
  }

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (e.code === "Space") {
      e.preventDefault();
      resetPlayer();
    }
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  function update(dt) {
    elapsed += dt;
    let dx = 0;
    let dy = 0;

    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;

    player.x = Math.max(chamber.left + player.radius, Math.min(chamber.right - player.radius, player.x));
    player.y = Math.max(chamber.top + player.radius, Math.min(chamber.bottom - player.radius, player.y));

    if (dx !== 0 || dy !== 0) {
      statusEl.textContent = "Moving";
    } else if (statusEl.textContent === "Moving") {
      statusEl.textContent = "Ready";
    }
  }

  function drawBrickWall(x, y, w, h, brickW, brickH) {
    ctx.fillStyle = "#3b2318";
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = "#1c0f0a";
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

  function drawKilnChamber() {
    // Outer workshop backdrop
    ctx.fillStyle = "#120906";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Chimney flue at top center
    drawBrickWall(430, 0, 100, 90, 34, 18);
    ctx.fillStyle = "#090403";
    ctx.fillRect(452, 0, 56, 85);

    // Kiln outer masonry shell
    drawBrickWall(120, 70, 720, 430, 48, 24);

    // Arched chamber interior
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(chamber.left, chamber.bottom);
    ctx.lineTo(chamber.left, 195);
    ctx.quadraticCurveTo(LOGICAL_WIDTH / 2, 75, chamber.right, 195);
    ctx.lineTo(chamber.right, chamber.bottom);
    ctx.closePath();

    const heatPulse = 0.08 * Math.sin(elapsed * 3.2);
    const chamberGrad = ctx.createLinearGradient(0, 100, 0, chamber.bottom);
    chamberGrad.addColorStop(0, "#24120b");
    chamberGrad.addColorStop(0.55, "#3d1b0e");
    chamberGrad.addColorStop(1, `rgba(217, 78, 20, ${0.55 + heatPulse})`);
    ctx.fillStyle = chamberGrad;
    ctx.fill();

    ctx.lineWidth = 6;
    ctx.strokeStyle = "#5c3422";
    ctx.stroke();
    ctx.restore();

    // Refractory kiln shelves
    const shelves = [
      { x: 230, y: 235, w: 190, h: 12 },
      { x: 540, y: 235, w: 190, h: 12 },
      { x: 265, y: 335, w: 430, h: 14 },
    ];
    for (const shelf of shelves) {
      ctx.fillStyle = "#786252";
      ctx.fillRect(shelf.x, shelf.y, shelf.w, shelf.h);
      ctx.fillStyle = "#a38b78";
      ctx.fillRect(shelf.x, shelf.y, shelf.w, 3);
    }

    // Firebox / hearth at base
    const hearthGrad = ctx.createRadialGradient(
      LOGICAL_WIDTH / 2,
      465,
      15,
      LOGICAL_WIDTH / 2,
      465,
      170
    );
    hearthGrad.addColorStop(0, "#fef08a");
    hearthGrad.addColorStop(0.35, "#f97316");
    hearthGrad.addColorStop(1, "rgba(249, 115, 22, 0)");
    ctx.fillStyle = hearthGrad;
    ctx.fillRect(280, 410, 400, 80);

    // Kiln floor
    ctx.fillStyle = "#4a2c1d";
    ctx.fillRect(chamber.left, chamber.bottom, chamber.right - chamber.left, 18);
  }

  function render() {
    ctx.save();
    ctx.scale(dpr, dpr);

    drawKilnChamber();

    // Player / ceramic vessel token
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#f59e0b";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fef3c7";
    ctx.stroke();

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
