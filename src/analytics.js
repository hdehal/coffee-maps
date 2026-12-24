export function trackPageView(pageTitle) {
  if (typeof window.gtag !== 'function') return;

  window.gtag('event', 'page_view', {
    page_title: pageTitle,
    page_location: window.location.href,
    page_path: `${window.location.pathname}${window.location.search}`,
  });
}
