// Builds every case study page from case-studies/template.html. Run: node build-cases.mjs
// Text for each project comes from the CS list in index.html; extra text from case-studies/data.json.
import { readFileSync, writeFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const { CS, file, host } = new Function(html.slice(html.search(/const\s+LN\s*=/), html.indexOf('function casesHTML')) + 'return {CS,file,host}')();
const tpl = readFileSync('case-studies/template.html', 'utf8');
const extra = JSON.parse(readFileSync('case-studies/data.json', 'utf8'));
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const list = CS.filter(c => c[8]);
const shot = (url, view) => `../shots/${file(url)}-${view}.jpg`;

list.forEach(([sector, name, summary, tags, challenge, approach, result, label, live], i) => {
  const id = slug(name), [first, ...rest] = name.split(' ');
  const more = [1, 2, 3].map(k => list[(i + k) % list.length]).map(c =>
    `<a class="rv" href="${slug(c[1])}.html"><img src="${shot(c[8], 'desktop')}" alt="" loading="lazy"><div><small>${c[0]}</small><h3>${c[1]}</h3></div></a>`).join('');
  const values = {
    title: `${name}: Case Study | Sakir Showrov`, name, summary, sector, challenge, approach, result, live, more,
    resultLabel: label || 'Goal', url: `https://sakir-portfolio-sable.vercel.app/case-studies/${id}.html`,
    heading: `${first} <span>${rest.join(' ')}</span>`, tags: tags.map(t => `<i>${t}</i>`).join(''),
    platform: tags[0], focus: tags.slice(1).join(', '), host: host(live),
    desktop: shot(live, 'desktop'), mobile: shot(live, 'mobile'),
    role: id.startsWith('medvirtual') ? 'Webflow Developer, full-time remote at MedVirtual' : id.startsWith('growmodo') ? 'Webflow Developer, full-time remote at Growmodo' : id.startsWith('store') ? 'Frontend Developer, full-time on-site at Store Republic' : 'Own demo project',
    about: extra[id]?.about ?? summary, delivery: extra[id]?.delivery ?? '', extraResults: (extra[id]?.results ?? []).map(([k, v]) => `<li class="rv hi"><small>${k}</small><p>${v}</p></li>`).join(''), features: (extra[id]?.features ?? tags).map(f => `<li class="rv">${f}</li>`).join(''),
  };
  writeFileSync(`case-studies/${id}.html`, tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => values[k] ?? ''));
  console.log('built', id);
});
