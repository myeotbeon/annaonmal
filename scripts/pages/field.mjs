// 업종마다 한 쪽: /interior/ … 첫 화면 / 도 같은 틀을 쓴다.
import { esc, madi, josa, span, askUrl, catUrl, size, ends, tally, quotes, source, bar, foot } from '../lib/page.mjs';

/** 브라우저로 보내는 값. 답 원문은 들어 있지 않다 */
export const client = f => ({
  id: f.id, name: f.name, other: f.other, scene: f.scene, answers: f.data.answers, weeks: f.data.weeks, form: f.form, letter: f.letter, days: f.days,
  words: f.words.map(w => ({ id: w.id, word: w.word, ask: w.ask, n: w.n, size: size(w.share), clause: w.clause, why: w.why, write: w.write, say: w.say.map(r => r instanceof RegExp ? { re: r.source } : r) })),
  // 질문마다 몇 편이 그 말을 했는지. 첫 화면에서 질문을 고르면 이 값으로 글자 크기를 다시 정한다
  questions: Object.fromEntries(f.data.questions.map(q => [q.slug, { answers: q.answers, words: Object.fromEntries(f.words.map(w => [w.id, f.data.words[w.id].questions[q.slug] || 0])) }])),
  sample: f.sample && { src: `/sample/${f.id}.mp3`, seconds: f.sample.seconds, lines: f.sample.lines }
});

/** 폰 한 화면. 글자 크기는 고른 질문의 GenRank.com 답에서 센 값, 굵기는 상담에서 나왔는지가 정한다 */
function stage(f, fields) {
  const d = f.data;
  return `<section class="stage" id="stage" data-state="idle" aria-label="${f.scene}">
<i class="level" aria-hidden="true"></i>
${bar(fields, f.id)}
<div class="lead"><h1>상담받는 동안 폰을 탁자에 두세요.<br>끝나면 안 나온 말만 남습니다.</h1><p class="state" role="status">마이크 없이도 글자를 누르면 물을 말이 뜹니다.</p></div>
<ol class="words">
${f.words.map(w => `<li class="w s${size(w.share)}" data-id="${w.id}"><a href="/${f.id}/${w.id}/">${w.word}</a></li>`).join('\n')}
</ol>
<ol class="talk" aria-label="상담에서 들린 말"></ol>
<div class="key"><label class="pick"><span>AI에게 물은 말</span><select aria-describedby="ends"><option value="">${f.other}를 물은 질문 ${d.questions.length}개를 모두</option>${d.questions.map(q => `<option value="${q.slug}">“${esc(q.text)}”</option>`).join('')}</select></label>
<p>답 <span id="of">${d.answers}</span>편에 드물게 나온 말일수록 큽니다. <span id="ends">${ends(f.words)}</span>. 출처 <a class="from" href="${catUrl(f.categories[0])}" data-all="${catUrl(f.categories[0])}" data-name="GenRank.com ${f.name}">GenRank.com ${f.name}</a>, <span class="weeks">${span(d.weeks)}</span>. <span class="fresh" role="status"></span></p></div>
<div class="dock"><button class="b on" data-do="listen">상담 듣기</button>${f.sample ? `<button class="b" data-do="sample">견본 상담 틀기 <small>${Math.round(f.sample.seconds)}초</small></button>` : ''}
<div class="more"><button class="t" data-do="paste">받은 견적서 붙여 넣기</button><button class="t" data-do="days">물을 날 달력에 넣기</button><button class="t" data-do="shelf" hidden></button></div></div>
</section>`;
}

/** 물을 말은 날마다 다르다: 업체를 옮길 때, 계약하는 날, 공사 전날, 잔금 전날, 무상 수리가 끝나기 전 */
function again(f) {
  if (!f.days) return '';
  const word = id => f.words.find(w => w.id === id), list = d => d.words.map(id => `<a class="w" href="/${f.id}/${id}/">${word(id).word}</a>`).join(' ');
  const pick = { sign: '계약하는 날', start: '공사 시작하는 날', end: '공사 끝나는 날' };
  return `<section id="again"><h2>물을 말은 날마다 다릅니다</h2>
<p>${josa(f.name, '은', '는')} 상담 한 번으로 끝나지 않습니다. 날짜를 고르면 그날 아침 9시에 물을 말을 달력이 알려 줍니다. 고른 날짜는 이 폰 안에서만 씁니다.</p>
<ol class="days">
<li><h3>다음 ${f.other}에 갈 때</h3><div><p>상담이 끝나고 [적어 두기]를 누르면 이 폰에 남습니다. 두 곳부터는 어디서도 안 나온 말만 골라 보여 드립니다.</p></div></li>
${f.days.map(d => `<li data-day="${d.id}"><h3>${d.name}</h3><div><p class="list">${list(d)}</p><p>${d.why}</p>
<p class="when">${d.id === 'year' ? '' : `<label>${pick[d.of]} <input type="date" name="${d.of}"></label> `}<output></output></p><p class="src"><a href="/${f.id}/?day=${d.id}">이날 물을 말만 띄우기</a><a class="google" target="_blank" rel="noopener" hidden>구글 달력에 넣기</a></p></div></li>`).join('\n')}
</ol>
<p class="put"><button class="b on" data-do="calendar" disabled>달력에 넣기</button> <span class="src" role="status">위에서 날짜를 하나 이상 고르세요.</span></p></section>`;
}

