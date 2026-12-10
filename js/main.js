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
  const finalScoreLabel = document.querySelector("[data-final-score]");
  const gameOverPanel = document.querySelector("[data-game-over]");
  const gameStatus = document.querySelector("[data-game-status]");
  const restartButton = document.querySelector("[data-game-restart]");

  if (gameContext) {
    const gameWidth = gameCanvas.width;
    const gameHeight = gameCanvas.height;
    const player = {
      x: (gameWidth - 38) / 2,
      y: gameHeight - 54,
      width: 38,
      height: 28,
      speed: 340
    };
    const directions = { up: false, down: false, left: false, right: false };
    const movementKeys = {
      w: "up",
      arrowup: "up",
      s: "down",
      arrowdown: "down",
      a: "left",
      arrowleft: "left",
      d: "right",
      arrowright: "right"
    };
    const backgroundStars = Array.from({ length: 42 }, () => ({
      x: Math.random() * gameWidth,
      y: Math.random() * gameHeight,
      size: Math.random() * 2 + 1
    }));
    const bestScoreKey = "pixel-dodge-best-score";
    let bestScore = Number(window.localStorage.getItem(bestScoreKey)) || 0;
    let score = 0;
    let entities = [];
    let elapsed = 0;
    let spawnTimer = 0;
    let previousFrame = 0;
    let gameOver = false;
    let animationFrameId = 0;

    bestLabel.textContent = String(bestScore);

    const clearDirections = () => {
      Object.keys(directions).forEach((direction) => {
        directions[direction] = false;
      });
    };

    const draw = () => {
      gameContext.fillStyle = "#071326";
      gameContext.fillRect(0, 0, gameWidth, gameHeight);

      gameContext.strokeStyle = "rgba(56, 189, 248, 0.08)";
      gameContext.lineWidth = 1;
      for (let x = 0; x <= gameWidth; x += 40) {
        gameContext.beginPath();
        gameContext.moveTo(x, 0);
        gameContext.lineTo(x, gameHeight);
        gameContext.stroke();
      }

      backgroundStars.forEach((star) => {
        gameContext.fillStyle = "rgba(186, 230, 253, 0.7)";
        gameContext.fillRect(star.x, star.y, star.size, star.size);
      });

      entities.forEach((entity) => {
        if (entity.type === "orb") {
          gameContext.beginPath();
          gameContext.fillStyle = "#38bdf8";
          gameContext.shadowColor = "#38bdf8";
          gameContext.shadowBlur = 14;
          gameContext.arc(entity.x, entity.y, entity.radius, 0, Math.PI * 2);
          gameContext.fill();
          gameContext.shadowBlur = 0;
          gameContext.beginPath();
          gameContext.fillStyle = "#e0f7fa";
          gameContext.arc(entity.x, entity.y, 3, 0, Math.PI * 2);
          gameContext.fill();
        } else {
          gameContext.fillStyle = "#f97316";
          gameContext.fillRect(entity.x, entity.y, entity.width, entity.height);
          gameContext.fillStyle = "#fdba74";
          gameContext.fillRect(entity.x + 5, entity.y + 5, entity.width - 10, 4);
        }
      });

      gameContext.fillStyle = "#38bdf8";
      gameContext.shadowColor = "#38bdf8";
      gameContext.shadowBlur = 12;
      gameContext.fillRect(player.x, player.y, player.width, player.height);
      gameContext.shadowBlur = 0;
      gameContext.fillStyle = "#e0f7fa";
      gameContext.fillRect(player.x + 7, player.y + 6, player.width - 14, 4);
    };

    const updateScore = () => {
      scoreLabel.textContent = String(score);
      bestLabel.textContent = String(bestScore);
    };

    const endGame = () => {
      gameOver = true;
      clearDirections();

      updateScore();
      finalScoreLabel.textContent = String(score);
      gameOverPanel.hidden = false;
      gameStatus.textContent = `Game over. Final score: ${score}. Best score: ${bestScore}.`;
    };

    const spawnEntity = () => {
      if (Math.random() < 0.3) {
        entities.push({
          type: "orb",
          x: Math.random() * (gameWidth - 40) + 20,
          y: -16,
          radius: 11,
          speed: 190 + Math.min(elapsed * 7, 170)
        });
        return;
      }

      const width = 28 + Math.random() * 24;
      entities.push({
        type: "block",
        x: Math.random() * (gameWidth - width),
        y: -30,
        width,
        height: 24,
        speed: 190 + Math.min(elapsed * 7, 170)
      });
    };

    const update = (delta) => {
      elapsed += delta;
      spawnTimer -= delta;

      if (spawnTimer <= 0) {
        spawnEntity();
        spawnTimer = Math.max(0.42, 0.9 - elapsed * 0.008);
      }

      if (directions.left) {
        player.x -= player.speed * delta;
      }

      if (directions.right) {
        player.x += player.speed * delta;
      }

      if (directions.up) {
        player.y -= player.speed * delta;
      }

      if (directions.down) {
        player.y += player.speed * delta;
      }

      player.x = Math.max(0, Math.min(gameWidth - player.width, player.x));
      player.y = Math.max(0, Math.min(gameHeight - player.height, player.y));

      for (let index = entities.length - 1; index >= 0; index -= 1) {
        const entity = entities[index];
        entity.y += entity.speed * delta;

        if (entity.type === "orb") {
          const nearestX = Math.max(player.x, Math.min(entity.x, player.x + player.width));
          const nearestY = Math.max(player.y, Math.min(entity.y, player.y + player.height));
          const differenceX = entity.x - nearestX;
          const differenceY = entity.y - nearestY;

          if (differenceX * differenceX + differenceY * differenceY < entity.radius * entity.radius) {
            entities.splice(index, 1);
            score += 10;

            if (score > bestScore) {
              bestScore = score;
              window.localStorage.setItem(bestScoreKey, String(bestScore));
            }

            updateScore();
            gameStatus.textContent = `Orb collected. Score: ${score}.`;
            continue;
          }
        } else if (
          player.x < entity.x + entity.width &&
          player.x + player.width > entity.x &&
          player.y < entity.y + entity.height &&
          player.y + player.height > entity.y
        ) {
          endGame();
          return;
        }

        if (entity.y > gameHeight + 30) {
          entities.splice(index, 1);
        }
      }
    };

    const gameLoop = (timestamp) => {
      animationFrameId = 0;

      if (gameOver) {
        return;
      }

      const delta = previousFrame === 0 ? 0 : Math.min((timestamp - previousFrame) / 1000, 0.05);
      previousFrame = timestamp;
      update(delta);
      draw();

      if (!gameOver) {
        animationFrameId = window.requestAnimationFrame(gameLoop);
      }
    };

    const restartGame = () => {
      if (animationFrameId !== 0) {
        window.cancelAnimationFrame(animationFrameId);
      }

      score = 0;
      elapsed = 0;
      spawnTimer = 0;
      previousFrame = 0;
      entities = [];
      player.x = (gameWidth - player.width) / 2;
      player.y = gameHeight - 54;
      clearDirections();
      gameOver = false;
      gameOverPanel.hidden = true;
      gameStatus.textContent = "Game restarted. Score: 0.";
      updateScore();
      draw();
      gameCanvas.focus();
      animationFrameId = window.requestAnimationFrame(gameLoop);
    };

    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      const direction = movementKeys[key];

      if (direction) {
        if (!gameOver) {
          event.preventDefault();
        }

        if (gameOver) {
          return;
        }

        directions[direction] = true;
      }
    });

    window.addEventListener("keyup", (event) => {
      const direction = movementKeys[event.key.toLowerCase()];

      if (direction) {
        event.preventDefault();
        directions[direction] = false;
      }
    });

    window.addEventListener("blur", () => {
      clearDirections();
    });

    document.querySelectorAll("[data-game-direction]").forEach((button) => {
      const direction = button.dataset.gameDirection;

      button.addEventListener("pointerdown", (event) => {
        if (!direction || !(direction in directions) || gameOver) {
          return;
        }

        event.preventDefault();
        directions[direction] = true;
        button.setPointerCapture(event.pointerId);
      });

      ["pointerup", "pointercancel", "lostpointercapture"].forEach((eventName) => {
        button.addEventListener(eventName, () => {
          if (direction && direction in directions) {
            directions[direction] = false;
          }
        });
      });
    });

    restartButton.addEventListener("click", restartGame);
    draw();
    animationFrameId = window.requestAnimationFrame(gameLoop);
  } else {
    gameStatus.textContent = "This browser does not support the canvas needed to play Pixel Dodge.";
  }
}
