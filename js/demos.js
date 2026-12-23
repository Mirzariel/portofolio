/* Small demos inside the project cards and activity pages.
   Each demo has a question, its markup, and start(root), which makes it work. */

const showResult = (root, { title, text }) => {
  $(".result b", root).textContent = title;
  $(".result p", root).textContent = text;
};

const pressOnly = (buttons, isPressed) =>
  buttons.forEach((button) => button.setAttribute("aria-pressed", isPressed(button)));

/* Shows the answer by itself, unless the visitor has already touched the demo. */
function answerWhenSeen(root, answer) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setTimeout(() => root.isConnected && !root.touched && answer(), reducedMotion ? 0 : 2600);
    },
    { threshold: 0.7 },
  );
  observer.observe(root);
}

/* Repeats until the demo leaves the page; waits while it is hidden or paused. */
function repeat(root, milliseconds, action) {
  const timer = setInterval(() => {
    if (!root.isConnected) clearInterval(timer);
    else if ((motionOn || root.touched) && root.offsetParent) action();
  }, milliseconds);
}

/* Calls action(elapsed milliseconds) for every frame until the demo leaves the page. */
function everyFrame(root, action) {
  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    if (!root.isConnected) return;
    if (root.offsetParent) action(Math.min(60, now - last));
    last = now;
    requestAnimationFrame(frame);
  });
}

const valueSwitch = (label, options) => `
  <div class="choice"><span>${label}</span><span class="segmented">
    ${options.map(([value, text]) => `<button data-value="${value}">${text}</button>`).join("")}
  </span></div>`;

/* ---------- AURORA ---------- */

const auroraDemo = {
  title: "Why did every message get lost?",
  question:
    "A streetlight sends a long message in pieces, with a pause between them. How long should the receiver wait? Try both.",
  markup: () => `
    <div class="timeline" aria-hidden="true">
      <div><i>Piece</i><em>675 ms pause</em><i>Next</i></div>
      <div><b>Gives up</b><u></u></div>
    </div>
    ${valueSwitch("Let the receiver wait", [
      [600, "600 ms"],
      [1000, "1,000 ms"],
    ])}
    <div class="dots" aria-hidden="true">
      ${Array.from({ length: 120 }, (_, i) => `<s style="--index:${i}"></s>`).join("")}
    </div>`,
  start(root) {
    const buttons = $$("[data-value]", root);
    const listenFor = (milliseconds) => {
      pressOnly(buttons, (button) => +button.dataset.value === milliseconds);
      root.classList.toggle("ok", milliseconds === 1000);
      $(".timeline u", root).textContent = `Listens ${milliseconds.toLocaleString("en-US")} ms`;
      showResult(root, LISTENING_RESULTS[milliseconds]);
    };
    buttons.forEach((button) => {
      button.onclick = () => {
        root.touched = true;
        listenFor(+button.dataset.value);
      };
    });
    listenFor(600);
    answerWhenSeen(root, () => listenFor(1000));
  },
};

/* ---------- CardioGuard ---------- */

const PACE_SCALE = { min: 80, width: 60 }; // presses per minute shown on the scale
const pacePosition = (pace) => ((pace - PACE_SCALE.min) / PACE_SCALE.width) * 100;

const paceResult = (pace) => {
  if (pace < 100)
    return {
      title: "Too slow",
      text: "Press a little faster. The vest had to hold this pace without getting tired.",
    };
  if (pace > 120)
    return { title: "Too fast", text: "Slow down a little. The heart needs time to fill between presses." };
  return {
    title: "You are on pace",
    text: "Now imagine holding it until the ambulance arrives. That is the vest's job.",
  };
};

