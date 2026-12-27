// 답을 고른 대로 세기. 화면(app.js)과 쪽 만드는 스크립트, 배포 서버가 함께 쓴다.
// 답 한 편이 번호 하나다. of는 번호마다 어느 질문의 답인지, by는 어느 AI의 답인지, marks는 말마다 그 말을 한 답의 번호.

/** 고른 질문과 AI의 답만 센다. 고르지 않은 쪽은 모두 센다: { answers, words: { 말: 편수 } } */
export function count({ asks, ais, of, by, marks }, ask = '', ai = '') {
  const q = asks.indexOf(ask), k = ais.indexOf(ai), mine = of.map((x, i) => (!ask || x === q) && (!ai || by[i] === k));
  return { answers: mine.filter(Boolean).length, words: Object.fromEntries(Object.entries(marks).map(([id, list]) => [id, list.filter(i => mine[i]).length])) };
}
