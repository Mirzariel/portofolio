/* The ring of photos and videos at the top of the home page.
   It turns by itself, follows a drag, and answers to the arrow keys. */

const ring = $(".ring");
const ringToggle = $("#ring-toggle");

const RING_GAP = 18; // pixels between two pictures
const RING_SPEED = 0.074; // pixels per millisecond along the ring

let ringItems = []; // { button, video }
let ringTurn = 0; // how far the ring has turned, counted in pictures
let ringMomentum = 0;
let ringRadius = 1;
let ringInView = false;
let ringHovered = false;
let ringHasFocus = false;
let dragX = null;
let dragDistance = 0;

/* Built the first time the home page is shown, so other pages do not download its pictures. */
function buildRing() {
  if (ringItems.length) return;
  const keys = screen.width > 2600 ? [...RING_PHOTOS, ...RING_PHOTOS] : RING_PHOTOS;
  ring.innerHTML = keys
    .map((key) => {
      const { file, title } = MEDIA[key];
      const media = mediaTag(file).replace("data-autoplay", "").replace('loading="lazy"', "");
      return `<button data-photo="${key}" aria-label="Open: ${title}">${media}</button>`;
    })
    .join("");
  ringItems = [...ring.children].map((button) => ({ button, video: $("video", button) }));
  new IntersectionObserver(([entry]) => {
    ringInView = entry.isIntersecting;
    playRingVideos();
  }).observe(ring);
}

/* The radius follows the screen, so a picture only disappears after it has passed the edge. */
function ringGeometry() {
  const width = ringItems[0].button.offsetWidth;
  const halfStep = (width + RING_GAP) / 2;
  const halfScreen = innerWidth / 2;
  const radius = Math.max(halfStep / Math.tan(Math.PI / (innerWidth < 700 ? 9 : 14)), halfScreen / 1.4);
  return {
    width,
    halfScreen,
    radius,
    stepAngle: 2 * Math.atan(halfStep / radius),
    perspective: 1.84 * radius,
  };
}

/* Place of a picture relative to the front one: 0 is in front, 1 is the next to its right. */
const ringPlace = (index, turn) => {
  const count = ringItems.length;
  return ((((index + turn) % count) + 1.5 * count) % count) - count / 2;
};

const ringPoint = (angle, radius) => ({
  x: radius * Math.sin(angle),
  z: 0.84 * radius - radius * Math.cos(angle),
});

function isInsideScreen(angle, { width, halfScreen, radius, perspective }) {
  const a = Math.abs(angle);
  const innerEdge = radius * Math.sin(a) - (width / 2) * Math.cos(a);
  const distance = perspective - ringPoint(a, radius).z + (width / 2) * Math.sin(a);
  return a < 2.6 && (distance < 60 || (innerEdge * perspective) / distance < halfScreen + 30);
}

function drawRing() {
  if (!ringItems.length || !ring.offsetWidth) return;
  const geometry = ringGeometry();
  const { radius, stepAngle, perspective } = geometry;
  ring.style.perspective = `${perspective}px`;
  ringRadius = radius;

  ringItems.forEach((item, i) => {
    const place = ringPlace(i, ringTurn);
    const angle = place * stepAngle;
    item.inside = isInsideScreen(angle, geometry);
    item.button.tabIndex = Math.abs(place) <= 0.5 ? 0 : -1;
    if (intro) return placeFlyingPicture(item.button, i, angle, geometry);
    const { x, z } = ringPoint(angle, radius);
    /* A picture that faces the viewer exactly is drawn less sharply by Chrome, hence the tiny angle. */
    const tilt = Math.abs(angle) < 0.002 ? 0.002 : angle;
    item.button.style.visibility = item.inside ? "visible" : "hidden";
    item.button.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${-tilt}rad)`;
  });
  playRingVideos();
}

/* Only the videos that can be seen are downloaded and played. */
function playRingVideos() {
  for (const item of ringItems) {
    if (!item.video) continue;
    const shouldPlay = motionOn && ringInView && item.inside;
    if (shouldPlay === item.playing) continue;
    item.playing = shouldPlay;
    if (shouldPlay) playVideo(item.video);
    else item.video.pause();
  }
}

/* ---------- pause and play, for every video on the site ---------- */

function setMotion(on) {
  motionOn = on;
  ringToggle.textContent = on ? "Pause" : "Play";
  ringToggle.setAttribute("aria-pressed", !on);
  playRingVideos();
  $$("video[data-autoplay]").forEach((video) => (on && video.onScreen ? playVideo(video) : video.pause()));
}
ringToggle.onclick = () => setMotion(!motionOn);

/* ---------- mouse, touch and keyboard ---------- */

ring.addEventListener("pointerdown", (event) => {
  dragX = event.clientX;
  dragDistance = 0;
  ringMomentum = 0;
});
addEventListener("pointermove", (event) => {
  if (dragX === null) return;
  const moved = event.clientX - dragX;
  dragX = event.clientX;
  dragDistance += Math.abs(moved);
  ringMomentum = moved / (0.92 * (ringItems[0].button.offsetWidth + RING_GAP));
  ringTurn += ringMomentum;
  drawRing();
});
addEventListener("pointerup", () => {
  dragX = null;
  if (reducedMotion) ringMomentum = 0;
});
addEventListener("pointercancel", () => (dragX = null));
ring.addEventListener("pointerenter", () => (ringHovered = true));
ring.addEventListener("pointerleave", () => (ringHovered = false));

/* The click at the end of a drag must not open a picture. A click from the keyboard has detail 0. */
ring.addEventListener(
  "click",
  (event) => {
    if (event.detail === 0 || dragDistance <= 6) return;
    event.stopPropagation();
    event.preventDefault();
  },
  true,
);

ring.addEventListener("focusin", (event) => (ringHasFocus = event.target.matches(":focus-visible")));
ring.addEventListener("focusout", () => (ringHasFocus = false));
ring.addEventListener("keydown", (event) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  const index = ringItems.findIndex(({ button }) => button === document.activeElement);
  if (!step || index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const next = (index + step + ringItems.length) % ringItems.length;
  ringTurn = -next;
  ringMomentum = 0;
  ringHasFocus = true;
  drawRing();
  ringItems[next].button.focus({ preventScroll: true });
});

/* ---------- animation ---------- */

function turnRing(elapsed) {
  if (!ringInView || dialog.open || dragX !== null) return;
  if (Math.abs(ringMomentum) > 0.0008) {
    ringMomentum *= 0.94;
    ringTurn += ringMomentum;
  } else if (motionOn && !ringHovered && !ringHasFocus) {
    ringTurn -= (Math.min(50, elapsed) * RING_SPEED) / ringRadius;
  } else return;
  drawRing();
}

let lastFrame = 0;
function animateRing(now) {
  const elapsed = now - lastFrame;
  lastFrame = now;
  if (intro) playIntro(Math.min(90, elapsed));
  else turnRing(elapsed);
  requestAnimationFrame(animateRing);
}

addEventListener("resize", drawRing);