const cardioguardDemo = {
  title: "Can you keep up with the vest?",
  question: "In a cardiac arrest, the chest needs 100 to 120 presses a minute. Tap the button at that pace.",
  markup: () => `
    <div class="beat"><button>Press</button><div><b>0</b><span>presses a minute</span></div></div>
    <div class="pace-scale" aria-hidden="true">
      <i style="left:50%">100 to 120</i><em></em>
      ${VEST_RUNS.map((pace) => `<s style="left:${pacePosition(pace)}%"></s>`).join("")}<u></u>
    </div>`,
  start(root) {
    const button = $(".beat button", root);
    const reading = $(".beat b", root);
    const marker = $(".pace-scale u", root);
    let presses = [];

    showResult(root, {
      title: "The vest did it three times",
      text: `The pink dots are its runs on a training mannequin: ${VEST_RUNS.slice(0, 2).join(", ")} and ${VEST_RUNS[2]} presses a minute.`,
    });

    button.onclick = () => {
      const now = performance.now();
      if (now - presses.at(-1) > 2000) presses = [];
      presses = [...presses, now].slice(-9);
      if (presses.length < 4) {
        reading.textContent = "…";
        if (presses.length === 1)
          showResult(root, { title: "Keep going", text: "Four presses are enough to measure your pace." });
        return;
      }
      const pace = Math.round((60000 * (presses.length - 1)) / (now - presses[0]));
      const result = paceResult(pace);
      reading.textContent = pace;
      marker.classList.add("on");
      marker.style.left = `${clamp(pacePosition(pace), 1, 99)}%`;
      if ($(".result b", root).textContent !== result.title) showResult(root, result);
    };

    /* The button beats at the pace of the vest until the visitor starts pressing. */
    if (!reducedMotion)
      repeat(root, 60000 / VEST_RUNS[0], () => {
        if (presses.length) return;
        button.classList.add("down");
        setTimeout(() => button.classList.remove("down"), 130);
      });
  },
};

/* ---------- FPGA ---------- */

/* Seven-segment letters: which of the segments a to g are lit, and the shape of each segment. */
const LETTER_SEGMENTS = {
  H: "bcefg",
  E: "adefg",
  L: "def",
  O: "abcdef",
  F: "aefg",
  P: "abefg",
  G: "acdef",
  A: "abcefg",
  " ": "",
};
const SEGMENT_SHAPES = {
  a: "M8 2h24l-5 7H13z",
  b: "M38 6v27l-3 2-4-4V12z",
  c: "M38 66V39l-3-2-4 4v19z",
  d: "M8 70h24l-5-7H13z",
  e: "M2 66V39l3-2 4 4v19z",
  f: "M2 6v27l3 2 4-4V12z",
  g: "M9 32.5h22l4 3.5-4 3.5H9L5 36z",
};
const segmentPaths = Object.entries(SEGMENT_SHAPES)
  .map(([name, shape]) => `<path data-segment="${name}" d="${shape}"/>`)
  .join("");

const fpgaDemo = {
  title: "Why did the display freeze?",
  question:
    "In simulation the text moved. On the real board it stood still. Change the speed of the data line and see.",
  markup: () => `
    <div class="display" aria-hidden="true"><svg viewBox="0 0 396 72">
      ${Array.from({ length: 8 }, (_, i) => `<g transform="translate(${i * 50 + 3} 0) skewX(-4)">${segmentPaths}</g>`).join("")}
    </svg></div>
    ${valueSwitch("Data line", [
      [750, "750 kHz"],
      [85, "85 kHz"],
    ])}
    <div class="keys" role="group" aria-label="Keys on the board">
      <button data-direction="1">Move left</button>
      <button data-direction="-1">Move right</button>
      <button data-direction="0">Pause</button>
    </div>`,
  start(root) {
    const TEXT = "HELLO FPGA    ";
    const digits = $$(".display g", root);
    const speeds = $$("[data-value]", root);
    const keys = $$("[data-direction]", root);
    let works = false;
    let direction = 1;
    let offset = 0;

    const draw = () =>
      digits.forEach((digit, i) => {
        const letter = TEXT.at((offset + i) % TEXT.length);
        $$("path", digit).forEach((path) =>
          path.classList.toggle("on", LETTER_SEGMENTS[letter].includes(path.dataset.segment)),
        );
      });
    const move = (newDirection) => {
      direction = newDirection;
      pressOnly(keys, (key) => works && +key.dataset.direction === direction);
    };
    const setSpeed = (kilohertz) => {
      works = kilohertz === 85;
      pressOnly(speeds, (button) => +button.dataset.value === kilohertz);
      keys.forEach((key) => (key.disabled = !works));
      showResult(root, DATA_LINE_RESULTS[kilohertz]);
      move(1);
    };

    speeds.forEach((button) => {
      button.onclick = () => {
        root.touched = true;
        setSpeed(+button.dataset.value);
      };
    });
    keys.forEach((key) => {
      key.onclick = () => {
        root.touched = true;
        move(+key.dataset.direction);
      };
    });

    setSpeed(750);
    draw();
    if (!reducedMotion) answerWhenSeen(root, () => setSpeed(85));
    repeat(root, 340, () => {
      if (!works || !direction) return;
      offset += direction;
      draw();
    });
  },
};

