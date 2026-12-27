// 첫 화면(/)에만 있는 절. 여섯 업종을 가로질러, 그만두거나 취소할 때를 말한 AI 답과 위약금이 얼마인지 말한 답을 센다.
// 업종마다 센 말은 content의 quit에 있다(인테리어 ‘계약을 취소하면’, 헬스장 ‘중간에 그만두면’ …).
import { span, catUrl, hurt, quotes } from '../lib/page.mjs';

/** 업종마다 한 줄: 그만두는 말 하나, 그 말을 한 답의 수(말이 둘이면 겹치는 답은 한 번만) */
export const quits = fields => fields.map(f => ({ f, w: f.words.find(w => w.id === f.quit[0]), n: new Set(f.quit.flatMap(id => f.data.words[id].marks)).size, answers: f.data.answers })).sort((a, b) => a.n / a.answers - b.n / b.answers);
/** 같은 답에서 가장 많이 나온 말 */
const most = f => f.words.map(w => ({ word: w.word, n: f.data.words[w.id].n })).sort((a, b) => b.n - a.n)[0];
const all = (list, key) => list.reduce((n, x) => n + key(x), 0);
/** 위약금으로 얼마를 떼는지 말한 답은 백에 하나가 안 될 때만 제목으로 쓴다. 매주 다시 세어도 제목이 수와 어긋나지 않는다 */
export const scarce = (fees, answers) => fees <= answers * .01;
/** 그만두는 말의 몫을 글로 */
export const howfew = rows => { const share = all(rows, r => r.n) / all(rows, r => r.answers); return share < .07 ? '거의 빠져 있습니다' : share < .13 ? '열 편에 한 편뿐입니다' : '드물게만 나옵니다'; };

// 피해 이야기의 몫은 content의 harm에 적은 수다: 필라테스 2,273/2,487건, 헬스장 PT 6,836/7,423건
export function six(fields) {
  const rows = quits(fields), answers = all(rows, r => r.answers), n = all(rows, r => r.n), named = all(fields, f => f.data.named), ftc = all(fields, f => f.data.ftcNamed), fees = all(fields, f => f.data.fees.length), mute = fields.filter(f => !f.data.named);
  return `<section id="six"><h2>${scarce(fees, answers) ? `위약금으로 얼마를 떼는지 말한 <br>AI 답은 ${answers.toLocaleString('ko-KR')}편에 ${fees ? `${fees}편뿐입니다` : '한 편도 없습니다'}` : `고르는 법은 말해 주는데 <br>그만두는 법은 ${howfew(rows)}`}</h2>
<p>여섯 업종의 업체를 골라 달라고 물은 AI 답 ${answers.toLocaleString('ko-KR')}편을 모두 뒤졌습니다. 그만두거나 취소할 때를 한 번이라도 말한 답은 ${n}편이고, 그 답도 대개 “환불 규정을 확인하세요”에서 끝납니다. 위약금을 금액이나 비율로 적은 답은 ${fees ? `${fees}편입니다` : '한 편도 없습니다'}.</p>${scarce(fees, answers) ? fields.filter(f => f.data.feeSays?.length).slice(0, 2).map(f => quotes(f.data.feeSays.slice(0, 1), f.data)).join('') : ''}
<p>필라테스와 헬스장 PT는 한국소비자원에 들어온 피해구제 신청 열 건 가운데 아홉 건이 계약을 끝내다 생긴 일이었습니다. 공정거래위원회는 여섯 업종 모두에 표준약관이나 표준계약서를 만들어 두었습니다. 그런데 ‘표준계약서’나 ‘표준약관’이라는 말이 나온 답은 ${named}편이고, 공정거래위원회 것이라고까지 말한 답은 ${ftc ? `${ftc}편입니다` : '없습니다'}.${mute.length ? ` ${mute.map(f => f.name).join(', ')} 답에는 그 말이 한 번도 없었습니다.` : ''}</p>
<ol class="six">
${rows.map(({ f, w, n, answers }) => `<li style="--paper:${f.paper};--ink:${f.ink}"><a class="w" href="/${f.id}/${w.id}/">${w.word}</a><div><p><b>${f.name}</b> AI 답 ${answers}편 가운데 <b>${n}편</b>. 가장 많이 나온 말은 ‘${most(f).word}’ ${most(f).n}편입니다.</p><p>${w.harm ? hurt(f, w) : w.why}</p></div></li>`).join('\n')}
</ol>
<p class="src">출처 ${fields.map(f => `<a href="${catUrl(f.categories[0])}">GenRank.com ${f.name}</a> ${span(f.data.weeks)}`).join(', ')}. 피해 통계는 한국소비자원 자료입니다. 산후조리원은 그 자료를 옮긴 기사이고, 장례식장은 따로 낸 통계를 찾지 못했습니다.</p>
<p>상담 전에 AI에게 물어보셨다면 <a href="/ai/">그 AI가 빠뜨린 말</a>부터 챙기세요.</p></section>`;
}
