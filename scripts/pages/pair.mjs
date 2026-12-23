// 첫 화면(/)에만 있는 절. 답마다 나오는 말과, 그 약속을 지키게 해 주는데 답에는 거의 없는 말을 나란히 놓는다.
// 어느 말을 견줄지는 content의 pair에 있고, 편수와 세로줄과 인용은 모두 GenRank.com 답을 센 값이다.
import { esc, josa, size, tally, quotes, source } from '../lib/page.mjs';

/** 다시 세어 드문 말이 답의 4%를 넘거나 많던 말이 절반 아래로 내려가면 이 절을 싣지 않는다. 글이 수와 어긋나지 않게 한다 */
export function pair(f) {
  if (!f.pair) return '';
  const { name, few: ids, text, what, harm } = f.pair, d = f.data, word = id => f.words.find(w => w.id === id), many = word(f.pair.many), few = ids.map(word);
  if (many.share < .5 || few.some(w => size(w.share) > 2)) return '';
  // 많은 말은 이름을 입에 올린 문장을 앞세워 하나만, 드문 말은 있는 대로 둘까지 인용한다
  const own = new RegExp([...name].join('\\s?')), said = w => w === many ? [...d.words[w.id].quotes].sort((a, b) => own.test(b.text) - own.test(a.text)).slice(0, 1) : d.words[w.id].quotes.slice(0, 2);
  const row = (w, left) => `<li><div class="left"><h3><a href="/${f.id}/${w.id}/">${w === many ? name : w.word}</a></h3>${left}</div>
<div><p class="n">AI 답 ${d.answers}편 가운데 ${w.n}편에 이런 말이 나옵니다</p>${tally(d, w.id)}${quotes(said(w), d)}<p class="src">${source(f)}</p></div></li>`;
  return `<section id="pair"><h2>${josa(name, '은', '는')} ${many.n}편이 말하는데 <br>${josa(few[0].word, '은', '는')} ${few[0].n ? `${few[0].n}편뿐입니다` : '한 편도 없습니다'}</h2>
<p>${text}</p>
<p>한국소비자원에 2023년부터 2026년 6월까지 들어온 인테리어 피해구제 신청도 <a href="${f.harm.url}">${harm}</a>.</p>
<ol class="found">${[row(many, `<p class="plain">${what}</p>`), ...few.map(w => row(w, `<p class="plain">${w.clause ? `${f.form.short} ${w.clause.art}. ${w.clause.text}${w.clause.law ? ' ' + w.clause.law : ''}` : w.why}</p><p class="ask">“${esc(w.ask)}”</p>`))].join('\n')}</ol>
<p class="src">세로줄 하나가 답 한 편이고, 길고 진한 줄이 그런 말이 나온 답입니다. 이렇게 드문 말은 <a href="/${f.id}/#found">${f.name} 화면</a>에 더 있습니다.</p></section>`;
}
