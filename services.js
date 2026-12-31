(() => {
  const init = () => {
    const box = document.querySelector('.studio'); if (!box) return;
    const items = [...box.querySelectorAll('.sl2 li')], scenes = [...box.querySelectorAll('.scn')];
    let cur = 0, auto = !matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false, timer;
    const show = k => {
      cur = k;
      items.forEach((li, i) => { li.classList.toggle('on', i === k); li.querySelector('button').setAttribute('aria-pressed', i === k); });
      scenes.forEach((s, i) => s.classList.toggle('on', i === k));
      clearTimeout(timer); if (auto && seen) timer = setTimeout(() => show((cur + 1) % items.length), 6000);
    };
    const stop = () => { auto = false; box.classList.remove('auto'); clearTimeout(timer); };
    items.forEach((li, i) => li.querySelector('button').addEventListener('click', () => { stop(); show(i); }));
    box.addEventListener('pointerdown', stop); box.addEventListener('focusin', stop);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; box.classList.toggle('auto', auto && seen); if (seen) show(cur); else clearTimeout(timer); }, { threshold: .3 }).observe(box);
  };
  document.addEventListener('click', e => {
    const pick = e.target.closest('[data-pick]'); if (!pick) return;
    const want = pick.dataset.pick.split('|');
    document.querySelectorAll('#cf input[name=service]').forEach(i => { i.checked = want.includes(i.value); });
    document.getElementById('cf')?.dispatchEvent(new Event('change'));
  });
  init();
})();
