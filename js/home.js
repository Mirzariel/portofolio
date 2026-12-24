/* Fills the sections of the home page. */

$(".logo-strip").innerHTML = LOGO_STRIP.map(
  (id) =>
    `<a href="#/${id}"><img src="img/logo/${ACTIVITIES[id].logo}.png" alt="${ACTIVITIES[id].title}"></a>`,
).join("");

$(".index").innerHTML = Object.entries(GROUPS)
  .map(
    ([group, { label, section, theme }]) =>
      `<a href="#${section}" class="${theme}"><b>${label}</b><span>${GROUP_SUMMARIES[group]}</span></a>`,
  )
  .join("");

/* ---------- work ---------- */

function workCard(id) {
  const activity = ACTIVITIES[id];
  const facts = Object.entries(activity.facts).slice(0, 2);
  return activityLink(
    id,
    "job",
    `${cardMedia(activity)}
    <div class="text">
      ${logoBadge(activity)}
      <div class="big">145<small>MWac</small></div>
      <h3>${activity.title}</h3><p>${activity.summary}</p>
      <dl>${facts.map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join("")}</dl>
    </div>`,
  );
}
$("#work-cards").innerHTML = workCard("cirata");

/* ---------- teams ---------- */

const teamCard = (id, className) => {
  const activity = ACTIVITIES[id];
  return activityLink(
    id,
    `team-card ${className}`,
    cardMedia(activity) + logoBadge(activity) + cardText(activity),
  );
};
$("#team-cards").innerHTML =
  teamCard("safinah", "span-6") + teamCard("bimasakti", "span-3") + teamCard("semar", "span-3");

/* ---------- projects ---------- */

const projectCard = (id) => {
  const activity = ACTIVITIES[id];
  const hasDemo = DEMO_PROJECTS.includes(id);
  return `
    <div class="span-6 project ${hasDemo ? "" : "solo"}">
      ${activityLink(id, "", cardMedia(activity) + cardText(activity))}
      ${hasDemo ? demoCard(id) : ""}
    </div>`;
};
$("#project-cards").innerHTML = [...DEMO_PROJECTS, "filter", "uv"].map(projectCard).join("");
startDemos($("#project-cards"));

/* ---------- companies and communities ---------- */

$("#company-cards").innerHTML = ["node", "lokalola", "fabs"].map((id) => activityCard(id, "span-4")).join("");

const kknCard = () => {
  const activity = ACTIVITIES.kkn;
  const photos = ["ntim", "nberdua", "motor"].map(
    (key, i) => `<div class="media">${mediaTag(MEDIA[key].file)}${i ? "" : logoBadge(activity)}</div>`,
  );
  return activityLink(
    "kkn",
    "card span-6",
    `<div class="trio">${photos.join("")}</div>${cardText(activity)}`,
  );
};
$("#community-cards").innerHTML =
  kknCard() +
  activityCard("gama", "span-3") +
  activityCard("kmteti", "span-3") +
  activityCard("technocorner", "span-6 slim") +
  activityCard("nesco", "span-6 slim");

/* ---------- camera wall ---------- */

const wallPhoto = ({ photo, time, ratio }) =>
  photoButton(photo, { style: `--ratio:${ratio}`, label: `<b>${time}</b>` });
$(".wall").innerHTML = PHOTO_WALL.map(
  (row) => `<div class="wall-row">${row.map(wallPhoto).join("")}</div>`,
).join("");

/* ---------- education ---------- */

$(".courses").innerHTML = [
  ["fpga", "FPGA display", "Coursework in digital IC design"],
  ["filter", "Analog filter", "Coursework in analog electronics"],
  ["kmteti", "KMTETI", "Our department's student association"],
]
  .map(([id, title, text]) =>
    activityLink(id, "", `${cardMedia(ACTIVITIES[id])}<h3>${title}</h3><p>${text}</p>`),
  )
  .join("");
