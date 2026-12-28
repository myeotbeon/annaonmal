// 업종마다 한 쪽: /interior/ … 첫 화면 / 도 같은 틀을 쓴다.
import { esc, gaji, josa, day, span, askUrl, catUrl, size, tally, quotes, source, hurt, bar, foot } from '../lib/page.mjs';
import { left } from './left.mjs';
import { six } from './six.mjs';
import { pair } from './pair.mjs';
import { aisOf } from './ai.mjs';
import { tableOf } from '../lib/count.mjs';
import { current, where } from '../lib/ais.mjs';
import { aiName, aiSlug } from '../../src/ko.js';

const plain = r => r instanceof RegExp ? { re: r.source } : Array.isArray(r) ? r.map(plain) : r;
/** 물어본 뒤에 누르는 단추 [불리한 답, 유리한 답]. content에 적지 않은 말은 app.js가 [안 된대요] [약속받았어요]로 둔다 */
const reply = ({ see = [], told = [], own = {} }, id) => own[id] || (see.includes(id) ? ['안 된대요', '확인했어요'] : told.includes(id) ? ['', '답 들었어요'] : undefined);
/** 브라우저로 보내는 값. 답 원문은 들어 있지 않다 */
export const client = f => ({
  id: f.id, name: f.name, other: f.other, scene: f.scene, doc: f.doc, answers: f.data.answers, weeks: f.data.weeks, form: f.form, letter: f.letter, days: f.days, often: f.often, bye: f.bye, signed: f.signed, place: f.place,
  words: f.words.map(w => ({ id: w.id, word: w.word, aloud: w.aloud, ask: w.ask, n: w.n, size: size(w.share), clause: w.clause, why: w.why, write: w.write, reply: reply(f.reply, w.id), refused: f.refused?.[w.id], named: w.named, must: w.must?.map(plain), say: w.say.map(plain), unless: w.unless && plain(w.unless) })),
  // 답 번호마다 어느 질문에 어느 AI가 한 답인지와, 말마다 그 말을 한 답의 번호. 첫 화면에서 질문이나 AI를 고르면 이 표로 다시 세어 글자 크기를 정한다(src/count.js)
  ...tableOf(f),
  sample: f.sample && { src: `/sample/${f.id}.mp3`, seconds: f.sample.seconds, lines: f.sample.lines }
});

/** 폰 한 화면. 글자 크기와 차례는 고른 질문과 AI의 GenRank.com 답에서 센 값, 굵기는 상담에서 나왔는지가 정한다.
 *  글로 읽을 때 제목 다음이 곧 [마이크 켜기]가 되게 단추를 말 목록 앞에 적는다. 휴대폰에서는 엄지가 닿는 맨 아래에 그린다(app.css의 grid) */
function stage(f, fields) {
  const d = f.data;
  return `<section class="stage" id="stage" data-state="idle" aria-label="${f.scene}">
<i class="level" aria-hidden="true"></i>
${bar(fields, f.id)}
<div class="lead"><h1>상담을 듣고 안 나온 말을 찾아 줍니다. <br>말을 누르면 물어볼 문장이 나옵니다.</h1><p class="state" role="status">${f.when} 마이크를 켜세요. ${f.back}</p></div>
<div class="dock"><button class="b on" data-do="listen">마이크 켜기 <small>녹음하지 않습니다</small></button>${f.sample ? `<button class="b" data-do="sample">예시 상담 틀기 <small>${Math.floor(f.sample.seconds)}초</small></button>` : ''}
<div class="more"><button class="t" data-do="after">받은 ${f.doc}로 찾기</button><button class="t" data-do="just" hidden>방금 한 상담 다시 보기</button>${f.dates.visit ? '<button class="t" data-do="shelf">상담받는 날 달력에 넣기</button>' : '<button class="t" data-do="shelf" hidden></button>'}</div></div>
<ol class="words">
${f.words.map(w => `<li class="w s${size(w.share)}" data-id="${w.id}"><a href="/${f.id}/${w.id}/">${w.word}</a>${size(w.share) === 1 ? `<small>${w.n}편</small>` : ''}</li>`).join('\n')}
</ol>
<ol class="talk" aria-label="상담에서 들린 말"></ol>
<div class="key"><p><span class="pick ask"><span>${f.other} 고르는 질문 ${d.questions.length}개</span><select aria-label="AI에게 물은 말 바꾸기"><option value="">${f.other} 고르는 질문 ${d.questions.length}개</option>${d.questions.map(q => `<option value="${q.slug}">“${esc(q.text)}”</option>`).join('')}</select></span>에 <span class="pick who"><span>여러 AI</span><select aria-label="답한 AI 바꾸기"><option value="">여러 AI</option>${current(f).map(ai => `<option value="${aiSlug(ai)}" data-name="${aiName(ai)}">${aiName(ai)}${where(ai) && ` (${where(ai)})`}</option>`).join('')}</select></span><span id="by">가</span> 한 답 <span id="of">${d.answers}</span>편<span class="grow">에 드문 말일수록 글자가 큽니다</span>. <span class="also">큰 말 옆의 숫자가 그 말을 한 답입니다. </span>출처 <a class="from" href="${catUrl(f.categories[0])}" data-all="${catUrl(f.categories[0])}" data-name="GenRank.com ${f.name}">GenRank.com ${f.name}</a>, <span class="weeks">${span(d.weeks)}</span>. <span class="fresh" role="status"></span></p></div>
</section>`;
}

