// 첫 화면 바로 아래 절: 예시 상담이 끝나면 무엇이 남는지, 남은 말을 어떻게 묻고 계약서에 어떻게 적는지.
// 듣기를 눌러 보지 않아도 읽을 수 있게 HTML로 만든다. 나온 말은 예시의 받아쓰기(src/sample)에서, 먼저 물어볼 말과 이어서 물어볼 말은 GenRank.com 답의 편수로 나눈다.
import { esc, gaji, clock, size, span, catUrl } from '../lib/page.mjs'; import { around, josa } from '../../src/ko.js';

const few = w => size(w.share) < 3, LONG = 5;
/** 예시가 끝난 뒤의 상태. app.js의 said(), sort()와 같은 규칙이다: 비슷하게만 들린 말은 나중에 또렷이 나오면 나온 말이 된다 */
export function after(f) {
  const heard = new Map();
  for (const l of f.sample.lines) for (const h of l.hits) if (!heard.get(h.id)?.sure && (h.sure || !heard.has(h.id))) heard.set(h.id, { phrase: around(l.text, h.phrase), sure: h.sure, at: l.to });
  const rest = f.words.filter(w => !heard.has(w.id)), got = sure => f.words.filter(w => heard.get(w.id)?.sure === sure).map(w => ({ w, ...heard.get(w.id) })).sort((a, b) => a.at - b.at);
  return { said: got(true), near: got(false), rest, must: rest.filter(few), also: rest.filter(w => !few(w)) };
}

export function left(f) {
  if (!f.sample) return '';
  const { said, near, rest, must, also } = after(f), d = f.data, long = must.slice(0, LONG), more = must.slice(LONG);
  const link = (w, cls = '') => `<a class="w${cls}" href="/${f.id}/${w.id}/">${w.word}</a>`, part = (name, n, why = '') => `<h3><b>${name} ${gaji(n)}</b>${why && ` ${why}`}</h3>`;
  const heard = list => `<ul class="got">${list.map(({ w, phrase, at, sure }) => `<li>${link(w, sure ? ' said' : ' maybe')} <span>“${esc(phrase)}” ${clock(at)}</span></li>`).join('')}</ul>`;
  return `<section id="left"><h2>상담이 끝나면 <br>물어볼 말이 이렇게 남습니다</h2>
<p>예시 ${f.scene} ${Math.floor(f.sample.seconds)}초에서 ${gaji(f.words.length)} 가운데 ${gaji(said.length)}가 나오고 ${gaji(rest.length)}가 안 나왔습니다.${near.length ? ` ${gaji(near.length)}는 비슷하게만 들렸습니다.` : ''} 안 나온 말은 GenRank.com이 모은 AI 답에 얼마나 나오는지를 보고 둘로 나눕니다. AI 답에 거의 없는 말은 AI에게 미리 물어보고 온 사람도 모르기 쉬워 먼저 묻고, AI 답에도 나오는 말은 이어서 묻습니다. 얼마나 중요한지를 매긴 차례는 아닙니다.</p>
<p class="put"><button class="b on" data-do="result">예시 결과 열기</button> <button class="b" data-do="sample">예시 상담 듣기</button> <span class="src">하나씩 묻고 들은 숫자를 적으면 계약서 문장이 됩니다. 문자로 묻기와 물어볼 날 달력에 넣기도 여기서 합니다. 내 상담은 적어 두고 다른 ${josa(f.other, '과', '와')} 견줍니다.</span></p>
${must.length ? `${part('먼저 물어볼 말', must.length, 'AI 답에 거의 없습니다')}
<ol class="rest">
${long.map(w => `<li><div>${link(w)}<p class="src">AI 답 <span data-answers>${d.answers}</span>편 가운데 <span data-n="${w.id}">${w.n}편</span></p></div><p class="ask">“${esc(w.ask)}”</p><p class="note"><b>적을 문장</b> ${w.write.text}</p></li>`).join('\n')}
</ol>
${more.length ? `<p class="list">${more.map(w => link(w)).join(' ')}</p>\n` : ''}` : ''}${also.length ? `${part('이어서 물어볼 말', also.length, 'AI 답에도 나옵니다')}
<p class="list">${also.map(w => link(w)).join(' ')}</p>
` : ''}${near.length ? `${part('비슷한 말만 나와 확인할 말', near.length)}
${heard(near)}
` : ''}${part('나온 말', said.length, '이렇게 들려서 홀쭉해졌습니다')}
${heard(said)}
<p class="src">출처 <a href="${catUrl(f.categories[0])}">GenRank.com ${f.name}</a>, <span data-weeks>${span(d.weeks)}</span>. 계약서 문장은 ${f.form.name}의 문구를 줄이거나, 거기에 없는 것은 이 사이트가 쓴 예문입니다.</p></section>`;
}
