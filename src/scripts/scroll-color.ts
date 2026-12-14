const root = document.documentElement;
const sections = Array.from(document.querySelectorAll<HTMLElement>('.hero, .blend'));
const colors = sections.map(section => {
  const hex = getComputedStyle(section).getPropertyValue('--surface').trim();
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
});

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const linear = (n: number) => n <= 10 ? n / 3294.6 : ((n / 255 + .055) / 1.055) ** 2.4;

function paint() {
  pending = false;
  const height = innerHeight;
  const end = Math.max(0, root.scrollHeight - height);
  const y = Math.max(0, Math.min(scrollY, end));
  const rects = sections.map(section => section.getBoundingClientRect());
  // Keep the exact palette at each section's centre, even for short panels.
  const stops = rects.map(rect => Math.min(end, Math.max(0, rect.top + scrollY + (rect.height - height) / 2)));
  stops[0] = 0;
  // The footer is shorter than the viewport and cannot reach its centre.
  const footer = stops.length - 1;
  const footerStart = Math.max(stops[footer - 2], end - Math.min(rects[footer].height, height * .32));
  stops[footer - 1] = Math.min(stops[footer - 1], footerStart);
  stops[footer] = end;
  const next = stops.findIndex(stop => stop > y);
  const i = next < 0 ? stops.length - 1 : next;
  const boundary = rects[i].top + scrollY;
  const start = i === footer ? footerStart : Math.max(stops[i - 1], boundary - height * .82);
  const finish = i === footer ? end : Math.min(stops[i], boundary - height * .18);
  const t = finish > start ? clamp((y - start) / (finish - start)) : Number(y >= stops[i]);
  const mix = t * t * (3 - 2 * t);
  const rgb = colors[i - 1].map((c, channel) => Math.round(c + (colors[i][channel] - c) * mix));
  const [r, g, b] = rgb.map(linear);
  const luminance = .2126 * r + .7152 * g + .0722 * b;

  root.style.setProperty('--page-color', `rgb(${rgb.join(' ')})`);
  root.style.setProperty('--glow', String(i === 1 ? 1 - mix : 0));
  root.dataset.ink = luminance > .18 ? 'dark' : 'light';
}

let pending = false;
function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(paint);
  }
}

paint();
window.addEventListener('scroll', schedule, { passive:true });
window.addEventListener('resize', schedule);
window.addEventListener('pageshow', schedule);
const observer = new ResizeObserver(schedule);
sections.forEach(section => observer.observe(section));
export {};
