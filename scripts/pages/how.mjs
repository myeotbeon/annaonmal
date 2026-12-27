// 세는 법과 알아듣는 정확도: /how/
import { day, aiName } from '../../src/ko.js';
import { span, catUrl, shell, bar, foot, REPO } from '../lib/page.mjs'; import { each, rate, total } from '../eval/score.mjs';

/** 가르칠 때 쓰지 않은 상담 대본으로 잰 값(data/hearing.json). 업종을 모두 더해 보여 준다 */
function heard({ text, voice, read, line, human }) {
  const all = o => Object.values(o), add = (list, k) => list.reduce((s, x) => [s[0] + x[k][0], s[1] + x[k][1]], [0, 0]), sum = (list, k) => list.reduce((s, x) => s + x[k], 0);
  const row = (name, list) => { const [a, b] = add(list, 'said'), [c, d] = add(list, 'not'); return `<tr><th scope="row">${name}</th><td>${b}개 가운데 ${a}개를 알아들음</td><td>${d}개 가운데 ${c}개를 나온 말로 잘못 들음</td></tr>`; };
  return `<p>말을 알아듣도록 가르칠 때 쓰지 않은 여섯 업종의 상담 대본 ${sum(all(text), 'talks')}편(${sum(all(text), 'lines').toLocaleString('ko-KR')}줄)으로 쟀습니다. 그 가운데 ${sum(all(voice), 'talks')}편은 목소리로 만들어 ${Math.round(+sum(all(voice), 'minutes').toFixed(1))}분 동안 들려주었습니다.</p>
<table class="heard-table"><thead><tr><th scope="col">잰 방법</th><th scope="col">나온 말</th><th scope="col">안 나온 말</th></tr></thead><tbody>
${[row('대본 글자를 그대로 넣기', all(text)), row('조용한 자리에서 듣기', all(voice).map(v => v.calm)), row('옆자리에서 다른 상담이 들리는 자리', all(voice).map(v => v.busy))].join('\n')}</tbody></table>
<p>${each({ text, voice })}</p>
<p>화면의 굵은 말을 그대로 읽어도 알아듣습니다. “유효 기간은요?”처럼 ${read.words}가지를 사람에 가까운 합성 목소리로 하나씩 읽혔더니 ${read.person.ask[0]}가지를 지웠습니다. 기계음이 섞인 옛 목소리로${read.robot.ask[0] === read.person.ask[0] ? '도' : '는'} ${read.robot.ask[0]}가지를 지웠습니다.</p>
<p>상담 흐름 없이 한 줄만 툭 던진 말은 더 어렵습니다. 규칙을 모르는 AI가 새로 쓴 줄에서 화면의 말 ${line.said}개 가운데 ${line.person.said}개를 지웠습니다. 놓친 말은 한 번 더 말하거나 글자를 눌러 지우면 됩니다.</p>
<p>실제 손님을 녹음한 것이 아니라 대본을 합성 목소리로 읽힌 것입니다. “운전은 네가 해, 나 장롱면허잖아”처럼 낱말만 스치는 잡담을 일부러 섞었습니다. 규칙을 다듬는 동안 이 대본에서 틀린 줄을 읽어 보았으니, 처음 듣는 상담에서는 이보다 더 틀릴 수 있습니다. 폰이 멀거나 여럿이 한꺼번에 말할 때도 그렇습니다. 끝나고 남은 글자를 한 번 훑어보세요.</p>
<p>사람이 읽은 소리로도 재 보았습니다. 구글이 공개한 한국어 낭독 녹음 ${human.read}개(FLEURS, ${human.minutes}분)를 들려주니 글자를 ${rate(human.wrong)}% 틀리게 적었고, 안 나온 말의 ${rate(total(human.voice, v => v))}%를 잘못 지웠습니다. 상담이 아니라 백과사전 문장이라 나온 말을 알아듣는지는 이 녹음으로 재지 못했습니다. 업종마다 잰 값은 <a href="${REPO}/blob/main/docs/hearing.md">저장소</a>에 있습니다.</p>`;
}

const from = fields => `<p class="src">출처 GenRank.com: ${fields.map(x => `<a href="${catUrl(x.categories[0])}">${x.name}</a> ${span(x.data.weeks)}`).join(', ')}</p>`;

/** 세는 규칙을 검사해 고친 기록(data/audit.json). 고치기 전 값도 함께 적는다 */
function checked(list, { date, answers, words, said, missed, wrong, fields }) {
  const fixed = Object.values(fields).reduce((n, f) => n + Object.keys(f.words).length, 0), n = x => x.toLocaleString('ko-KR');
  return `<section id="checked"><h2>세는 규칙은 얼마나 맞나</h2><p>${day(date)}에 규칙을 검사했습니다. AI(Claude)가 업종마다 규칙보다 훨씬 넓은 낱말로 답 ${n(answers)}편을 다시 훑었고, 드문 말은 걸린 문장을 모두, 흔한 말은 서른 문장 넘게 읽었습니다. 찾아낸 문장은 한 번 더 읽어 확인했습니다. 사람이 답을 모두 읽은 것은 아닙니다.</p>
<table class="heard-table"><thead><tr><th scope="col">찾은 것</th><th scope="col">고치기 전 규칙</th></tr></thead><tbody><tr><th scope="row">말했는데 놓친 것</th><td>말한 ${n(said[1])}번 가운데 ${n(missed)}번(${rate([missed, said[1]])}%)</td></tr><tr><th scope="row">말하지 않았는데 센 것</th><td>센 ${n(said[0])}번 가운데 ${n(wrong)}번(${rate([wrong, said[0]])}%)</td></tr></tbody></table>
<p>말 ${words}가지 가운데 ${fixed}가지의 규칙을 고쳐 다시 셌고, 지금 화면의 편수는 고친 규칙으로 센 값입니다. 말한 것인지 애매한 문장은 말한 것으로 셉니다. ‘AI 답에 안 나왔다’가 틀리지 않게 하려는 것입니다. 말마다 얼마나 바뀌었는지는 <a href="${REPO}/blob/main/data/audit.json">저장소</a>에 있습니다.</p>
${from(list)}</section>`;
}

