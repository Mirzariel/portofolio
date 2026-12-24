/* The drawing of all mountains to scale, on the home page and at the top of the mountains page. */

const RIDGE = {
  height: 400,
  perMountain: 140, // width of one mountain in the drawing
  highestPeak: 300, // height of the highest summit in the drawing
  colors: ["#34396e", "#2f3566", "#2a315d", "#252c53", "#20284a", "#1b2340", "#162036", "#131e32", "#101c2e", "#0e1929"],
};

const highestSummit = Math.max(...MOUNTAINS.map(({ height }) => height));
const drawnHeight = ({ height }) => (height / highestSummit) * RIDGE.highestPeak;
const metres = (height) => height.toLocaleString("en-US");

/* One slope from the summit down: seven points with a little roughness. */
function slope(mountain, summitX, side, random) {
  const drawn = drawnHeight(mountain);
  const summitY = RIDGE.height - drawn;
  const spread = 150 + drawn * 0.35;
  return Array.from({ length: 7 }, (_, i) => {
    const down = (i + 1) / 7;
    const last = i === 6;
    return [
      summitX + side * spread * (down + (last ? 0 : (random() - 0.5) * 0.05)),
      summitY + drawn * (down ** 0.82 + (last ? 0 : (random() - 0.5) * 0.07)),
    ];
  });
}

const mountainOutlines = (() => {
  const random = seededRandom(5);
  return MOUNTAINS.map((mountain, i) => {
    const x = (i + 0.5) * RIDGE.perMountain;
    const y = RIDGE.height - drawnHeight(mountain);
    const left = slope(mountain, x, -1, random).reverse();
    const right = slope(mountain, x, 1, random);
    return [...left, [x - 5, y + 1], [x + 4, y], ...right]
      .map((point) => point.map((value) => value.toFixed(1)).join(" "))
      .join("L");
  });
})();

function ridgeDrawing(selected) {
  const { height, perMountain, colors } = RIDGE;
  const highestFirst = MOUNTAINS.map((_, i) => i).sort((a, b) => MOUNTAINS[b].height - MOUNTAINS[a].height);
  const highlight =
    selected === undefined
      ? ""
      : `<path d="M${mountainOutlines[selected]}" fill="none" stroke="#ffbf47" stroke-width="4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  return `
    <svg viewBox="0 0 ${MOUNTAINS.length * perMountain} ${height}" preserveAspectRatio="none" aria-hidden="true">
      ${highestFirst.map((mountain, i) => `<path d="M${mountainOutlines[mountain]}Z" fill="${colors[i]}"/>`).join("")}
      ${highlight}
      <rect x="-600" y="${height - 34}" width="2400" height="36" fill="#0b1826"/>
    </svg>`;
}

const peakPosition = (mountain, i) =>
  `left:${(i * 100) / MOUNTAINS.length}%;width:${100 / MOUNTAINS.length}%;height:${((drawnHeight(mountain) + 62) / RIDGE.height) * 100}%`;
const peakLabel = ({ name, height }) => `<b>${name}</b><span>${metres(height)} m</span>`;

/* Home page: every peak is a link. */
$("#peaks .ridge").innerHTML =
  ridgeDrawing() +
  MOUNTAINS.map(
    (mountain, i) =>
      `<a class="peak" style="${peakPosition(mountain, i)}" href="#/mountains/${mountain.id}">${peakLabel(mountain)}</a>`,
  ).join("");

/* Mountains page: every peak is a button. */
const mountainRidge = $("#mountains-top .ridge");

function selectPeak(selected) {
  const hadFocus = mountainRidge.contains(document.activeElement);
  mountainRidge.innerHTML =
    ridgeDrawing(selected) +
    MOUNTAINS.map(
      (mountain, i) =>
        `<button class="peak" style="${peakPosition(mountain, i)}" data-index="${i}" aria-pressed="${i === selected}">${peakLabel(mountain)}</button>`,
    ).join("");
  if (hadFocus) $(`[data-index="${selected}"]`, mountainRidge).focus({ preventScroll: true });
}

/* On a phone the ridge is wider than the screen. */
function centerPeak(selected) {
  const scroller = mountainRidge.parentElement;
  scroller.scrollLeft =
    ((selected + 0.5) / MOUNTAINS.length) * mountainRidge.offsetWidth - scroller.clientWidth / 2;
}

/* Arrows beside a ridge that is wider than the screen. */
for (const view of $$(".ridge-view")) {
  const scroller = $(".ridge-scroll", view);
  const earlier = $(".earlier", view);
  const later = $(".later", view);
  const showArrows = () => {
    const end = scroller.scrollWidth - scroller.clientWidth;
    const focused = view.contains(document.activeElement) && document.activeElement;
    earlier.hidden = scroller.scrollLeft < 8;
    later.hidden = scroller.scrollLeft > end - 8;
    if (focused === earlier && earlier.hidden) later.focus({ preventScroll: true });
    if (focused === later && later.hidden) earlier.focus({ preventScroll: true });
  };
  const scrollBy = (direction) =>
    scroller.scrollBy({
      left: direction * scroller.clientWidth * 0.7,
      behavior: reducedMotion ? "instant" : "smooth",
    });

  earlier.onclick = () => scrollBy(-1);
  later.onclick = () => scrollBy(1);
  scroller.addEventListener("scroll", showArrows, { passive: true });
  for (const type of ["pointerdown", "wheel"])
    view.addEventListener(type, () => view.classList.add("moved"), { once: true, passive: true });
  new ResizeObserver(showArrows).observe(scroller);
}
