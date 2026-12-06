import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';

const pages = JSON.parse(readFileSync('pages.json', 'utf8'));
const chapters = ['Races', 'Classes', 'Characterization', 'Equipment', 'Feats', 'Gameplay', 'Spells', 'Gamemastering', 'Magic Items', 'Monsters'];
const titleToPath = new Map(pages.map((page, i) => [page.key, page.key === 'SRD_5.1' ? '/' : '/wiki/' + (i + 1) + '/']));
const escape = text => text.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
const pathFor = title => titleToPath.get(title.replaceAll(' ', '_'));
const links = chapters.map(chapter => '<li><a href="' + pathFor('SRD ' + chapter) + '">' + chapter + '</a></li>').join('');
const shell = (title, body, categories = '') => `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} – D&D SRD 5.1 Wiki</title><link rel="icon" href="/dice-d20.svg"><link rel="stylesheet" href="/wiki.css">
<body><a class="skip" href="#content">Skip to content</a>
<aside class="sidebar"><a class="logo" aria-label="D&D SRD 5.1 Wiki home" href="/"><img src="/dice-d20.svg" alt="" width="85" height="85"><strong>D&D SRD 5.1</strong></a>
<nav aria-label="Chapters"><div class="nav-label">Navigation</div><ul><li><a href="/">Main page</a></li>${links}<li><a href="${pathFor('Legal')}">License</a></li></ul></nav></aside>
<div class="workspace">
<header><a class="tab" href="/">SRD 5.1</a><form action="/search/"><label class="sr-only" for="search">Search the wiki</label><input id="search" type="search" name="q" placeholder="Search D&D SRD 5.1" required><button>Search</button></form></header>
<main id="content"><h1>${escape(title)}</h1><div class="mw-parser-output">${body}</div>${categories}</main>
<footer><a href="${pathFor('Legal')}">Content license</a> · <a href="https://fontawesome.com/icons/dice-d20">Dice D20 by Fonticons, Inc.</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</footer>
</div></body></html>`;
const search = [];
for (const page of pages) {
  let body = page.html.replace(/<span class="mw-editsection">[\s\S]*?<span class="mw-editsection-bracket">\]<\/span><\/span>/g, '');
  body = body.replace(/href="\/index\.php\/([^"#?]+)(#[^"]*)?"/g, (match, key, anchor = '') => {
    const decoded = decodeURIComponent(key).replaceAll('&amp;', '&');
    const href = titleToPath.get(decoded);
    if (!href) throw Error('Unresolved link in ' + page.key + ': ' + decoded);
    return 'href="' + href + anchor + '"';
  });
  if (page.key.startsWith('Category:')) {
    const raw = page.key.slice(9);
    const items = pages.filter(entry => entry.categories.includes(raw));
    body += '<ul>' + items.map(item => '<li><a href="' + pathFor(item.key) + '">' + escape(item.title) + '</a></li>').join('') + '</ul>';
  }
  const categories = page.categories.length ? '<div class="categories">Categories: ' + page.categories.map(
    cat => '<a href="' + pathFor('Category:' + cat) + '">' + escape(cat.replaceAll('_', ' ')) + '</a>'
  ).join(' · ') + '</div>' : '';
  const location = pathFor(page.key);
  mkdirSync('dist' + location, { recursive: true });
  writeFileSync('dist' + location + 'index.html', shell(page.title, body, categories));
  const plain = body.replace(/<[^>]+>/g, ' ').replace(/&[^; ]+;/g, ' ').replace(/\s+/g, ' ').trim();
  search.push([page.title, location, plain]);
}
mkdirSync('dist/search', { recursive: true });
writeFileSync('dist/search/index.html', shell('Search results', '<p id="status" role="status">Loading search…</p><ol id="results"></ol><script type="module" src="/search.js"></script>'));
writeFileSync('dist/search-data.json', JSON.stringify(search));
for (const asset of ['wiki.css','search.js','dice-d20.svg']) copyFileSync(asset, 'dist/' + asset);
console.log(pages.length + ' static wiki pages');
