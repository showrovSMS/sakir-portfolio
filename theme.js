(() => {
  const root = document.documentElement;
  let saved; try { saved = localStorage.getItem('theme'); } catch {}
  root.dataset.theme = saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  addEventListener('DOMContentLoaded', () => {
    const act = document.querySelector('#hd .act'); if (!act) return;
    const b = document.createElement('button'); b.id = 'tt'; b.type = 'button';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><mask id="ttm"><rect width="24" height="24" fill="#fff"/><circle class="bite" cx="16" cy="8" r="6.5" fill="#000"/></mask><circle class="core" cx="12" cy="12" r="8" fill="currentColor" mask="url(#ttm)"/><path class="rays" d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="px" aria-hidden="true"><i class="rope"></i><svg viewBox="0 0 40 46"><path d="M20 12V7" stroke="#d99a70" stroke-width="2"/><circle class="ant" cx="20" cy="5" r="3" fill="#f4ede3"/><path class="arm" d="M11 30Q3 20 18 3M29 30q8 3 5 10" fill="none" stroke="#d99a70" stroke-width="3.5" stroke-linecap="round"/><rect x="7" y="11" width="26" height="19" rx="8" fill="#d99a70"/><rect x="11" y="15" width="18" height="11" rx="5" fill="#120f0b"/><g class="look"><g class="eyes" fill="#f4ede3"><circle cx="16" cy="20" r="2"/><circle cx="24" cy="20" r="2"/></g></g><g class="shades" fill="#120f0b" stroke="#f4ede3" stroke-width="1.2"><rect x="11.5" y="17" width="7.5" height="6" rx="2.5"/><rect x="21" y="17" width="7.5" height="6" rx="2.5"/><path d="M19 19h2"/></g><g class="bino" fill="#f4ede3" stroke="#b86e45" stroke-width="1.5"><circle cx="15" cy="20" r="5"/><circle cx="25" cy="20" r="5"/></g><g class="mail"><rect x="25" y="32" width="15" height="10" rx="2" fill="#f4ede3"/><path d="M25 33l7.5 5 7.5-5" fill="none" stroke="#b86e45" stroke-width="1.5"/></g><g class="zz" fill="#d99a70" font="700 8px sans-serif"><text x="31" y="12" font-size="8">z</text><text x="36" y="5" font-size="6">z</text></g><rect x="12" y="31" width="16" height="9" rx="4" fill="#b86e45"/><path d="M16 40v4M24 40v4" stroke="#d99a70" stroke-width="3.5" stroke-linecap="round"/></svg></span>';
    const label = () => b.setAttribute('aria-label', 'Switch to ' + (root.dataset.theme === 'light' ? 'dark' : 'light') + ' theme');
    label(); act.prepend(b);
    /* Pixel's eyes follow the pointer */
    const look = b.querySelector('.look');
    addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect(), dx = e.clientX - r.left - 20, dy = e.clientY - r.bottom - 20;
      const d = Math.hypot(dx, dy) || 1;
      look.style.transform = `translate(${(dx / d * 1.8).toFixed(1)}px,${(dy / d * 1.4).toFixed(1)}px)`;
    }, { passive: true });
    let busy = false, dragged = false, from = null, dy = 0;
    const px = b.querySelector('.px'), bot = px.querySelector('svg'), rope = px.querySelector('.rope');

    /* 1. one-time hint */
    let seen = false;
    try { seen = localStorage.getItem('pxhint'); } catch (e) {}
    const tip = document.createElement('span');
    tip.className = 'pxtip'; tip.textContent = 'Pull me to switch the lights'; tip.setAttribute('aria-hidden', 'true');
    const done = () => { tip.remove(); try { localStorage.setItem('pxhint', '1'); } catch (e) {} };
    if (!seen) { setTimeout(() => b.append(tip), 1500); setTimeout(done, 9000); }

    /* 2. drag the rope down, release to switch */
    px.addEventListener('pointerdown', e => { from = e.clientY; dy = 0; dragged = false; px.setPointerCapture(e.pointerId); b.classList.add('drag'); done(); });
    px.addEventListener('pointermove', e => {
      if (from === null) return;
      dy = Math.max(0, Math.min(48, e.clientY - from));
      if (dy > 4) dragged = true;
      bot.style.translate = `0 ${dy}px`; rope.style.scale = `1 ${1 + dy / 7}`;
    });
    const release = e => {
      if (from === null) return;
      from = null; b.classList.remove('drag'); bot.style.translate = rope.style.scale = '';
      if (e.type === 'pointerup' && dy > 24) swap();
    };
    px.addEventListener('pointerup', release);
    px.addEventListener('pointercancel', release);

    /* 3. react to the section in the middle of the screen */
    const react = () => {
      const mid = innerHeight / 2;
      for (const id of ['work', 'contact']) {
        const el = document.getElementById(id), r = el && el.getBoundingClientRect();
        b.classList.toggle('at-' + id, !!r && r.top < mid && r.bottom > mid);
      }
    };
    addEventListener('scroll', react, { passive: true }); react();
    const swap = () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      const apply = () => { root.dataset.theme = next; label(); try { localStorage.setItem('theme', next); } catch {} };
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
      const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.startViewTransition(apply).ready.then(() => root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }));
    };
    /* Pixel pulls the rope first; the theme changes at the bottom of the tug */
    b.onclick = () => {
      done();
      if (dragged) { dragged = false; return; }
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return swap();
      if (busy) return;
      busy = true; b.classList.add('pull');
      setTimeout(swap, 300);
      setTimeout(() => { b.classList.remove('pull'); busy = false; }, 800);
    };
  });
})();
