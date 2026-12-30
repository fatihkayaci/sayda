// Tells the server which visits turn into a phone call or a form (see public/metrics.php).
// Everything stays in memory: no cookies, no storage. ClientRouter keeps this module alive between pages.

const landingPage = location.pathname;
const visitSource = detectSource();
let phoneCounted = false;

function detectSource(): string {
  const params = new URLSearchParams(location.search);
  if (params.has('gclid') || params.has('gbraid') || params.has('wbraid')) return 'google-ads';
  if (!document.referrer) return 'direct';

  const host = new URL(document.referrer).hostname;
  // A full page load inside the site; where the visit began is no longer known.
  if (host === location.hostname) return 'unknown';
  if (/(^|\.)(chatgpt|openai|perplexity|claude|gemini\.google|copilot\.microsoft)\.(com|ai)$/.test(host)) return 'ai';
  if (/(^|\.)google\./.test(host)) return 'google';
  if (/(^|\.)(bing|yandex|duckduckgo|yahoo|ecosia)\./.test(host)) return 'search';
  if (/(^|\.)(instagram|facebook|linkedin|youtube|twitter|x|t)\.(com|co)$/.test(host)) return 'social';
  return 'other-site';
}

document.addEventListener('click', (event) => {
  if (phoneCounted || !(event.target as Element)?.closest?.('a[href^="tel:"]')) return;
  phoneCounted = true; // one per visit, so repeated taps don't inflate the number
  const data = new FormData();
  data.set('page', location.pathname);
  data.set('landing_page', landingPage);
  data.set('visit_source', visitSource);
  navigator.sendBeacon?.('/metrics.php', data);
});

// Capture phase: runs before each form's own submit handler reads its fields.
document.addEventListener(
  'submit',
  (event) => {
    const form = event.target as HTMLFormElement;
    if (!form.querySelector('input[name="form_type"]')) return;
    setHidden(form, 'landing_page', landingPage);
    setHidden(form, 'visit_source', visitSource);
  },
  true
);

function setHidden(form: HTMLFormElement, name: string, value: string) {
  let input = form.querySelector<HTMLInputElement>(`input[type="hidden"][name="${name}"]`);
  if (!input) {
    input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    form.append(input);
  }
  input.value = value;
}
