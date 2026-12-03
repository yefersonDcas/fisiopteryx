const stage = document.querySelector('.stage');
const host = stage.querySelector('.scene');
const sections = [...document.querySelectorAll('.chapter')];
const roomLinks = [...document.querySelectorAll('.room-links a')];
const toggle = document.querySelector('.view-toggle');
const viewLabel = document.querySelector('.view-label');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const stills = ['logo', 'logo', 'mostrador', 'valoracion', 'gimnasio'].map(
  (name) => new URL(`./stills/${name}.webp`, import.meta.url).href,
);

let clinic;
let fixedView = motion.matches;
let frameId = 0;
let previousChapter = -1;
let previousPosition = -Infinity;
let chapterOffsets = [];

function updateToggle() {
  toggle.setAttribute('aria-pressed', String(fixedView));
  viewLabel.textContent = fixedView ? 'Activar recorrido 3D' : 'Vista fija';
}

function updateOffset() {
  chapterOffsets = sections.map((section) => section.getBoundingClientRect().top + scrollY);
  clinic?.resize();
  previousPosition = -Infinity;
  requestRender();
}

function render() {
  frameId = 0;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  const position = Math.min(Math.max(0, scrollY), maxScroll);
  const openingProgress = Math.min(1, position / chapterOffsets[1]);
  const lastOffset = Math.min(maxScroll, chapterOffsets.at(-1));
  const stops = chapterOffsets.map((offset) => Math.min(lastOffset, offset));
  let chapter = 0;
  let cameraPosition = -1;

  for (let index = 1; index < sections.length; index++) {
    const start = stops[index - 1];
    const end = stops[index];
    const span = end - start;
    const hold = index === 1 ? 0 : Math.min(38, span * 0.08);
    const fraction = Math.min(1, (position - start) / Math.max(1, span - hold));
    cameraPosition = Number(sections[index - 1].dataset.camera) + fraction;
    if (position >= end - Math.min(90, span * 0.12)) chapter = index;
    if (position < end) break;
  }

  if (position >= lastOffset && maxScroll > lastOffset) {
    cameraPosition += (position - lastOffset) / (maxScroll - lastOffset);
  }

  const openingOpacity = fixedView ? Number(openingProgress < 0.72) : clinic ? 0 : 1 - Math.min(1, openingProgress * 4.6);
  stage.style.setProperty('--opening-opacity', openingOpacity);
  stage.style.setProperty('--opening-scale', fixedView ? 1 : 1 - Math.min(openingProgress, 0.22) * 1.4);
  document.body.toggleAttribute('data-opening', openingProgress < 0.72);

  if (chapter !== previousChapter) {
    const room = Number(sections[chapter].dataset.room);
    for (const [index, link] of roomLinks.entries()) {
      if (index === room) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    host.style.backgroundImage = `url("${stills[chapter]}")`;
    previousChapter = chapter;
  }

  const viewPosition = fixedView ? Number(sections[Math.max(chapter, 1)].dataset.camera) : cameraPosition;
  if (clinic && viewPosition !== previousPosition) {
    clinic.render(viewPosition);
    previousPosition = viewPosition;
  }
}

function requestRender() {
  if (!frameId) frameId = requestAnimationFrame(render);
}

toggle.addEventListener('click', () => {
  fixedView = !fixedView;
  updateToggle();
  requestRender();
});

motion.addEventListener('change', (event) => {
  fixedView = event.matches;
  updateToggle();
  requestRender();
});

window.addEventListener('scroll', requestRender, { passive: true });
window.addEventListener('resize', updateOffset);
updateOffset();

try {
  const { buildClinic } = await import('./clinic.mjs');
  clinic = buildClinic(host);
  clinic.canvas.addEventListener('webglcontextlost', () => {
    clinic.canvas.hidden = true;
    toggle.hidden = true;
    clinic = undefined;
  }, { once: true });
  updateToggle();
  toggle.hidden = false;
  updateOffset();
} catch (error) {
  console.info('Se muestran vistas fijas del recorrido.', error);
}
