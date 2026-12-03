const host = document.querySelector('.scene');
const sections = [...document.querySelectorAll('.chapter')];
const roomLinks = [...document.querySelectorAll('.room-links a')];
const roomTicks = [...document.querySelectorAll('.frame-ticks i')];
const locationLabel = document.querySelector('#location-label');
const toggle = document.querySelector('.view-toggle');
const viewLabel = document.querySelector('.view-label');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

let clinic;
let fixedView = motion.matches;
let frameId = 0;
let previousChapter = -1;
let previousPosition = -1;
let chapterOffsets = [];
const stills = ['logo', 'mostrador', 'valoracion', 'gimnasio'].map(
  (name) => new URL(`./stills/${name}.webp`, import.meta.url).href,
);

function updateToggle() {
  toggle.setAttribute('aria-pressed', String(fixedView));
  viewLabel.textContent = fixedView ? 'Activar recorrido 3D' : 'Vista fija';
}

function updateOffset() {
  chapterOffsets = sections.map((section) => section.getBoundingClientRect().top + scrollY);
  if (clinic) clinic.resize();
  previousPosition = -1;
  requestRender();
}

function render() {
  frameId = 0;
  const headerHeight = document.querySelector('.site-header').offsetHeight;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  const lastOffset = Math.min(maxScroll, chapterOffsets.at(-1) - headerHeight);
  const position = Math.min(Math.max(0, scrollY), maxScroll);
  const stops = chapterOffsets.map((offset) => Math.max(0, Math.min(lastOffset, offset - headerHeight)));
  let chapter = 0;
  let cameraPosition = 0;

  for (let index = 1; index < sections.length; index++) {
    const start = stops[index - 1];
    const end = stops[index];
    const span = end - start;
    const transitionEnd = end - Math.min(42, span * 0.12);
    const fraction = Math.min(1, (position - start) / Math.max(1, transitionEnd - start));
    cameraPosition = Number(sections[index - 1].dataset.camera) + fraction;
    if (position >= end - Math.min(112, span * 0.18)) chapter = index;
    if (position < end) break;
  }

  if (position >= lastOffset && maxScroll > lastOffset) {
    cameraPosition += (position - lastOffset) / (maxScroll - lastOffset);
  }

  if (chapter !== previousChapter) {
    const section = sections[chapter];
    const room = Number(section.dataset.room);
    locationLabel.textContent = section.dataset.location;
    for (const [index, link] of roomLinks.entries()) {
      if (index === room) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
      roomTicks[index].classList.toggle('current', index === room);
    }
    host.style.backgroundImage = `url("${stills[chapter]}")`;
    previousChapter = chapter;
  }

  const viewPosition = fixedView ? Number(sections[chapter].dataset.camera) : cameraPosition;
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
