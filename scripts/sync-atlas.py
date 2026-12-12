# /// script
# requires-python = ">=3.12"
# dependencies = ["article-mcp==0.2.3"]
# ///
"""Refresh the local atlas with uv run scripts/sync-atlas.py (no browser API keys)."""
import json
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime, timezone
from pathlib import Path

from article_mcp.services.arxiv_search import process_arxiv_entry

DATA = Path(__file__).resolve().parents[1] / 'src/components/lab'
QUERIES = {
    '记忆': 'ti:"agent memory" OR ti:"agentic memory"',
    '社会': 'ti:"social simulation" OR ti:"generative agents"',
    '行动': 'ti:"agent planning" OR ti:"agentic reasoning"',
    '检索': 'ti:"literature search" OR ti:"scientific literature" OR ti:"paper retrieval"',
    '评测': 'ti:memory AND (ti:benchmark OR ti:evaluating) AND (abs:agent OR abs:LLM)',
}


def get(url):
    for delay in [0, 5, 12]:
        time.sleep(delay)
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'gqy20-research-atlas/1.0 (https://home.gqy20.top)'})
            with urllib.request.urlopen(req, timeout=40) as response:
                return response.read()
        except OSError:
            if delay == 12:
                raise


def arxiv(**params):
    time.sleep(3.5)
    feed = ET.fromstring(get('https://export.arxiv.org/api/query?' + urllib.parse.urlencode(params)))
    entries = {}
    for entry in feed.findall('{http://www.w3.org/2005/Atom}entry'):
        record = process_arxiv_entry(entry)
        if not record or not record['authors']:
            raise ValueError('Incomplete arXiv result')
        key = re.sub(r'v\d+$', '', record['arxiv_id'])
        if not re.fullmatch(r'\d{4}\.\d{4,5}', key):
            raise ValueError(f'Invalid arXiv identifier: {key}')
        entries[key] = {
            'title': ' '.join(record['title'].split()),
            'author': record['authors'][0],
            'authors': record['authors'],
            'date': date.fromisoformat(record['publication_date']).isoformat(),
        }
    if not entries:
        raise ValueError(f'Empty response for {params}')
    return entries


def snapshot(ids):
    core = arxiv(id_list=','.join(ids), max_results=len(ids))
    if set(core) != set(ids):
        raise ValueError('Missing curated papers')
    works = {}
    for key in ids:
        time.sleep(0.4)
        work = json.loads(get('https://api.openalex.org/works/https://doi.org/10.48550/arXiv.' + key))
        if work['id'] in works:
            raise ValueError('Duplicate OpenAlex mapping')
        works[work['id']] = key
        core[key].update(work=work['id'].split('/')[-1], cited=work['cited_by_count'],
                         refs=work['referenced_works'])
    for key, item in core.items():
        item['refs'] = sorted({works[w] for w in item['refs'] if w in works and works[w] != key})

    more = {}
    seen = {p['title'].casefold() for p in core.values()}
    for group, query in QUERIES.items():
        batch = arxiv(search_query=f'({query}) AND cat:cs.*', sortBy='submittedDate',
                      sortOrder='descending', max_results=85)
        for key, item in batch.items():
            if key in ids or key in more or item['title'].casefold() in seen:
                continue
            if not item['title'] or item['date'] < '2020-01-01':
                continue
            seen.add(item['title'].casefold())
            more[key] = dict(**item, group=group)
    if len(more) < 300 or not any(item['refs'] for item in core.values()):
        raise ValueError('Incomplete snapshot, keeping previous data')
    return {'updated': datetime.now(timezone.utc).date().isoformat(),
            'core': dict(sorted(core.items())), 'more': dict(sorted(more.items(), reverse=True))}


if __name__ == '__main__':
    ids = json.loads((DATA / 'selection.json').read_text())
    data = snapshot(ids)
    target = DATA / 'atlas.json'
    temp = target.with_suffix('.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    temp.replace(target)
    print(len(ids), 'curated,', len(data['more']), 'candidates,',
          sum(len(p['refs']) for p in data['core'].values()), 'citations')
