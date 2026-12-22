// 답변 원문을 문장으로 나누고, 말(word)마다 그 말을 한 문장을 찾는다.

// 답 끝에 붙은 출처는 AI가 한 말이 아니라 남의 글 제목과 검색 조각이다. 링크 하나가 통째로 한 줄인 것과, References 제목부터 끝까지를 뺀다
const SOURCE = /^[ \t]*(?:[-*•][ \t]*)?(?:\\?\[?\d+\\?\]?[.):]?[ \t]*)?!?\\?\[(?:(?!\]\().)*\]\(https?:[^)\n]*\)[ \t]*$/gm;

/** 출처 줄, 마크다운 기호, 링크 주소, 출처 번호를 걷어 낸다. */
export function clean(text) {
  return text
    .replace(/^#{1,6}[ \t]*References[ \t]*$[\s\S]*/m, '')
    .replace(SOURCE, '')
    .replace(/!?\\?\[\\?\[?([^\]]*)\]\([^)]*\)/g, '$1')   // [글자](주소) → 글자
    .replace(/\\([[\]()*_~])/g, '$1')
    .replace(/\[강조 표시 (?:시작|끝)\]\s?/g, '')   // 답 원문에 글자로 남은 굵은 글씨 표시
    .replace(/https?:\/\/\S+/g, '')
    .replace(/&amp;/g, '&')
    .replace(/\[(?:\d+(?:,\s*)?)+\]/g, '')
    .replace(/\*\*|__|`/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '');
}

export function sentences(text) {
  return clean(text)
    .split(/(?<=[.!?])\s+|(?<=[다요죠음함])\.\s*|\n+/)
    .map(s => s.trim())
    .filter(s => s.length > 1);   // ‘환불 조건’처럼 짧은 항목도 센다
}

/** 지역이나 조건만 되묻고 끝난 답: “어느 지역에서 찾으세요? 시·구를 알려주시면 업체를 추려 드릴게요.” 무엇을 확인하라는 말도, 값도 없으니 셈에서 뺀다 */
export function asksBack(text) {
  const t = clean(text).replace(/AI 답변으로 정확하지 않은 정보가 포함될 수 있어요\.?/, '').replace(/\s+/g, ' ').trim();
  return t.length <= 260 && /알려\s?주(시면|세요|실|셔)|어느\s?(지역|동네)|(에서|을|를)\s?찾으(세요|시나요)\?/.test(t) && !/확인하(세요|는\s?(게|것|편)|라고)|보세요|봐야|(?<!주시면\s?)좋(아요|습니다)|안내합니다|별도|만\s?원이/.test(t);
}

/** 위약금이 얼마인지까지 말한 문장: “위약금은 총금액의 10%예요” */
export const fee = s => /위약금|해약금|배상금/.test(s) && /\d+\s?(%|퍼센트|프로|배)|분의\s?[\d일]|[두세]\s?배/.test(s);

/** 이 문장들 가운데 word를 말한 문장 */
export function hits(word, list) {
  return list.filter(s => word.ai.some(r => r.test(s)) && !(word.not || []).some(r => r.test(s)));
}
