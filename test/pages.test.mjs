// 만든 쪽을 모두 열어 약속을 확인한다. 먼저 node scripts/build.mjs로 쪽을 만들어 둔다.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : path.join(d, e.name));
const ready = fs.existsSync(OUT), pages = ready ? walk(OUT).filter(f => f.endsWith('.html')).map(f => ({ at: '/' + path.relative(OUT, f).replace(/\\/g, '/').replace(/index\.html$/, ''), html: fs.readFileSync(f, 'utf8') })) : [];
const skip = !ready && '쪽을 아직 만들지 않았습니다';
const bare = html => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('쪽마다 제목, 설명, 공유 그림이 있고 서로 다르다', { skip }, () => {
  const seen = { title: new Set(), description: new Set() };
  for (const { at, html } of pages) {
    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1], desc = /<meta name="description" content="([^"]+)"/.exec(html)?.[1], og = /<meta property="og:image" content="https:\/\/[^/]+(\/og\/[^"]+)"/.exec(html)?.[1], alt = /<meta property="og:image:alt" content="([^"]+)"/.exec(html)?.[1];
    assert.ok(title && desc && og && /그림/.test(alt), at); assert.ok(fs.existsSync(path.join(OUT, og)), `${at} 공유 그림 ${og}`);
    for (const [k, v] of [['title', title], ['description', desc]]) { assert.ok(!seen[k].has(v), `${at} ${k}이 겹칩니다: ${v}`); seen[k].add(v); }
    assert.ok(/<h1/.test(html), at);
  }
});
test('수를 적은 쪽에는 GenRank.com 링크와 측정 주가 있다', { skip }, () => {
  for (const { at, html } of pages) if (/답 \d+편/.test(bare(html))) { assert.ok(/href="https:\/\/www\.genrank\.com\/ko-kr\/[qc]\//.test(html), at); assert.ok(/\d+월 \d+일[^.]{0,20}(측정|까지)/.test(bare(html)), at); }
});
test('안쪽 링크가 모두 열린다', { skip }, () => {
  for (const { at, html } of pages) for (const [, to] of html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) { const f = path.join(OUT, to); assert.ok(fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html'))), `${at} → ${to}`); }
});
test('빈말과 순위 표현을 쓰지 않는다', { skip }, () => {
  for (const { at, html } of pages) { const text = bare(html).replace(/“[^”]*”/g, ''); const bad = /AI 기반|한눈에|인사이트|스마트한|혁신|undefined|NaN|\[object/.exec(text); assert.ok(!bad, `${at} ${bad?.[0]}`); }
});
test('브라우저 코드가 바깥 주소를 부르지 않는다', () => {
  const link = ['https://www.genrank.com/ko-kr/q/', 'https://calendar.google.com/calendar/render'];   // 사람이 눌러서 여는 링크 둘. 코드가 부르는 주소가 아니다
  for (const f of walk(path.join(ROOT, 'src')).filter(f => f.endsWith('.js'))) { const text = link.reduce((t, l) => t.replaceAll(l, ''), fs.readFileSync(f, 'utf8')); assert.ok(!/https?:\/\/(?!localhost)/.test(text), f); }
  const csp = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).headers[0].headers.find(h => h.key === 'Content-Security-Policy').value; assert.match(csp, /connect-src 'self';/);
});
const data = fs.readdirSync(path.join(ROOT, 'data')).filter(f => f !== 'hearing.json').map(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')));
test('업종마다 질문 고르기와 질문 쪽이 짝이 맞는다', { skip }, () => {
  assert.equal(data.length, 6);
  for (const d of data) {
    const home = pages.find(p => p.at === `/${d.field}/`).html, ids = [...home.matchAll(/<option value="([^"]+)"/g)].map(m => m[1]); assert.deepEqual(ids, d.questions.map(q => q.slug));
    for (const id of ids) { const p = pages.find(p => p.at === `/q/${id}/`); assert.ok(p, id); assert.ok(p.html.includes(`/${d.field}/?q=${id}`)); assert.ok(p.html.includes(`https://www.genrank.com/ko-kr/q/${id}`)); }
    assert.ok(home.includes(`<a href="/${d.field}/" aria-current="page">`), d.field); assert.ok(home.includes('data-do="sample"'), d.field);
  }
});
test('첫 화면에 말로 적은 피해의 몫이 업종마다 적어 둔 통계와 맞는다', { skip }, async () => {
  const num = t => +/([\d,만 ]+)건/.exec(t)[1].replace(/만\s?/, m => m && '').replace(/[, ]/g, ''), text = bare(pages.find(p => p.at === '/').html);
  const part = async (id, word) => { const f = (await import(`../content/${id}.mjs`)).default; return num(f.words.find(w => w.id === word).harm.replace(/.*%, /, '')) / num(f.harm.text); };
  assert.match(text, /필라테스는 열 건 가운데 아홉 건이, 산후조리원은 절반이 넘게 계약을 끝내다 생긴 일이었습니다\. 헬스장은 절반이 PT 계약을 끝내다/);
  const [pilates, postpartum, gym] = [await part('pilates', 'refund'), await part('postpartum', 'cancel'), await part('gym', 'refund')];
  assert.ok(pilates >= .9 && pilates < .95, `필라테스 ${pilates}`); assert.ok(postpartum > .5 && postpartum < .6, `산후조리원 ${postpartum}`); assert.ok(Math.abs(gym - .5) < .01, `헬스장 ${gym}`);
});
test('첫 화면의 여섯 업종 띠에 적은 편수가 자료와 같다', { skip }, async () => {
  const text = bare(pages.find(p => p.at === '/').html); let all = 0, quit = 0;
  for (const d of data) { const f = (await import(`../content/${d.field}.mjs`)).default, n = new Set(f.quit.flatMap(id => d.words[id].marks)).size; assert.ok(text.includes(`${f.name} AI 답 ${d.answers}편 가운데 ${n}편`), f.name); all += d.answers; quit += n; }
  assert.ok(text.includes(`AI 답 ${all.toLocaleString('ko-KR')}편을 모두 뒤졌습니다`)); assert.ok(text.includes(`한 번이라도 말한 답은 ${quit}편`)); const fees = data.reduce((n, d) => n + d.fees.length, 0); assert.ok(text.includes(`위약금이 얼마인지 말한 답은 ${fees ? `${fees}편뿐입니다` : '한 편도 없습니다'}`)); assert.ok(text.includes(`이름을 댄 답은 ${data.reduce((n, d) => n + d.named, 0)}편`));
});
test('약관과 견준 문장은 거기 적은 말이 지금도 드물 때만 쓴다', async () => {
  const { fieldBody } = await import('../scripts/pages/field.mjs'), { FIELDS } = await import('../scripts/lib/fields.mjs');
  const load = async () => Promise.all(FIELDS.map(async id => { const f = (await import(`../content/${id}.mjs`)).default, data = JSON.parse(fs.readFileSync(path.join(ROOT, `data/${id}.json`), 'utf8')); return { ...f, data, words: f.words.map(w => ({ ...w, n: data.words[w.id].n, share: data.words[w.id].n / data.answers })) }; }));
  const all = await load(), proof = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hearing.json'), 'utf8')), says = f => /대어 보니, ([^<]*?) 거의/.exec(fieldBody(f, all, proof))[1];
  for (const f of all) {
    assert.ok(f.found.of.length && f.found.of.every(id => f.words.some(w => w.id === id)), f.id); const own = /대어 보니, (.*?) 거의/.exec(f.found.text)[1];
    for (const w of f.words) w.share = 0; assert.equal(says(f), own, f.id);
    f.words.find(w => w.id === f.found.of[0]).share = .2; assert.equal(says(f), '아래에 적은 말은', f.id);
  }
});
test('글로 적은 견본 결과가 견본의 받아쓰기, 자료의 편수와 같고, 꼭 물을 말마다 물을 문장과 계약서 문장이 있다', { skip }, async () => {
  const { madi, size, esc } = await import('../src/ko.js');
  for (const d of data) {
    const f = (await import(`../content/${d.field}.mjs`)).default, s = JSON.parse(fs.readFileSync(path.join(ROOT, `src/sample/${d.field}.json`), 'utf8')), hits = s.lines.flatMap(l => l.hits);
    const sure = new Set(hits.filter(h => h.sure).map(h => h.id)), heard = new Set(hits.map(h => h.id)), rest = f.words.filter(w => !heard.has(w.id)), must = rest.filter(w => size(d.words[w.id].n / d.answers) < 3).sort((a, b) => d.words[a.id].n - d.words[b.id].n);
    for (const at of d.field === 'interior' ? ['/', '/interior/'] : [`/${d.field}/`]) {
      const html = /<section id="left">[\s\S]*?<\/section>/.exec(pages.find(p => p.at === at).html)[0], text = bare(html);
      assert.ok(text.includes(`${madi(f.words.length)} 가운데 ${madi(sure.size)}가 나오고 ${madi(rest.length)}가 안 나왔습니다`), at); assert.equal(sure.size + rest.length + (heard.size - sure.size), f.words.length, at);
      assert.ok(text.includes(`꼭 물을 말 ${madi(must.length)}`), at); assert.ok(html.includes('data-do="result"'), at);
      for (const w of must.slice(0, 5)) { assert.ok(html.includes(`“${esc(w.ask)}”`) && html.includes(w.write.text), `${at} ${w.word}`); assert.ok(text.includes(`${w.word} AI 답 ${d.answers} 편 가운데 ${d.words[w.id].n}편`), `${at} ${w.word} 편수`); }
      for (const w of f.words) assert.ok(html.includes(`/${d.field}/${w.id}/`), `${at} ${w.word}`);
    }
  }
});
test('견본 상담에서 걸린 말이 모두 말 목록에 있고, 줄이 시간 차례다', async () => {
  for (const d of data) { const s = JSON.parse(fs.readFileSync(path.join(ROOT, `src/sample/${d.field}.json`), 'utf8')); let at = -1;
    for (const l of s.lines) { assert.ok(l.at > at && l.to <= s.seconds + 1, d.field); at = l.at; for (const h of l.hits) assert.ok(d.words[h.id], h.id); } assert.ok(s.lines.some(l => l.hits.length), d.field); }
});
test('화면에 넘긴 자료만으로도 화면의 말을 그대로 읽으면 지워진다', { skip }, async () => {
  const { finder } = await import('../src/ear/find.js'), { asks } = await import('../src/ear/again.js');
  for (const d of data) {
    const f = JSON.parse(/id="field">([^<]+)</.exec(pages.find(p => p.at === `/${d.field}/`).html)[1]), own = (await import(`../content/${d.field}.mjs`)).default, look = finder(f.words, JSON.parse(fs.readFileSync(path.join(ROOT, `src/ear/sense/${d.field}.json`), 'utf8')));
    const sort = list => list.map(w => typeof w === 'string' ? w : `${w.word}=${w.aloud || ''}`).sort(); assert.deepEqual(sort(asks(f)), sort(asks(own)), d.field); assert.ok(f.often.split('|').length > 50, d.field);
    for (const w of own.words) for (const say of [w.word, ...(w.aloud || '').split('|')].filter(Boolean)) assert.ok(look(`${say}.`).some(h => h.id === w.id), `${d.field} ${say}`);
  }
});
test('저장소에 키가 없다', () => {
  for (const f of walk(ROOT).filter(f => !/node_modules|[\\/]\.cache|[\\/]model[\\/]|[\\/]vendor[\\/]|[\\/]public[\\/]|\.(png|woff2|mp3)$/.test(f))) assert.ok(!/(gr|genrank|sk)[-_](live|test|key|api)?[-_]?[A-Za-z0-9]{24,}/i.test(fs.readFileSync(f, 'utf8')), f);
});
