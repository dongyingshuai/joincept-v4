import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import { runInNewContext } from 'node:vm';

const decompress = promisify(gunzip);

export function catalogResolver(directory, pool, demoId) {
  let sources;
  const loadSources = async () => {
    const read = async (file,name) => runInNewContext(await readFile(join(directory,file),'utf8') +
      '\n;' + name, {}, {timeout:1000});
    const [archive,editions,code] = await Promise.all([
      read('journal-data/index.js','journalArchiveIndex'),read('journal-editions.js','journalEditions'),
      readFile(join(directory,'journal-catalog.js'),'utf8'),
    ]);
    const samples = runInNewContext(code + '\n;journalCatalog.read()', {journalEditions:editions},{timeout:1000}).filter(row=>!row.published);
    return [archive,editions,samples];
  };

  return async function resolvePaper(doi,journal,year,key) {
    if (doi === '10.55555/academic-test-design') return demoId;
    if (!doi && typeof key !== 'string') return null;
    sources ??= loadSources();
    const [archive,editions,samples] = await sources;
    if (!doi) {
      const sample = samples.find(row=>row.sourceKey === key);
      if (!sample) return null;
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const {rows} = await client.query(
          'INSERT INTO "Paper" (id,source,"sourceId",title,journal) VALUES ($1,$2,$3,$4,$5) ' +
          'ON CONFLICT (source,"sourceId") DO UPDATE SET title=EXCLUDED.title RETURNING id',
          [randomUUID(),'LOCAL_PREVIEW',key,sample.title,sample.journal]);
        for (const [position,name] of sample.authors.entries()) {
          await client.query('INSERT INTO "PaperAuthor" (id,"paperId",position,name) VALUES ($1,$2,$3,$4) ON CONFLICT ("paperId",position) DO NOTHING',
            [randomUUID(),rows[0].id,position,name]);
        }
        await client.query('COMMIT');
        return rows[0].id;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }
    if (typeof doi !== 'string' || !/^10\.\d{4,9}\/[^\s]+$/i.test(doi) || doi.length > 512) return null;
    const {rows:[known]} = await pool.query('SELECT id FROM "Paper" WHERE doi=$1',[doi.toLowerCase()]);
    if (known) return known.id;
    if (typeof journal !== 'string' || !/^20\d\d$/.test(year ?? '')) return null;
    const entry = archive.find(item=>item.name===journal);
    const cover = editions.find(item=>item.name===journal);
    if (!entry && !cover) return null;
    const exact = records => records.findIndex(record=>record.doi?.toLowerCase()===doi.toLowerCase());
    let rows = [];
    let issued = '';
    if (entry?.years[year]) {
      const file = join(directory,'journal-data',entry.issn.toLowerCase() + '-' + year + '.json.gz');
      const yearData = JSON.parse(await decompress(await readFile(file)));
      for (const [,,,date,items] of yearData) {
        const index = items.findIndex(([identifier])=>identifier.toLowerCase()===doi.toLowerCase());
        if (index === -1) continue;
        rows = items.slice(Math.max(0,index-4),index+8).map(([doi,title,names])=>({doi,title,authors:names.split(' · ')}));
        issued = date;
        break;
      }
    }
    if (!rows.length) {
      const issue = cover?.editions.find(item=>item.date.startsWith(year) && exact(item.articles)!==-1);
      if (!issue) return null;
      const index = exact(issue.articles);
      rows = issue.articles.slice(Math.max(0,index-4),index+8);
      issued = issue.date;
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      let requested;
      for (const item of [...rows].sort((a,b)=>a.doi.localeCompare(b.doi))) {
        const id = randomUUID();
        const normalized = item.doi.toLowerCase();
        const inserted = await client.query(
          'INSERT INTO "Paper" ("id","doi","source","sourceId","title","journal","publishedOn") VALUES ($1,$2,$3,$2,$4,$5,$6) ON CONFLICT ("doi") DO NOTHING',
          [id,normalized,'LOCAL_CATALOG',item.title,journal,issued || year]);
        if (inserted.rowCount) {
          for (const [position,name] of item.authors.filter(Boolean).entries()) {
            await client.query('INSERT INTO "PaperAuthor" ("id","paperId","position","name") VALUES ($1,$2,$3,$4)',[randomUUID(),id,position,name]);
          }
        }
        if (normalized === doi.toLowerCase()) {
          requested = inserted.rowCount ? id : (await client.query('SELECT "id" FROM "Paper" WHERE doi=$1',[normalized])).rows[0].id;
        }
      }
      await client.query('COMMIT');
      return requested;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  };
}
