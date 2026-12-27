const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }));
  all('.rv').forEach(e => io.observe(e));
}
$('.burger').onclick = e => e.currentTarget.setAttribute('aria-expanded', $('.nav nav').classList.toggle('open'));
addEventListener('scroll', () => { $('.progress').style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`; }, { passive: true });
const viewer = $('.viewer'), shot = viewer.querySelector('.scroll img');
all('.switch button').forEach(b => b.onclick = () => {
  all('.switch button').forEach(x => x.classList.toggle('on', x === b));
  viewer.classList.remove('desk', 'mob'); viewer.classList.add(b.dataset.v);
  shot.src = shot.dataset[b.dataset.v]; viewer.querySelector('.scroll').scrollTop = 0;
});
