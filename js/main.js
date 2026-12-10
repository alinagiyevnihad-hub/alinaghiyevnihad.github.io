const menuToggle = document.querySelector(".menu-toggle");
const navigationLinks = document.querySelector(".nav-links");

if (menuToggle && navigationLinks) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    navigationLinks.classList.toggle("is-open", !isExpanded);
  });

  navigationLinks.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      menuToggle.setAttribute("aria-expanded", "false");
      navigationLinks.classList.remove("is-open");
    }
  });
}

const resumeLink = document.querySelector(".resume-skip");
const resumeDocument = document.querySelector("#resume");

if (resumeLink instanceof HTMLAnchorElement && resumeDocument instanceof HTMLElement) {
  resumeLink.addEventListener("click", (event) => {
    event.preventDefault();
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    resumeDocument.scrollIntoView({ behavior, block: "start" });
    resumeDocument.focus({ preventScroll: true });
  });
}

const gameCanvas = document.querySelector("[data-game-canvas]");

if (gameCanvas instanceof HTMLCanvasElement) {
  const gameContext = gameCanvas.getContext("2d");
  const scoreLabel = document.querySelector("[data-game-score]");
  const bestLabel = document.querySelector("[data-game-best]");
  const levelLabel = document.querySelector("[data-game-level]");
  const nodesLabel = document.querySelector("[data-game-nodes]");
  const livesLabel = document.querySelector("[data-game-lives]");
  const finalScoreLabel = document.querySelector("[data-final-score]");
  const finalLevelLabel = document.querySelector("[data-final-level]");
  const gameOverPanel = document.querySelector("[data-game-over]");
  const gameStatus = document.querySelector("[data-game-status]");
  const powerStatus = document.querySelector("[data-game-power-status]");
  const pauseButton = document.querySelector("[data-game-pause]");
  const soundButton = document.querySelector("[data-game-sound]");
  const restartButtons = document.querySelectorAll("[data-game-restart]");

  if (
    gameContext &&
    scoreLabel instanceof HTMLElement &&
    bestLabel instanceof HTMLElement &&
    levelLabel instanceof HTMLElement &&
    nodesLabel instanceof HTMLElement &&
    livesLabel instanceof HTMLElement &&
    finalScoreLabel instanceof HTMLElement &&
    finalLevelLabel instanceof HTMLElement &&
    gameOverPanel instanceof HTMLElement &&
    gameStatus instanceof HTMLElement &&
    powerStatus instanceof HTMLElement &&
    pauseButton instanceof HTMLButtonElement &&
    soundButton instanceof HTMLButtonElement &&
    restartButtons.length > 0
  ) {
    const tileSize = 30;
    const columns = gameCanvas.width / tileSize;
    const rows = gameCanvas.height / tileSize;
    const playerSpawn = { col: 1, row: 1 };
    const enemySpawns = [
      { col: 14, row: 1 },
      { col: 14, row: 16 },
      { col: 1, row: 16 },
      { col: 8, row: 16 }
    ];
    const patrolPoints = [
      { col: 14, row: 1 },
      { col: 14, row: 16 },
      { col: 1, row: 16 },
      { col: 1, row: 1 },
      { col: 8, row: 1 },
      { col: 8, row: 16 }
    ];
    const wallLayouts = [
      [
        [3, 3, 4, 1], [9, 3, 4, 1],
        [2, 6, 3, 1], [7, 6, 2, 1], [11, 6, 3, 1],
        [4, 9, 3, 1], [9, 9, 3, 1],
        [2, 12, 3, 1], [7, 12, 3, 1], [12, 12, 2, 1],
        [4, 15, 3, 1], [9, 15, 3, 1]
      ],
      [
        [5, 2, 1, 2], [10, 2, 1, 2],
        [3, 5, 4, 1], [9, 5, 4, 1],
        [6, 8, 1, 2], [12, 8, 1, 2],
        [2, 11, 4, 1], [8, 11, 4, 1],
        [5, 14, 3, 1], [11, 14, 3, 1],
        [3, 3, 1, 2], [8, 3, 1, 2]
      ],
      [
        [3, 2, 5, 1], [10, 2, 3, 1],
        [5, 4, 1, 2], [9, 5, 4, 1],
        [2, 7, 4, 1], [11, 7, 1, 2],
        [6, 9, 1, 2], [9, 10, 4, 1],
        [2, 12, 1, 2], [4, 13, 5, 1],
        [11, 14, 3, 1], [7, 15, 2, 1]
      ]
    ];
    const movementKeys = {
      w: { x: 0, y: -1 },
      arrowup: { x: 0, y: -1 },
      s: { x: 0, y: 1 },
      arrowdown: { x: 0, y: 1 },
      a: { x: -1, y: 0 },
      arrowleft: { x: -1, y: 0 },
      d: { x: 1, y: 0 },
      arrowright: { x: 1, y: 0 }
    };
    const bestScoreKey = "neon-maze-best-score";
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    const player = { x: 0, y: 0, radius: 9, speed: 185 };
    const directions = { up: false, down: false, left: false, right: false };
    const touchDirections = { up: false, down: false, left: false, right: false };
    const keyboardKeys = new Set();
    let maze = [];
    let gems = [];
    let powerups = [];
    let enemies = [];
    let particles = [];
    let score = 0;
    let bestScore = 0;
    let level = 1;
    let lives = 3;
    let empTimer = 0;
    let speedTimer = 0;
    let invulnerableTimer = 0;
    let levelBannerTimer = 0;
    let hitFlashTimer = 0;
    let previousFrame = 0;
    let animationFrameId = 0;
    let gamePaused = false;
    let gameOver = false;
    let audioContext = null;
    let soundEnabled = Boolean(AudioContextType);
    let storageWarning = false;

    const refreshDirections = () => {
      const pressedKeys = Array.from(keyboardKeys);
      directions.up = touchDirections.up || pressedKeys.some((key) => movementKeys[key].y < 0);
      directions.down = touchDirections.down || pressedKeys.some((key) => movementKeys[key].y > 0);
      directions.left = touchDirections.left || pressedKeys.some((key) => movementKeys[key].x < 0);
      directions.right = touchDirections.right || pressedKeys.some((key) => movementKeys[key].x > 0);
    };

    const clearDirections = () => {
      keyboardKeys.clear();
      Object.keys(touchDirections).forEach((direction) => {
        touchDirections[direction] = false;
        directions[direction] = false;
      });
    };

    const tileCenter = (cell) => ({
      x: (cell.col + 0.5) * tileSize,
      y: (cell.row + 0.5) * tileSize
    });

    const cellAt = (x, y) => ({
      col: Math.max(0, Math.min(columns - 1, Math.floor(x / tileSize))),
      row: Math.max(0, Math.min(rows - 1, Math.floor(y / tileSize)))
    });

    const cellKey = (cell) => `${cell.col},${cell.row}`;

    const updateHud = () => {
      scoreLabel.textContent = String(score);
      bestLabel.textContent = String(bestScore);
      levelLabel.textContent = String(level);
      nodesLabel.textContent = String(gems.length);
      livesLabel.textContent = Array.from({ length: 3 }, (_, index) => index < lives ? "♥" : "♡").join(" ");
      livesLabel.setAttribute("aria-label", `${lives} ${lives === 1 ? "life" : "lives"} remaining`);
    };

    const updatePowerStatus = () => {
      const activePowers = [];

      if (empTimer > 0) {
        activePowers.push(`EMP ${Math.ceil(empTimer)}s`);
      }

      if (speedTimer > 0) {
        activePowers.push(`Speed boost ${Math.ceil(speedTimer)}s`);
      }

      const status = activePowers.length > 0 ? activePowers.join(" · ") : "No active power-up";
      if (powerStatus.textContent !== status) {
        powerStatus.textContent = status;
      }
    };

    const updateSoundButton = () => {
      soundButton.disabled = !AudioContextType;
      soundButton.textContent = AudioContextType
        ? soundEnabled ? "Mute Sound" : "Unmute Sound"
        : "Sound Unavailable";
      soundButton.setAttribute("aria-pressed", String(!soundEnabled && Boolean(AudioContextType)));
    };

    const loadBestScore = () => {
      try {
        const savedScore = Number(window.localStorage.getItem(bestScoreKey));
        return Number.isFinite(savedScore) ? Math.max(0, savedScore) : 0;
      } catch {
        storageWarning = true;
        gameStatus.textContent = "High-score storage is unavailable in this browser.";
        return 0;
      }
    };

    const saveBestScore = () => {
      if (score <= bestScore) {
        return;
      }

      bestScore = score;

      try {
        window.localStorage.setItem(bestScoreKey, String(bestScore));
      } catch {
        if (!storageWarning) {
          gameStatus.textContent = "High score updated for this game, but could not be saved in this browser.";
          storageWarning = true;
        }
      }
    };

    const getAudioContext = () => {
      if (!soundEnabled || !AudioContextType) {
        return null;
      }

      if (!audioContext) {
        audioContext = new AudioContextType();
      }

      return audioContext;
    };

    const disableSoundAfterError = () => {
      soundEnabled = false;
      updateSoundButton();
      gameStatus.textContent = "Sound could not start; gameplay continues without audio.";
    };

    const playSound = (kind) => {
      const context = getAudioContext();

      if (!context) {
        return;
      }

      const tones = {
        gem: { frequency: 760, duration: 0.12, wave: "sine" },
        emp: { frequency: 420, duration: 0.26, wave: "triangle" },
        speed: { frequency: 620, duration: 0.18, wave: "sine" },
        hit: { frequency: 130, duration: 0.22, wave: "sawtooth" },
        level: { frequency: 880, duration: 0.34, wave: "triangle" },
        gameover: { frequency: 100, duration: 0.42, wave: "triangle" }
      };
      const tone = tones[kind];
      const play = () => {
        if (!soundEnabled) {
          return;
        }

        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const startTime = context.currentTime;

        oscillator.type = tone.wave;
        oscillator.frequency.setValueAtTime(tone.frequency, startTime);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.075, startTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + tone.duration);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(startTime);
        oscillator.stop(startTime + tone.duration);
      };

      if (context.state === "running") {
        play();
      } else {
        context.resume().then(play).catch(disableSoundAfterError);
      }
    };

    const wakeAudio = () => {
      const context = getAudioContext();

      if (context && context.state === "suspended") {
        context.resume().catch(disableSoundAfterError);
      }
    };

    const createMap = (mapLevel) => {
      const nextMaze = Array.from({ length: rows }, (_, row) =>
        Array.from({ length: columns }, (_, col) =>
          row === 0 || col === 0 || row === rows - 1 || col === columns - 1
        )
      );
      const layout = wallLayouts[(mapLevel - 1) % wallLayouts.length];

      layout.forEach(([col, row, width, height]) => {
        for (let y = row; y < row + height; y += 1) {
          for (let x = col; x < col + width; x += 1) {
            nextMaze[y][x] = true;
          }
        }
      });

      return nextMaze;
    };

    const isWall = (col, row) => !maze[row] || maze[row][col] !== false;

    const touchesWall = (x, y, radius) => {
      const minCol = Math.floor((x - radius) / tileSize);
      const maxCol = Math.floor((x + radius) / tileSize);
      const minRow = Math.floor((y - radius) / tileSize);
      const maxRow = Math.floor((y + radius) / tileSize);

      for (let row = minRow; row <= maxRow; row += 1) {
        for (let col = minCol; col <= maxCol; col += 1) {
          if (!isWall(col, row)) {
            continue;
          }

          const nearestX = Math.max(col * tileSize, Math.min(x, (col + 1) * tileSize));
          const nearestY = Math.max(row * tileSize, Math.min(y, (row + 1) * tileSize));
          const differenceX = x - nearestX;
          const differenceY = y - nearestY;

          if (differenceX * differenceX + differenceY * differenceY < radius * radius) {
            return true;
          }
        }
      }

      return false;
    };

    const chooseFloorCells = (count, occupied) => {
      const occupiedKeys = new Set(occupied.map(cellKey));
      const selected = [];
      const anchors = [playerSpawn, ...occupied];
      const candidates = [];

      for (let row = 1; row < rows - 1; row += 1) {
        for (let col = 1; col < columns - 1; col += 1) {
          const cell = { col, row };
          if (!isWall(col, row) && !occupiedKeys.has(cellKey(cell))) {
            candidates.push(cell);
          }
        }
      }

      while (selected.length < count && candidates.length > 0) {
        let bestIndex = 0;
        let bestDistance = -1;

        candidates.forEach((candidate, index) => {
          const nearestAnchor = anchors.reduce((nearest, anchor) =>
            Math.min(nearest, Math.abs(candidate.col - anchor.col) + Math.abs(candidate.row - anchor.row)),
          Infinity);

          if (nearestAnchor > bestDistance) {
            bestDistance = nearestAnchor;
            bestIndex = index;
          }
        });

        const [cell] = candidates.splice(bestIndex, 1);
        selected.push(cell);
        anchors.push(cell);
      }

      return selected;
    };

    const createParticles = (x, y, color, count = 12) => {
      for (let index = 0; index < count; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 35 + Math.random() * 145;
        const lifetime = 0.28 + Math.random() * 0.48;

        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2 + Math.random() * 2.5,
          color,
          life: lifetime,
          maxLife: lifetime
        });
      }
    };

    const updateBestScore = () => {
      if (score <= bestScore) {
        return;
      }

      bestScore = score;

      try {
        window.localStorage.setItem(bestScoreKey, String(bestScore));
      } catch {
        if (!storageWarning) {
          gameStatus.textContent = "High score updated for this game, but could not be saved in this browser.";
          storageWarning = true;
        }
      }
    };

    const updatePauseButton = () => {
      pauseButton.textContent = gamePaused ? "Resume" : "Pause";
      pauseButton.setAttribute("aria-pressed", String(gamePaused));
      pauseButton.disabled = gameOver;
    };

    const draw = () => {
      gameContext.fillStyle = "#071326";
      gameContext.fillRect(0, 0, gameCanvas.width, gameCanvas.height);

      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < columns; col += 1) {
          const x = col * tileSize;
          const y = row * tileSize;

          if (maze[row][col]) {
            gameContext.fillStyle = "#15304d";
            gameContext.fillRect(x, y, tileSize, tileSize);
            gameContext.strokeStyle = "#24486a";
            gameContext.strokeRect(x + 0.5, y + 0.5, tileSize - 1, tileSize - 1);
          } else {
            gameContext.fillStyle = (row + col) % 2 === 0 ? "#0a192d" : "#0b1c31";
            gameContext.fillRect(x, y, tileSize, tileSize);
          }
        }
      }

      gems.forEach((gem) => {
        gameContext.save();
        gameContext.translate(gem.x, gem.y);
        gameContext.rotate(Math.PI / 4);
        gameContext.fillStyle = "#67e8f9";
        gameContext.shadowColor = "#22d3ee";
        gameContext.shadowBlur = 16;
        gameContext.fillRect(-gem.radius / 1.4, -gem.radius / 1.4, gem.radius * 1.4, gem.radius * 1.4);
        gameContext.restore();
      });

      powerups.forEach((powerup) => {
        const color = powerup.type === "emp" ? "#a78bfa" : "#facc15";
        gameContext.save();
        gameContext.beginPath();
        gameContext.fillStyle = color;
        gameContext.shadowColor = color;
        gameContext.shadowBlur = 18;
        gameContext.arc(powerup.x, powerup.y, powerup.radius, 0, Math.PI * 2);
        gameContext.fill();
        gameContext.shadowBlur = 0;
        gameContext.fillStyle = "#071326";
        gameContext.font = "700 11px Arial";
        gameContext.textAlign = "center";
        gameContext.textBaseline = "middle";
        gameContext.fillText(powerup.type === "emp" ? "E" : "»", powerup.x, powerup.y);
        gameContext.restore();
      });

      enemies.forEach((enemy) => {
        const chasing = enemy.alertTimer > 0 ||
          Math.hypot(player.x - enemy.x, player.y - enemy.y) < 150 + level * 16;
        const stunned = empTimer > 0;
        const color = stunned ? "#67e8f9" : chasing ? "#fb7185" : "#c084fc";
        const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);

        gameContext.save();
        gameContext.beginPath();
        gameContext.fillStyle = color;
        gameContext.shadowColor = color;
        gameContext.shadowBlur = 15;
        gameContext.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
        gameContext.fill();
        gameContext.shadowBlur = 0;
        gameContext.fillStyle = "#fff";
        gameContext.beginPath();
        gameContext.arc(enemy.x + Math.cos(angle) * 3, enemy.y + Math.sin(angle) * 3, 3, 0, Math.PI * 2);
        gameContext.fill();
        gameContext.fillStyle = "#071326";
        gameContext.beginPath();
        gameContext.arc(enemy.x + Math.cos(angle) * 4, enemy.y + Math.sin(angle) * 4, 1.4, 0, Math.PI * 2);
        gameContext.fill();
        gameContext.restore();
      });

      particles.forEach((particle) => {
        gameContext.globalAlpha = Math.max(0, particle.life / particle.maxLife);
        gameContext.fillStyle = particle.color;
        gameContext.beginPath();
        gameContext.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        gameContext.fill();
      });
      gameContext.globalAlpha = 1;

      if (invulnerableTimer <= 0 || Math.floor(performance.now() / 70) % 2 === 0) {
        gameContext.beginPath();
        gameContext.fillStyle = "#38bdf8";
        gameContext.shadowColor = "#38bdf8";
        gameContext.shadowBlur = 14;
        gameContext.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
        gameContext.fill();
        gameContext.shadowBlur = 0;
        gameContext.fillStyle = "#e0f7fa";
        gameContext.fillRect(player.x - 3, player.y - 2, 6, 4);
      }

      if (hitFlashTimer > 0) {
        gameContext.fillStyle = `rgba(248, 113, 113, ${hitFlashTimer * 0.5})`;
        gameContext.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
      }

      if (levelBannerTimer > 0) {
        gameContext.fillStyle = "rgba(7, 19, 38, 0.72)";
        gameContext.fillRect(0, gameCanvas.height / 2 - 30, gameCanvas.width, 60);
        gameContext.fillStyle = "#fef08a";
        gameContext.font = "700 27px Arial";
        gameContext.textAlign = "center";
        gameContext.textBaseline = "middle";
        gameContext.shadowColor = "#facc15";
        gameContext.shadowBlur = 16;
        gameContext.fillText(`LEVEL ${level}`, gameCanvas.width / 2, gameCanvas.height / 2);
        gameContext.shadowBlur = 0;
      }

      if (gamePaused) {
        gameContext.fillStyle = "rgba(7, 19, 38, 0.62)";
        gameContext.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
        gameContext.fillStyle = "#f8fafc";
        gameContext.font = "700 29px Arial";
        gameContext.textAlign = "center";
        gameContext.textBaseline = "middle";
        gameContext.fillText("PAUSED", gameCanvas.width / 2, gameCanvas.height / 2);
      }
    };

    const findPath = (start, goal) => {
      if (isWall(start.col, start.row) || isWall(goal.col, goal.row)) {
        return [];
      }

      const totalCells = columns * rows;
      const startIndex = start.row * columns + start.col;
      const goalIndex = goal.row * columns + goal.col;
      const previous = new Int32Array(totalCells).fill(-1);
      const queue = [startIndex];
      const steps = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      previous[startIndex] = startIndex;

      for (let cursor = 0; cursor < queue.length && previous[goalIndex] === -1; cursor += 1) {
        const current = queue[cursor];
        const col = current % columns;
        const row = Math.floor(current / columns);

        steps.forEach(([stepX, stepY]) => {
          const nextCol = col + stepX;
          const nextRow = row + stepY;
          const nextIndex = nextRow * columns + nextCol;

          if (
            nextCol >= 0 &&
            nextCol < columns &&
            nextRow >= 0 &&
            nextRow < rows &&
            previous[nextIndex] === -1 &&
            !isWall(nextCol, nextRow)
          ) {
            previous[nextIndex] = current;
            queue.push(nextIndex);
          }
        });
      }

      if (previous[goalIndex] === -1) {
        return [];
      }

      const path = [];
      let current = goalIndex;
      while (current !== startIndex) {
        path.push({ col: current % columns, row: Math.floor(current / columns) });
        current = previous[current];
      }
      path.push(start);
      return path.reverse();
    };

    const moveDrones = (delta) => {
      if (empTimer > 0) {
        return;
      }

      const playerCell = cellAt(player.x, player.y);

      enemies.forEach((enemy) => {
        enemy.alertTimer = Math.max(0, enemy.alertTimer - delta);
        enemy.pathTimer -= delta;

        const distanceToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
        const chasing = enemy.alertTimer > 0 || distanceToPlayer < 150 + level * 16;
        const patrolTarget = patrolPoints[enemy.patrolIndex];
        const distanceToPatrol = Math.hypot(
          enemy.x - (patrolTarget.col + 0.5) * tileSize,
          enemy.y - (patrolTarget.row + 0.5) * tileSize
        );

        if (!chasing && distanceToPatrol < 4) {
          enemy.patrolIndex = (enemy.patrolIndex + 1) % patrolPoints.length;
          enemy.pathTimer = 0;
        }

        const goal = chasing ? playerCell : patrolPoints[enemy.patrolIndex];
        const goalKey = `${goal.col},${goal.row}`;

        if (enemy.pathTimer <= 0 || enemy.pathGoalKey !== goalKey) {
          const path = findPath(cellAt(enemy.x, enemy.y), goal);

          if (path.length > 1) {
            const target = path[1];
            enemy.targetX = (target.col + 0.5) * tileSize;
            enemy.targetY = (target.row + 0.5) * tileSize;
          } else if (chasing) {
            enemy.targetX = player.x;
            enemy.targetY = player.y;
          } else {
            const target = tileCenter(goal);
            enemy.targetX = target.x;
            enemy.targetY = target.y;
          }

          enemy.pathGoalKey = goalKey;
          enemy.pathTimer = chasing ? 0.2 : 0.32;
        }

        const differenceX = enemy.targetX - enemy.x;
        const differenceY = enemy.targetY - enemy.y;
        const distanceToTarget = Math.hypot(differenceX, differenceY);
        const speed = enemy.speed * (chasing ? 1.12 : 1);
        const step = speed * delta;

        if (distanceToTarget < 1) {
          enemy.x = enemy.targetX;
          enemy.y = enemy.targetY;
          enemy.pathTimer = 0;
          return;
        }

        const travel = Math.min(step, distanceToTarget);
        const movementX = differenceX / distanceToTarget * travel;
        const movementY = differenceY / distanceToTarget * travel;
        const oldX = enemy.x;
        const oldY = enemy.y;

        if (!touchesWall(enemy.x + movementX, enemy.y, enemy.radius)) {
          enemy.x += movementX;
        }
        if (!touchesWall(enemy.x, enemy.y + movementY, enemy.radius)) {
          enemy.y += movementY;
        }

        if (distanceToTarget <= step && Math.hypot(enemy.targetX - enemy.x, enemy.targetY - enemy.y) < 1) {
          enemy.x = enemy.targetX;
          enemy.y = enemy.targetY;
          enemy.pathTimer = 0;
        } else if (oldX === enemy.x && oldY === enemy.y) {
          enemy.pathTimer = 0;
        }
      });
    };

    const startLevel = () => {
      maze = createMap(level);
      const enemyCount = Math.min(1 + level, enemySpawns.length);
      const activeSpawns = enemySpawns.slice(0, enemyCount);
      const occupied = [playerSpawn, ...activeSpawns];
      const gemCells = chooseFloorCells(7, occupied);
      const powerCells = chooseFloorCells(2, [...occupied, ...gemCells]);
      const spawn = tileCenter(playerSpawn);

      player.x = spawn.x;
      player.y = spawn.y;
      gems = gemCells.map((cell) => ({ ...tileCenter(cell), radius: 8 }));
      powerups = powerCells.map((cell, index) => ({
        ...tileCenter(cell),
        radius: 11,
        type: index === 0 ? "emp" : "speed"
      }));
      enemies = activeSpawns.map((cell, index) => {
        const position = tileCenter(cell);

        return {
          x: position.x,
          y: position.y,
          radius: 10,
          speed: 66 + Math.min(level - 1, 8) * 13 + index * 4,
          patrolIndex: (index + 1) % patrolPoints.length,
          path: [],
          pathGoalKey: "",
          pathTimer: 0,
          alertTimer: 0,
          targetX: position.x,
          targetY: position.y
        };
      });
      empTimer = 0;
      speedTimer = 0;
      invulnerableTimer = 1.1;
    };

    const addScore = (points) => {
      score += points;
      saveBestScore();
      updateHud();
    };

    const endGame = () => {
      gameOver = true;
      gamePaused = false;
      clearDirections();
      updatePauseButton();
      finalScoreLabel.textContent = String(score);
      finalLevelLabel.textContent = String(level);
      gameOverPanel.hidden = false;
      gameStatus.textContent = `Game over. Final score: ${score}. Level ${level}. Best score: ${bestScore}.`;
      playSound("gameover");
    };

    const loseLife = () => {
      if (invulnerableTimer > 0 || empTimer > 0) {
        return;
      }

      lives -= 1;
      invulnerableTimer = 1.5;
      hitFlashTimer = 0.3;
      createParticles(player.x, player.y, "#fb7185", 20);
      const spawn = tileCenter(playerSpawn);
      player.x = spawn.x;
      player.y = spawn.y;
      enemies.forEach((enemy) => {
        enemy.alertTimer = Math.max(enemy.alertTimer, 2.5);
      });
      updateHud();
      playSound("hit");

      if (lives <= 0) {
        gameStatus.textContent = "Final life lost.";
        endGame();
      } else {
        gameStatus.textContent = `Drone contact! ${lives} ${lives === 1 ? "life" : "lives"} remaining.`;
      }
    };

    const advanceLevel = () => {
      level += 1;
      score += 25;
      saveBestScore();
      startLevel();
      levelBannerTimer = 1.8;
      updateHud();
      updatePowerStatus();
      gameStatus.textContent = `Level ${level}. New maze layout and faster patrols.`;
      playSound("level");
    };

    const update = (delta) => {
      empTimer = Math.max(0, empTimer - delta);
      speedTimer = Math.max(0, speedTimer - delta);
      invulnerableTimer = Math.max(0, invulnerableTimer - delta);
      levelBannerTimer = Math.max(0, levelBannerTimer - delta);
      hitFlashTimer = Math.max(0, hitFlashTimer - delta);
      updatePowerStatus();

      let moveX = Number(directions.right) - Number(directions.left);
      let moveY = Number(directions.down) - Number(directions.up);
      const movementLength = Math.hypot(moveX, moveY);

      if (movementLength > 1) {
        moveX /= movementLength;
        moveY /= movementLength;
      }

      const movementSpeed = player.speed * (speedTimer > 0 ? 1.55 : 1);
      const stepX = moveX * movementSpeed * delta;
      const stepY = moveY * movementSpeed * delta;

      if (!touchesWall(player.x + stepX, player.y, player.radius)) {
        player.x += stepX;
      }
      if (!touchesWall(player.x, player.y + stepY, player.radius)) {
        player.y += stepY;
      }

      particles.forEach((particle) => {
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.life -= delta;
      });
      particles = particles.filter((particle) => particle.life > 0);

      let collectedAllGems = false;
      for (let index = gems.length - 1; index >= 0; index -= 1) {
        const gem = gems[index];

        if (Math.hypot(player.x - gem.x, player.y - gem.y) < player.radius + gem.radius) {
          gems.splice(index, 1);
          addScore(10);
          createParticles(gem.x, gem.y, "#67e8f9", 14);
          enemies.forEach((enemy) => {
            enemy.alertTimer = Math.max(enemy.alertTimer, 2.2);
          });
          gameStatus.textContent = `Node collected. ${gems.length} remaining. Drones alerted.`;
          playSound("gem");
        }
      }

      for (let index = powerups.length - 1; index >= 0; index -= 1) {
        const powerup = powerups[index];

        if (Math.hypot(player.x - powerup.x, player.y - powerup.y) < player.radius + powerup.radius) {
          powerups.splice(index, 1);

          if (powerup.type === "emp") {
            empTimer = 5;
            createParticles(powerup.x, powerup.y, "#a78bfa", 22);
            gameStatus.textContent = "EMP activated. Patrol drones are stunned.";
            playSound("emp");
          } else {
            speedTimer = 6;
            createParticles(powerup.x, powerup.y, "#facc15", 18);
            gameStatus.textContent = "Speed boost activated.";
            playSound("speed");
          }

          addScore(5);
        }
      }

      moveDrones(delta);

      if (empTimer <= 0) {
        for (const enemy of enemies) {
          if (Math.hypot(player.x - enemy.x, player.y - enemy.y) < player.radius + enemy.radius) {
            loseLife();
            break;
          }
        }
      }

      if (!gameOver && gems.length === 0) {
        collectedAllGems = true;
      }

      if (collectedAllGems) {
        advanceLevel();
      }
    };

    const gameLoop = (timestamp) => {
      animationFrameId = 0;

      if (gameOver || gamePaused) {
        return;
      }

      const delta = previousFrame === 0 ? 0 : Math.min((timestamp - previousFrame) / 1000, 0.05);
      previousFrame = timestamp;
      update(delta);
      draw();

      if (!gameOver && !gamePaused) {
        animationFrameId = window.requestAnimationFrame(gameLoop);
      }
    };

    const restartGame = () => {
      if (animationFrameId !== 0) {
        window.cancelAnimationFrame(animationFrameId);
      }

      score = 0;
      level = 1;
      lives = 3;
      empTimer = 0;
      speedTimer = 0;
      invulnerableTimer = 0;
      levelBannerTimer = 0;
      hitFlashTimer = 0;
      particles = [];
      clearDirections();
      gameOver = false;
      gamePaused = false;
      gameOverPanel.hidden = true;
      startLevel();
      updatePauseButton();
      updateHud();
      updatePowerStatus();
      gameStatus.textContent = "Game restarted. Collect every glowing node.";
      draw();
      gameCanvas.focus();
      wakeAudio();
      previousFrame = 0;
      animationFrameId = window.requestAnimationFrame(gameLoop);
    };

    const togglePause = () => {
      if (gameOver) {
        return;
      }

      gamePaused = !gamePaused;
      clearDirections();
      updatePauseButton();

      if (gamePaused) {
        if (animationFrameId !== 0) {
          window.cancelAnimationFrame(animationFrameId);
        }
        animationFrameId = 0;
        gameStatus.textContent = "Game paused.";
        draw();
      } else {
        previousFrame = 0;
        gameStatus.textContent = "Game resumed.";
        wakeAudio();
        animationFrameId = window.requestAnimationFrame(gameLoop);
      }
    };

    const toggleSound = () => {
      if (!AudioContextType) {
        return;
      }

      soundEnabled = !soundEnabled;
      updateSoundButton();

      if (soundEnabled) {
        gameStatus.textContent = "Sound on.";
        playSound("gem");
      } else {
        gameStatus.textContent = "Sound muted.";
      }
    };

    window.addEventListener("keydown", (event) => {
      const direction = movementKeys[event.key.toLowerCase()];

      if (!direction) {
        return;
      }

      if (!gameOver) {
        event.preventDefault();

        if (!gamePaused) {
          keyboardKeys.add(event.key.toLowerCase());
          refreshDirections();
          wakeAudio();
        }
      }
    });

    window.addEventListener("keyup", (event) => {
      const direction = movementKeys[event.key.toLowerCase()];

      if (direction) {
        event.preventDefault();
        keyboardKeys.delete(event.key.toLowerCase());
        refreshDirections();
      }
    });

    window.addEventListener("blur", clearDirections);

    document.querySelectorAll("[data-game-direction]").forEach((button) => {
      const direction = button.dataset.gameDirection;

      button.addEventListener("pointerdown", (event) => {
        if (!direction || !(direction in directions) || gameOver || gamePaused) {
          return;
        }

        event.preventDefault();
        touchDirections[direction] = true;
        refreshDirections();
        button.setPointerCapture(event.pointerId);
        wakeAudio();
      });

      ["pointerup", "pointercancel", "lostpointercapture"].forEach((eventName) => {
        button.addEventListener(eventName, () => {
          if (direction && direction in directions) {
            touchDirections[direction] = false;
            refreshDirections();
          }
        });
      });
    });

    restartButtons.forEach((button) => button.addEventListener("click", restartGame));
    pauseButton.addEventListener("click", togglePause);
    soundButton.addEventListener("click", toggleSound);

    bestScore = loadBestScore();
    startLevel();
    updateSoundButton();
    updateHud();
    updatePowerStatus();
    draw();
    animationFrameId = window.requestAnimationFrame(gameLoop);
  } else if (gameStatus instanceof HTMLElement) {
    gameStatus.textContent = "This browser does not support the controls needed to play Neon Maze.";
  }
}
