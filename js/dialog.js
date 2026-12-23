/* The photo viewer. A picture grows out of its box and shrinks back into it.
   Close it with a click beside the picture, by throwing it away, with Escape or with the Back button.
   Swipe sideways, or use the arrows, for the other pictures of the same section. */

const dialog = $("dialog");
const dialogLink = $("#dialog-link");
const viewerBackdrop = $(".viewer-backdrop");
const viewerStage = $(".viewer-stage");
const viewerUi = $(".viewer-ui");
const viewerCaption = $(".viewer-caption");

const VIEWER = {
  open: { duration: 420, easing: "cubic-bezier(.2,.9,.25,1)" },
  close: { duration: 300, easing: "cubic-bezier(.3,.7,.2,1)" },
  slide: { duration: 340, easing: "cubic-bezier(.2,.8,.2,1)" },
  settle: { duration: 380, easing: "cubic-bezier(.2,1.35,.4,1)" },
  radius: 24,
  throwSpeed: 0.5, // pixels per millisecond
  throwDistance: 130, // pixels, for a slow drag
  swipeDistance: 70,
  tapSlop: 14, // a finger that moves less than this is a tap
};

let viewerKeys = [];
let viewerIndex = 0;
let viewerGallery = null; // the section that the photo came from, until the viewer is left
let viewerMedia = null; // the picture or video that is shown
let neighbours = {}; // the pictures before (-1) and after (1) it, ready to slide in
let viewerClosing = false;
let openedByKeyboard = false;

/* ---------- where a picture is ---------- */

const placed = ({ x = 0, y = 0, scale = 1, tilt = 0 } = {}) =>
  `translate(${x}px, ${y}px) scale(${scale}) rotate(${tilt}deg)`;

const roundClip = (sides = [0, 0, 0, 0], radius = VIEWER.radius) =>
  `inset(${sides.map((side) => `${side}px`).join(" ")} round ${radius}px)`;

/* The box on the page that shows this photo, if the visitor can see it. */
function visibleThumb(key) {
  return $$(`[data-photo="${key}"]`, viewerGallery).find((thumb) => {
    const { width, height, top, bottom, left, right } = thumb.getBoundingClientRect();
    const onScreen = bottom > 40 && top < innerHeight - 40 && right > 20 && left < innerWidth - 20;
    return width && height && onScreen && getComputedStyle(thumb).visibility === "visible";
  });
}

/* How the large picture has to be moved, scaled and cut to cover its box on the page exactly. */
function insideThumb(thumb, media) {
  const box = thumb.getBoundingClientRect();
  const stage = viewerStage.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = media;

  /* The picture in the box can be enlarged under the mouse, and logos have padding. */
  const picture = $("img, video", thumb);
  const style = getComputedStyle(picture);
  const outer = picture.getBoundingClientRect();
  const padding = parseFloat(style.paddingLeft) * (outer.width / picture.offsetWidth);
  const innerWidth = outer.width - 2 * padding;
  const innerHeight = outer.height - 2 * padding;

  const fit = style.objectFit === "contain" ? Math.min : Math.max;
  const scale = fit(innerWidth / width, innerHeight / height);
  const [alongX, alongY] = style.objectPosition.split(" ").map((value) => parseFloat(value) / 100);
  const left = outer.left + padding + (innerWidth - width * scale) * alongX;
  const top = outer.top + padding + (innerHeight - height * scale) * alongY;
  const right = left + width * scale;
  const bottom = top + height * scale;
  const cut = [box.top - top, right - box.right, bottom - box.bottom, box.left - left];
  return {
    transform: placed({
      x: (left + right) / 2 - (stage.left + stage.width / 2),
      y: (top + bottom) / 2 - (stage.top + stage.height / 2),
      scale,
    }),
    clipPath: roundClip(
      cut.map((side) => Math.max(0, side / scale)),
      parseFloat(getComputedStyle(thumb).borderTopLeftRadius) / scale,
    ),
  };
}

/* Some boxes show their own crop of the photo. That crop lies over the photo and fades while both move. */
function moveCrop(thumb, key, frames, timing) {
  if (!MEDIA[key].thumb) return;
  const crop = new Image();
  crop.src = smallUrl(MEDIA[key].thumb);
  crop.className = "viewer-media";
  const { offsetWidth, offsetHeight } = thumb;
  crop.style.setProperty("--ratio", crop.naturalWidth / crop.naturalHeight || offsetWidth / offsetHeight);
  viewerStage.append(crop);
  move(crop, frames(insideThumb(thumb, crop)), timing).then(() => crop.remove());
}

/* While a photo is open, its box on the page is empty. */
function markOpenThumb(key) {
  $$(".in-viewer").forEach((thumb) => thumb.classList.remove("in-viewer"));
  if (key) visibleThumb(key)?.classList.add("in-viewer");
}

