// Polls /status and updates the page; redirects when admitted.
(function () {
  const params = new URLSearchParams(window.location.search);
  const showId = params.get('showId');
  const userId = params.get('userId');
  const nextUrl = params.get('next');
  const positionEl = document.getElementById('position');
  const waitEl = document.getElementById('wait');

  if (!showId || !userId || !positionEl || !waitEl) return;

  async function poll() {
    try {
      const res = await fetch(`/status?${params.toString()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      positionEl.textContent = `Your place: #${data.position ?? '—'} (${data.aheadOfYou ?? '—'} ahead)`;
      waitEl.textContent = `Estimated wait: ${data.estimatedWaitSeconds ?? '—'} s`;
      if (data.state === 'ADMITTED' && data.admissionToken && nextUrl) {
        const target = new URL(nextUrl, window.location.origin);
        target.searchParams.set('admissionToken', data.admissionToken);
        window.location.assign(target.toString());
        return;
      }
    } catch {
      // Keep polling quietly if transient edge blip occurs.
    }
    window.setTimeout(poll, 3000);
  }

  poll();
})();
