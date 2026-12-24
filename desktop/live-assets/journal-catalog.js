const journalCatalog = (() => {
  const storageKey = 'joincept-preview-journal-catalog';
  const maximumRows = 200;
  const samples = [
    { id: 'sample', journal: 'Urban Ecology Notes', volume: '12', issue: '2',
      title: 'Measuring Seasonal Change in Urban Green Space', authors: ['叶知远', '陈禾'], doi: '10.55555/academic-test-design', discipline: 'earth' },
    { id: 'canopy-shade', journal: 'Urban Ecology Notes', volume: '12', issue: '2',
      title: 'Canopy Shade across Neighborhood Gardens', authors: ['林若澄', '方煦'], sourceKey: 'demo-ecology:2026-12-2-02', discipline: 'earth' },
    { id: 'edge-flowering', journal: 'Urban Ecology Notes', volume: '12', issue: '1',
      title: 'Flowering Patterns along Managed Meadow Edges', authors: ['周知遥'], sourceKey: 'demo-ecology:2026-12-1-01', discipline: 'earth' },
    { id: 'thin-films', journal: 'Materials Methods Review', volume: '8', issue: '3',
      title: 'Spectral Drift in Heated Thin Films', authors: ['许至远', '苏宁安'], sourceKey: 'demo-materials:2026-8-3-01', discipline: 'physics' },
    { id: 'membranes', journal: 'Materials Methods Review', volume: '8', issue: '2',
      title: 'Salt Transport across Composite Membranes', authors: ['陈述白', '邵禾'], sourceKey: 'demo-materials:2026-8-2-01', discipline: 'chemical' }
  ];

  const published = journalEditions.flatMap(({name, editions}) => editions.flatMap(({volume, issue, date, articles}) =>
    articles.map(article => ({...article, id: article.doi, journal: name, volume, issue, year: date.slice(0, 4), published: true}))));

  function read() {
    let stored;
    try {
      stored = JSON.parse(sessionStorage.getItem(storageKey));
    } catch {
      // The reference catalog is available without browser storage.
    }
    const papers = Array.isArray(stored) ? stored : samples;
    const known = new Set(papers.map(paper => paper.doi));
    return [...papers, ...published.filter(paper => !known.has(paper.doi))];
  }

  function normalizeDOI(value) {
    return value.normalize('NFKC').trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, '').toLowerCase();
  }

  function issueKey(paper) {
    if (paper.month) return JSON.stringify([paper.volume, paper.issue, paper.year, paper.month]);
    return JSON.stringify(paper.year ? [paper.volume, paper.issue, paper.year] : [paper.volume, paper.issue]);
  }

  function prepareImport(input) {
    const current = read();
    const next = [...current];
    const submitted = new Set();
    const changes = { added: 0, updated: 0, unchanged: 0 };
    const errors = [];
    const exampleRow = { journal: 200, volume: 40, issue: 40, year: 4, title: 600, doi: 512, sourceKey: 200 };

    for (const [index, entry] of input.entries()) {
      const row = {};
      const problem = key => errors.push({ row: index + 1, key });
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        problem('catalogInvalidRow');
        continue;
      }
      for (const [field, limit] of Object.entries(exampleRow)) {
        const value = entry[field] ?? '';
        if (typeof value !== 'string' || value.trim().length > limit) problem('catalogInvalidRow');
        row[field] = typeof value === 'string' ? value.trim() : '';
      }
      if (!row.title || !row.journal || !row.issue ||
        !Array.isArray(entry.authors) || !entry.authors.length || entry.authors.length > 200 ||
        entry.authors.some(author => typeof author !== 'string' || !author.trim() || author.trim().length > 200)) {
        problem('catalogMissingFields');
      }
      if (row.year && !/^\d{4}$/.test(row.year)) problem('catalogInvalidYear');
      row.doi = normalizeDOI(row.doi);
      if ((row.doi && !/^10\.\d{4,9}\/[^\s]+$/.test(row.doi)) ||
        (row.sourceKey && !/^[a-z0-9][a-z0-9._-]*:[^\s:]+$/i.test(row.sourceKey)) ||
        (!row.doi && !row.sourceKey)) {
        problem('catalogInvalidIdentifiers');
      }
      if (errors.at(-1)?.row === index + 1) continue;
      row.authors = entry.authors.map(author => author.trim());
      const doiIndex = row.doi ? next.findIndex(paper => paper.doi === row.doi) : -1;
      const sourceIndex = row.sourceKey ? next.findIndex(paper => paper.sourceKey === row.sourceKey) : -1;
      const existingIndex = doiIndex >= 0 ? doiIndex : sourceIndex;
      const existing = next[existingIndex];
      if ((doiIndex >= 0 && sourceIndex >= 0 && doiIndex !== sourceIndex) ||
        (existing?.doi && row.doi && existing.doi !== row.doi) ||
        (existing?.sourceKey && row.sourceKey && existing.sourceKey !== row.sourceKey) ||
        submitted.has(existing?.id)) {
        problem('catalogDuplicateRow');
        continue;
      }
      const paper = { ...row, id: existing?.id ?? 'import-' + (row.doi || row.sourceKey),
        doi: row.doi || existing?.doi || '', sourceKey: row.sourceKey || existing?.sourceKey || '',
        year: row.year || existing?.year || '', published: existing?.published || false,
        discipline: existing?.discipline || '' };
      submitted.add(paper.id);
      if (!existing) {
        next.push(paper);
        changes.added++;
      } else if (Object.keys(row).every(key => JSON.stringify(paper[key]) === JSON.stringify(existing[key] ?? ''))) {
        changes.unchanged++;
      } else {
        next[existingIndex] = paper;
        changes.updated++;
      }
    }
    return { next, changes, errors };
  }

  function save(papers) {
    sessionStorage.setItem(storageKey, JSON.stringify(papers));
  }

  return { read, issueKey, prepareImport, save, maximumRows };
})();