/* Moves from where the element is now, unless the frames say otherwise. Resolves when it is over or cut short. */
function move(element, frames, { duration, delay = 0, ...timing }) {
  if (reducedMotion) duration = delay = 0;
  return element.animate(frames, { fill: "both", ...timing, duration, delay }).finished.catch(() => {});
}

/* ---------- picture and text ---------- */

async function createMedia({ file, title }) {
  const preview = new Image();
  preview.src = smallUrl(file);
  await preview.decode().catch(() => {});
  const media = isVideo(file) ? document.createElement("video") : preview;
  if (isVideo(file))
    Object.assign(media, {
      src: mediaUrl(file),
      poster: preview.src,
      preload: "none",
      muted: true,
      loop: true,
      playsInline: true,
    });
  else media.alt = title;
  media.ariaLabel = title;
  media.draggable = false;
  media.className = "viewer-media";
  media.style.setProperty("--ratio", preview.naturalWidth / preview.naturalHeight || 1.5);
  return media;
}

/* A video goes on from the moment that its box shows. */
function startAt(video, time) {
  video.preload = "auto";
  video.currentTime = time;
  return Promise.race([
    new Promise((resolve) => (video.oncanplay = resolve)),
    new Promise((resolve) => setTimeout(resolve, 300)),
  ]);
}

/* The small copy is shown at once. The original replaces it when it has arrived and the movement is over. */
async function sharpen(media, { file }, movement) {
  if (isVideo(file)) {
    await movement;
    if (!reducedMotion && media === viewerMedia && !viewerClosing) playVideo(media);
    return;
  }
  const original = new Image();
  original.src = mediaUrl(file);
  const loaded = await original.decode().then(
    () => true,
    () => false,
  );
  await movement;
  if (loaded) media.src = original.src;
}

function linkLabel(page) {
  if (page === "lawu") return "See the night on Lawu";
  if (page === "mountains") return "See the mountains";
  return `More about ${ACTIVITIES[page].name}`;
}

function showCaption({ title, caption, page }) {
  $("#dialog-title").textContent = title;
  $("p", viewerCaption).textContent = caption;
  $(".viewer-count").textContent = `${viewerIndex + 1} of ${viewerKeys.length}`;
  $(".viewer-controls").hidden = viewerKeys.length < 2;

  const onItsPage = (page === "lawu" ? "mountains" : page) === currentPage;
  dialogLink.hidden = !page || onItsPage;
  if (dialogLink.hidden) return;
  dialogLink.href = `#/${page}`;
  dialogLink.textContent = linkLabel(page);
}

/* The photo that is `step` places further in the section, which goes round. */
const keyAt = (step) => viewerKeys[(viewerIndex + step + viewerKeys.length) % viewerKeys.length];

function prepareNeighbours() {
  neighbours = {};
  if (viewerKeys.length < 2) return;
  const shown = viewerMedia;
  for (const step of [-1, 1])
    createMedia(MEDIA[keyAt(step)]).then((media) => {
      if (shown === viewerMedia) neighbours[step] = media;
    });
}

/* ---------- open, next, close ---------- */

async function openViewer(thumb) {
  if (dialog.open) return;
  viewerGallery = thumb.closest("[data-gallery]");
  viewerKeys = [...new Set($$("[data-photo]", viewerGallery).map(({ dataset }) => dataset.photo))];
  viewerIndex = viewerKeys.indexOf(thumb.dataset.photo);

  const item = MEDIA[keyAt(0)];
  const media = await createMedia(item);
  const playing = $("video", thumb);
  if (playing?.currentTime && isVideo(item.file)) await startAt(media, playing.currentTime);
  if (dialog.open || !thumb.isConnected) return;
  viewerClosing = false;
  viewerMedia = media;
  viewerStage.replaceChildren(media);
  showCaption(item);
  dialog.showModal();
  history.pushState({ viewer: true }, ""); // so that Back closes the photo

  const start = insideThumb(thumb, media);
  thumb.classList.add("in-viewer");
  move(viewerBackdrop, { opacity: [0, 1] }, { duration: 260 });
  move(viewerUi, { opacity: [0, 1] }, { duration: 240, delay: 160 });
  const resting = { transform: placed(), clipPath: roundClip() };
  sharpen(media, item, move(media, [start, resting], VIEWER.open));
  moveCrop(
    thumb,
    keyAt(0),
    (inside) => [
      { ...inside, opacity: 1 },
      { ...resting, opacity: 0 },
    ],
    VIEWER.open,
  );
  prepareNeighbours();
}