export function howPage(fields, proof, audit) {
  const f = fields[0], gone = Object.entries(f.data.until).filter(([ai, week]) => fields.every(x => x.data.until[ai] === week));   // 여섯 업종 모두에서 같은 주에 답이 끊긴 AI
  return shell({ path: '/how/', og: 'how', alt: '‘세는 법과 알아듣는 정확도’라고 크게 적은 그림', paper: f.paper, ink: f.ink, script: false,
    title: '세는 법과 알아듣는 정확도 | 안 나온 말', desc: 'AI 답에서 말을 세는 규칙, 폰 안에서 말소리를 알아듣는 방법, 시험 상담으로 잰 정확도를 적었습니다.',
    body: `<div class="one">${bar(fields)}<h1 style="font-size:clamp(34px,9vw,84px)">세는 법과 <br>알아듣는 정확도</h1></div><main>
<section><h2>AI 답을 세는 법</h2><p>GenRank.com은 매주 같은 질문을 여러 AI에게 묻고 답의 원문을 보관합니다. 업체를 골라 달라는 질문의 원문을 API로 받아 문장으로 나눈 뒤, 말마다 정한 규칙에 걸리는 문장이 하나라도 있으면 ‘그 말을 한 답’으로 셌습니다. 걸린 문장을 읽어 가며 규칙을 고쳤습니다. “어느 지역에서 찾으세요?”처럼 지역이나 조건만 되묻고 끝난 답 ${fields.reduce((n, x) => n + x.data.asked, 0)}편은 셈에서 뺐습니다.${gone.length ? ` ${gone.map(([ai]) => aiName(ai)).join(', ')}의 답은 ${day(gone[0][1])} 측정까지만 있어, 그 뒤로는 한 주에 받은 답이 적습니다.` : ''} 규칙은 <a href="${REPO}/tree/main/content">저장소의 content 폴더</a>에 그대로 있습니다.</p>
<ul class="index row">${fields.map(x => `<li><a href="/${x.id}/">${x.name}</a><span>질문 ${x.data.questions.length}개, 답 ${x.data.answers}편</span></li>`).join('')}</ul>
${from(fields)}</section>
${checked(fields, audit)}
<section><h2>숫자가 새로 바뀌는 법</h2><p>GenRank.com은 일요일마다 다시 잽니다. ${process.env.GENRANK_API_KEY ? '첫 화면을 열면 새로 잰 주가 있는지 GenRank.com에 묻고, 있으면' : '새로 잰 주가 나오면'} 그 주의 답을 더하고 가장 오래된 주를 빼서 글자 크기를 다시 정합니다. GenRank.com의 대답이 늦거나 막히면 저장해 둔 여섯 주로 보여 주고, 그 사정을 첫 화면에 적습니다.</p></section>
<section><h2>말소리를 알아듣는 법</h2><p>한국어 말소리를 글자로 바꾸는 작은 모델(Moonshine tiny-ko, 8비트)을 폰에 내려받아 폰 안에서 돌립니다.</p><p>작은 모델은 첫소리를 자주 틀립니다. ‘부가세’를 ‘국가세’로 적기도 합니다. 그래서 적은 글에 화면의 말이나 그 업종에서 자주 쓰는 낱말과 닮은 토막이 있으면, 방금 그 소리를 그 낱말로 적어도 그럴듯한지 모델에 한 번 더 묻습니다. 정말 다른 말이었다면 그대로 둡니다.</p><p>다 적은 글은 두 가지로 봅니다. 먼저 말마다 정한 낱말이 있는지 찾습니다. 받아쓰기가 자모 한두 개를 틀려도 같은 낱말로 봅니다. 그다음, 낱말 없이 풀어서 한 말을 점수표로 찾습니다. “뜯어낸 거 갖다 버리는 값은 누가 냅니까”에는 ‘철거’가 없지만 철거 이야기입니다. 점수표는 상담 말투를 모아 가르쳤습니다.</p></section>
<section><h2>글자 굵기는 세 가지입니다</h2><ol class="three"><li><span class="w s1 said">덮기 전 사진</span><p>분명히 나온 말. 상담이 끝나면 화면에서 빠집니다.</p></li><li><span class="w s1 maybe">덮기 전 사진</span><p>비슷한 말만 들린 말. 누르면 무엇이 들렸는지 보여 주고, 그 말이었는지 직접 고릅니다.</p></li><li><span class="w s1">덮기 전 사진</span><p>안 나온 말. 끝까지 남습니다.</p></li></ol>
<p>나왔는데 굵게 남은 말은 한 번 더 물으면 그만입니다. 안 나왔는데 지운 말은 끝내 묻지 못합니다. 그래서 애매하면 지우지 않습니다.</p></section>${proof ? `\n<section><h2>얼마나 잘 알아듣나</h2>${heard(proof)}</section>` : ''}
<section><h2>못 하는 것</h2><p>말이 나왔다는 것과 제대로 답했다는 것은 다릅니다. 이 도구는 말이 나왔는지만 듣습니다. 안 나온 말이 있다고 해서 그 업체가 나쁘다는 뜻도 아닙니다. 물어보면 됩니다.</p></section>
</main>${foot(fields)}` });
}