export function fieldBody(f, fields, proof) {
  const d = f.data, found = f.words.filter(w => w.clause && w.write.from === 'form' && w.share <= .04);
  return `${stage(f, fields)}
<main>
<section id="found"><h2>${f.found.title}</h2>
<p>${f.found.text.replace('{n}', d.answers).replace('{w}', d.weeks.length)}</p>
<ol class="found">${found.map(w => `<li><div class="left"><p class="src">${f.form.short} ${w.clause.art}</p><h3><a href="/${f.id}/${w.id}/">${w.word}</a></h3><p class="plain">${w.clause.text}</p>${w.harm ? `<p class="src"><a href="${f.harm.url}">${f.harm.text}</a> 가운데 ${w.harm}</p>` : ''}</div>
<div><p class="n">AI 답 ${d.answers}편 가운데 ${w.n}편이 이 말을 했습니다</p>${tally(d, w.id)}${quotes(d.words[w.id].quotes.slice(0, 2), d)}<p class="src">${w.n > 2 ? `<a href="/${f.id}/${w.id}/">나머지 답도 읽기</a>. ` : ''}${source(f)}</p></div></li>`).join('\n')}</ol>
<p class="src">조항: <a href="${f.form.url}">${f.form.no} ${f.form.name}</a>, ${f.form.date}. ${f.form.binds} 금 하나가 답 한 편이고, 긴 금이 그 말을 한 답입니다.</p></section>

${again(f)}

<section id="all"><h2>${f.scene}에서 들어야 할 말 ${madi(f.words.length)}</h2>
<p>말마다 소리 내어 읽을 질문과 계약서에 옮겨 적을 문장을 붙여 두었습니다. 옆의 수는 그 말을 한 AI 답입니다.</p>
<ul class="index">${f.words.map(w => `<li><a href="/${f.id}/${w.id}/">${w.word}</a><span data-n="${w.id}">${w.n}편</span></li>`).join('')}</ul>
<p class="src" style="margin-top:14px">AI 답 <span data-answers>${d.answers}</span>편 기준. 출처 <a href="${catUrl(f.categories[0])}">GenRank.com ${f.name}</a>, <span data-weeks>${span(d.weeks)}</span>.</p></section>

<section id="questions"><h2>AI에게 이렇게만 묻고 상담에 간다면</h2>
<p>질문마다 AI 답을 모두 뒤져, 단 한 편에도 안 나온 말을 골랐습니다.</p>
<ul class="asks">${d.questions.map(q => { const none = f.words.filter(w => !d.words[w.id].questions[q.slug]); return `<li><a class="q" href="/q/${q.slug}/">“${esc(q.text)}”</a><p>${none.length ? `답 ${q.answers}편에 안 나온 말 ${madi(none.length)}: ${none.slice(0, 6).map(w => w.word).join(', ')}${none.length > 6 ? ' …' : ''}` : `답 ${q.answers}편에 모든 말이 한 번은 나왔습니다`}</p><p class="src"><a href="${askUrl(q.slug)}">GenRank.com에서 이 질문의 답 보기</a>, ${span(d.weeks)}</p></li>`; }).join('')}</ul></section>

<section id="sound"><h2>소리는 폰 밖으로 나가지 않습니다</h2>
<p>말소리를 글자로 바꾸는 파일을 폰에 내려받아 폰 안에서 돌립니다. 이 사이트에는 소리를 받을 서버가 없고, 한 번 받아 두면 비행기 모드에서도 듣습니다. 소리는 글자로 바뀌는 즉시 버리고, 걸린 말 앞뒤 몇 어절만 폰에 남깁니다.</p>
${proof ? `<p>${proof.line}</p>` : ''}<p class="src"><a href="/how/">세는 법과 알아듣는 정확도</a></p></section>

<section id="shop"><h2>${f.other}라면, 손님이 묻기 전에</h2>
<p>홈페이지 소개 글이나 견적서 양식을 붙여 넣어 보세요. 손님이 끝내 못 듣고 돌아갈 말이 굵게 남습니다. <button class="t" data-do="paste">우리 글 붙여 넣기</button></p></section>
</main>
${foot(fields)}`;
}
