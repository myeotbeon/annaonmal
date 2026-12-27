// 말마다 한 쪽: /interior/late/, /interior/hidden/ … 물어볼 말, 표준계약서 조항, 계약서 문장, 그 말을 한 AI 답의 인용
import { esc, josa, span, catUrl, tally, quotes, source, hurt, shell, bar, foot } from '../lib/page.mjs';
import { split } from '../lib/ais.mjs';

export function wordPage(f, w, fields) {
  const d = f.data, q = d.words[w.id], share = `AI 답 ${d.answers}편 가운데 ${w.n}편`, none = `AI 답 ${d.answers}편 가운데 한 편에도 안 나온 말`, law = w.clause?.law || w.clause?.then;
  const far = split(f, w), one = s => `<a href="/ai/${s.slug}/#${f.id}">${s.name}</a>${josa(s.name, '은', '는').slice(s.name.length)} ${s.answers}편 가운데 `, rest = f.words.filter(x => x.id !== w.id), days = (f.days || []).filter(x => x.words.includes(w.id));
  return shell({
    path: `/${f.id}/${w.id}/`, og: `${f.id}-${w.id}`, alt: `큰 글자로 ‘${w.word}’, 그 아래 “${w.ask}” ${w.n ? `${share}에 나온 말` : none}이라고 적은 그림`, paper: f.paper, ink: f.ink,
    title: `${w.word}: ${f.scene}에서 물어볼 말 | 안 나온 말`,
    desc: `“${w.ask}” ${!w.clause || w.clause.art === '전문' ? '' : `관련 조항은 ${f.form.short} ${w.clause.art}입니다. `}${w.n ? `${share}에 나온 말` : none}입니다.`,
    body: `<div class="one">${bar(fields, f.id)}
<h1>${w.word}</h1><p class="ask">“${w.ask}”</p>
<div class="go"><a class="b on" href="/${f.id}/">상담 때 켜 둘 화면 열기</a><button class="b" data-do="copy" data-text="${esc(w.ask)}">질문 복사</button></div></div>
<main>
${w.clause ? `<section><h2>${f.form.short} ${w.clause.art}</h2><p>${w.clause.text}</p>${w.clause.art === '전문' ? '' : `<p>${w.write.from === 'form' ? law ? `${law} 아래 문장을 적어 두면 더 확실합니다.` : `${f.form.binds} 아래 문장을 적어 달라고 하세요.` : `${law ? law + ' ' : ''}아래 문장은 이 ${f.form.short}${w.write.from === 'plus' ? '보다 자세하니' : '에 없는 약속이니'}, 어느 계약서를 쓰든 적어 달라고 하세요.`}</p>`}${w.harm ? `<p>${hurt(f, w)}입니다.</p>` : ''}<p class="src"><a href="${f.form.url}">${f.form.no} ${f.form.name}</a>, ${f.form.date}</p></section>` : ''}
${!w.clause && w.why ? `<section><h2>왜 묻나요</h2><p>${w.why}</p></section>` : ''}
${w.note ? `<section><h2>직접 확인하는 곳</h2><p>${w.note.text}</p><p class="src"><a href="${w.note.url}">${w.note.link}</a></p></section>` : ''}
<section><h2>계약서에 이렇게 적습니다</h2><p class="copy">${w.write.text}</p><p class="src">${w.write.from === 'form' ? `${f.form.name}의 문구를 짧게 줄였습니다.` : w.write.from === 'plus' ? `${f.form.name}의 문구를 줄이고 이 사이트가 몇 마디를 더한 예문입니다.` : `${f.form.short}에는 없는 약속이라 이 사이트가 쓴 예문입니다.`} <button class="t" data-do="copy" data-text="${esc(w.write.text)}">문장 복사</button></p></section>
${days.length ? `<section><h2>언제 묻나요</h2><p>${days.map(x => x.name).join(', ')}. ${days.some(x => x.of) ? `<a href="/${f.id}/#again">그날 아침에 달력이 알려 주게 하기</a>` : `<a href="/${f.id}/?day=${days[0].id}">이때 물어볼 말만 띄우기</a>`}</p></section>` : ''}
<section><h2>${w.n ? share : `AI 답 ${d.answers}편 가운데 한 편도 없습니다`}</h2>${tally(d, w.id)}<p class="src">세로줄 하나가 답 한 편이고, 길고 진한 줄이 이런 말이 나온 답입니다. 출처 <a href="${catUrl(f.categories[0])}">GenRank.com</a>, ${span(d.weeks)}.</p>
${far ? `<p style="margin-top:26px">AI마다 다릅니다. ${one(far.hi)}${far.hi.n}편이 이 말을 했는데, ${one(far.lo)}${far.lo.n ? `${far.lo.n}편뿐입니다` : '한 편도 없습니다'}.</p>\n` : ''}${q.quotes.length ? `<p style="margin-top:26px">${w.n <= 8 && q.quotes.length >= w.n ? '이런 말이 나온 답은 이것이 전부입니다.' : '이런 말이 나온 답 가운데 몇 편입니다.'}</p>${quotes(q.quotes, d)}` : w.n ? '<p style="margin-top:26px">업체 이름이 들었거나 짧게 끊긴 문장이라 글은 옮기지 않았습니다.</p>' : ''}</section>
<section><h2>함께 들어야 할 말</h2><ul class="index">${rest.slice(0, 12).map(x => `<li><a href="/${f.id}/${x.id}/">${x.word}</a><span>${x.n}편</span></li>`).join('')}</ul><p class="src" style="margin-top:14px">옆의 수는 그 말을 한 AI 답입니다. ${source(f)}</p></section>
</main>${foot(fields)}` });
}