/* ---------- Folio ---------- */

const folioDemo = {
  title: "Can an app tidy your photos safely?",
  question: "Folio always shows its plan first. Two of these photos are the same. See what it wants to do.",
  markup: () => `
    <div class="shots">
      ${FOLIO_PHOTOS.map(({ file, year }) => `<figure data-year="${year}"><img src="img/${file}" alt=""><figcaption>${year || "Copy"}</figcaption></figure>`).join("")}
      <h4>2025</h4><h4>2026</h4><h4>Bin</h4>
    </div>
    <button class="demo-button"></button>`,
  start(root) {
    const PHOTO_STEP = 15.6; // percent of the width
    const FOLDER_GAP = 3.1;
    const photos = $$(".shots figure", root);
    const headings = $$(".shots h4", root);
    const button = $(".demo-button", root);
    let step = 0;

    const lineUp = () => photos.forEach((photo, i) => (photo.style.left = `${i * 17}%`));
    const sortIntoFolders = () => {
      let placed = 0;
      ["2025", "2026", ""].forEach((year, folder) => {
        const inFolder = photos.filter((photo) => photo.dataset.year === year);
        const left = placed * PHOTO_STEP + folder * FOLDER_GAP;
        headings[folder].style.left = `${left}%`;
        headings[folder].style.width = `${inFolder.length * PHOTO_STEP - 0.6}%`;
        inFolder.forEach((photo, i) => (photo.style.left = `${left + i * PHOTO_STEP}%`));
        placed += inFolder.length;
      });
    };
    const show = () => {
      root.classList.toggle("step-1", step === 1);
      root.classList.toggle("step-2", step === 2);
      button.textContent = FOLIO_STEPS[step].button;
      showResult(root, FOLIO_STEPS[step]);
      if (step === 2) sortIntoFolders();
      else lineUp();
    };

    button.onclick = () => {
      step = (step + 1) % FOLIO_STEPS.length;
      show();
    };
    show();
  },
};

/* ---------- Bimasakti: brake system plausibility device ---------- */

const bspdDemo = {
  title: "When should a race car stop itself?",
  question: "Press both pedals and keep them pressed for more than a second.",
  markup: () => `
    <div class="pedals">
      <button aria-pressed="false">Brake<small></small></button>
      <button aria-pressed="false">Throttle<small></small></button>
      <div class="timer" aria-hidden="true">
        <svg viewBox="0 0 140 140">
          <circle cx="70" cy="70" r="60" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="10"/>
          <circle class="arc" cx="70" cy="70" r="60" fill="none" stroke="#ffbf47" stroke-width="10" pathLength="100" stroke-dasharray="0 100"/>
        </svg><span>0.0 s</span>
      </div>
      <div class="engine"><span>Engine</span><small></small></div>
    </div>
    <button class="demo-button">Switch the car off and on</button>`,
  start(root) {
    const LIMIT = 1000; // milliseconds, from Formula SAE 2024
    const [brake, throttle] = $$(".pedals button", root);
    const engine = $(".engine", root);
    const restart = $(".demo-button", root);
    const pressed = { brake: false, throttle: false };
    let held = 0;
    let stopped = false;

    const result = () => {
      if (stopped)
        return {
          title: "The circuit stopped the engine",
          text: "Letting go of a pedal does not bring it back. The car has to be switched off and on.",
        };
      if (pressed.brake && pressed.throttle)
        return { title: "Counting", text: "Both pedals are pressed. A short overlap is still forgiven." };
      return {
        title: "The engine runs",
        text:
          pressed.brake || pressed.throttle
            ? "One pedal at a time is normal driving."
            : "An illustration of the rule, with the one-second limit from Formula SAE 2024.",
      };
    };
    const show = () => {
      brake.setAttribute("aria-pressed", pressed.brake);
      throttle.setAttribute("aria-pressed", pressed.throttle);
      $("small", brake).textContent = pressed.brake ? "Pressed hard" : "Not pressed";
      $("small", throttle).textContent = pressed.throttle ? "40% open" : "Closed";
      $("small", engine).textContent = stopped ? "Stopped" : "Running";
      engine.classList.toggle("off", stopped);
      restart.disabled = !stopped;
      showResult(root, result());
    };

    brake.onclick = () => {
      pressed.brake = !pressed.brake;
      show();
    };
    throttle.onclick = () => {
      pressed.throttle = !pressed.throttle;
      show();
    };
    restart.onclick = () => {
      stopped = pressed.brake = pressed.throttle = false;
      held = 0;
      show();
      brake.focus({ preventScroll: true });
    };

    show();
    everyFrame(root, (elapsed) => {
      if (stopped) return;
      held = pressed.brake && pressed.throttle ? held + elapsed : 0;
      if (held > LIMIT) {
        stopped = true;
        show();
      }
      const progress = Math.min(1, held / LIMIT);
      $(".arc", root).setAttribute("stroke-dasharray", `${progress * 100} 100`);
      $(".timer span", root).textContent = `${progress.toFixed(1)} s`;
    });
  },
};

