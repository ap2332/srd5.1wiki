import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { execFileSync } from 'node:child_process';

const [source, pandoc, output] = process.argv.slice(2);
const repo = 'https://github.com/oldmanumby/dnd.srd.5.1';
const commit = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const sections = ['Races', 'Classes', 'Characterization', 'Equipment', 'Feats', 'Gameplay', 'Spells', 'Gamemastering', 'Magic Items', 'Monsters'];
const sectionTitle = name => 'SRD ' + name;
const rows = readdirSync(source, { recursive: true }).map(path => path.replaceAll('\\', '/'))
  .filter(path => /^(?:\d\d_.*\/.*|Legal|README)\.md$/.test(path)).sort();
const pages = new Map();
const names = new Map();
const missing = new Set();
const label = path => basename(path, '.md').replaceAll('_', ' ');
const title = path => {
  if (path === 'README.md') return 'About reForged';
  if (path.includes('Magic_Items_Each/') && ['Armor', 'Shield'].includes(label(path))) return label(path) + ' (magic item)';
  return label(path);
};
for (const path of rows) {
  const name = title(path);
  if (names.has(name.toLowerCase())) throw Error('Duplicate title: ' + name);
  names.set(name.toLowerCase(), name);
}
const wikiLink = (name, text = name) => name === text ? '[[' + name + ']]' : '[[' + name + '|' + text + ']]';
for (const path of rows) {
  const name = title(path);
  const match = path.match(/^(\d\d)_/);
  const section = match && sections[Number(match[1]) - 1];
  let md = readFileSync(join(source, path), 'utf8').replace(/\r\n/g, '\n');
  const first = md.match(/^#{1,6} (.+)\n/);
  if (first && first[1].toLowerCase() === label(path).toLowerCase()) {
    md = md.slice(first[0].length).replace(/^\s*\n/, '');
  }
  if (path === 'README.md') {
    md = md.replace(/^!\[.*?\]\(SRD-reForged\.png\)\n/m, '')
      .replaceAll('../../archive/', repo + '/archive/').replaceAll('../../issues', repo + '/issues')
      .replaceAll('../../pulls', repo + '/pulls');
  }
  md = md.replace('[Nightmare](new/Nightmare.md)', '[[Nightmare]]');
  let wiki = execFileSync(pandoc, ['-f', 'gfm+wikilinks_title_after_pipe', '-t', 'mediawiki', '--wrap=none'],
    { input: md, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).replace(/\r\n/g, '\n').trim();
  const headingLevels = Array.from(wiki.matchAll(/^(={1,6}) (.+) \1$/gm), m => m[1].length);
  const smallest = Math.min(...headingLevels);
  wiki = wiki.replace(/^(={1,6}) (.+) \1$/gm, (_, marks, heading) => {
    const adjusted = '='.repeat(Math.min(6, marks.length - smallest + 2));
    return adjusted + ' ' + heading + ' ' + adjusted;
  });
  wiki = wiki.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, display) => {
    const resolved = names.get(target.toLowerCase().replaceAll('_', ' '));
    if (!resolved) missing.add(target);
    return resolved ? wikiLink(resolved, display ?? target) : (display ?? target);
  });
  if (section) wiki += '\n\n[[Category:' + sectionTitle(section) + ']]';
  pages.set(name, wiki);
}

const list = paths => paths.map(path => '* ' + wikiLink(title(path), label(path))).join('\n');
for (const [index, section] of sections.entries()) {
  const paths = rows.filter(path => Number(path.slice(0, 2)) === index + 1);
  const dirs = new Map();
  for (const path of paths) {
    const key = path.split('/').length === 2 ? 'Overview and rules' : path.split('/')[1].replaceAll('_', ' ');
    const group = dirs.get(key) ?? [];
    group.push(path);
    dirs.set(key, group);
  }
  const indexText = [...dirs].map(([group, paths]) => '== ' + group + ' ==\n' + list(paths)).join('\n\n');
  pages.set(sectionTitle(section), '[[SRD 5.1]]\n\n' + indexText);
  pages.set('Category:' + sectionTitle(section), 'See [[' + sectionTitle(section) + ']] for the chapter index.');
}
pages.set('SRD 5.1', [
  "'''Dungeons & Dragons 5th Edition (2014) — System Reference Document 5.1'''",
  'Browse the chapters below or use the wiki search to find a rule, spell, magic item or monster.',
  '== Contents ==\n' + sections.map(name => '* ' + wikiLink(sectionTitle(name), name)).join('\n'),
  '== Source and license ==\nBased on the [https://dnd.wizards.com/resources/systems-reference-document System Reference Document 5.1] by Wizards of the Coast LLC, licensed under [https://creativecommons.org/licenses/by/4.0/ CC BY 4.0]. This wiki converts the [' + repo + '/tree/' + commit + ' reForged Markdown adaptation] to MediaWiki wikitext and adds navigation. See [[Legal]] and [[About reForged]].'
].join('\n\n'));
pages.set('MediaWiki:Mainpage', 'SRD 5.1');
pages.set('MediaWiki:Sidebar', '* navigation\n** mainpage|mainpage-description\n' +
  sections.map(name => '** ' + sectionTitle(name) + '|' + name).join('\n') +
  '\n** Legal|License\n** recentchanges-url|recentchanges\n** randompage-url|randompage\n* SEARCH\n* TOOLBOX\n* LANG');

const xml = value => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const timestamp = '2026-12-07T00:00:01Z';
const entries = [...pages].map(([name, wiki], i) => {
  const ns = name.startsWith('MediaWiki:') ? 8 : name.startsWith('Category:') ? 14 : 0;
  const id = i + 1;
  return '  <page><title>' + xml(name) + '</title><ns>' + ns + '</ns><id>' + id +
    '</id><revision><id>' + id + '</id><timestamp>' + timestamp +
    '</timestamp><contributor><username>SRD import</username><id>0</id></contributor><comment>Import reForged SRD 5.1</comment><model>wikitext</model><format>text/x-wiki</format><text xml:space="preserve">' + xml(wiki) + '</text></revision></page>';
});
writeFileSync(output, '<?xml version="1.0" encoding="UTF-8"?>\n<mediawiki xmlns="http://www.mediawiki.org/xml/export-0.11/" version="0.11" xml:lang="en">\n' +
  '  <siteinfo><sitename>D&amp;D SRD 5.1</sitename><dbname>srd</dbname><base>http://localhost:8080/index.php/Main_Page</base><generator>MediaWiki 1.43</generator><case>first-letter</case><namespaces><namespace key="0" case="first-letter"/><namespace key="8" case="first-letter">MediaWiki</namespace><namespace key="14" case="first-letter">Category</namespace></namespaces></siteinfo>\n' +
  entries.join('\n') + '\n</mediawiki>\n');
console.log(JSON.stringify({ commit, sourcePages: rows.length, wikiPages: pages.size, unresolvedSourceLinks: [...missing] }, null, 2));
