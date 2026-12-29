// ===== Catch the bugs: a small game =====
const gameSeconds = 20;
const bugSize = 56;

const board = document.querySelector("#board");
const gamePanel = document.querySelector("#game-panel");
const gameMessage = document.querySelector("#game-message");
const gameCat = document.querySelector("#game-cat");
const startButton = document.querySelector("#start-game");
const scoreText = document.querySelector("#score");
const timeText = document.querySelector("#time");
const bestText = document.querySelector("#best");

const bugPicture = `
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path class="bug-legs" d="M12 20 5 15M11 27H3M13 34l-7 5M36 20l7-5M37 27h8M35 34l7 5M20 11l-4-6M28 11l4-6"/>
    <ellipse class="bug-body" cx="24" cy="28" rx="13" ry="15"/>
    <circle class="bug-head" cx="24" cy="13" r="7"/>
    <path class="bug-line" d="M24 20v22"/>
  </svg>`;

const comboTime = 1200;

let score = 0;
let combo = 0;
let lastCatch = 0;
let secondsLeft = 0;
let bugTimer;
let clockTimer;
let catMoves;
let best = Number(localStorage.getItem("bestScore")) || 0;
bestText.textContent = best;

startButton.addEventListener("click", startGame);

function startGame() {
  score = 0;
  combo = 0;
  secondsLeft = gameSeconds;
  scoreText.textContent = score;
  timeText.textContent = secondsLeft;
  gamePanel.hidden = true;
  if (catMoves) catMoves.revert();

  addBug();
  bugTimer = setInterval(addBug, 600);
  clockTimer = setInterval(() => {
    secondsLeft--;
    timeText.textContent = secondsLeft;
    if (secondsLeft === 0) endGame();
  }, 1000);
}

function endGame() {
  clearInterval(bugTimer);
  clearInterval(clockTimer);
  board.querySelectorAll(".bug, .catch-effect").forEach((item) => item.remove());

  const isNewBest = score > best;
  if (isNewBest) {
    best = score;
    bestText.textContent = best;
    localStorage.setItem("bestScore", best);
  }

  const result = getResult();
  gameMessage.textContent = `You caught ${score}. ${result.comment}`;
  startButton.textContent = "Play again";
  gamePanel.hidden = false;
  showGameCat(result.mood);
  if (isNewBest) throwConfetti(startButton);

  // A short pause, so a fast click does not start a new game by mistake
  startButton.disabled = true;
  setTimeout(() => {
    startButton.disabled = false;
    startButton.focus({ preventScroll: true });
  }, 800);
}

function getResult() {
  if (score >= 25) return { mood: "cool", comment: "Wow, ready for production!" };
  if (score >= 12) return { mood: "happy", comment: "Nice work, the testers are happy." };
  return { mood: "oops", comment: "Some bugs escaped. It happens to all of us." };
}

// The cat jumps in and reacts to the score
function showGameCat(mood) {
  gameCat.dataset.mood = mood;
  gameCat.hidden = false;
  if (!canAnimate) return;

  catMoves = gsap.context(() => {
    gsap.from(gameCat, { y: 140, scale: 0.5, opacity: 0, duration: 0.6, ease: "back.out(1.8)" });

    if (mood === "oops") {
      // The bug walks on the cat's head and the eyes follow it
      const walk = { duration: 1.1, repeat: -1, yoyo: true, ease: "sine.inOut" };
      gsap.fromTo("#oops-bug", { x: -26, rotation: -12, transformOrigin: "50% 100%" }, { x: 26, rotation: 12, ...walk });
      gsap.fromTo("#oops-eyes", { x: -7 }, { x: 7, ...walk });
      return;
    }

    // A good score: hop three times with the paws up
    gsap.timeline({ delay: 0.6 })
      .to(".game-paw", { y: -70, duration: 0.25, ease: "back.out(2)" })
      .to("#game-cat svg", { y: -16, duration: 0.2, repeat: 5, yoyo: true, ease: "power2.out" }, 0.1)
      .to(".game-paw", { y: 0, duration: 0.4, ease: "bounce.out" });
    gsap.fromTo("#game-cat svg", { rotation: -4 }, { rotation: 4, transformOrigin: "50% 100%", duration: 0.9, repeat: -1, yoyo: true, ease: "sine.inOut" });
  });
}