async function showNext(step) {
  if (viewerClosing || viewerKeys.length < 2) return;
  const ready = neighbours[step];
  neighbours = {};
  viewerIndex = viewerKeys.indexOf(keyAt(step));
  const key = keyAt(0);
  const media = ready || (await createMedia(MEDIA[key]));
  if (key !== keyAt(0) || viewerClosing || !dialog.open) return;

  /* The new text can be longer, which leaves less room for a picture.
     So the old picture keeps its size, and the new one starts from where the finger left it. */
  const old = viewerMedia;
  const { offsetLeft, offsetTop, offsetWidth } = old;
  Object.assign(old.style, {
    position: "absolute",
    left: `${offsetLeft}px`,
    top: `${offsetTop}px`,
    width: `${offsetWidth}px`,
  });
  const before = media.isConnected && media.getBoundingClientRect();
  viewerMedia = media;
  media.style.transform = "";
  viewerStage.replaceChildren(old, media);
  showCaption(MEDIA[key]);
  markOpenThumb(key);

  const after = media.getBoundingClientRect();
  const start = before
    ? {
        x: before.left + before.width / 2 - after.left - after.width / 2,
        y: before.top + before.height / 2 - after.top - after.height / 2,
        scale: before.width / after.width,
      }
    : { x: step * innerWidth };
  move(old, { transform: placed({ x: -step * innerWidth }) }, VIEWER.slide).then(() => old.remove());
  sharpen(media, MEDIA[key], move(media, { transform: [placed(start), placed()] }, VIEWER.slide));
  prepareNeighbours();
}

/* `thrown` is the speed of the finger, `from` the place where it let go. */
async function closeViewer({ from, thrown } = {}) {
  if (viewerClosing || !dialog.open) return;
  viewerClosing = true;
  const media = viewerMedia;
  const thumb = visibleThumb(keyAt(0));
  move(viewerBackdrop, { opacity: 0 }, { duration: 280 });
  move(viewerUi, { opacity: 0 }, { duration: 120 });

  if (thrown) {
    markOpenThumb(null);
    if (thumb) $("img, video", thumb).animate({ opacity: [0, 1] }, 300);
    const speed = Math.hypot(thrown.x, thrown.y);
    const distance = innerHeight * 0.6 + media.offsetHeight;
    const end = {
      x: from.x + (thrown.x / speed) * distance,
      y: from.y + (thrown.y / speed) * distance,
      scale: from.scale,
      tilt: clamp(thrown.x * 14, -28, 28),
    };
    const duration = clamp(distance / speed, 220, 460);
    await move(media, { transform: placed(end) }, { duration, easing: "cubic-bezier(.2,.5,.6,1)" });
  } else if (thumb) {
    const { transform, clipPath } = getComputedStyle(media);
    const crop = (inside) => [
      { transform, clipPath, opacity: 0 },
      { ...inside, opacity: 1 },
    ];
    moveCrop(thumb, keyAt(0), crop, VIEWER.close);
    const playing = $("video", thumb);
    if (playing && media.currentTime) playing.currentTime = media.currentTime;
    await move(media, insideThumb(thumb, media), VIEWER.close);
  } else await move(media, { scale: 0.86, opacity: 0 }, VIEWER.close);
  dialog.close();
}

document.addEventListener("click", (event) => {
  const thumb = event.target.closest("[data-photo]");
  if (!thumb) return;
  openedByKeyboard = event.detail === 0;
  openViewer(thumb);
});
document.addEventListener("pointerdown", (event) => {
  const thumb = event.target.closest("[data-photo]");
  if (thumb) new Image().src = smallUrl(MEDIA[thumb.dataset.photo].file);
});

$("#dialog-previous").onclick = () => showNext(-1);
$("#dialog-next").onclick = () => showNext(1);
$("#dialog-close").onclick = () => closeViewer();
dialogLink.onclick = (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return; // opens in a new tab
  event.preventDefault();
  viewerGallery = null;
  location.replace(dialogLink.href); // takes the place of the photo in the history
};
addEventListener("popstate", () => {
  if (!viewerGallery || history.state?.viewer) return;
  const top = scrollY; // the browser would scroll to the section in the address
  requestAnimationFrame(() => scrollTo({ top, behavior: "instant" }));
  closeViewer();
  viewerGallery = null;
});

dialog.oncancel = (event) => {
  event.preventDefault();
  closeViewer();
};
dialog.onclose = () => {
  if (history.state?.viewer) history.back();
  neighbours = {};
  viewerStage.replaceChildren();
  viewerBackdrop.style.opacity = "";
  viewerUi.style.opacity = "";
  for (const part of [viewerBackdrop, viewerUi])
    part.getAnimations().forEach((animation) => animation.cancel());
  markOpenThumb(null);
  if (!openedByKeyboard) document.activeElement?.blur(); // no focus ring after a mouse click
};
dialog.onkeydown = (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  const scrollsPage = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key);
  if (step || scrollsPage) event.preventDefault();
  if (step) showNext(step);
};
/* The page behind the viewer must not scroll. With Ctrl the wheel zooms. */
dialog.addEventListener("wheel", (event) => event.ctrlKey || event.preventDefault(), { passive: false });

