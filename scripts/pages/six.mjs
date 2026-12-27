// 첫 화면(/)에만 있는 절. 여섯 업종을 가로질러, 그만두거나 취소할 때를 말한 AI 답을 센다.
// 업종마다 센 말은 content의 quit에 있다(인테리어 ‘계약을 취소하면’, 헬스장 ‘중간에 그만두면’ …).
import { span, catUrl, hurt, josa } from '../lib/page.mjs';
import { farthest } from '../lib/ais.mjs';

/** 업종마다 한 줄: 그만두는 말 하나, 그 말을 한 답의 수(말이 둘이면 겹치는 답은 한 번만) */
export const quits = fields => fields.map(f => ({ f, w: f.words.find(w => w.id === f.quit[0]), n: new Set(f.quit.flatMap(id => f.data.words[id].marks)).size, answers: f.data.answers })).sort((a, b) => a.n / a.answers - b.n / b.answers);
/** 같은 답에서 가장 많이 나온 말 */
const most = f => f.words.map(w => ({ word: w.word, n: f.data.words[w.id].n })).sort((a, b) => b.n - a.n)[0];
const all = (list, key) => list.reduce((n, x) => n + key(x), 0);
/** 그만두는 말의 몫을 글로. 매주 다시 세어도 제목이 수와 어긋나지 않는다 */
export const howfew = rows => { const share = all(rows, r => r.n) / all(rows, r => r.answers); return share < .07 ? '거의 빠져 있습니다' : share < .13 ? '열 편에 한 편뿐입니다' : '드물게만 나옵니다'; };

// 피해 이야기의 몫은 content의 harm에 적은 수다: 필라테스 2,273/2,487건, 헬스장 PT 6,836/7,423건, 산후조리원 105/189건, 인테리어 297/2,243건.
// 이사는 신청이 아니라 유형으로 겹쳐 센 수라 함께 견주지 않는다
export function six(fields) {
  const rows = quits(fields), answers = all(rows, r => r.answers), n = all(rows, r => r.n), named = all(fields, f => f.data.named), ftc = all(fields, f => f.data.ftcNamed), fees = all(fields, f => f.data.fees.length), mute = fields.filter(f => !f.data.named), far = farthest(fields);
  return `<section id="six"><h2>고르는 법은 말해 주는데 <br>그만두는 법은 ${howfew(rows)}</h2>
<p>여섯 업종의 AI 답 ${answers.toLocaleString('ko-KR')}편을 모두 뒤졌습니다. 그만두거나 취소할 때를 한 번이라도 말한 답은 ${n}편입니다. 그 답도 대개 “환불 규정을 확인하세요”까지입니다. 위약금으로 얼마를 떼는지 말한 답은 ${fees ? `${fees}편뿐입니다` : '한 편도 없습니다'}.</p>
${far ? `<p>어느 AI에게 물었는지에 따라서도 다릅니다. 같은 질문을 같은 주에 물었는데, 그만둘 때를 말한 답은 ${josa(far.hi.name, '이', '가')} ${far.hi.answers}편 가운데 ${far.hi.n}편이고 ${josa(far.lo.name, '은', '는')} ${far.lo.answers}편 가운데 ${far.lo.n}편입니다. <a href="/ai/">물어본 AI가 빠뜨린 말 보기</a></p>
` : ''}<p>필라테스 피해는 대개 그만둘 때 났습니다. 한국소비자원에 들어온 피해구제 신청 열 건 가운데 아홉 건이 계약을 끝내다 생긴 일이었습니다. 헬스장 PT로 들어온 신청도 열 건에 아홉 건이 그랬습니다. 산후조리원은 절반이 조금 넘고, 인테리어는 열 건에 한 건 남짓입니다. 기간과 건수는 아래에 있습니다.</p>
<p>공정거래위원회는 여섯 업종 모두에 표준약관이나 표준계약서를 만들어 두었습니다. 그런데 ‘표준계약서’나 ‘표준약관’이라는 말이 나온 답은 ${named}편이고, 공정거래위원회 것이라고까지 말한 답은 ${ftc ? `${ftc}편입니다` : '없습니다'}.${mute.length ? ` ${mute.map(f => f.name).join(', ')} 답에는 그 말이 한 번도 없었습니다.` : ''}</p>
<ol class="six">
${rows.map(({ f, w, n, answers }) => `<li style="--paper:${f.paper};--ink:${f.ink}"><a class="w" href="/${f.id}/${w.id}/">${w.word}</a><div><p><b>${f.name}</b> AI 답 ${answers}편 가운데 <b>${n}편</b>. 가장 많이 나온 말은 ‘${most(f).word}’ ${most(f).n}편입니다.</p><p>${w.harm ? hurt(f, w) : w.why}</p></div></li>`).join('\n')}
</ol>
<p class="src">출처 ${fields.map(f => `<a href="${catUrl(f.categories[0])}">GenRank.com ${f.name}</a> ${span(f.data.weeks)}`).join(', ')}. 피해 통계는 한국소비자원 자료입니다. 산후조리원은 그 자료를 옮긴 기사이고, 장례식장은 따로 낸 통계를 찾지 못했습니다.</p></section>`;
}
