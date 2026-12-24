// Large year files are loaded when an issue is opened or a catalog search is submitted.
const archiveByName = new Map(journalArchiveIndex.map(journal => [journal.name, journal]));
const archiveFiles = new Map();

async function readJournalData(file) {
  const response = await fetch(file);
  if (!response.ok || !response.body) throw new Error('Archive unavailable');
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
}

function readArchiveYear(journal, year) {
  const file = 'journal-data/' + journal.issn.toLowerCase() + '-' + year + '.json.gz';
  if (!archiveFiles.has(file)) {
    archiveFiles.set(file, readJournalData(file).catch(error => {
      archiveFiles.delete(file);
      throw error;
    }));
  }
  return archiveFiles.get(file);
}

function eachArchiveYear(journal, year) {
  if (year) return journal.years[year] ? [[journal, year]] : [];
  return Object.keys(journal.years).sort().reverse().map(value => [journal, value]);
}

function archiveIssue(volume, issue, month, year) {
  return { volume, issue, month, year };
}

function archivePaper([doi, title, authorLine], journal, scope) {
  return {...scope, id: doi, doi, title, authors: authorLine.split(' · '), journal: journal.name, published: true};
}

async function archivedIssuePapers(journal, year, issueKey) {
  if (!journal?.years[year]) return [];
  const editions = await readArchiveYear(journal, year);
  const group = editions.find(([vol, issue, month]) => journalCatalog.issueKey(archiveIssue(vol, issue, month, year)) === issueKey);
  if (!group) return [];
  const [vol, issue, month, , papers] = group;
  return papers.map(paper => archivePaper(paper, journal, archiveIssue(vol, issue, month, year)));
}

async function searchArchivedPapers(journal, year, terms, fixedIssue = '') {
  const tasks = journal ? eachArchiveYear(journal, year) :
    journalArchiveIndex.flatMap(entry => eachArchiveYear(entry, year));
  const results = [];
  const seen = new Set();
  let incomplete = false;
  const parallelReads = 3;
  for (let position = 0; position < tasks.length; position += parallelReads) {
    const chunk = tasks.slice(position, position + parallelReads);
    await Promise.all(chunk.map(async ([entry, value]) => {
      try {
        const editions = await readArchiveYear(entry, value);
        for (const [vol, issue, month, , records] of editions) {
          const scope = archiveIssue(vol, issue, month, value);
          if (fixedIssue && journalCatalog.issueKey(scope) !== fixedIssue) continue;
          for (const row of records) {
            const [doi, title, authors] = row;
            if (seen.has(doi)) continue;
            const score = searchScore(title, doi + ' ' + authors + ' ' + entry.name, terms);
            if (!score) continue;
            seen.add(doi);
            results.push({paper: archivePaper(row, entry, scope), score});
          }
        }
      } catch {
        incomplete = true;
      }
    }));
    // A global search should not retain the entire collection after matching it.
    for (const [entry, value] of chunk) archiveFiles.delete('journal-data/' + entry.issn.toLowerCase() + '-' + value + '.json.gz');
  }
  return { results, incomplete };
}

function archiveCoverage() {
  let issues = 0;
  let articles = 0;
  for (const journal of journalArchiveIndex) {
    for (const editions of Object.values(journal.years)) {
      for (const [, issue, , , count] of editions) {
        if (issue) issues++;
        articles += count;
      }
    }
  }
  return { journals: journalArchiveIndex.length, issues, articles };
}