/* ---------- drag, swipe and throw ---------- */
{
  let start = null;
  let sideways = false; // decided by the first few pixels
  let dragged = false;
  let from = {}; // where the picture is
  let track = []; // the last moments of the finger, for its speed

  const zoomedIn = () => visualViewport.scale > 1.01;
  const toggleVideo = () => (viewerMedia.paused ? playVideo(viewerMedia) : viewerMedia.pause());

  const remember = ({ clientX: x, clientY: y, timeStamp: time }) => {
    track = [...track, { x, y, time }].filter((moment) => time - moment.time < 90);
  };

  const speedOfFinger = (now) => {
    const first = track[0];
    const last = track.at(-1);
    const time = last.time - first.time;
    if (!time || now - last.time > 80) return { x: 0, y: 0 }; // the finger stopped before it let go
    return { x: (last.x - first.x) / time, y: (last.y - first.y) / time };
  };

  const followSideways = (x) => {
    from = { x };
    viewerMedia.style.transform = placed(from);
    for (const [step, media] of Object.entries(neighbours)) {
      media.style.transform = placed({ x: x + step * innerWidth });
      if (!media.isConnected) viewerStage.append(media);
    }
  };

  const followFreely = (x, y) => {
    const away = Math.min(1, Math.hypot(x, y) / (innerHeight * 0.7));
    from = { x, y, scale: 1 - away * 0.3, tilt: clamp(x / 40, -8, 8) };
    viewerMedia.style.transform = placed(from);
    viewerBackdrop.style.opacity = 1 - away * 0.8;
    viewerUi.style.opacity = 1 - Math.min(1, away * 4);
  };

  /* Everything goes back to its place. */
  const settle = () => {
    viewerBackdrop.style.opacity = "";
    viewerUi.style.opacity = "";
    move(viewerMedia, { transform: placed() }, VIEWER.settle);
    for (const [step, media] of Object.entries(neighbours))
      if (media.isConnected) {
        const back = media.animate({ transform: placed({ x: step * innerWidth }) }, VIEWER.settle);
        back.onfinish = () => media !== viewerMedia && !start && media.remove();
      }
  };

  const giveUp = () => {
    if (start && dragged) settle();
    start = null;
  };

  dialog.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary) return giveUp(); // two fingers zoom
    dragged = false;
    if (event.button || viewerClosing || zoomedIn() || event.target.closest("a, button")) return;
    start = { x: event.clientX, y: event.clientY };
    track = [];
    remember(event);
  });

  dialog.addEventListener("pointermove", (event) => {
    if (!start || !event.isPrimary) return;
    remember(event);
    let x = event.clientX - start.x;
    let y = event.clientY - start.y;
    if (!dragged) {
      if (Math.hypot(x, y) < VIEWER.tapSlop) return;
      dragged = true;
      sideways = Math.abs(x) > 1.5 * Math.abs(y) && viewerKeys.length > 1;
      dialog.setPointerCapture(event.pointerId);
      for (const media of [viewerBackdrop, viewerUi, ...viewerStage.children])
        media.getAnimations().forEach((animation) => animation.cancel());
      start = { x: event.clientX, y: event.clientY }; // so the picture does not jump
      x = y = 0;
    }
    if (sideways) followSideways(x);
    else followFreely(x, y);
  });

  dialog.addEventListener("pointerup", (event) => {
    if (!start || !event.isPrimary) return;
    start = null;
    if (!dragged) return;
    const speed = speedOfFinger(event.timeStamp);
    if (sideways) {
      const flicked = Math.abs(speed.x) > VIEWER.throwSpeed && speed.x * from.x >= 0;
      if (flicked || Math.abs(from.x) > VIEWER.swipeDistance) showNext((from.x || speed.x) < 0 ? 1 : -1);
      else settle();
    } else if (Math.hypot(speed.x, speed.y) > VIEWER.throwSpeed) closeViewer({ from, thrown: speed });
    else if (Math.hypot(from.x, from.y) > VIEWER.throwDistance) closeViewer();
    else settle();
  });

  dialog.addEventListener("pointercancel", giveUp);

  /* A picture that is zoomed in with two fingers can be looked around. */
  visualViewport.addEventListener("resize", () => (dialog.style.touchAction = zoomedIn() ? "auto" : ""));

  /* A click on the picture or its text keeps it open, a click beside them closes the viewer. */
  dialog.addEventListener("click", (event) => {
    if (dragged || event.detail > 1 || event.target.closest("a, button, .viewer-caption, .viewer-controls"))
      return;
    if (!event.target.closest(".viewer-media")) closeViewer();
    else if (viewerMedia.tagName === "VIDEO") toggleVideo();
  });
}