/** 물어볼 말은 때마다 다르다: 업체를 옮길 때, 계약하는 날, 공사나 이사나 입실 전날, 약관이 정한 기한이 끝나기 전 */
function again(f) {
  if (!f.days) return '';
  const word = id => f.words.find(w => w.id === id), list = d => d.words.map(id => `<a class="w" href="/${f.id}/${id}/">${word(id).word}</a>`).join(' ');
  // 같은 날짜를 따르는 날이 둘이면 날짜 칸은 앞의 것에만 두고, 뒤의 것은 함께 정해진다고 적는다
  const asked = new Set(), when = d => {
    if (!d.of) return '';
    const first = !asked.has(d.of); asked.add(d.of);
    return `<p class="when">${first ? `<label>${f.dates[d.of]} <input type="date" max="9999-12-31" name="${d.of}"></label> ` : ''}<output data-empty="${first ? '' : `${josa(f.dates[d.of], '을', '를')} 고르면 함께 정해집니다.`}"></output></p>`;
  };
  return `<section id="again"><h2>이런 날 다시 여세요</h2>
<p>${josa(f.thing || f.name, '은', '는')} 상담 한 번으로 끝나지 않습니다. 날짜를 고르면 물어볼 날 아침 9시에 달력이 알려 줍니다. 고른 날짜는 이 폰 안에서만 씁니다.</p>
<ol class="days">
${f.days.map(d => `<li data-day="${d.id}"><h3>${d.name}</h3><div><p class="list">${list(d)}</p><p>${d.why}</p>
${when(d)}<p class="src"><a href="/${f.id}/?day=${d.id}">${d.id === 'visit' ? '이날 화면 열기' : `${d.of ? '이날' : '이때'} 물어볼 말만 띄우기`}</a><a class="google" target="_blank" rel="noopener" hidden>구글 달력에 넣기</a></p></div></li>`).join('\n')}
<li><h3>다음 ${f.other}에 갈 때</h3><div><p>[이 ${f.other} 적어 두기]로 남긴 상담은 다시 열 때 첫 화면에 나옵니다. 말을 누르면 다른 곳에서 들은 답이 질문 밑에 보이고, 두 곳부터는 대답이 다른 말과 어디서도 안 나온 말을 골라 드립니다.</p></div></li>
</ol>
<p class="put"><button class="b on" data-do="calendar" disabled>달력에 넣기</button> <span class="src" role="status">위에서 날짜를 하나 이상 고르세요.</span></p></section>`;
}

/** 고르는 목록에는 없지만 편수에는 든 답: 이제는 재지 않는 AI가 한 것 */
const stopped = d => { const list = Object.entries(d.until); return list.length ? `답 ${d.answers}편에는 ${[...new Set(list.map(([, week]) => day(week)))].join(', ')} 측정까지만 있는 ${list.map(([ai]) => aiName(ai)).join(', ')}의 답 ${list.reduce((n, [ai]) => n + d.byAI[ai], 0)}편도 들어 있습니다. ` : ''; };

