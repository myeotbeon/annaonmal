// AI마다 한 쪽: /ai/naver-ai-briefing/ … 업체를 골라 달라는 질문에 그 AI가 한 답에서 빠진 말
// AI를 모은 쪽: /ai/
// 추천이나 순위를 견주지 않는다. 상담에 가는 사람이 자기가 물어본 AI에게서 못 들은 말을 챙기게 한다.
import { GENRANK, gaji, josa, span, catUrl, shell, bar, foot } from '../lib/page.mjs';
import { about, everywhere, current, heardFrom, never, less, quitting } from '../lib/ais.mjs';

const BIG = 6, link = (f, w) => `<a href="/${f.id}/${w.id}/">${w.word}</a>`;
/** 다른 AI보다 눈에 띄게 덜 말한 것 하나를 글로 */
const seldom = s => less(s).slice(0, 1).map(({ w, n, rest }) => `${josa(`‘${w.word}`, '’은', '’는')} ${s.answers}편 가운데 ${n}편에만 나왔습니다. 다른 AI는 ${s.others}편 가운데 ${rest}편이 말했습니다.`).join('');

/** 업종 쪽의 [AI에게 이렇게만 묻고 상담에 간다면] 절에 붙는 목록 */
export const aisOf = f => `<ul class="asks">${current(f).map(ai => { const s = heardFrom(f, ai), none = never(s); return `<li><a class="q" href="/ai/${s.slug}/#${f.id}">${s.name}</a><p>답 ${s.answers}편에 ${none.length ? `안 나온 말 ${gaji(none.length)}: ${none.slice(0, BIG).map(x => x.w.word).join(', ')}${none.length > BIG ? ' …' : ''}` : '모든 말이 한 번은 나왔습니다'}</p>${less(s).length ? `<p>${seldom(s)}</p>` : ''}<p class="src"><a href="/${f.id}/?ai=${s.slug}">이 AI의 답으로 글자 크기 맞추기</a></p></li>`; }).join('')}</ul>`;

export function aiPage(me, fields) {
  const mine = fields.filter(f => current(f).includes(me.ai)).map(f => ({ f, s: heardFrom(f, me.ai) })).filter(x => x.s.answers), f = fields[0], asked = mine.reduce((n, x) => n + x.f.data.questions.length, 0), others = quitting(fields).filter(x => x.ai !== me.ai);
  const names = mine.map(x => x.f.name).join(', '), weeks = mine.flatMap(x => x.f.data.weeks).sort(), told = me.n ? `${me.n}편입니다` : '한 편도 없습니다';
  return shell({
    path: `/ai/${me.slug}/`, og: `ai-${me.slug}`, alt: `‘${josa(me.name, '이', '가')} 빠뜨린 말’이라고 크게 적고 업종마다 한 번도 안 나온 말을 하나씩 적은 그림`, paper: f.paper, ink: f.ink,
    title: `${josa(me.name, '이', '가')} 업체를 골라 줄 때 빠뜨린 말 | 안 나온 말`,
    desc: `${names} 업체를 골라 달라고 물었을 때 ${josa(me.name, '이', '가')} 한 답 ${me.answers}편에 한 번도 안 나온 말입니다. 상담에서 직접 물어보세요. ${span([weeks[0], weeks.at(-1)])}.`,
    body: `<div class="one">${bar(fields)}
<h1 style="font-size:clamp(38px,10.4vw,104px)">${josa(me.name, '이', '가')} <br>빠뜨린 말</h1>
<p class="plain">${about(me.ai)} 업체를 골라 달라는 질문 ${asked}개에 한 답 ${me.answers}편(<a href="${GENRANK}">GenRank.com</a> ${span([weeks[0], weeks.at(-1)])})을 셌습니다.${me.back ? ` “어느 지역에서 찾으세요?”처럼 되묻기만 하고 끝난 답 ${me.back}편은 뺐습니다.` : ''} 그만두거나 취소할 때를 말한 답은 ${told}.</p></div>
<main>
<section style="padding-top:0"><ol class="six gaps">
${mine.map(({ f, s }) => { const none = never(s), more = none.slice(BIG), rare = seldom(s); return `<li id="${f.id}" style="--paper:${f.paper};--ink:${f.ink}"><div><p><b>${f.name}</b> 답 ${s.answers}편에 ${none.length ? `한 번도 안 나온 말 ${gaji(none.length)}` : '모든 말이 한 번은 나왔습니다.'}</p>${none.slice(0, BIG).map(x => `<a class="w" href="/${f.id}/${x.w.id}/">${x.w.word}</a>`).join(' ')}</div><div>${more.length ? `<p>이 밖에 안 나온 말: ${more.map(x => link(f, x.w)).join(', ')}</p>` : ''}${rare ? `<p>${rare}</p>` : ''}<p><a href="/${f.id}/?ai=${me.slug}">이 말들을 크게 띄운 ${f.scene} 화면 열기</a></p></div></li>`; }).join('\n')}
</ol>
<p class="src">출처 ${mine.map(({ f }) => `<a href="${catUrl(f.categories[0])}">GenRank.com ${f.name}</a> ${span(f.data.weeks)}`).join(', ')}.</p></section>
<section><h2>빠졌다는 말의 뜻</h2><p>업체를 골라 달라고 물었을 때 먼저 알려 주지 않았다는 뜻입니다. 그 말을 콕 집어 다시 물으면 알려 줄 수도 있습니다. 하지만 모르는 말은 물을 수 없습니다. 그래서 상담 자리에서 볼 수 있게 큰 글자로 띄워 둡니다. <a href="/how/">세는 규칙</a></p></section>
<section><h2>다른 AI에게도 물어보셨나요?</h2><ul class="index row">${others.map(x => `<li><a href="/ai/${x.slug}/">${x.name}</a><span>${x.answers}편 가운데 ${x.n}편</span></li>`).join('')}</ul><p class="src" style="margin-top:14px">옆의 수는 그만두거나 취소할 때를 말한 답입니다. 출처 <a href="${GENRANK}">GenRank.com</a>, ${span([weeks[0], weeks.at(-1)])}.</p></section>
</main>${foot(fields)}` });
}

