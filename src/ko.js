// 우리말 표시 도우미(쪽 만드는 스크립트와 브라우저가 함께 쓴다)
/** 말을 세는 법: 1 → '한 가지', 24 → '24가지' */
export const gaji = n => n === 1 ? '한 가지' : `${n}가지`;
/** 75.2 → '1:15' */
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** 받침이 있으면 앞, 없으면 뒤: josa('설계비','은','는') */
export const josa = (word, a, b) => { const c = word.charCodeAt(word.length - 1) - 0xAC00; return word + (c >= 0 && c < 11172 && c % 28 ? a : b); };
/** '2026-12-20' → '12월 20일' */
export const day = (date, year = false) => { const [y, m, d] = date.split('-').map(Number); return `${year ? y + '년 ' : ''}${m}월 ${d}일`; };
/** 걸린 어절만 보이면 무슨 뜻으로 한 말인지 알 수 없다. 그 말이 든 문장을 90자까지 돌려준다. 찾을 말이 없으면 글 전체를 줄인다 */
export function around(text, phrase = '', room = 90) {
  const whole = text.trim(), row = phrase ? whole.replace(/([.?!])\s+/g, '$1\n').split('\n').map(l => l.trim()).find(l => l.includes(phrase)) || (whole.includes(phrase) && whole.length <= room ? whole : phrase) : whole;
  if (row.length <= room) return row;
  const at = row.indexOf(phrase), from = at > 30 ? Math.min(at, row.indexOf(' ', at - 30) + 1) : 0, end = row.indexOf(' ', Math.max(from + room - 10, at + phrase.length));
  return `${from ? '…' : ''}${row.slice(from, end < 0 ? undefined : end)}${end < 0 ? '' : '…'}`;
}
/** 측정 주들을 한 줄로: '2026년 11월 15일~12월 20일 측정' */
export const span = weeks => weeks.length > 1 ? `${day(weeks[0], true)}~${day(weeks.at(-1), weeks[0].slice(0, 4) !== weeks.at(-1).slice(0, 4))} 측정` : `${day(weeks[0], true)} 측정`;
/** GenRank.com에서 그 질문의 답을 볼 수 있는 쪽 */
export const askUrl = slug => `https://www.genrank.com/ko-kr/q/${slug}`;
/** GenRank.com이 적는 AI 이름 → 우리말 이름. 표에 없으면 그대로 쓴다 */
const CALLED = { 'Naver AI Briefing': '네이버 AI 브리핑', 'Naver AI Tab': '네이버 AI 탭', 'Google AI Overviews': '구글 AI 개요', 'Google AI Mode': '구글 AI 모드', 'Microsoft Copilot': '코파일럿' };
export const aiName = ai => CALLED[ai] || ai;
/** 주소에 쓰는 AI 이름: 'Claude Haiku 5.5' → 'claude-haiku-5-5' */
export const aiSlug = ai => ai.toLowerCase().replace(/[^a-z0-9]+/g, '-');
/** 글자 크기 다섯 가지: AI 답에 드물게 나온 말일수록 크다 */
export const size = share => share <= .01 ? 1 : share <= .04 ? 2 : share <= .12 ? 3 : share <= .3 ? 4 : 5;
/** 말이 얼마나 드문지 한 줄로: 한 번도 안 나온 말의 수, 하나뿐이거나 없으면 가장 드문 말과 가장 흔한 말. words는 드문 차례 */
export const ends = words => { const none = words.filter(w => !w.n).length; return none > 1 ? `한 번도 안 나온 말이 ${gaji(none)}입니다` : [words[0], words.at(-1)].map(w => `‘${w.word}’ ${w.n}편`).join(', '); };