/** 이 업종의 상담으로 잰 값. 네 편 넘게 목소리로 만든 업종은 들려준 값, 나머지는 대본 글자를 넣은 값 */
function tried(f, { text, voice, human }) {
  const v = voice[f.id], t = text[f.id], loud = v.talks > 3, { said, not } = loud ? v.calm : t, count = ['', '한', '두', '세', '네', '다섯', '여섯'];
  return `<p>말을 알아듣도록 가르칠 때 쓰지 않은 ${loud ? `${f.scene} ${count[v.talks]} 편(합성한 목소리, ${Math.round(v.minutes)}분)을 들려주어 시험했더니` : `${f.scene} 대본 ${count[t.talks]} 편(${t.lines}줄)을 글자로 넣어 시험했더니`}, 나온 말 ${said[1]}개 가운데 ${said[0]}개를 알아들었고, 안 나온 말 ${not[1]}개 가운데 ${not[0] ? `${not[0]}개를 나온 말로 잘못 들었습니다` : '나온 말로 잘못 들은 것은 없었습니다'}. 사람이 백과사전 문장을 읽은 녹음 ${human.minutes}분을 들려주었을 때는 안 나온 말 ${human.voice[f.id][1]}개 가운데 ${human.voice[f.id][0]}개를 잘못 지웠습니다. 잘못 지운 말은 눌러서 되살립니다.</p>`;
}

