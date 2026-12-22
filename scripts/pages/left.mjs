// 첫 화면 바로 아래 절: 견본 상담이 끝나면 무엇이 남는지, 남은 말을 어떻게 묻고 계약서에 어떻게 적는지.
// 듣기를 눌러 보지 않아도 읽을 수 있게 HTML로 만든다. 나온 말은 견본의 받아쓰기(src/sample)에서, 꼭 물을 말과 마저 물을 말은 GenRank.com 답의 편수로 가른다.
import { esc, madi, clock, size, source } from '../lib/page.mjs';

const few = w => size(w.share) < 3, LONG = 5;
/** 견본이 끝난 뒤의 상태. app.js의 said(), sort()와 같은 규칙이다: 비슷하게만 들린 말은 나중에 또렷이 나오면 나온 말이 된다 */
export function after(f) {
  const heard = new Map();
  for (const l of f.sample.lines) for (const h of l.hits) if (!heard.get(h.id)?.sure && (h.sure || !heard.has(h.id))) heard.set(h.id, { phrase: h.phrase, sure: h.sure, at: l.to });
  const rest = f.words.filter(w => !heard.has(w.id)), got = sure => f.words.filter(w => heard.get(w.id)?.sure === sure).map(w => ({ w, ...heard.get(w.id) })).sort((a, b) => a.at - b.at);
  return { said: got(true), near: got(false), rest, must: rest.filter(few), also: rest.filter(w => !few(w)) };
}

export function left(f) {
  if (!f.sample) return '';
  const { said, near, rest, must, also } = after(f), d = f.data, long = must.slice(0, LONG), more = must.slice(LONG);
  const link = (w, cls = '') => `<a class="w${cls}" href="/${f.id}/${w.id}/">${w.word}</a>`, part = (name, n, why = '') => `<h3><b>${name} ${madi(n)}</b>${why && ` ${why}`}</h3>`;
  const heard = list => `<ul class="got">${list.map(({ w, phrase, at, sure }) => `<li>${link(w, sure ? ' said' : ' maybe')} <span>“${esc(phrase)}” ${clock(at)}</span></li>`).join('')}</ul>`;
  return `<section id="left"><h2>상담이 끝나면<br>물을 말이 이렇게 남습니다</h2>
<p>견본 ${f.scene} ${Math.round(f.sample.seconds)}초에서 ${madi(f.words.length)} 가운데 ${madi(said.length)}가 나오고 ${madi(rest.length)}가 안 나왔습니다.${near.length ? ` ${madi(near.length)}는 비슷하게만 들렸습니다.` : ''} 안 나온 말은 GenRank.com의 AI 답이 둘로 가릅니다. AI에게 물어도 듣기 어려운 말은 그 자리에서 꼭 묻고, AI 답에 나오는 말은 마저 묻습니다.</p>
<p class="put"><button class="b on" data-do="result">이 결과 화면 열기</button> <span class="src">한 마디씩 넘기며 묻기, 문자로 묻기, 계약서 문장 복사, 달력에 넣기로 이어집니다.</span></p>
${must.length ? `${part('꼭 물을 말', must.length, 'AI에게 물어도 듣기 어렵습니다')}
<ol class="rest">
${long.map(w => `<li><div>${link(w)}<p class="src">AI 답 <span data-answers>${d.answers}</span>편 가운데 <span data-n="${w.id}">${w.n}편</span></p></div><p class="ask">“${esc(w.ask)}”</p><p class="note"><b>계약서에</b> ${w.write.text}</p></li>`).join('\n')}
</ol>
${more.length ? `<p class="list">${more.map(w => link(w)).join(' ')}</p>\n` : ''}` : ''}${also.length ? `${part('마저 물을 말', also.length, 'AI 답에는 나오는 말입니다')}
<p class="list">${also.map(w => link(w)).join(' ')}</p>
` : ''}${near.length ? `${part('확인할 말', near.length, '비슷하게만 들렸습니다')}
${heard(near)}
` : ''}${part('상담에서 나온 말', said.length, '이렇게 들려서 홀쭉해졌습니다')}
${heard(said)}
<p class="src">${source(f)} 계약서 문장은 ${f.form.name}의 문구를 줄이거나, 거기에 없는 것은 이 사이트가 쓴 예문입니다.</p></section>`;
}
