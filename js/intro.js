/* Opening of the home page: sparks gather into one bright point, it bursts,
   and every picture flies to its place in the ring. */

const INTRO = {
  burstAt: 900, // milliseconds after the start
  flight: 1350,
  length: 1900, // of the part after the burst
  maxWait: 2500, // for pictures that are still loading
  night: "#0a1020",
  sparks: ["#ffbf47", "#ffbf47", "#2c57e0", "#7fd1b4", "#ff8a5c", "#fff"],
};

/* The running opening, or null. */
let intro = null;

const easeOut = (progress, power) => 1 - (1 - clamp(progress, 0, 1)) ** power;

function startIntro() {
  const random = seededRandom(11);
  const { clientWidth, clientHeight } = document.documentElement;
  const scale = Math.min(1.5, devicePixelRatio);
  const canvas = document.createElement("canvas");
  canvas.className = "intro-canvas";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = clientWidth * scale;
  canvas.height = clientHeight * scale;
  document.body.append(canvas);

  const geometry = ringGeometry();
  const reach = Math.hypot(innerWidth, innerHeight) / 2;

  /* Each picture first shoots out in its own direction and then settles.
     One that ends outside the screen flies straight out, so it never swells in front of the viewer. */
  const flights = ringItems.map((_, i) => {
    const place = ringPlace(i, ringTurn - 1.2);
    const angle = Math.abs(place) * geometry.stepAngle;
    const side = place < 0 ? -1 : 1;
    const direction = ((((Math.floor(Math.abs(place)) * 3) % 7) - 3) / 3) * 1.25;
    return {
      delay: random() * 130,
      exit: angle < 1.45 && isInsideScreen(angle, geometry) ? 0 : side,
      x: side * Math.cos(direction) * reach * 0.2,
      y: Math.sin(direction) * Math.min(300, innerHeight * 0.32),
      spin: (random() - 0.5) * 120,
    };
  });
  const sparks = Array.from({ length: 150 }, () => ({
    angle: random() * 6.283,
    distance: reach * (0.18 + random() * 0.75),
    size: 1 + random() * 2.2,
    tail: 24 + random() * random() * 170,
    color: INTRO.sparks[Math.floor(random() * INTRO.sparks.length)],
  }));

  intro = {
    canvas,
    scale,
    flights,
    sparks,
    time: 0,
    waited: 0,
    ready: false,
    startTurn: ringTurn,
    width: clientWidth,
  };
  drawRing();

  const started = intro;
  Promise.allSettled(
    RING_PHOTOS.map((key) => {
      const image = new Image();
      image.src = smallUrl(MEDIA[key].file);
      return image.decode();
    }),
  ).then(() => (started.ready = true));

  for (const type of ["wheel", "touchmove", "keydown", "pointerdown"])
    addEventListener(type, endIntro, { once: true, passive: true });
}

function endIntro() {
  document.documentElement.classList.remove("intro", "intro-open");
  if (!intro) return;
  intro.canvas.remove();
  intro = null;
  drawRing();
}

addEventListener("resize", () => {
  if (intro && document.documentElement.clientWidth !== intro.width) endIntro();
});

/* Just before the burst the clock waits until the pictures are loaded. */
function playIntro(elapsed) {
  let time = intro.time + elapsed;
  const lastMoment = INTRO.burstAt - 130;
  if (time >= lastMoment && !intro.ready) {
    time = lastMoment;
    intro.waited += elapsed;
    if (intro.waited > INTRO.maxWait) intro.ready = true;
  }
  drawIntro(time);
}

function drawIntro(time) {
  const { canvas, scale } = intro;
  const sinceBurst = time - INTRO.burstAt;
  intro.time = time;

  const context = canvas.getContext("2d");
  const width = canvas.width / scale;
  const height = canvas.height / scale;
  const box = ring.getBoundingClientRect();
  const center = { x: box.left + box.width / 2, y: box.top + box.height * 0.48 };

  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.globalCompositeOperation = "source-over";
  context.globalAlpha = 1;
  context.clearRect(0, 0, width, height);

  if (sinceBurst < 0) {
    context.fillStyle = INTRO.night;
    context.fillRect(0, 0, width, height);
    drawGathering(context, center, time / INTRO.burstAt);
  } else {
    drawShockwave(context, center, width, height, sinceBurst / 950);
    drawSparks(context, center, sinceBurst / 1150);
    document.documentElement.classList.add("intro-open");
  }

  ringTurn = intro.startTurn - 1.2 * easeOut(sinceBurst / INTRO.length, 3);
  drawRing();
  if (sinceBurst > INTRO.length) endIntro();
}

