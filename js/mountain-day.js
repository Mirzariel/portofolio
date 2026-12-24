/* "Same person, ten mountains": the row of photos, and the day of one climb along its trail.
   The sky follows the time of day, the trail follows the altitude recorded by the phone. */

const phoneLayout = matchMedia("(max-width: 900px)");

const clockTime = (minutes) => {
  const rounded = Math.round(minutes) % 1440;
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(rounded / 60))}:${pad(rounded % 60)}`;
};

const mixColors = (from, to, amount) => {
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const end = channels(to);
  return `rgb(${channels(from).map((value, i) => Math.round(lerp(value, end[i], amount)))})`;
};

/* A smooth curve through the points that never rises above or dips below them (monotone cubic). */
function smoothCurve(points) {
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangents = points.map((_, i) => {
    const before = slopes[i - 1];
    const after = slopes[i];
    if (before === undefined || after === undefined || before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points.at(-1)[0]) return points.at(-1)[1];
    const i = points.findIndex(([pointX]) => pointX >= x);
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const width = x1 - x0;
    const u = (x - x0) / width;
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * y0 +
      (u3 - 2 * u2 + u) * width * tangents[i - 1] +
      (3 * u2 - 2 * u3) * y1 +
      (u3 - u2) * width * tangents[i]
    );
  };
}

/* Height of the trail (0 is the top of the sky, 1 the bottom) at a position counted in photos. */
function trailCurve({ photos, altitudes }) {
  const FLAT = 0.8;
  const HIGHEST = 0.38;
  const LOWEST = 0.84;
  const last = photos.length - 1;
  if (!altitudes)
    return smoothCurve([
      [0, FLAT],
      [last, FLAT],
    ]);

  const times = photos.map(([minutes]) => minutes);
  const positionAt = (minutes) => {
    let i = 1;
    while (i < last && times[i] < minutes) i++;
    const span = times[i] - times[i - 1];
    return i - 1 + (span ? (minutes - times[i - 1]) / span : 1);
  };
  const altitudeAt = (minutes) => {
    if (minutes <= altitudes[0][0]) return altitudes[0][1];
    if (minutes >= altitudes.at(-1)[0]) return altitudes.at(-1)[1];
    const i = altitudes.findIndex(([time]) => time >= minutes);
    const [t0, a0] = altitudes[i - 1];
    const [t1, a1] = altitudes[i];
    return lerp(a0, a1, (minutes - t0) / (t1 - t0));
  };

  const points = times.map((minutes, i) => [i, altitudeAt(minutes)]);
  for (const [minutes, altitude] of altitudes) {
    if (minutes <= times[0] || minutes >= times[last]) continue;
    const position = positionAt(minutes);
    if (points.every(([x]) => Math.abs(x - position) > 0.16)) points.push([position, altitude]);
  }
  points.sort((a, b) => a[0] - b[0]);

  const heights = points.map(([, altitude]) => altitude);
  const top = Math.max(...heights);
  let bottom = Math.min(...heights);
  if (top - bottom < 300) bottom = top - 450; // a short climb must not look like a high one
  return smoothCurve(points.map(([x, a]) => [x, lerp(LOWEST, HIGHEST, (a - bottom) / (top - bottom))]));
}

const mountainDay = (() => {
  const DWELL = 2500; // milliseconds at each photo
  const GLIDE = 1500; // milliseconds from photo to photo
  const EDGE = 20; // free space beside the trail on a wide screen

  const strips = $(".strips");
  const phoneSlot = $(".climb-slot");
  const dialogOrder = $(".climb-order");
  const sky = $(".day-sky");
  const stars = $(".stars", sky);
  const sun = $(".sun", sky);
  const trail = $(".trail", sky);
  const slider = $(".trail-handle", sky);
  const timeBubble = $("b", slider);
  const dot = $("i", slider);
  const thumbList = $(".day ol");
  const walkButton = $(".walk-button");

  const panel = document.createElement("div");
  panel.className = "climb";
  panel.innerHTML = `
    <div class="backdrop"></div>
    <div class="frame"><button class="photo"><img alt=""></button></div>
    <div class="text"><h3></h3><div class="climb-choice"></div><small></small><p></p><div class="moment"><b></b><span></span></div></div>`;
  const climbChoice = $(".climb-choice", panel);
  const photoFrame = $(".photo", panel);
  const photoImage = $("img", photoFrame);

  let selected = -1; // which mountain
  let photos = [];
  let photo = -1; // which photo of the day is shown
  let position = 0; // where the dot is, counted in photos
  let heightAt = () => 0;
  let width = 0;
  let height = 0;

  let walking = !reducedMotion;
  let arrived = false; // the walk has reached the last photo
  let glide = null; // the running movement of the dot
  let waited = 0;
  let inView = false;
  let dragging = false;

  const lastPhoto = () => photos.length - 1;
  const timeOf = (i) => photos[i][0];
  const mediaOf = (i) => MEDIA[photos[i][1]];
  const thumbUrl = (key) => smallUrl(thumbFile(key));

  /* The dot stands above the middle of its thumbnail. */
  const edge = () => (phoneLayout.matches ? 0 : EDGE);
  const toX = (at) => edge() + ((at + 0.5) / photos.length) * (width - 2 * edge());
  const fromX = (x) => ((x - edge()) / (width - 2 * edge())) * photos.length - 0.5;

  /* ---------- drawing ---------- */

  function distantHills(random, y, size) {
    const waves = Array.from({ length: 3 }, () => ({ phase: random() * 6.3, stretch: 0.6 + random() }));
    const wave = (i, frequency, x) => Math.sin(x * frequency * waves[i].stretch + waves[i].phase);
    const points = Array.from({ length: 81 }, (_, i) => {
      const x = i / 80;
      const rise = 0.55 * wave(0, 5, x) + 0.3 * wave(1, 12, x) + 0.1 * wave(2, 27, x);
      return `${(x * width).toFixed(1)} ${(height * (y - size * rise)).toFixed(1)}`;
    });
    return `M0 ${height}L${points.join("L")}L${width} ${height}Z`;
  }

  function trailMarks() {
    return photos
      .map((_, i) => {
        const x = toX(i);
        const y = heightAt(i) * height;
        const line = `<path d="M${x} ${y}V${height}" stroke="#fff" stroke-opacity=".2" stroke-width="2"/>`;
        return `${phoneLayout.matches ? "" : line}<circle cx="${x}" cy="${y}" r="6.5" fill="#fff"/>`;
      })
      .join("");
  }

  function drawTrail() {
    const random = seededRandom(selected * 97 + 13);
    for (let i = 0; i < 4; i++) random(); // the first numbers are too alike between mountains
    const points = Array.from({ length: 201 }, (_, i) => {
      const at = -0.5 + (i / 200) * photos.length;
      const x = i === 0 ? 0 : i === 200 ? width : toX(at).toFixed(1);
      return `${x} ${(heightAt(at) * height).toFixed(1)}`;
    }).join("L");
    trail.setAttribute("viewBox", `0 0 ${width} ${height}`);
    trail.innerHTML = `
      <path d="${distantHills(random, 0.56, 0.13)}" fill="#0b1826" fill-opacity=".22"/>
      <path d="${distantHills(random, 0.72, 0.1)}" fill="#0b1826" fill-opacity=".34"/>
      <path d="M0 ${height + 1}L${points}L${width} ${height + 1}Z" fill="#13222f"/>
      <path d="M${points}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/>
      <clipPath id="walked"><rect width="0" height="${height}"/></clipPath>
      <path d="M${points}" clip-path="url(#walked)" fill="none" stroke="#ffbf47" stroke-width="5" stroke-linecap="round"/>
      ${trailMarks()}`;
  }

  function drawStars() {
    const random = seededRandom(11);
    stars.setAttribute("viewBox", `0 0 ${width} ${height}`);
    stars.innerHTML = Array.from({ length: Math.floor(width / 9) }, () => {
      const x = (random() * width).toFixed(1);
      const y = (random() * height * 0.8).toFixed(1);
      const radius = (0.5 + random() * random() * 1.3).toFixed(2);
      const color = random() > 0.8 ? "#ffe2be" : "#e2ecff";
      return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}" fill-opacity="${(0.3 + random() * 0.7).toFixed(2)}"/>`;
    }).join("");
  }

  function draw() {
    width = sky.clientWidth;
    height = sky.clientHeight;
    if (!width || selected < 0) return;
    drawTrail();
    drawStars();
    moveTo(position);
  }

  function paintSky(minutes) {
    const time = minutes % 1440;
    const next = SKY.findIndex(([start], i) => i > 0 && start >= time);
    const [t0, top0, bottom0, stars0] = SKY[next - 1];
    const [t1, top1, bottom1, stars1] = SKY[next];
    const amount = (time - t0) / (t1 - t0);
    sky.style.background = `linear-gradient(${mixColors(top0, top1, amount)},${mixColors(bottom0, bottom1, amount)})`;
    stars.style.opacity = lerp(stars0, stars1, amount);

    /* The sun rises at 05:36 and is up for 12.2 hours. */
    const daylight = (time / 60 - 5.6) / 12.2;
    const isUp = daylight > 0 && daylight < 1;
    sun.style.left = `${6 + 88 * daylight}%`;
    sun.style.top = `${isUp ? height * (0.92 - 0.7 * Math.sin(daylight * Math.PI)) : height * 2}px`;
  }

  /* Moves the dot, and with it the walked part of the trail and the time of day. */
  function moveTo(newPosition) {
    position = clamp(newPosition, 0, lastPhoto());
    if (!width) return;
    const from = Math.min(Math.floor(position), lastPhoto() - 1);
    const minutes = lerp(timeOf(from), timeOf(from + 1), position - from);
    const x = toX(position);
    const y = heightAt(position) * height;
    paintSky(minutes);
    $("#walked rect").setAttribute("width", x);
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    timeBubble.style.left = `${clamp(x, 44, width - 44)}px`;
    timeBubble.style.top = `${Math.max(38, y - 27)}px`;
    timeBubble.textContent = clockTime(minutes);
    $$("li", thumbList).forEach((item, i) => item.classList.toggle("passed", i <= position + 0.02));
  }

  /* ---------- photo ---------- */

  function showPhoto(i) {
    if (i === photo) return;
    photo = i;
    const [minutes, key] = photos[i];
    const { file, title } = MEDIA[key];
    const nextDay = minutes >= 1440 && timeOf(0) < 1440;

    photoFrame.dataset.photo = key;
    photoFrame.setAttribute("aria-label", `Open picture: ${title}`);
    const image = new Image();
    image.src = mediaUrl(file);
    image
      .decode()
      .catch(() => {})
      .then(() => {
        if (photos[photo][1] !== key) return; // another photo was chosen meanwhile
        photoImage.classList.remove("fade-in");
        photoImage.offsetWidth; // restarts the animation
        photoImage.src = image.src;
        photoImage.alt = title;
        photoImage.classList.add("fade-in");
      });

    $(".backdrop", panel).style.backgroundImage = `url("${thumbUrl(key)}")`;
    $(".moment b", panel).textContent = clockTime(minutes);
    $(".moment span", panel).textContent = title + (nextDay ? ", the next day" : "");
    $$("button", thumbList).forEach((button, j) => button.setAttribute("aria-pressed", j === i));
    slider.setAttribute("aria-valuenow", i + 1);
    slider.setAttribute("aria-valuetext", `${clockTime(minutes)}, ${title}`);
    if (i < lastPhoto()) new Image().src = mediaUrl(mediaOf(i + 1).file);
  }

  /* ---------- walking ---------- */

  const ICONS = {
    pause: `<svg viewBox="0 0 18 18" fill="#fff"><rect x="3" y="2" width="4" height="14" rx="1.5"/><rect x="11" y="2" width="4" height="14" rx="1.5"/></svg>`,
    play: `<svg viewBox="0 0 18 18" fill="#fff"><path d="M4 2.6v12.8c0 .8.9 1.3 1.6.8l9.6-6.4c.6-.4.6-1.2 0-1.6L5.6 1.8C4.9 1.3 4 1.8 4 2.6z"/></svg>`,
  };

  function setWalking(on) {
    walking = on;
    waited = 0;
    walkButton.innerHTML = on
      ? `${ICONS.pause}Pause`
      : `${ICONS.play}${arrived ? "Walk it again" : "Walk this day"}`;
  }

  /* While walking, the photo changes halfway; after a click it changes at once. */
  function glideTo(target, duration, { photoFirst = true } = {}) {
    const i = clamp(target, 0, lastPhoto());
    arrived = false;
    waited = 0;
    if (photoFirst || reducedMotion) showPhoto(i);
    if (reducedMotion) moveTo(i);
    else glide = { from: position, to: i, elapsed: 0, duration };
  }

  function continueGlide(elapsed) {
    glide.elapsed += elapsed;
    const progress = Math.min(1, glide.elapsed / glide.duration);
    moveTo(lerp(glide.from, glide.to, progress * progress * (3 - 2 * progress)));
    if (walking) showPhoto(Math.round(position));
    if (progress === 1) glide = null;
  }

  function startAgain() {
    glide = null;
    arrived = false;
    showPhoto(0);
    moveTo(0);
    waited = 0;
  }

  let hasWalked = false; // at least one step since this mountain was opened
  function walkOn(elapsed) {
    waited += elapsed;
    if (waited < DWELL) return;
    if (photo < lastPhoto()) {
      hasWalked = true;
      glideTo(photo + 1, GLIDE, { photoFirst: false });
    } else if (hasWalked) {
      arrived = true;
      setWalking(false);
    } else startAgain(); // opened on its last photo
  }

  let lastFrame = 0;
  requestAnimationFrame(function frame(now) {
    const elapsed = Math.min(60, now - lastFrame);
    lastFrame = now;
    if (selected >= 0 && inView) {
      if (glide) continueGlide(elapsed);
      else if (walking && !dragging && !dialog.open) walkOn(elapsed);
    }
    requestAnimationFrame(frame);
  });

  walkButton.onclick = () => {
    const fromStart = !walking && photo === lastPhoto();
    setWalking(!walking);
    if (!walking) return;
    if (fromStart) startAgain();
    else waited = DWELL; // go at once
  };
  photoFrame.addEventListener("click", () => setWalking(false));

  /* ---------- slider ---------- */

  let touchStart = null;

  function startDrag(event) {
    dragging = true;
    glide = null;
    setWalking(false);
    slider.setPointerCapture(event.pointerId);
    drag(event);
  }
  function drag(event) {
    moveTo(fromX(event.clientX - slider.getBoundingClientRect().left));
    showPhoto(Math.round(position));
  }
  function endDrag() {
    touchStart = null;
    if (!dragging) return;
    dragging = false;
    glideTo(Math.round(position), 260);
  }

  /* A finger may only be scrolling the page, so it has to tap or move sideways first. */
  slider.onpointerdown = (event) => {
    if (event.button) return;
    if (event.pointerType === "touch") touchStart = event.clientX;
    else startDrag(event);
  };
  slider.onpointermove = (event) => {
    if (dragging) drag(event);
    else if (touchStart !== null && Math.abs(event.clientX - touchStart) > 6) startDrag(event);
  };
  slider.onpointerup = (event) => {
    if (touchStart !== null && !dragging) startDrag(event);
    endDrag();
  };
  slider.onpointercancel = endDrag;

  slider.onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = {
      ArrowRight: photo + 1,
      ArrowUp: photo + 1,
      ArrowLeft: photo - 1,
      ArrowDown: photo - 1,
      Home: 0,
      End: lastPhoto(),
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setWalking(false);
    glideTo(target, 450);
  };

  thumbList.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    setWalking(false);
    glideTo(+button.dataset.index, 650);
  });

  /* ---------- choosing a mountain ---------- */

  const yearOf = ({ date }) => date.match(/20\d\d/)[0];
  strips.innerHTML = MOUNTAINS.map((mountain, i) => {
    const newYear = i === 0 || yearOf(mountain) !== yearOf(MOUNTAINS[i - 1]);
    return `
      <div class="strip"><button aria-label="${mountain.name}, ${mountain.date}" data-index="${i}">
        <img src="${smallUrl(MEDIA[mountain.portrait].file)}" alt="" loading="lazy" style="object-position:${mountain.portraitCrop}">
        ${newYear ? `<i>${yearOf(mountain)}</i>` : ""}<b>${mountain.name}</b>
      </button></div>`;
  }).join("");

  /* On a wide screen the panel opens inside its strip, on a phone below all strips. */
  const placePanel = () => (phoneLayout.matches ? phoneSlot : strips.children[selected]).append(panel);

  phoneLayout.addEventListener("change", () => {
    if (selected < 0) return;
    placePanel();
    draw();
  });
  new ResizeObserver(draw).observe(sky);
  new IntersectionObserver(([entry]) => (inView = entry.isIntersecting), { threshold: 0.4 }).observe(sky);

  climbChoice.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) openClimb(+button.dataset.index);
  });

  /* Shows one day on the selected mountain. */
  function openClimb(number) {
    const mountain = MOUNTAINS[selected];
    const climb = mountain.climbs ? mountain.climbs[number] : mountain;
    photos = climb.photos;
    photo = -1;
    glide = null;
    hasWalked = false;
    if (arrived) walking = true; // the last walk ended by itself, so this one starts
    arrived = false;

    $$("button", climbChoice).forEach((button, i) => button.setAttribute("aria-pressed", i === number));
    $("small", panel).textContent = `${climb.date}, ${metres(mountain.height)} metres`;
    $("p", panel).textContent = climb.story;
    dialogOrder.innerHTML = photos.map(([, key]) => `<i data-photo="${key}"></i>`).join("");

    thumbList.style.gridTemplateColumns = `repeat(${photos.length},1fr)`;
    thumbList.innerHTML = photos
      .map(([minutes, key], i) => {
        const crop = TRAIL_CROPS[key] ? `style="object-position:${TRAIL_CROPS[key]}"` : "";
        return `
          <li><button data-index="${i}" aria-label="${clockTime(minutes)}, ${MEDIA[key].title}">
            <img src="${thumbUrl(key)}" alt="" ${crop}><span>${clockTime(minutes)}</span>
          </button></li>`;
      })
      .join("");
    slider.setAttribute("aria-valuemax", photos.length);

    heightAt = trailCurve(climb);
    position = photos.findIndex(([, key]) => key === climb.portrait);
    showPhoto(position);
    draw();
    setWalking(walking);
  }

  return function open(index) {
    if (index === selected) return;
    const { name, climbs = [] } = MOUNTAINS[index];
    selected = index;
    [...strips.children].forEach((strip, i) => {
      strip.classList.toggle("on", i === index);
      $("button", strip).setAttribute("aria-pressed", i === index);
    });
    placePanel();
    panel.style.animation = "none";
    panel.offsetWidth; // restarts the animation
    panel.style.animation = "";
    $("h3", panel).textContent = name;
    climbChoice.hidden = !climbs.length;
    climbChoice.innerHTML =
      "<span>Climb</span>" +
      climbs.map(({ date }, i) => `<button data-index="${i}" aria-label="Climb ${i + 1}, ${date}">${i + 1}</button>`).join("");
    openClimb(0);
  };
})();

/* ---------- the ridge and the row of photos choose together ---------- */

function openMountain(index) {
  selectPeak(index);
  mountainDay(index);
}

function chooseMountain(index) {
  openMountain(index);
  history.replaceState(null, "", `#/mountains/${MOUNTAINS[index].id}`);
}

const scrollToClimbs = (behavior) => $("#climbs .section-head").scrollIntoView({ behavior });

mountainRidge.addEventListener("click", (event) => {
  const peak = event.target.closest("[data-index]");
  if (!peak) return;
  chooseMountain(+peak.dataset.index);
  scrollToClimbs(reducedMotion ? "instant" : "smooth");
});
$(".strips").addEventListener("click", (event) => {
  const strip = event.target.closest(".strip > button");
  if (!strip) return;
  chooseMountain(+strip.dataset.index);
  centerPeak(+strip.dataset.index);
});
