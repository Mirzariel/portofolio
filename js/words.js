/* "More than one word": pick a word, or drag it into the sentence, and the panel shows what is behind it.
   Until the visitor touches the panel, the words take turns. */

const wordSection = $("#me .panel");
const wordPanel = $(".word-panel");
const wordSlot = $(".slot");
const wordList = $(".words");

/* Links in the panel that do not lead to an activity. */
const OTHER_LINKS = {
  mountains: { label: "Nine mountains", photo: "ggede", href: "#/mountains" },
  lawu: { label: "One night on Lawu", photo: "l3", href: "#/lawu" },
  photos: { label: "My photographs", photo: "fawan", href: "#photos" },
};

function wordLink(id) {
  const other = OTHER_LINKS[id];
  if (other)
    return `<a href="${other.href}"><div class="media">${mediaTag(thumbFile(other.photo))}</div><b>${other.label}</b><i class="arrow"></i></a>`;
  const activity = ACTIVITIES[id];
  const logoOnly = activity.logoOnCard || usesLogoCover(activity);
  return `<a class="${logoOnly ? "logo-only" : ""}" href="#/${id}">${cardMedia(activity)}<b>${activity.name}</b><i class="arrow"></i></a>`;
}

const wordContent = ({
  photo,
  fact,
  theme,
  animal,
  animalName,
  animalReason,
  title,
  text,
  details,
  sidePhotos,
  links,
}) => `
  ${photoButton(photo, { className: "word-main" })}
  <div class="word-fact ${theme}"><b class="${fact.value.length > 7 ? "long" : ""}">${fact.value}</b><p>${fact.text}</p></div>
  <div class="word-animal">
    <img src="img/binatang/${animal}.svg" alt="">
    <b>If I were an animal, I would be ${animalName}.</b><p>${animalReason}</p>
  </div>
  <div class="word-text">
    <h3>${title}</h3><p>${text}</p>
    <dl>${Object.entries(details)
      .map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`)
      .join("")}</dl>
  </div>
  ${sidePhotos.map((key, i) => photoButton(key, { className: `word-side-${i + 1}` })).join("")}
  <div class="word-links">${links.map(wordLink).join("")}</div>`;

wordList.innerHTML = WORDS.map(({ word }) => `<button aria-pressed="false">${word}</button>`).join("");
const wordButtons = $$("button", wordList);

let currentWord = 0;
let wordsTakeTurns = !reducedMotion;

const setWordProgress = (progress) => wordButtons[currentWord].style.setProperty("--progress", progress);

function showWord(index, { animate = true } = {}) {
  const word = WORDS[index];
  setWordProgress(0);
  currentWord = index;
  $("#sentence-lead").textContent = /^[aeiou]/.test(word.word) ? "Mirzariel is an" : "Mirzariel is a";
  wordSlot.textContent = word.word;
  wordButtons.forEach((button, i) => button.setAttribute("aria-pressed", i === index));

  unwatchVideos(wordPanel);
  wordPanel.setAttribute("aria-live", wordsTakeTurns ? "off" : "polite");
  wordPanel.innerHTML = wordContent(word);
  watchVideos(wordPanel);

  if (!animate || reducedMotion) return;
  [...wordPanel.children].forEach((box, i) =>
    box.animate(
      [
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 1, transform: "none" },
      ],
      {
        duration: 300,
        delay: i * 28,
        easing: "cubic-bezier(.2,.8,.2,1)",
        fill: "backwards",
      },
    ),
  );
}
showWord(0, { animate: false });

/* ---------- taking turns ---------- */
{
  const TURN = 9000;
  const STEP = 100;
  let elapsed = 0;
  let inView = false;
  let hovered = false;

  new IntersectionObserver(([entry]) => (inView = entry.isIntersecting), { threshold: 0.6 }).observe(
    $(".sentence"),
  );
  wordSection.addEventListener("pointerenter", () => (hovered = true));
  wordSection.addEventListener("pointerleave", () => (hovered = false));
  for (const type of ["click", "focusin", "keydown"])
    wordSection.addEventListener(type, () => {
      wordsTakeTurns = false;
      setWordProgress(0);
    });

  setInterval(() => {
    if (!wordsTakeTurns || !motionOn || !inView || hovered || document.hidden || dialog.open) return;
    elapsed += STEP;
    if (elapsed < TURN) return setWordProgress(elapsed / TURN);
    elapsed = 0;
    showWord((currentWord + 1) % WORDS.length);
  }, STEP);
}

/* ---------- click, or drag with a mouse or pen ---------- */

const isNearSlot = ({ clientX, clientY }) => {
  const slot = wordSlot.getBoundingClientRect();
  return (
    clientX > slot.left - 40 &&
    clientX < slot.right + 40 &&
    clientY > slot.top - 30 &&
    clientY < slot.bottom + 30
  );
};

wordButtons.forEach((button, index) => {
  let start = null;
  let dragged = false;

  button.onpointerdown = (event) => {
    dragged = false;
    if (event.pointerType === "touch") return;
    start = { x: event.clientX, y: event.clientY };
    button.setPointerCapture(event.pointerId);
  };
  button.onpointermove = (event) => {
    if (!start) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    dragged ||= Math.hypot(x, y) > 5;
    if (!dragged) return;
    wordsTakeTurns = false;
    button.style.transform = `translate(${x}px,${y}px)`;
    wordSlot.classList.toggle("near", isNearSlot(event));
  };
  button.onpointerup = button.onpointercancel = (event) => {
    if (!start) return;
    start = null;
    button.style.transform = "";
    wordSlot.classList.remove("near");
    if (dragged && isNearSlot(event)) showWord(index);
  };
  button.onclick = () => {
    if (!dragged) showWord(index);
    dragged = false;
  };
});
