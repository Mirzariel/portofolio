/* Small helpers shared by every script. */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (from, to, amount) => from + (to - from) * amount;

/* Always the same "random" numbers, so a drawing looks the same on every visit. */
function seededRandom(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

const SITE_TITLE = document.title;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Changed by the Pause button on the home page. */
let motionOn = !reducedMotion;

/* ---------- media ---------- */

const isVideo = (file) => file.endsWith(".mp4");
const mediaUrl = (file) => (isVideo(file) ? `img/klip/${file}` : `img/${file}`);
const posterUrl = (file) => mediaUrl(file).replace(".mp4", ".jpg");
const thumbFile = (key) => MEDIA[key].thumb || MEDIA[key].file;

/* Copy of a photo or poster of at most 800 pixels wide, made by tools/prepare_media.py. */
const smallUrl = (file) =>
  posterUrl(file)
    .replace("img/", "img/small/")
    .replace(/\.\w+$/, ".webp");

/* Videos show their poster until they are played, so nothing is downloaded before it is needed. */
const mediaTag = (file, { style = "", loop = true, large = false } = {}) => {
  const styleAttribute = style && `style="${style}"`;
  if (!isVideo(file))
    return `<img src="${large ? mediaUrl(file) : smallUrl(file)}" alt="" loading="lazy" draggable="false" ${styleAttribute}>`;
  return `
    <video src="${mediaUrl(file)}" poster="${large ? posterUrl(file) : smallUrl(file)}" muted playsinline
      preload="none" data-autoplay ${loop ? "loop" : ""} ${styleAttribute}></video>`;
};

/* A picture that opens in the photo dialog. */
const photoButton = (key, { className = "", style = "", label = "" } = {}) => `
  <button class="photo ${className}" data-photo="${key}" aria-label="Open picture: ${MEDIA[key].title}"
    ${style && `style="${style}"`}>${mediaTag(thumbFile(key))}${label}</button>`;

/* ---------- videos play only while they are on screen ---------- */

const playVideo = (video) => video.play().catch(() => {});

const videoObserver = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      target.onScreen = isIntersecting;
      if (isIntersecting && motionOn) playVideo(target);
      else target.pause();
    }
  },
  { threshold: 0.25 },
);

const watchVideos = (root) =>
  $$("video[data-autoplay]", root).forEach((video) => videoObserver.observe(video));
const unwatchVideos = (root) =>
  $$("video[data-autoplay]", root).forEach((video) => videoObserver.unobserve(video));
