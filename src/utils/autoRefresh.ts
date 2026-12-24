export const REFRESH_INTERVAL_MS = 100_000;

export function startAutoRefresh(refresh: () => void): () => void {
  const resume = () => { if (document.visibilityState === 'visible') refresh(); };
  const timer = window.setInterval(resume, REFRESH_INTERVAL_MS);
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('focus', resume);
  window.addEventListener('online', resume);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', resume);
    window.removeEventListener('focus', resume);
    window.removeEventListener('online', resume);
  };
}
