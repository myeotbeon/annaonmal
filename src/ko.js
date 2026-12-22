// 우리말 표시 도우미(쪽 만드는 스크립트와 브라우저가 함께 쓴다)
const ONES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
/** 24 → '스물네 마디' */
export const madi = n => (n === 20 ? '스무' : TENS[Math.floor(n / 10)] + ONES[n % 10]) + ' 마디';
/** 75.2 → '1:15' */
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** 받침이 있으면 앞, 없으면 뒤: josa('설계비','은','는') */
export const josa = (word, a, b) => { const c = word.charCodeAt(word.length - 1) - 0xAC00; return word + (c >= 0 && c < 11172 && c % 28 ? a : b); };
