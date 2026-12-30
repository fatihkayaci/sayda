// Site-wide motion: scroll reveals, word-by-word headings, count-up numbers and the
// page-change fade. Runs on first load and after every ClientRouter navigation.

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Links that switch a tab in place (project filters, service pills) should feel instant, so no fade.
const IN_PLACE_LINKS = 'a.svc-hero__pill, a.projects-filters__btn';

function onVisible(targets: Iterable<Element>, threshold: number, run: (el: Element) => void) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    },
    { threshold }
  );
  for (const el of targets) io.observe(el);
}

// Wraps every word of a heading in a span, keeping inner markup such as <em>, <span> and <br>.
function splitWords(heading: HTMLElement) {
  let index = 0;
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);

  textNodes.forEach((node) => {
    const parts = node.data.split(/(\s+)/);
    if (!parts.some((part) => part.trim())) return;
    const fragment = document.createDocumentFragment();
    parts.forEach((part) => {
      if (!part) return;
      if (!part.trim()) {
        fragment.append(part);
        return;
      }
      const word = document.createElement('span');
      word.className = 'word';
      word.style.setProperty('--wi', String(index++));
      word.textContent = part;
      fragment.append(word);
    });
    node.replaceWith(fragment);
  });
  heading.dataset.wordsReady = '';
}

// Count-up numbers ([data-countup], not [data-count]: the project gallery uses that for its layout).
// The real value stays in the HTML until the number is on screen, then it counts up in 0.6s,
// so a page that is read or captured before the animation never shows a half-way figure.
function initCounters() {
  const counters = document.querySelectorAll<HTMLElement>('[data-countup]:not([data-counted])');
  counters.forEach((el) => (el.dataset.counted = ''));
  if (reducedMotion()) return;

  const format = (n: number, decimals: number) =>
    n.toLocaleString('tr-TR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: false });

  onVisible(counters, 0.6, (target) => {
    const el = target as HTMLElement;
    const goal = Number(el.dataset.countup);
    const decimals = Number(el.dataset.decimals ?? 0);
    const duration = 600;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      el.textContent = format(goal * (1 - Math.pow(1 - t, 3)), decimals);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function initMotion() {
  onVisible(document.querySelectorAll('.reveal:not(.in)'), 0.1, (el) => el.classList.add('in'));

  const headings = document.querySelectorAll<HTMLElement>('[data-words]:not([data-words-ready])');
  headings.forEach(splitWords);
  onVisible(headings, 0.3, (el) => el.classList.add('in'));

  initCounters();
}

// The first page waits for the splash, so the opening animations aren't spent behind it.
function start() {
  const w = window as { __saydaSplashDone?: boolean };
  if (!document.getElementById('splash') || w.__saydaSplashDone) initMotion();
  else window.addEventListener('sayda:splash-done', initMotion, { once: true });
}

start();

// The splash belongs to the entrance only: once any page has loaded, it stays away for the rest of the visit.
try {
  sessionStorage.setItem('sayda-splash', '1');
} catch {}
document.addEventListener('astro:before-swap', (event) => event.newDocument.getElementById('splash')?.remove());

// A new page fades in quickly; nothing holds the navigation back.
let inPlace = false;
document.addEventListener('astro:before-preparation', (event) => {
  inPlace = !!event.sourceElement?.closest(IN_PLACE_LINKS);
});
document.addEventListener('astro:after-swap', () => {
  if (inPlace || reducedMotion()) return;
  document.querySelector('main')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
});

// Every step above skips what it has already handled, so running again on the first load is harmless.
document.addEventListener('astro:page-load', start);
