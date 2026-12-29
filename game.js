(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const fpsEl = document.getElementById("fps-counter");
  const statusEl = document.getElementById("status-text");

  const keys = new Set();

  const player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 18,
    speed: 260,
    vx: 0,
    vy: 0,
  };

  let lastTime = performance.now();
  let fpsTimer = 0;
  let frameCount = 0;

  function resetPlayer() {
    player.x = canvas.width / 2;
    player.y = canvas.height / 2;
    player.vx = 0;
    player.vy = 0;
    statusEl.textContent = "Reset";
  }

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

    player.vx = dx * player.speed;
    player.vy = dy * player.speed;

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    player.x = Math.max(player.radius, Math.min(canvas.width - player.radius, player.x));
    player.y = Math.max(player.radius, Math.min(canvas.height - player.radius, player.y));

    if (dx !== 0 || dy !== 0) {
      statusEl.textContent = "Moving";
    } else if (statusEl.textContent === "Moving") {
      statusEl.textContent = "Ready";
    }
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle ice-grid background
    ctx.strokeStyle = "rgba(125, 211, 252, 0.08)";
    ctx.lineWidth = 1;
    const gridSize = 48;
    for (let x = 0; x <= canvas.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Player token
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#38bdf8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e0f2fe";
    ctx.stroke();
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

  requestAnimationFrame(loop);
})();
