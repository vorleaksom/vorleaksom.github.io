// EDIT: the job title that the intro types. Add more, and it types them one after another
const roles = ["Senior Software Engineer"];

// True when the visitor asked their device for less motion
const lessMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

// The site still works without animation if GSAP does not load
const canAnimate = Boolean(!lessMotion && window.gsap && window.ScrollTrigger);

document.querySelector("#year").textContent = new Date().getFullYear();

// ===== Light and dark mode =====
const themeButton = document.querySelector("#theme-button");

function changeTheme() {
  const page = document.documentElement;
  page.dataset.theme = page.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", page.dataset.theme);
}

themeButton.addEventListener("click", () => {
  // Older browsers change the colours without the circle effect
  if (lessMotion || !document.startViewTransition) {
    changeTheme();
    return;
  }

  const box = themeButton.getBoundingClientRect();
  const center = `${box.left + box.width / 2}px ${box.top + box.height / 2}px`;

  document.startViewTransition(changeTheme).ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${center})`, `circle(150vmax at ${center})`] },
        { duration: 700, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
      );
    })
    .catch(() => {});
});

// ===== Phone menu =====
const menu = document.querySelector("#menu");
const menuButton = document.querySelector("#menu-button");

function showMenu(isOpen) {
  menu.classList.toggle("open", isOpen);
  menuButton.setAttribute("aria-expanded", isOpen);
  menuButton.setAttribute("aria-label", isOpen ? "Close the menu" : "Open the menu");
}

menuButton.addEventListener("click", () => showMenu(!menu.classList.contains("open")));
menu.addEventListener("click", () => showMenu(false));

// ===== Copy email =====
const copyButton = document.querySelector("#copy-email");
const copyMessage = document.querySelector("#copy-message");

copyButton.addEventListener("click", async () => {
  const email = copyButton.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    copyMessage.textContent = "Copied! Talk to you soon.";
    throwConfetti(copyButton);
  } catch {
    // Some browsers block copying, so show the email instead
    copyMessage.textContent = email;
  }
});

function throwConfetti(button) {
  if (!canAnimate) return;

  const box = button.getBoundingClientRect();
  const colors = ["#2f4bb8", "#7f8fc4", "#2a8f98", "#a9dcdc"];

  for (let i = 0; i < 36; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    piece.style.left = `${box.left + box.width / 2}px`;
    piece.style.top = `${box.top}px`;
    piece.style.background = colors[i % colors.length];
    document.body.append(piece);

    gsap.timeline({ onComplete: () => piece.remove() })
      .to(piece, {
        x: gsap.utils.random(-190, 190),
        y: gsap.utils.random(-210, -60),
        rotation: gsap.utils.random(-360, 360),
        duration: 0.6,
        ease: "power2.out"
      })
      .to(piece, { y: "+=240", opacity: 0, duration: 0.9, ease: "power1.in" });
  }
}

// ===== Pet the cat =====
// EDIT: what the cat says and its face. The last one is the secret with confetti
// Faces: happy, cool, wink, surprised, stars
const catMessages = [
  { text: "Meow! Thanks for visiting.", face: "happy" },
  { text: "Vorleak writes the code. I supervise.", face: "cool" },
  { text: "It works on my laptop.", face: "wink" },
  { text: "Have you tried the bug game yet?", face: "surprised" },
  { text: "You found the secret confetti!", face: "stars" }
];
const catPicture = document.querySelector("#cat");
const catButton = document.querySelector("#cat-button");
const bubble = document.querySelector("#bubble");
let petCount = 0;
let bubbleTimer;

function say(text, face) {
  bubble.textContent = text;
  bubble.classList.add("show");
  if (face) catPicture.dataset.face = face;

  // The bubble and the face go back to normal together
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => {
    bubble.classList.remove("show");
    delete catPicture.dataset.face;
  }, 3500);
}

catButton.addEventListener("click", () => {
  const message = catMessages[petCount % catMessages.length];
  const isSecret = message === catMessages.at(-1);
  say(message.text, message.face);
  petCount++;

  if (!canAnimate) return;
  if (isSecret) throwConfetti(catButton);
  gsap.timeline({ defaults: { overwrite: "auto" } })
    .set("#cat", { transformOrigin: "50% 100%" })
    .to("#cat", { scaleY: 0.92, scaleX: 1.05, duration: 0.1 })
    .to("#cat", { y: -34, scaleY: 1.04, scaleX: 0.97, duration: 0.22, ease: "power2.out" })
    .to("#cat", { y: 0, scaleY: 1, scaleX: 1, duration: 0.45, ease: "bounce.out" });
});

setTimeout(() => {
  if (petCount === 0) say("Psst, pet me!");
}, 2500);

// ===== Start the animations =====
if (canAnimate) {
  gsap.registerPlugin(ScrollTrigger);
  animateIntro();
  animateCat();
  animateScroll();
  if (hasMouse) {
    tiltCards();
    pullButtons();
  }
}

// ===== Intro: name letters and typing =====
function animateIntro() {
  const name = document.querySelector("#name");
  const text = name.textContent;

  // Split the name into letters, and keep the full name for screen readers
  name.innerHTML = `<span class="sr-only">${text}</span>`;
  for (const letter of text) {
    const span = document.createElement("span");
    span.className = "letter";
    span.ariaHidden = "true";
    span.textContent = letter;
    name.append(span);
  }

  gsap.from(".letter", { y: 50, opacity: 0, rotation: 12, stagger: 0.06, duration: 0.7, ease: "back.out(2)" });
  gsap.from(".mascot", { y: 40, opacity: 0, duration: 0.8, ease: "back.out(1.5)" });

  typeRoles();
}

async function typeRoles() {
  const role = document.querySelector("#role");
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  for (let i = 0; ; i = (i + 1) % roles.length) {
    const word = roles[i];
    for (let n = 1; n <= word.length; n++) {
      role.textContent = word.slice(0, n);
      await wait(65);
    }
    // With only one title, type it once and keep it on the page
    if (roles.length === 1) return;

    await wait(2000);
    for (let n = word.length - 1; n >= 0; n--) {
      role.textContent = word.slice(0, n);
      await wait(30);
    }
    await wait(250);
  }
}

// ===== Mascot: blink, type, move the tail, look at the mouse =====
function animateCat() {
  const blink = gsap.timeline({ repeat: -1, repeatDelay: 3.2, delay: 1.5 })
    .to(".cat-eye", { scaleY: 0.08, transformOrigin: "50% 50%", duration: 0.09, yoyo: true, repeat: 1 });

  const leftPaw = gsap.to("#paw-left", { y: -7, duration: 0.18, yoyo: true, repeat: -1, repeatDelay: 0.12 });
  const rightPaw = gsap.to("#paw-right", { y: -7, duration: 0.18, yoyo: true, repeat: -1, repeatDelay: 0.12, delay: 0.15 });
  gsap.to("#cat-tail", { rotation: 7, transformOrigin: "0% 100%", duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" });

  letCatSleep([blink, leftPaw, rightPaw]);

  if (!hasMouse) return;

  const cat = document.querySelector("#cat");
  const moveEyesX = gsap.quickTo(".pupil", "x", { duration: 0.3 });
  const moveEyesY = gsap.quickTo(".pupil", "y", { duration: 0.3 });
  const turnHead = gsap.quickTo("#cat-head", "rotation", { duration: 0.6 });
  gsap.set("#cat-head", { transformOrigin: "50% 90%" });

  window.addEventListener("pointermove", (event) => {
    const box = cat.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height * 0.4);
    const angle = Math.atan2(y, x);
    const strength = Math.min(Math.hypot(x, y) / 150, 1);

    moveEyesX(Math.cos(angle) * 7 * strength);
    moveEyesY(Math.sin(angle) * 9 * strength);
    turnHead(gsap.utils.clamp(-4, 4, x / 100));
  });
}

// The cat sleeps when nothing happens for a while, and wakes when you move
function letCatSleep(awakeAnimations) {
  const secondsBeforeSleep = 12;
  const dream = gsap.timeline({ repeat: -1, paused: true })
    .fromTo(".sleep text", { opacity: 0, y: 14 }, { opacity: 1, y: 0, stagger: 0.4, duration: 0.6 })
    .to(".sleep text", { opacity: 0, duration: 0.5 }, "+=0.5");
  let sleepTimer;
  let isSleeping = false;

  function fallAsleep() {
    isSleeping = true;
    awakeAnimations.forEach((animation) => animation.pause());
    gsap.to(".cat-eye", { scaleY: 0.08, transformOrigin: "50% 50%", duration: 0.5 });
    dream.restart();
  }

  function stayAwake() {
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(fallAsleep, secondsBeforeSleep * 1000);
    if (!isSleeping) return;

    isSleeping = false;
    dream.pause(0);
    gsap.to(".cat-eye", {
      scaleY: 1,
      duration: 0.2,
      onComplete: () => awakeAnimations.forEach((animation) => animation.restart(true))
    });
  }

  ["pointermove", "pointerdown", "keydown", "scroll"].forEach((name) => {
    window.addEventListener(name, stayAwake, { passive: true });
  });
  stayAwake();
}

// ===== Sections appear while you scroll =====
function animateScroll() {
  gsap.to(".progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

  gsap.utils.toArray(".section > h2").forEach((title) => {
    gsap.from(title, { x: -40, opacity: 0, duration: 0.6, ease: "power2.out", scrollTrigger: { trigger: title, start: "top 88%" } });
  });

  // Numbers count up from zero
  gsap.utils.toArray(".count").forEach((item) => {
    const counter = { value: 0 };
    gsap.to(counter, {
      value: parseInt(item.textContent, 10),
      duration: 1.4,
      ease: "power2.out",
      onUpdate: () => { item.textContent = `${Math.round(counter.value)}+`; },
      scrollTrigger: { trigger: item, start: "top 88%" }
    });
  });

  gsap.utils.toArray(".reveal").forEach((item) => {
    gsap.from(item, {
      y: 45,
      opacity: 0,
      duration: 0.7,
      ease: "power2.out",
      scrollTrigger: { trigger: item, start: "top 88%" }
    });
  });

  // The code card types itself, line by line
  gsap.fromTo(".code p", { clipPath: "inset(0 100% 0 0)" }, {
    clipPath: "inset(0 0% 0 0)",
    duration: 0.45,
    stagger: 0.4,
    delay: 0.4,
    ease: "steps(18)",
    scrollTrigger: { trigger: ".code", start: "top 85%" }
  });

  gsap.utils.toArray(".chips").forEach((list) => {
    gsap.from(list.children, {
      scale: 0,
      stagger: 0.08,
      duration: 0.5,
      ease: "back.out(2)",
      scrollTrigger: { trigger: list, start: "top 88%" }
    });
  });

  // The cat pops up behind the education card, throws its cap once, then moves its head slowly
  gsap.from("#peek-cat", { y: 90, duration: 0.8, delay: 0.6, ease: "back.out(1.6)", onComplete: () => throwCap.restart(), scrollTrigger: { trigger: ".education-card", start: "top 85%" } });
  gsap.fromTo("#peek-cat", { rotation: -3 }, { rotation: 3, transformOrigin: "50% 100%", duration: 2, yoyo: true, repeat: -1, ease: "sine.inOut" });

  // Hover or tap: the cat hops and throws its cap in the air
  const throwCap = gsap.timeline({ paused: true })
    .to("#peek-head", { y: -26, duration: 0.25, ease: "power2.out" })
    .to("#peek-cap", { y: -100, rotation: 180, transformOrigin: "50% 50%", duration: 0.45, ease: "power2.out" }, 0.05)
    .to("#peek-cap", { y: 0, rotation: 360, duration: 0.45, ease: "power2.in" }, 0.5)
    .to("#peek-head", { y: 0, duration: 0.6, ease: "bounce.out" }, 0.95);
  document.querySelector("#peek-cat").addEventListener("pointerenter", () => {
    if (!throwCap.isActive()) throwCap.restart();
  });

  // The timeline line draws itself
  gsap.fromTo(".timeline", { "--timeline-progress": 0 }, {
    "--timeline-progress": 1,
    ease: "none",
    scrollTrigger: { trigger: ".timeline", start: "top 75%", end: "bottom 65%", scrub: 0.5 }
  });
}

// ===== Buttons pull slightly towards the mouse =====
function pullButtons() {
  document.querySelectorAll(".button").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      const box = button.getBoundingClientRect();
      button.style.setProperty("--pull-x", `${(event.clientX - box.left - box.width / 2) * 0.15}px`);
      button.style.setProperty("--pull-y", `${(event.clientY - box.top - box.height / 2) * 0.25}px`);
    });

    button.addEventListener("pointerleave", () => {
      button.style.removeProperty("--pull-x");
      button.style.removeProperty("--pull-y");
    });
  });
}

// ===== Project cards tilt under the mouse =====
function tiltCards() {
  document.querySelectorAll(".tilt").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      gsap.to(card, { rotationY: x * 10, rotationX: -y * 10, y: -8, transformPerspective: 900, duration: 0.3, overwrite: true });
    });

    card.addEventListener("pointerleave", () => {
      gsap.to(card, { rotationY: 0, rotationX: 0, y: 0, duration: 0.5, ease: "back.out(2)", overwrite: true });
    });
  });
}
