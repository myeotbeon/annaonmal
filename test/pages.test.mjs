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
const data = fs.readdirSync(path.join(ROOT, 'data')).filter(f => !['hearing.json', 'audit.json'].includes(f)).map(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')));
const options = (html, pick) => [...new RegExp(`<span class="pick ${pick}">.*?</select>`).exec(html)[0].matchAll(/<option value="([^"]+)"/g)].map(m => m[1]);
test('업종마다 질문 고르기와 질문 쪽이 짝이 맞는다', { skip }, () => {
  assert.equal(data.length, 6);
  for (const d of data) {
    const home = pages.find(p => p.at === `/${d.field}/`).html, ids = options(home, 'ask'); assert.deepEqual(ids, d.questions.map(q => q.slug));
    for (const id of ids) { const p = pages.find(p => p.at === `/q/${id}/`); assert.ok(p, id); assert.ok(p.html.includes(`/${d.field}/?q=${id}`)); assert.ok(p.html.includes(`https://www.genrank.com/ko-kr/q/${id}`)); }
    assert.ok(home.includes(`<a href="/${d.field}/" aria-current="page">`), d.field); assert.ok(home.includes('data-do="sample"'), d.field);
  }
});
test('업종마다 AI 고르기와 AI 쪽이 짝이 맞고, AI 쪽에 적은 편수가 자료를 따로 센 값과 같다', { skip }, async () => {
  const { gaji, aiName, aiSlug, josa } = await import('../src/ko.js'), { where } = await import('../scripts/lib/ais.mjs'); let checked = 0; const shown = {};
  for (const d of data) {
    const f = (await import(`../content/${d.field}.mjs`)).default, home = pages.find(p => p.at === `/${d.field}/`).html, now = d.ais.filter(ai => !d.until[ai]); assert.deepEqual(options(home, 'who').sort(), now.map(aiSlug).sort());
    for (const ai of now) {
      const k = d.ais.indexOf(ai), mine = d.by.filter(x => x === k).length, n = id => d.words[id].marks.filter(i => d.by[i] === k).length, none = f.words.filter(w => !n(w.id));
      const page = pages.find(p => p.at === `/ai/${aiSlug(ai)}/`); assert.ok(page, ai); const band = new RegExp(`<li id="${d.field}"[\\s\\S]*?</li>`).exec(page.html)[0], text = bare(band);
      assert.ok(text.includes(`${f.name} 답 ${mine}편${none.length ? `이 모두 빠뜨린 말 ${gaji(none.length)}` : '에 모든 말이 한 번은 나왔습니다'}`), `${ai} ${d.field}`); (shown[ai] ??= []).push([mine, d.askedBy[ai] || 0]); assert.ok(band.includes(`/${d.field}/?ai=${aiSlug(ai)}`));
      const listed = [...band.matchAll(new RegExp(`href="/${d.field}/([a-z]+)/"`, 'g'))].map(m => m[1]); assert.deepEqual(listed.sort(), none.map(w => w.id).sort(), `${ai} ${d.field}`);
      const rare = /‘([^’]+)’[은는] (\d+)편 가운데 (\d+)편에만 나왔습니다\. 나머지 AI의 답에서는 (\d+)편 가운데 (\d+)편에 나왔습니다/.exec(text);
      if (rare) { const w = f.words.find(w => w.word === rare[1]); assert.deepEqual(rare.slice(2).map(Number), [mine, n(w.id), d.answers - mine, d.words[w.id].n - n(w.id)], `${ai} ${rare[1]}`); checked++; }
      assert.ok(bare(home).includes(`${aiName(ai)} ${where(ai)} 답 ${mine}편${none.length ? '이 모두 빠뜨린 말' : '에 모든 말이'}`), `${d.field} ${ai}`); assert.ok(page.html.includes(`${josa(aiName(ai), '이', '가')} <br>빠뜨린 말`));
    }
  }
  assert.ok(checked > 5);
  // 머리글에 적은 편수는 아래에 펼친 업종 편수의 합이다
  for (const [ai, list] of Object.entries(shown)) { const text = bare(pages.find(p => p.at === `/ai/${aiSlug(ai)}/`).html), n = list.reduce((s, x) => s + x[0], 0), back = list.reduce((s, x) => s + x[1], 0); assert.ok(text.includes(`한 답 ${n + back}편(`), ai); if (back) assert.ok(text.includes(`남은 ${n}편`), ai); }
});
test('첫 화면에 넘긴 표로 질문과 AI를 고쳐 세어도 자료의 편수와 같다', { skip }, async () => {
  const { count } = await import('../src/count.js'), { aiSlug } = await import('../src/ko.js');
  for (const d of data) {
    const f = JSON.parse(/id="field">([^<]+)</.exec(pages.find(p => p.at === `/${d.field}/`).html)[1]); assert.equal(count(f).answers, d.answers);
    for (const w of f.words) assert.equal(count(f).words[w.id], w.n); for (const q of d.questions) assert.equal(count(f, q.slug).answers, q.answers); for (const ai of d.ais) assert.equal(count(f, '', aiSlug(ai)).answers, d.byAI[ai]);
  }
});
test('첫 화면에 말로 적은 피해의 몫이 업종마다 적어 둔 통계와 맞는다', { skip }, async () => {
  const nums = t => [...t.matchAll(/((?:\d+만 )?[\d,]+)건/g)].map(m => { const [a, b] = m[1].includes('만') ? m[1].split('만 ') : [0, m[1]]; return a * 10000 + +b.replace(/,/g, ''); }), text = bare(pages.find(p => p.at === '/').html);
  const load = async id => (await import(`../content/${id}.mjs`)).default, harm = (f, id) => f.words.find(w => w.id === id).harm;
  const [pilates, gym] = await Promise.all(['pilates', 'gym'].map(load)), [pt, quit] = nums(harm(gym, 'refund'));
  assert.match(text, /필라테스와 헬스장 PT는 한국소비자원에 들어온 피해구제 신청 열 건 가운데 아홉 건이 계약을 끝내다 생긴 일이었습니다/);
  const near = (name, share, from, to) => assert.ok(share >= from && share < to, `${name} ${share}`);
  near('필라테스', nums(harm(pilates, 'refund'))[0] / nums(pilates.harm.text)[0], .9, .95); near('헬스장 PT', quit / pt, .9, .95);
  // 괄호에 적은 몫(%)은 앞의 건수를 분모로 나눈 값과 같다
  for (const f of await Promise.all(data.map(d => load(d.field)))) for (const w of f.words) { const m = /([\d,]+)건\(([\d.]+)%\)/.exec(w.harm || ''); if (!m) continue; const list = nums(f.harm.text), of = f.id === 'gym' ? pt : list[list.length - 1]; near(`${f.id} ${w.id}`, +m[1].replace(/,/g, '') / of * 100, +m[2] - .06, +m[2] + .06); }
});
test('첫 화면이 견준 하자보수와 덮기 전 사진의 편수가 자료와 같고, 드물지 않게 되면 그 절을 싣지 않는다', { skip }, async () => {
  const { pair } = await import('../scripts/pages/pair.mjs'), f = (await import('../content/interior.mjs')).default, d = data.find(d => d.field === 'interior'), text = bare(pages.find(p => p.at === '/').html);
  const n = id => d.words[id].n, words = f.words.map(w => ({ ...w, n: n(w.id), share: n(w.id) / d.answers })), at = (id, share) => pair({ ...f, data: d, words: words.map(w => w.id === id ? { ...w, share } : w) });
  assert.ok(text.includes(`하자보수는 ${n('warranty')}편이 말하는데 덮기 전 사진은 ${n('hidden')}편뿐입니다`)); for (const id of ['warranty', 'hidden', 'holdback']) assert.ok(text.includes(`AI 답 ${d.answers}편 가운데 ${n(id)}편에 이런 말이 나옵니다`), id);
  assert.ok(at('warranty', .9)); assert.equal(at('holdback', .2), ''); assert.equal(at('warranty', .3), ''); assert.equal(pair({ ...f, pair: undefined }), '');
});
test('첫 화면의 여섯 업종 띠에 적은 편수가 자료와 같다', { skip }, async () => {
  const text = bare(pages.find(p => p.at === '/').html); let all = 0, quit = 0;
  for (const d of data) { const f = (await import(`../content/${d.field}.mjs`)).default, n = new Set(f.quit.flatMap(id => d.words[id].marks)).size; assert.ok(text.includes(`${f.name} AI 답 ${d.answers}편 가운데 ${n}편`), f.name); all += d.answers; quit += n; }
  assert.ok(text.includes(`AI 답 ${all.toLocaleString('ko-KR')}편을 모두 뒤졌습니다`)); assert.ok(text.includes(`한 번이라도 말한 답은 ${quit}편`)); const fees = data.reduce((n, d) => n + d.fees.length, 0); assert.ok(text.includes(`위약금을 금액이나 비율로 적은 답은 ${fees ? `${fees}편입니다` : '한 편도 없습니다'}`)); const { fee } = await import('../scripts/lib/text.mjs'); for (const d of data) { assert.equal(!!d.fees.length, !!d.feeSays.length, d.field); for (const q of d.feeSays) assert.ok(fee(q.text), q.text); if (fees === 1 && d.fees.length) assert.ok(text.includes(d.feeSays[0].text), '그 한 편을 보여 준다'); }
  if (fees <= all * .01) assert.ok(text.includes(`위약금으로 얼마를 떼는지 말한 AI 답은 ${all.toLocaleString('ko-KR')}편에 ${fees ? `${fees}편뿐입니다` : '한 편도 없습니다'}`)); assert.ok(text.includes(`이라는 말이 나온 답은 ${data.reduce((n, d) => n + d.named, 0)}편이고, 공정거래위원회 것이라고까지 말한 답은 ${data.reduce((n, d) => n + d.ftcNamed, 0)}편`));
});
test('약관과 견준 문장은 거기 적은 말이 지금도 드물 때만 쓴다', async () => {
  const { fieldBody } = await import('../scripts/pages/field.mjs'), { FIELDS } = await import('../scripts/lib/fields.mjs');
  const load = async () => Promise.all(FIELDS.map(async id => { const f = (await import(`../content/${id}.mjs`)).default, data = JSON.parse(fs.readFileSync(path.join(ROOT, `data/${id}.json`), 'utf8')); return { ...f, data, words: f.words.map(w => ({ ...w, n: data.words[w.id].n, share: data.words[w.id].n / data.answers })) }; }));
  const all = await load(), proof = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hearing.json'), 'utf8')), says = f => /대어 보니, ([^<]*?) 거의/.exec(fieldBody(f, all, proof))[1];
  const { six } = await import('../scripts/pages/six.mjs'), title = () => /<h2>(.*?)<\/h2>/.exec(six(all))[1], keep = all[0].data.fees; assert.match(title(), /위약금으로 얼마를 떼는지/); all[0].data.fees = Array(100).fill(0); assert.match(title(), /그만두는 법은/); all[0].data.fees = keep;   // 액수를 말한 답이 늘면 제목도 바뀐다
  for (const f of all) {
    assert.ok(f.found.of.length && f.found.of.every(id => f.words.some(w => w.id === id)), f.id); const own = /대어 보니, (.*?) 거의/.exec(f.found.text)[1];
    for (const w of f.words) w.share = 0; assert.equal(says(f), own, f.id);
    f.words.find(w => w.id === f.found.of[0]).share = .2; assert.equal(says(f), '아래에 적은 말은', f.id);
  }
});
test('글로 적은 예시 결과가 예시의 받아쓰기, 자료의 편수와 같고, 먼저 물어볼 말마다 질문과 계약서 문장이 있다', { skip }, async () => {
  const { gaji, size, esc } = await import('../src/ko.js');
  for (const d of data) {
    const f = (await import(`../content/${d.field}.mjs`)).default, s = JSON.parse(fs.readFileSync(path.join(ROOT, `src/sample/${d.field}.json`), 'utf8')), hits = s.lines.flatMap(l => l.hits);
    const sure = new Set(hits.filter(h => h.sure).map(h => h.id)), heard = new Set(hits.map(h => h.id)), rest = f.words.filter(w => !heard.has(w.id)), must = rest.filter(w => size(d.words[w.id].n / d.answers) < 3).sort((a, b) => d.words[a.id].n - d.words[b.id].n);
    for (const at of d.field === 'interior' ? ['/', '/interior/'] : [`/${d.field}/`]) {
      const html = /<section id="left">[\s\S]*?<\/section>/.exec(pages.find(p => p.at === at).html)[0], text = bare(html);
      assert.ok(text.includes(`${gaji(f.words.length)} 가운데 ${gaji(sure.size)}가 나오고 ${gaji(rest.length)}가 안 나왔습니다`), at); assert.equal(sure.size + rest.length + (heard.size - sure.size), f.words.length, at);
      assert.ok(text.includes(`먼저 물어볼 말 ${gaji(must.length)}`), at); assert.ok(html.includes('data-do="result"'), at);
      for (const w of must.slice(0, 5)) { assert.ok(html.includes(`“${esc(w.ask)}”`) && html.replace(/\u00a0/g, ' ').includes(w.write.text), `${at} ${w.word}`); assert.ok(text.includes(`${w.word} AI 답 ${d.answers} 편 가운데 ${d.words[w.id].n}편`), `${at} ${w.word} 편수`); }
      for (const w of f.words) assert.ok(html.includes(`/${d.field}/${w.id}/`), `${at} ${w.word}`);
    }
  }
});
test('예시 상담에서 걸린 말이 모두 말 목록에 있고, 줄이 시간 차례다', async () => {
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
