// 우리말 표시 도우미(쪽 만드는 스크립트와 브라우저가 함께 쓴다)
const ONES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
/** 24 → '스물네 마디' */
export const madi = n => (n === 20 ? '스무' : TENS[Math.floor(n / 10)] + ONES[n % 10]) + ' 마디';
/** 75.2 → '1:15' */
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** 받침이 있으면 앞, 없으면 뒤: josa('설계비','은','는') */
export const josa = (word, a, b) => { const c = word.charCodeAt(word.length - 1) - 0xAC00; return word + (c >= 0 && c < 11172 && c % 28 ? a : b); };
/** '2026-12-20' → '12월 20일' */
export const day = (date, year = false) => { const [y, m, d] = date.split('-').map(Number); return `${year ? y + '년 ' : ''}${m}월 ${d}일`; };
/** 측정 주들을 한 줄로: '2026년 11월 15일~12월 20일 측정' */
export const span = weeks => weeks.length > 1 ? `${day(weeks[0], true)}~${day(weeks.at(-1), weeks[0].slice(0, 4) !== weeks.at(-1).slice(0, 4))} 측정` : `${day(weeks[0], true)} 측정`;
/** GenRank.com에서 그 질문의 답을 볼 수 있는 쪽 */
export const askUrl = slug => `https://www.genrank.com/ko-kr/q/${slug}`;
/** 글자 크기 다섯 가지: AI 답에 드물게 나온 말일수록 크다 */
export const size = share => share <= .01 ? 1 : share <= .04 ? 2 : share <= .12 ? 3 : share <= .3 ? 4 : 5;
/** 말이 얼마나 드문지 한 줄로: 한 번도 안 나온 말의 수, 하나뿐이거나 없으면 가장 드문 말과 가장 흔한 말. words는 드문 차례 */
export const ends = words => { const none = words.filter(w => !w.n).length; return none > 1 ? `한 번도 안 나온 말이 ${madi(none)}입니다` : [words[0], words.at(-1)].map(w => `‘${w.word}’ ${w.n}편`).join(', '); };