function fillCircle(context, { x, y }, radius, fill) {
  context.fillStyle = fill;
  context.beginPath();
  context.arc(x, y, radius, 0, 7);
  context.fill();
}

function radialGradient(context, { x, y }, from, to, stops) {
  const gradient = context.createRadialGradient(x, y, Math.max(0, from), x, y, to);
  stops.forEach(([position, color]) => gradient.addColorStop(position, color));
  return gradient;
}

/* progress runs from 0 to 1, the moment of the burst */
function drawGathering(context, center, progress) {
  const remaining = 1 - progress;
  context.globalAlpha = Math.min(1, progress * 3) * 0.9;
  for (const spark of intro.sparks) {
    const distance = spark.distance * remaining ** 1.6;
    const angle = spark.angle + progress * 2.2;
    const point = {
      x: center.x + Math.cos(angle) * distance,
      y: center.y + Math.sin(angle) * distance * 0.7,
    };
    fillCircle(context, point, spark.size * (0.4 + remaining * 0.8), spark.color);
  }
  /* The point grows, then collapses right before it bursts. */
  const size = progress < 0.86 ? 10 + progress * 46 : 56 * (remaining / 0.14) ** 2 + 3;
  const glow = radialGradient(context, center, 0, size * 2.4, [
    [0, "#fff"],
    [0.22, "#ffe3a6"],
    [0.5, "rgba(255,191,71,.35)"],
    [1, "rgba(255,191,71,0)"],
  ]);
  context.globalAlpha = 1;
  fillCircle(context, center, size * 2.4, glow);
}

/* The night opens in a growing circle with a glowing edge. */
function drawShockwave(context, center, width, height, progress) {
  if (progress >= 1) return;
  const farthest =
    Math.hypot(Math.max(center.x, width - center.x), Math.max(center.y, height - center.y)) + 80;
  const radius = farthest * easeOut(progress, 3);
  context.fillStyle = INTRO.night;
  context.fillRect(0, 0, width, height);

  const softEdge = Math.min(70, radius * 0.5) + 1;
  const hole = radialGradient(context, center, radius - softEdge, radius + softEdge, [
    [0, "#000"],
    [0.5, "rgba(0,0,0,.55)"],
    [1, "rgba(0,0,0,0)"],
  ]);
  context.globalCompositeOperation = "destination-out";
  fillCircle(context, center, radius + softEdge, hole);
  context.globalCompositeOperation = "source-over";

  const thickness = 130 * (1 - progress) + 50;
  const edge = radialGradient(context, center, radius - thickness * 0.4, radius + thickness, [
    [0, "rgba(255,191,71,0)"],
    [0.3, "rgba(255,205,110,.7)"],
    [0.55, "rgba(255,120,60,.32)"],
    [1, "rgba(44,87,224,0)"],
  ]);
  fillCircle(context, center, radius + thickness, edge);
}

function drawSparks(context, center, progress) {
  const remaining = 1 - Math.min(1, progress);
  context.globalAlpha = remaining ** 1.3;
  context.lineCap = "round";
  for (const { angle, distance, size, tail, color } of intro.sparks) {
    const directionX = Math.cos(angle);
    const directionY = Math.sin(angle) * 0.8;
    const travelled = distance * 2.1 * easeOut(progress, 3);
    const tailLength = remaining ** 2 * tail;
    context.strokeStyle = color;
    context.lineWidth = size * 1.5;
    context.beginPath();
    context.moveTo(center.x + directionX * travelled, center.y + directionY * travelled);
    context.lineTo(
      center.x + directionX * (travelled - tailLength),
      center.y + directionY * (travelled - tailLength),
    );
    context.stroke();
  }
}

function placeFlyingPicture(button, index, ringAngle, { width, halfScreen, radius }) {
  const { delay, exit, x, y, spin } = intro.flights[index];
  const progress = clamp((intro.time - INTRO.burstAt - delay) / INTRO.flight, 0, 1);
  const eased = easeOut(progress, 4);
  const remaining = 1 - eased;
  const detour = Math.sin(Math.PI * eased);
  const angle = exit ? exit * 0.8 : clamp(ringAngle, -1.62, 1.62);
  const end = exit ? { x: exit * (halfScreen + width) * 0.95, z: 0.1 * radius } : ringPoint(angle, radius);
  button.style.visibility = progress > 0 ? "visible" : "hidden";
  button.style.transform =
    `translate3d(${end.x * eased + x * detour}px,${y * detour}px,${end.z * eased - 1.5 * radius * remaining}px)` +
    ` rotateY(${-angle * eased}rad) rotateZ(${spin * remaining}deg) scale(${0.1 + 0.9 * Math.min(1, eased * 1.12)})`;
}
