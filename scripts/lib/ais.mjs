// 물어본 AI마다 무엇을 말하고 무엇을 빠뜨렸는지 센다. GenRank.com은 같은 질문을 같은 주에 여러 AI에게 묻고, 답마다 어느 AI의 답인지 적어 둔다.
import { aiName, aiSlug } from '../../src/ko.js';
import { count } from '../../src/count.js';
import { rowsOf, tableOf } from './count.mjs';

/** 지금도 재는 AI: [어디서 보는 답인지, 소개]. 화면에 이 차례로 놓고, 여기에 없는 AI가 새로 나오면 뒤에 붙인다 */
const ABOUT = {
  'Naver AI Briefing': ['네이버 검색 결과 위쪽', '네이버에서 검색하면 결과 위쪽에 나오는 AI 답입니다.'],
  'Google AI Overviews': ['구글 검색 결과 위쪽', '구글에서 검색하면 결과 위쪽에 나오는 AI 답입니다.'],
  'GPT-6 Luna': ['챗GPT를 만든 OpenAI', '챗GPT를 만든 OpenAI의 모델입니다. GenRank.com이 웹 검색을 켜고 직접 물은 답이라 챗GPT 앱의 답과는 다를 수 있습니다.'],
  'Gemini 3.5 Flash-Lite': ['제미나이를 만든 구글', '구글의 모델입니다. GenRank.com이 웹 검색을 켜고 직접 물은 답이라 제미나이 앱의 답과는 다를 수 있습니다.'],
  'Claude Haiku 5.5': ['클로드를 만든 앤트로픽', '앤트로픽의 모델입니다. GenRank.com이 웹 검색을 켜고 직접 물은 답이라 클로드 앱의 답과는 다를 수 있습니다.'],
  'Naver AI Tab': ['네이버 검색의 AI 탭', '네이버 검색의 AI 탭에서 물으면 나오는 답입니다.']
};
const order = Object.keys(ABOUT), place = ai => order.includes(ai) ? order.indexOf(ai) : order.length;
export const where = ai => ABOUT[ai]?.[0] || '', about = ai => ABOUT[ai]?.[1] || '';

/** 업종에서 지금도 재는 AI. 재기를 끝낸 AI의 답은 편수에는 들지만, 고르는 목록과 쪽에는 넣지 않는다 */
export const current = f => f.data.ais.filter(ai => !f.data.until[ai]).sort((a, b) => place(a) - place(b) || a.localeCompare(b));
/** 여섯 업종 가운데 한 곳에서라도 지금 재는 AI */
export const everywhere = fields => [...new Set(fields.flatMap(current))].sort((a, b) => place(a) - place(b) || a.localeCompare(b));

/** 이 업종에서 그 AI의 답과 나머지 AI의 답을 갈라, 말마다 몇 편이 말했는지: { ai, name, slug, asks, quit, answers, others, words: [{ w, n, rest }] }.
 *  quit은 그만두거나 취소할 때를 말한 답의 수, asks는 그 AI의 답이 남은 질문의 수. 되묻기만 한 답을 빼고 나면 질문 열셋 가운데 여덟에만 답이 남는 AI도 있다.
 *  fair는 모든 질문에 고루 답했는지. 되묻기만 한 답을 많이 뺀 AI는 남은 답이 몇몇 질문에 몰려 있어, 다른 AI와 견주지 않는다 */
export function heardFrom(f, ai) {
  const slug = aiSlug(ai), t = tableOf(f), k = t.ais.indexOf(slug), mine = count(t, '', slug), back = f.data.askedBy[ai] || 0;
  return { ai, name: aiName(ai), slug, asks: new Set(t.of.filter((q, i) => t.by[i] === k)).size, quit: rowsOf(f.data).filter(r => r.ai === ai && f.quit.some(id => r.said.includes(id))).length, answers: mine.answers, fair: back < (mine.answers + back) * .1, others: f.data.answers - mine.answers, words: f.words.map(w => ({ w, n: mine.words[w.id], rest: f.data.words[w.id].n - mine.words[w.id] })) };
}

/** 두 묶음의 몫이 벌어진 정도(표준오차의 몇 배). 몇 편 안 되는 답의 우연한 빈칸을 그 AI의 버릇처럼 적지 않으려고 쓴다 */
export const apart = (a, of, b, from) => { const p = (a + b) / (of + from), s = Math.sqrt(p * (1 - p) * (1 / of + 1 / from)); return s ? (a / of - b / from) / s : 0; };
const CLEAR = 2.5;
/** 답이 이보다 적으면 다른 AI와 견주지 않고, 우연히 빠진 말일 수 있다고 적는다 */
export const ENOUGH = 15;

/** 그 AI의 답에 한 번도 없던 말. 다른 AI가 자주 한 말부터 */
export const never = seen => seen.words.filter(x => !x.n).sort((a, b) => b.rest - a.rest);
/** 다른 AI보다 눈에 띄게 덜 말한 것. 가장 크게 벌어진 말부터 */
export const less = seen => seen.answers < ENOUGH || !seen.fair ? [] : seen.words.map(x => ({ ...x, gap: apart(x.n, seen.answers, x.rest, seen.others) })).filter(x => x.n && x.gap < -CLEAR).sort((a, b) => a.gap - b.gap);

/** 이 말을 가장 자주 한 AI와 가장 드물게 한 AI. 모든 질문에 고루 답한 AI끼리, 차이가 뚜렷할 때만 */
export function split(f, w) {
  const list = current(f).map(ai => { const s = heardFrom(f, ai); return { ...s, n: s.words.find(x => x.w.id === w.id).n }; }).filter(s => s.answers >= ENOUGH && s.fair).sort((a, b) => b.n / b.answers - a.n / a.answers), hi = list[0], lo = list.at(-1);
  return list.length > 1 && apart(lo.n, lo.answers, hi.n, hi.answers) < -CLEAR ? { hi, lo } : null;
}

/** 여섯 업종을 합쳐, 그만두거나 취소할 때를 말한 답: [{ ai, name, slug, answers, n, back }]. back은 되묻기만 해서 뺀 답 */
export const quitting = fields => everywhere(fields).map(ai => {
  const mine = fields.flatMap(f => rowsOf(f.data).filter(r => r.ai === ai).map(r => f.quit.some(id => r.said.includes(id))));
  return { ai, name: aiName(ai), slug: aiSlug(ai), answers: mine.length, n: mine.filter(Boolean).length, back: fields.reduce((n, f) => n + (f.data.askedBy[ai] || 0), 0) };
});
