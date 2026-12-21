const ID = "G-0D3VJGGB54";
const HOST = "williamrrsalas.com";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** Starts Google Analytics. Only on the real site, so tests don't count. */
export function loadAnalytics(host = window.location.hostname) {
  if (host !== HOST) return;
  const layer = (window.dataLayer ??= []);
  // Google's script only reads real `arguments` objects, not arrays
  function gtag(..._command: unknown[]) {
    layer.push(arguments);
  }
  gtag("js", new Date());
  gtag("config", ID);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.append(script);
}
