/* Cards that lead to an activity page. Used on the home page and on the activity pages. */

const GROUPS = {
  work: { label: "Work", section: "work", theme: "amber" },
  team: { label: "Teams", section: "teams", theme: "teal" },
  project: { label: "Projects", section: "projects", theme: "sheet" },
  venture: { label: "Companies", section: "ventures", theme: "dark" },
  community: { label: "Community", section: "community", theme: "mint" },
};

const logoBadge = ({ logo, name }) =>
  logo ? `<span class="logo"><img src="img/logo/${logo}.png" alt="${name} logo"></span>` : "";

const logoCover = ({ logo, name, logoBackground }) => `
  <div class="media logo-cover" ${logoBackground ? `style="--logo-background:${logoBackground}"` : ""}>
    <img src="img/logo/${logo}.png" alt="${name} logo">
  </div>`;

/* Companies, and activities without a photo, are shown by their logo. */
const usesLogoCover = (activity) =>
  Boolean(activity.logo) &&
  (activity.logoAsCover || activity.group === "venture" || (!activity.cover && !activity.photos.length));

function cardMedia(activity, { still = false } = {}) {
  if (activity.logoOnCard || usesLogoCover(activity)) return logoCover(activity);
  const file = activity.cardImage || activity.cover || thumbFile(activity.photos[0]);
  const media = still ? `<img src="${smallUrl(file)}" alt="" loading="lazy">` : mediaTag(file);
  return `<div class="media">${media}</div>`;
}

const cardText = ({ title, summary }) => `<div class="text"><h3>${title}</h3><p>${summary}</p></div>`;

const activityLink = (id, className, content) =>
  `<a class="${className}" href="#/${id}" data-activity="${id}">${content}<i class="arrow"></i></a>`;

const activityCard = (id, className) => {
  const activity = ACTIVITIES[id];
  return activityLink(id, `card ${className}`, cardMedia(activity) + cardText(activity));
};