function addBug() {
  const maxX = board.clientWidth - bugSize;
  const maxY = board.clientHeight - bugSize;
  const startX = Math.random() * maxX;
  const startY = Math.random() * maxY;

  const bug = document.createElement("button");
  bug.type = "button";
  bug.className = "bug";
  bug.setAttribute("aria-label", "Catch this bug");
  bug.innerHTML = bugPicture;
  bug.style.left = `${startX}px`;
  bug.style.top = `${startY}px`;
  bug.addEventListener("pointerdown", () => catchBug(bug));
  bug.addEventListener("click", () => catchBug(bug));
  board.append(bug);

  if (canAnimate) {
    // The bug walks to a random place inside the board
    const moveX = gsap.utils.clamp(-startX, maxX - startX, gsap.utils.random(-130, 130));
    const moveY = gsap.utils.clamp(-startY, maxY - startY, gsap.utils.random(-90, 90));
    const direction = Math.atan2(moveY, moveX) * 180 / Math.PI + 90;
    gsap.set(bug, { rotation: direction });
    gsap.from(bug, { scale: 0, duration: 0.25, ease: "back.out(2)" });
    gsap.to(bug, { x: moveX, y: moveY, duration: 1.7, ease: "none" });
  }

  setTimeout(() => {
    if (!bug.classList.contains("caught")) bug.remove();
  }, 1700);
}

function catchBug(bug) {
  if (bug.classList.contains("caught")) return;

  bug.classList.add("caught");
  score++;
  scoreText.textContent = score;

  // Fast catches in a row make a combo (only for fun, the score stays the same)
  const now = performance.now();
  combo = now - lastCatch < comboTime ? combo + 1 : 1;
  lastCatch = now;

  if (canAnimate) {
    showCatchEffect(bug);
    gsap.timeline({ onComplete: () => bug.remove() })
      .to(bug, { scale: 1.35, duration: 0.09, overwrite: true })
      .to(bug, { scale: 0, rotation: "+=270", duration: 0.28, ease: "power2.in" });
  } else {
    bug.remove();
  }
}

// A ring, small dots and a "+1" where the bug was
function showCatchEffect(bug) {
  const bugBox = bug.getBoundingClientRect();
  const boardBox = board.getBoundingClientRect();
  const x = bugBox.left + bugBox.width / 2 - boardBox.left;
  const y = bugBox.top + bugBox.height / 2 - boardBox.top;

  const ring = addEffect("catch-ring", x, y);
  gsap.fromTo(ring, { scale: 0.3, opacity: 1 }, { scale: 2, opacity: 0, duration: 0.5, ease: "power2.out", onComplete: () => ring.remove() });

  const dots = 10;
  for (let i = 0; i < dots; i++) {
    const dot = addEffect("catch-dot", x, y);
    const angle = (i / dots) * Math.PI * 2;
    const distance = gsap.utils.random(40, 75);
    gsap.to(dot, {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      duration: 0.6,
      ease: "power2.out"
    });
    gsap.to(dot, { scale: 0, duration: 0.65, ease: "power2.in", onComplete: () => dot.remove() });
  }

  // The text starts above the bug and stays inside the board
  const textX = gsap.utils.clamp(70, board.clientWidth - 70, x);
  const text = addEffect("catch-text", textX, Math.max(y - 36, 70));
  text.textContent = combo > 1 ? `Combo x${combo}!` : "+1";
  gsap.timeline({ onComplete: () => text.remove() })
    .from(text, { scale: 0, duration: 0.2, ease: "back.out(3)" })
    .to(text, { y: -45, duration: 0.7, ease: "power1.out" }, 0)
    .to(text, { opacity: 0, duration: 0.25 }, 0.45);

  gsap.fromTo(scoreText, { scale: 1.7 }, { scale: 1, duration: 0.35, ease: "back.out(2)", overwrite: true });
}

function addEffect(className, x, y) {
  const item = document.createElement("span");
  item.className = `catch-effect ${className}`;
  item.ariaHidden = "true";
  board.append(item);
  gsap.set(item, { left: x, top: y, xPercent: -50, yPercent: -50 });
  return item;
}