export function fieldBody(f, fields, proof, home) {
  // 조항이 있는데 답에 드문 말(답의 4%까지. 첫 화면에서 두 번째로 큰 글자까지다). 피해 통계에 나온 말을 앞세워 여덟 가지까지 펼친다. 첫 화면에는 이 절 대신 pair와 six를 싣는다
  const d = f.data, few = w => size(w.share) < 3, rare = f.words.filter(w => w.clause && w.write.from !== 'ours' && few(w)).sort((a, b) => !!b.harm - !!a.harm), found = rare.slice(0, 8), more = rare.slice(8);
  // 문장에 적은 말이 다시 세어 흔해졌으면 그 자리를 바꾼다. 매주 갱신한 수와 글이 어긋나지 않게 한다
  const told = f.found.of.every(id => few(f.words.find(w => w.id === id))) ? f.found.text : f.found.text.replace(/대어 보니, .+ 거의/, '대어 보니, 아래에 적은 말은 거의');
  const side = home ? pair(f) : '';
  return `${stage(f, fields)}
<main>
${left(f)}

${again(f)}

${home ? six(fields) + '\n\n' : ''}${side && side + '\n\n'}${side ? '' : `<section id="found"><h2>${f.found.title}</h2>
<p>${told.replace('{n}', d.answers).replace('{w}', d.weeks.length)}</p>
<p class="src">아래 그림은 세로줄 하나가 답 한 편이고, 길고 진한 줄이 그 말이 나온 답입니다.</p>
<ol class="found">${found.map(w => `<li><div class="left"><p class="src">${f.form.short} ${w.clause.art}</p><h3><a href="/${f.id}/${w.id}/">${w.word}</a></h3><p class="plain">${w.clause.text}${w.clause.law ? ' ' + w.clause.law : ''}</p>${w.harm ? `<p class="src">${hurt(f, w)}</p>` : ''}</div>
<div><p class="n">AI 답 ${d.answers}편 가운데 ${w.n ? `${w.n}편에 이런 말이 나옵니다` : '이런 말이 나온 답은 한 편도 없습니다'}</p>${tally(d, w.id)}${quotes(d.words[w.id].quotes.slice(0, 2), d)}<p class="src">${w.n > 2 ? `<a href="/${f.id}/${w.id}/">나머지 답도 읽기</a>. ` : ''}${source(f)}</p></div></li>`).join('\n')}</ol>
${more.length ? `<p>이 밖에 조항은 있는데 답에 드문 말: ${more.map(w => `<a href="/${f.id}/${w.id}/">${w.word}</a>`).join(', ')}</p>` : ''}<p class="src">조항: <a href="${f.form.url}">${f.form.no} ${f.form.name}</a>, ${f.form.date}. ${f.form.binds}</p></section>

`}<section id="all"><h2>${f.scene}에서 들어야 할 말 ${gaji(f.words.length)}</h2>
<p>말마다 소리 내어 읽을 질문과 계약서에 옮겨 적을 문장을 붙여 두었습니다. 옆의 수는 그 말을 한 AI 답입니다.</p>
<ul class="index">${f.words.map(w => `<li><a href="/${f.id}/${w.id}/">${w.word}</a><span data-n="${w.id}">${w.n}편</span></li>`).join('')}</ul>
<p class="src" style="margin-top:14px">AI 답 <span data-answers>${d.answers}</span>편 기준. 출처 <a href="${catUrl(f.categories[0])}">GenRank.com ${f.name}</a>, <span data-weeks>${span(d.weeks)}</span>.</p>${home ? `
<p>AI에게 물은 <a href="/q/">질문 ${fields.reduce((n, x) => n + x.data.questions.length, 0)}개</a>마다, 물어본 <a href="/ai/">AI</a>마다 빠뜨린 말도 따로 모아 두었습니다.</p>` : ''}</section>

${home ? '' : `<section id="questions"><h2>AI에게 이렇게만 묻고 상담에 간다면</h2>
<p>질문마다 AI 답을 모두 뒤져, 단 한 편도 하지 않은 말을 골랐습니다.</p>
<ul class="asks">${d.questions.map(q => { const none = f.words.filter(w => !d.words[w.id].questions[q.slug]); return `<li><a class="q" href="/q/${q.slug}/">“${esc(q.text)}”</a><p>${none.length ? `답 ${q.answers}편이 모두 빠뜨린 말 ${gaji(none.length)}: ${none.slice(0, 6).map(w => w.word).join(', ')}${none.length > 6 ? ' …' : ''}` : `답 ${q.answers}편에 모든 말이 한 번은 나왔습니다`}</p><p class="src"><a href="${askUrl(q.slug)}">GenRank.com에서 이 질문의 답 보기</a>, ${span(d.weeks)}</p></li>`; }).join('')}</ul></section>

<section id="ais"><h2>어느 AI에게 물어보고 가시나요?</h2>
<p>같은 질문을 같은 주에 물어도 빠뜨리는 말은 AI마다 다릅니다. 물어본 AI를 첫 화면에서 고르면, 그 AI가 한 번도 안 한 말이 가장 큰 글자가 됩니다.</p>
${aisOf(f)}<p class="src" style="margin-top:14px">${stopped(d)}${source(f)}</p></section>

`}<section id="sound"><h2>소리는 폰 밖으로 나가지 않습니다</h2>
<p>말소리를 글자로 바꾸는 파일을 폰에 내려받아 폰 안에서 돌립니다. 이 사이트에는 소리를 받을 서버가 없고, 한 번 받아 두면 비행기 모드에서도 듣습니다. 소리는 글자로 바뀌는 즉시 버리고, 들린 말 앞뒤 몇 마디와 빈칸에 적은 답은 이 창을 닫을 때까지만 남습니다. [이 ${f.other} 적어 두기]를 누르면 이름과 날짜, 나온 말과 안 나온 말, 들은 대답과 빈칸에 적은 값이 이 폰에 남고, [지우기]를 누르면 함께 지워집니다.</p>
<p>전화로 상담했다면 통화 녹음 파일을 넣으세요. 그 파일도 폰 안에서만 듣습니다. <button class="t" data-do="call">통화 녹음 넣기</button></p>
${proof ? tried(f, proof) : ''}<p class="src"><a href="/how/">세는 법과 알아듣는 정확도</a></p></section>

<section id="shop"><h2>${josa(f.other, '이라면', '라면')}, 손님이 묻기 전에</h2>
<p>홈페이지 소개 글이나 손님에게 보내는 ${josa(f.doc, '을', '를')} 붙여 넣어 보세요. 손님이 끝내 못 듣고 돌아갈 말이 굵게 남습니다. <button class="t" data-do="paste">우리 글 붙여 넣기</button></p></section>
</main>
${foot(fields)}`;
}
