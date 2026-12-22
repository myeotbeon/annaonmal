// 답변 원문을 문장으로 나누고, 말(word)마다 그 말을 한 문장을 찾는다.

/** 마크다운 기호, 링크 주소, 출처 번호를 걷어 낸다. */
export function clean(text) {
  return text
    .replace(/!?\\?\[\\?\[?([^\]]*)\]\([^)]*\)/g, '$1')   // [글자](주소) → 글자
    .replace(/\\([[\]()*_~])/g, '$1')
    .replace(/\[강조 표시 (?:시작|끝)\]\s?/g, '')   // 답 원문에 글자로 남은 굵은 글씨 표시
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\[(?:\d+(?:,\s*)?)+\]/g, '')
    .replace(/\*\*|__|`/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '');
}

export function sentences(text) {
  return clean(text)
    .split(/(?<=[.!?])\s+|(?<=[다요죠음함])\.\s*|\n+/)
    .map(s => s.trim())
    .filter(s => s.length >= 8);
}

/** 이 문장들 가운데 word를 말한 문장 */
export function hits(word, list) {
  return list.filter(s => word.ai.some(r => r.test(s)) && !(word.not || []).some(r => r.test(s)));
}
