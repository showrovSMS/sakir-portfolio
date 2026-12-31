/* Screenshots may be .jpg, .webp or .png: if one is missing, try the others */
(() => {
  const retry = img => {
    const m = (img.getAttribute('src') || '').match(/^(.*shots\/.+)\.(jpg|webp|png)$/); if (!m) return false;
    const tried = (img.dataset.tried || '').split(',').concat(m[2]), next = ['webp', 'jpg', 'png'].find(x => !tried.includes(x));
    if (!next) return false; img.dataset.tried = tried.join(','); img.src = `${m[1]}.${next}`; return true;
  };
  const onError = e => { if (e.target instanceof HTMLImageElement && retry(e.target)) e.stopImmediatePropagation(); };
  addEventListener('error', onError, true);
  const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), seen = new WeakSet();
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...d, set(v) { if (/shots\//.test(v) && !seen.has(this)) { seen.add(this); this.addEventListener('error', () => { if (!this.isConnected) retry(this); }); } d.set.call(this, v); } });
})();