export function aisPage(fields) {
  const f = fields[0], list = quitting(fields), weeks = fields.flatMap(x => x.data.weeks).sort();
  /** 여섯 업종에서 다른 AI는 자주 말했는데 이 AI의 답에는 한 번도 없던 말 둘 */
  const gaps = me => fields.filter(x => current(x).includes(me.ai)).map(x => ({ x, top: never(heardFrom(x, me.ai))[0] })).filter(g => g.top?.rest).sort((a, b) => b.top.rest / b.x.data.answers - a.top.rest / a.x.data.answers).slice(0, 2);
  return shell({
    path: '/ai/', og: 'ai', alt: `물어볼 수 있는 AI ${list.length}곳의 이름을 적은 그림: ${list.map(x => x.name).join(', ')}`, paper: f.paper, ink: f.ink, script: false,
    title: '어느 AI에게 물어보셨나요: AI마다 빠뜨린 말 | 안 나온 말',
    desc: `${list.map(x => x.name).join(', ')}. 업체를 골라 달라고 물었을 때 AI마다 답에서 빠뜨린 말을 골랐습니다. ${span([weeks[0], weeks.at(-1)])}.`,
    body: `<div class="one">${bar(fields)}<h1 style="font-size:clamp(34px,9vw,84px)">어느 AI에게 <br>물어보셨나요</h1></div><main>
<section><h2>물어본 AI가 빠뜨린 말부터 챙기세요</h2><p>같은 질문을 같은 주에 물어도 빠지는 말은 AI마다 다릅니다. 물어본 AI를 고르면 그 AI가 빠뜨린 말이 나옵니다.</p>
<ul class="asks">${list.map(me => { const g = gaps(me); return `<li><a class="q" href="/ai/${me.slug}/">${me.name}</a><p>${about(me.ai)}</p><p>답 ${me.answers}편 가운데 그만두거나 취소할 때를 말한 답은 ${me.n ? `${me.n}편입니다` : '한 편도 없습니다'}.${g.length ? ` ${g.map(({ x, top }) => `${x.name} 답에는 ‘${top.w.word}’`).join(', ')}라는 말이 한 번도 없었습니다.` : ''}</p></li>`; }).join('')}</ul>
<p class="src">출처 ${fields.map(x => `<a href="${catUrl(x.categories[0])}">GenRank.com ${x.name}</a> ${span(x.data.weeks)}`).join(', ')}.</p></section>
</main>${foot(fields)}` });
}

/** 쪽을 만들 AI 모두 */
export const aiPages = fields => quitting(fields).filter(x => x.answers && everywhere(fields).includes(x.ai));
