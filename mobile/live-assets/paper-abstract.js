// The DOI identifies the published paper. Display only the deposited abstract with a reuse licence.
const paperAbstractRequests = new Map();
const reusableAbstractLicence = /^https?:\/\/(?:www\.)?creativecommons\.org\/(?:licenses\/(?:by|by-sa|by-nd)\/\d+\.\d+|publicdomain\/zero\/1\.0)\/?$/i;
const reusableEuropePmcLicence = /^(?:cc by(?:-sa|-nd)?(?: \d+\.\d+)?|cc0(?: 1\.0)?)$/i;

let paperAbstractIndex;

async function fetchAbstractMetadata(url) {
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(8000)
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

function articleAbstractFromSources(doi, work, records = []) {
  const encodedDoi = doi.split('/').map(encodeURIComponent).join('/');
  const crossref = 'https://api.crossref.org/works/' + encodedDoi;
  const hasText = value => typeof value === 'string' && Boolean(value.trim());
  const byDOI = (Array.isArray(records) ? records : []).filter(item =>
    item.doi?.toLowerCase() === doi && /^(MED|PMC)$/.test(item.source) && hasText(item.abstractText));
  const med = byDOI.find(item => item.source === 'MED' && /^\d+$/.test(item.id));
  const archive = byDOI.find(item => /^PMC\d+$/.test(item.pmcid));
  const reusable = byDOI.find(item => /^PMC\d+$/.test(item.pmcid) && item.isOpenAccess === 'Y' &&
    reusableEuropePmcLicence.test(item.license));
  const pubmedURL = med ? 'https://pubmed.ncbi.nlm.nih.gov/' + med.id + '/#abstract' : '';
  const external = med ? {url: pubmedURL, source: 'PubMed'} :
    archive ? {url: 'https://europepmc.org/articles/' + archive.pmcid, source: 'Europe PMC'} : null;
  const licence = work?.DOI?.toLowerCase() === doi && Array.isArray(work.license) ?
    work.license.find(({URL: url, start, 'content-version': version}) =>
      version === 'vor' && reusableAbstractLicence.test(url) &&
      (!start || Date.parse(start['date-time']) <= Date.now())) : null;

  if (licence && hasText(work.abstract)) {
    return {abstract: {markup: work.abstract, language: work.language, url: crossref, source: 'Crossref', licence: licence.URL}, external};
  }
  if (reusable) {
    return {abstract: {
      markup: reusable.abstractText,
      language: reusable.language,
      url: 'https://europepmc.org/articles/' + reusable.pmcid,
      source: 'Europe PMC',
      licenceName: reusable.license.toUpperCase()
    }, external};
  }
  // A current licence for the published version also covers the same publisher abstract indexed by PubMed.
  if (licence && med && (!med.license || reusableEuropePmcLicence.test(med.license))) {
    return {abstract: {
      markup: med.abstractText, language: med.language, url: pubmedURL, source: 'PubMed', licence: licence.URL
    }, external};
  }
  return {external};
}

async function findPaperAbstract(doi) {
  const encodedDoi = doi.split('/').map(encodeURIComponent).join('/');
  const work = (await fetchAbstractMetadata('https://api.crossref.org/works/' + encodedDoi))?.message;
  const fromCrossref = articleAbstractFromSources(doi, work);
  if (fromCrossref.abstract) return fromCrossref;

  const params = new URLSearchParams({
    query: 'DOI:"' + doi.replace(/["\\]/g, '\\$&') + '"',
    resultType: 'core',
    format: 'json',
    pageSize: '5'
  });
  const repository = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + params;
  const records = (await fetchAbstractMetadata(repository))?.resultList?.result;
  return articleAbstractFromSources(doi, work, records);
}

async function renderPaperAbstract(section, doi, paperUrl, journal) {
  const key = doi.toLowerCase();
  const field = archiveByName.get(journal)?.field;
  paperAbstractIndex ??= field ? readJournalData('journal-data/paper-abstracts-' + field + '.json.gz?v=1').catch(() => null) :
    Promise.resolve(null);
  const stored = (await paperAbstractIndex)?.[key];
  if (!section.isConnected) return;

  const text = section.querySelector('.paper-abstract-content');
  const unavailable = section.querySelector('.paper-abstract-unavailable');
  const fallback = section.querySelector('[data-abstract-external]');
  function showExternal(record) {
    fallback.href = record?.url || paperUrl;
    fallback.textContent = record?.source || fallback.dataset.publisher;
    unavailable.hidden = false;
    section.hidden = false;
  }

  if (stored?.external && !stored.abstract) showExternal(stored.external);
  if (!stored?.abstract && !paperAbstractRequests.has(key)) {
    paperAbstractRequests.set(key, findPaperAbstract(key));
  }
  const result = stored?.abstract ? stored : await paperAbstractRequests.get(key);
  if (!section.isConnected) return;
  const abstract = result?.abstract;
  if (!abstract) {
    showExternal(result?.external || stored?.external);
    return;
  }
  const template = document.createElement('template');
  template.innerHTML = abstract.markup;
  const name = node => node.localName?.split(':').at(-1);
  const blocks = Array.from(template.content.children).filter(element => name(element) === 'abstract');
  const root = blocks.length ? blocks.find(element => /^(?:abstract|summary)?$/i.test(element.getAttribute('abstract-type') || '')) :
    template.content;
  if (!root) {
    showExternal(result.external);
    return;
  }
  const first = root.firstElementChild;
  const heading = section.querySelector('h3');
  if (root.getAttribute?.('abstract-type')?.toLowerCase() === 'summary') heading.textContent = 'Summary';
  if (first && /^(title|h[1-6]|p|b|strong)$/.test(name(first)) && /^(Abstract|Summary)$/i.test(first.textContent.trim())) {
    heading.textContent = first.textContent.trim();
    first.remove();
  }
  const tags = {
    p: 'p', title: 'h4', sec: 'div', h1: 'h4', h2: 'h4', h3: 'h4', h4: 'h4', h5: 'h4', h6: 'h4',
    italic: 'em', bold: 'strong', i: 'em', em: 'em', b: 'strong', strong: 'strong',
    sup: 'sup', sub: 'sub', br: 'br', ul: 'ul', ol: 'ol', li: 'li', list: 'ul', 'list-item': 'li'
  };
  // Rebuild only text and presentational elements. Source attributes and links stay in the source record.
  function append(source, target) {
    for (const child of source.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        target.append(child.textContent);
        continue;
      }
      const tag = name(child);
      if (child.nodeType !== Node.ELEMENT_NODE || /^(script|style|iframe|object|svg|img|link|input|template)$/.test(tag)) continue;
      if (!Object.hasOwn(tags, tag)) {
        append(child, target);
        continue;
      }
      const formatted = document.createElement(tags[tag]);
      append(child, formatted);
      target.append(formatted);
    }
  }
  const body = section.querySelector('.paper-abstract-text');
  append(root, body);
  if (!body.textContent.trim()) {
    showExternal(result.external);
    return;
  }
  const preview = section.querySelector('.paper-abstract-preview');
  const plain = body.cloneNode(true);
  for (const paragraph of plain.querySelectorAll('p, h4, div, li, br')) paragraph.after(' ');
  const words = plain.textContent.replace(/\s+/g, ' ').trim();
  preview.textContent = words.length > 320 ? [...words].slice(0, 320).join('') + '…' : words;
  if (/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(abstract.language)) {
    body.lang = abstract.language;
    preview.lang = abstract.language;
  }
  const source = section.querySelector('[data-abstract-source]');
  source.href = abstract.url;
  source.textContent = abstract.source;
  const licence = section.querySelector('[data-abstract-licence]');
  if (abstract.licence) {
    licence.href = abstract.licence;
    licence.textContent = new URL(abstract.licence).pathname.replace(/\/$/, '').split('/').slice(-2).join(' ').replace(/^zero /i, 'CC0 ').replace(/^by/i, 'CC BY').toUpperCase();
  } else {
    licence.href = abstract.url;
    licence.textContent = abstract.licenceName;
  }
  section.querySelector('[data-abstract-paper]').href = paperUrl;
  unavailable.hidden = true;
  text.hidden = false;
  section.hidden = false;
}
