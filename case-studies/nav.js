(() => {
  const hd = document.getElementById('hd'), dm = document.getElementById('dm'), bg = hd.querySelector('.bg'), main = document.querySelector('main');
  const pg = document.createElement('i'); pg.className = 'pg'; hd.append(pg);
  const menu = o => { dm.classList.toggle('open', o); bg.setAttribute('aria-expanded', o); bg.querySelector('span').textContent = o ? 'Close' : 'Menu'; document.documentElement.style.overflow = o ? 'hidden' : ''; main.inert = o; };
  bg.onclick = () => menu(!dm.classList.contains('open'));
  dm.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  dm.querySelectorAll('a').forEach(a => {
    const band = a.querySelector('i');
    const set = on => { if (on && !band.firstChild) band.innerHTML = `<u><b>${a.querySelector('b').textContent}</b><img src="${a.dataset.img}" alt=""></u>`.repeat(6); a.classList.toggle('on', on); };
    ['mouseenter', 'focus'].forEach(t => a.addEventListener(t, () => set(true)));
    ['mouseleave', 'blur', 'click'].forEach(t => a.addEventListener(t, () => set(false)));
  });
  let last = scrollY;
  const onScroll = () => {
    const y = scrollY;
    hd.classList.toggle('sc', y > 40);
    pg.style.transform = `scaleX(${Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`;
    hd.style.transform = y > 300 && y > last && !dm.classList.contains('open') ? 'translateY(-100%)' : '';
    last = y;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
})();
