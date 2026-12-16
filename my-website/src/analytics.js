// This is the public site name only. A GoatCounter API token must never go in the client.
const code = import.meta.env.VITE_GOATCOUNTER_CODE ?? 'cheese7';
const localTest =
  import.meta.env.MODE === 'analytics-test' && ['127.0.0.1', 'localhost'].includes(location.hostname);
const enabled =
  Boolean(code && /^[a-z0-9][a-z0-9-]*$/.test(code)) &&
  (location.hostname === 'cheeseqi.github.io' || localTest) &&
  !navigator.globalPrivacyControl &&
  navigator.doNotTrack !== '1';
const base = `https://${code}.goatcounter.com`;

let tracker;
let visitCount;

// One load per document, including across React Strict Mode and skin changes.
export function startAnalytics(skin) {
  if (!enabled || tracker) return;
  tracker = new Promise((resolve) => {
    window.goatcounter = { no_onload: true };
    const script = document.createElement('script');
    script.src = 'https://gc.zgo.at/count.js';
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.dataset.goatcounter = base + '/count';
    script.onload = () => {
      const gc = window.goatcounter;
      // count.js also sends location.search in a separate campaign parameter.
      if (gc?.get_data) {
        const getData = gc.get_data.bind(gc);
        gc.get_data = (input) => {
          const data = getData(input);
          delete data.q;
          return data;
        };
      }
      resolve(gc?.count);
    };
    script.onerror = () => resolve(null);
    document.head.append(script);
  });
  // Count the canonical home path only. Never send the visitor's query or fragment.
  send({
    path: '/',
    title: document.title,
    referrer: document.referrer ? new URL(document.referrer).origin : '',
  });
  trackEvent('start-' + skin, false);
}

function send(data) {
  tracker
    ?.then((count) => count?.(data))
    .catch(() => {
      // Tracking is optional. Script failures or blockers must not interrupt navigation.
    });
}

export function trackEvent(name, everyClick = true) {
  send({ event: true, path: name, title: name, referrer: '', no_session: everyClick });
}

export function trackPlanet(index) {
  const id = ['giants-deep', 'timber-hearth', 'brittle-hollow', 'ash-twin'][index];
  if (id) trackEvent('planet-' + id);
}

// The public counter is cached by GoatCounter. Don't refetch it on a skin change.
export function readVisits() {
  if (!enabled) return Promise.resolve(null);
  // Start a day before tracking launched to cover all time zones. Leave the end open.
  visitCount ??= fetch(base + '/counter/%2F.json?start=2026-12-15', {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
    .then(async (response) => {
      if (!response.ok && response.status !== 404) return null;
      const { count } = await response.json();
      // An enabled counter can return a JSON 404 before the first recorded home visit.
      if (response.status === 404) return count === '0' ? 'pending' : null;
      if (typeof count !== 'string' && typeof count !== 'number') return null;
      if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(String(count))) return null;
      const visits = Number(String(count).replaceAll(',', ''));
      return Number.isSafeInteger(visits) ? visits : null;
    })
    .catch(() => null);
  return visitCount;
}
