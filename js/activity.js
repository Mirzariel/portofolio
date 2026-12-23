/* Builds the page of one activity from its entry in ACTIVITIES. */

const activityPage = $("#activity");
const activityIds = Object.keys(ACTIVITIES);

const titleAndText = ({ title, text }) => `<h3>${title}</h3><p>${text}</p>`;

const medalDrawing = ([light, main, dark], id) => `
  <svg class="medal" viewBox="0 0 120 150" aria-hidden="true">
    <defs>
      <linearGradient id="${id}" x1=".15" y1="0" x2=".85" y2="1">
        <stop stop-color="${light}"/><stop offset=".5" stop-color="${main}"/><stop offset="1" stop-color="${dark}"/>
      </linearGradient>
      <linearGradient id="${id}-inside" x1="1" y1="1" x2="0" y2="0">
        <stop stop-color="${main}"/><stop offset=".6" stop-color="${light}"/><stop offset="1" stop-color="${main}"/>
      </linearGradient>
    </defs>
    <path d="M22 0h30l20 62H50z" fill="#b3262e"/>
    <path d="M98 0H68L48 62h22z" fill="#dc3d43"/>
    <path d="M83 0h6L66 62h-6z" fill="#ffbf47"/>
    <circle cx="60" cy="101" r="47" fill="${dark}"/>
    <circle cx="60" cy="99" r="47" fill="url(#${id})"/>
    <circle cx="60" cy="99" r="36" fill="url(#${id}-inside)" stroke="${dark}" stroke-opacity=".55" stroke-width="2"/>
    <path d="M60 77l6.6 13.6 15 2.1-10.9 10.5 2.6 14.9L60 111l-13.3 7.1 2.6-14.9-10.9-10.5 15-2.1z" fill="${dark}" fill-opacity=".85"/>
  </svg>`;

/* One function per kind of block. The kind is the first of these names found in the block. */
const BLOCKS = {
  tools: ({ tools, ...block }) => `
    <div>${titleAndText(block)}<div class="tools">
      ${tools.map(({ logo, name, text }) => `<div><span><img src="img/logo/${logo}" alt="${name} logo"></span><b>${name}</b><p>${text}</p></div>`).join("")}
    </div></div>`,
  stages: ({ stages, ...block }) => `
    <div>${titleAndText(block)}<ol class="stages">
      ${stages.map(({ title, text }, i) => `<li class="${i ? "" : "on"}"><div><b>${title}</b><p>${text}</p></div></li>`).join("")}
    </ol></div>`,
  link: ({ link, linkLabel, logo, image, ...block }) => `
    <a class="related" href="#/${link}">
      ${logo ? logoCover(ACTIVITIES[link]) : `<div class="media">${mediaTag(image)}</div>`}
      <div>${titleAndText(block)}<span>${linkLabel}</span></div><i class="arrow"></i>
    </a>`,
  posters: ({ posters }) => `<div class="posters">${posters.map((key) => photoButton(key)).join("")}</div>`,
  photo: ({ photo }) => `<figure class="figure">${photoButton(photo)}</figure>`,
  number: ({ number, text, medal }) => `
    <div class="tinted stat ${medal ? "with-medal" : ""}">
      ${medal ? medalDrawing(medal, `medal-${number}`) : ""}<b>${number}</b><p>${text}</p>
    </div>`,
  demo: ({ demo }) => demoCard(demo),
  steps: ({ title, steps }) => `
    <div><h3>${title}</h3><ol>${steps.map((step) => `<li><span>${step}</span></li>`).join("")}</ol></div>`,
  text: ({ tinted, ...block }) => `<div class="${tinted ? "tinted" : ""}">${titleAndText(block)}</div>`,
};

function blockElement(block) {
  const kind = Object.keys(BLOCKS).find((name) => name in block);
  const template = document.createElement("template");
  template.innerHTML = BLOCKS[kind](block).trim();
  const element = template.content.firstElementChild;
  element.classList.add(`span-${block.span || (kind === "number" ? 4 : 6)}`);
  return element;
}

const mosaic = (keys) => `
  <div class="mosaic mosaic-${keys.length}">
    ${keys
      .map(
        (key) =>
          `<button data-photo="${key}" aria-label="Open picture: ${MEDIA[key].title}">${mediaTag(MEDIA[key].file, { large: true })}</button>`,
      )
      .join("")}
  </div>`;

function activityCover(activity) {
  const { cover, coverStyle, playOnce, photos } = activity;
  if (cover) return mediaTag(cover, { style: coverStyle, loop: !playOnce, large: true });
  if (usesLogoCover(activity)) return logoCover(activity);
  if (photos.length > 1) return mosaic(photos.slice(0, 6));
  return mediaTag(MEDIA[photos[0]].file, { large: true });
}

const activityLead = ({ story, takeaway }) =>
  story
    ? `<div class="span-12 lead ${takeaway ? "" : "single"}"><p>${story}</p>
        ${takeaway ? `<div><b>${takeaway.title}</b><span>${takeaway.text}</span></div>` : ""}</div>`
    : "";

/* Header photos are repeated at the bottom only when a cover video took their place. */
function activityGallery({ gallery, cover, photos }) {
  const keys = gallery || (cover ? photos : []);
  return keys.length
    ? `<div class="gallery gallery-${keys.length}" data-gallery>${keys.map((key) => photoButton(key)).join("")}</div>`
    : "";
}

const tintOf = ({ group }) => `tint-${GROUPS[group].theme}`;

const neighbourLink = (offset, label, id) => {
  const neighbour = activityIds.at((activityIds.indexOf(id) + offset) % activityIds.length);
  const activity = ACTIVITIES[neighbour];
  return `
    <a href="#/${neighbour}" class="${tintOf(activity)}">
      ${cardMedia(activity, { still: true })}
      <div class="text"><small>${label}</small><b>${activity.title}</b></div><i class="arrow"></i>
    </a>`;
};

function showActivity(id) {
  const activity = ACTIVITIES[id];
  const { label, section } = GROUPS[activity.group];
  activityPage.innerHTML = `
    <article class="activity ${tintOf(activity)}" data-gallery>
      <header class="activity-head"><div class="container">
        <a class="back" href="#${section}">${label}</a>
        <div class="activity-title">
          <div>${usesLogoCover(activity) ? "" : logoBadge(activity)}<h1>${activity.title}</h1></div>
          <p>${activity.summary}</p>
        </div>
        <div class="stage">${activityCover(activity)}</div>
      </div></header>
      <div class="activity-body"><div class="container">
        <dl class="facts">
          ${Object.entries(activity.facts)
            .map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`)
            .join("")}
        </dl>
        <div class="blocks">${activityLead(activity)}</div>
        ${activityGallery(activity)}
        <div class="next">${neighbourLink(-1, "Previous", id)}${neighbourLink(1, "Next", id)}</div>
      </div></div>
    </article>`;
  $(".blocks", activityPage).append(...activity.blocks.map(blockElement));
  watchVideos(activityPage);
  startDemos(activityPage);
}
