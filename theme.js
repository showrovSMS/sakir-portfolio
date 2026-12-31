(() => {
  const root = document.documentElement;
  let saved; try { saved = localStorage.getItem('theme'); } catch {}
  root.dataset.theme = saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  addEventListener('DOMContentLoaded', () => {
    const act = document.querySelector('#hd .act'); if (!act) return;
    const b = document.createElement('button'); b.id = 'tt'; b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><mask id="ttm"><rect width="24" height="24" fill="#fff"/><circle class="bite" cx="16" cy="8" r="6.5" fill="#000"/></mask><circle class="core" cx="12" cy="12" r="8" fill="currentColor" mask="url(#ttm)"/><path class="rays" d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    const label = () => b.setAttribute('aria-label', 'Switch to ' + (root.dataset.theme === 'light' ? 'dark' : 'light') + ' theme');
    label(); act.prepend(b);
    b.onclick = () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      const apply = () => { root.dataset.theme = next; label(); try { localStorage.setItem('theme', next); } catch {} };
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.startViewTransition(apply).ready.then(() => root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }));
    };
  });
})();
