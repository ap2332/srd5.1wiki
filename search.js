const status = document.querySelector('#status');
const query = new URLSearchParams(location.search).get('q')?.trim() ?? '';
document.querySelector('#search').value = query;
if (!query) {
  status.textContent = 'Enter a spell, creature, item or rule to search.';
} else {
  try {
    const response = await fetch('/search-data.json');
    if (!response.ok) throw Error('Search index unavailable');
    const entries = await response.json();
    const needle = query.toLowerCase();
    const words = needle.split(/\s+/);
    const hits = entries.map(([title, url, text]) => {
      const name = title.toLowerCase();
      const content = text.toLowerCase();
      const score = name === needle ? 4 : name.startsWith(needle) ? 3 : name.includes(needle) ? 2 :
        words.every(word => content.includes(word) || name.includes(word)) ? 1 : 0;
      return { title, url, text, score, offset: content.indexOf(needle) };
    }).filter(hit => hit.score).sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
    status.textContent = hits.length ? `${hits.length} results for “${query}”${hits.length > 50 ? ' (showing the first 50)' : ''}` : `No results for “${query}”.`;
    for (const hit of hits.slice(0, 50)) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = hit.url;
      link.textContent = hit.title;
      const snippet = document.createElement('p');
      const start = Math.max(0, hit.offset - 35);
      snippet.textContent = (start ? '…' : '') + hit.text.slice(start, start + 165) + (hit.text.length > start + 165 ? '…' : '');
      row.append(link, snippet);
      document.querySelector('#results').append(row);
    }
  } catch {
    status.textContent = 'Search is temporarily unavailable.';
  }
}