/* ---------- Semar: motor speed ---------- */

/* Six periods of a square wave that is high for `duty` percent of the time. */
function squareWave(duty) {
  if (duty === 0) return "M0 114H600";
  if (duty === 100) return "M0 114V6H600V114";
  return Array.from({ length: 6 }, (_, i) => {
    const start = i * 100;
    return `M${start} 114V6H${start + duty}V114H${start + 100}`;
  }).join("");
}

const motorDemo = {
  title: "How do you slow a motor down?",
  question:
    "The controller switches the motor on and off, faster than you can see. The knob only changes how long it stays on.",
  markup: () => `
    <div class="motor">
      <svg class="wheel" viewBox="-60 -60 120 120" aria-hidden="true">
        <circle r="56" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="7"/>
        <g>${[0, 60, 120, 180, 240, 300].map((angle) => `<path d="M0-12V-49" transform="rotate(${angle})" stroke="${angle ? "#fff" : "#ffbf47"}" stroke-width="8" stroke-linecap="round"/>`).join("")}</g>
        <circle r="13" fill="#fff"/>
      </svg>
      <svg class="wave" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#ffbf47" fill-opacity=".22" stroke="#ffbf47" stroke-width="4" vector-effect="non-scaling-stroke"/>
      </svg>
    </div>
    <label class="knob">Turn the knob<input type="range" min="0" max="100" value="30"></label>`,
  start(root) {
    const SUPPLY = 12; // volts
    const knob = $("input", root);
    const wheel = $(".wheel g", root);
    let angle = 0;

    const show = () => {
      const duty = +knob.value;
      $(".wave path", root).setAttribute("d", squareWave(duty));
      knob.setAttribute("aria-valuetext", `${duty}% on`);
      const title = { 0: "The motor is off", 100: "Always on" }[duty] || `On for ${duty}% of the time`;
      const volts = ((duty / 100) * SUPPLY).toFixed(1);
      showResult(root, { title, text: `On average the motor gets about ${volts} of its ${SUPPLY} volts.` });
    };
    knob.oninput = show;
    show();

    if (!reducedMotion)
      everyFrame(root, (elapsed) => {
        if (!motionOn) return;
        angle = (angle + knob.value * elapsed * 0.0054) % 360;
        wheel.setAttribute("transform", `rotate(${angle})`);
      });
  },
};

/* ---------- */

const DEMOS = {
  aurora: auroraDemo,
  cardioguard: cardioguardDemo,
  fpga: fpgaDemo,
  folio: folioDemo,
  bspd: bspdDemo,
  motor: motorDemo,
};

const demoCard = (id, className = "") => {
  const { title, question, markup } = DEMOS[id];
  return `
    <article class="${className} demo demo-${id}" data-demo="${id}">
      <div><h3>${title}</h3><p class="question">${question}</p></div>
      ${markup()}
      <div class="result" aria-live="polite"><b></b><p></p></div>
    </article>`;
};

const startDemos = (root) => $$(".demo", root).forEach((demo) => DEMOS[demo.dataset.demo].start(demo));
