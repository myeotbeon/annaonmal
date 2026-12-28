// 새로 잰 주가 있는지 GenRank.com에 묻는다. 대답이 늦거나, 비었거나, 막혔으면 그 사정을 화면에 그대로 적는다.
// 어느 쪽이든 저장해 둔 값으로 먼저 보여 주므로, 묻는 동안에도 듣기를 시작할 수 있다.
import { day, josa } from './ko.js';

const SLOW = 3500, GIVE_UP = 15000;

/**
 * field  지금 화면의 업종({ id, weeks })
 * say    (글, 다시 묻기를 붙일지) → 화면에 적기. 'stay'면 단추 없이, 작은 폰에서도 접지 말고 보여 준다
 * apply  ({ answers, weeks, words }) → 글자 크기와 편수 고치기
 */
export async function fresh(field, { say, apply }) {
  const until = `${day(field.weeks.at(-1))} 측정까지 보여 줍니다.`;
  if (navigator.onLine === false) return say(`인터넷이 끊겨 폰에 남은 ${until}`, 'stay');
  say('새 측정이 있는지 묻는 중입니다.');
  const slow = setTimeout(() => say(`GenRank.com의 대답이 늦습니다. 그동안 ${until}`, 'stay'), SLOW);
  let r;
  try { r = await (await fetch(`/api/week/?field=${field.id}`, { signal: AbortSignal.timeout(GIVE_UP) })).json(); } catch { r = { why: 'down' }; }
  clearTimeout(slow);

  if (r.why === 'key') return say('');   // 키를 넣지 않고 돌리는 곳(내 컴퓨터 등)에서는 묻지 않는다
  if (r.why === 'limit') return say(`오늘 GenRank.com에 물을 수 있는 횟수를 다 썼습니다. ${until}`, 'stay');
  if (r.why || !r.added) return say(`GenRank.com이 답하지 않아 ${until}`, true);

  const got = r.added.filter(x => x.answers), empty = r.added.filter(x => !x.answers), at = new Date(r.checked);
  const when = `${at.getMonth() + 1}월 ${at.getDate()}일 ${at.getHours()}시`;
  if (got.length) { apply(r); return say(`${when}에 GenRank.com에 물어 ${got.map(x => `${day(x.week)} 측정 ${x.answers}편`).join(', ')}을 더해 다시 셌습니다.`); }
  if (empty.length) return say(`${josa(day(empty.at(-1).week), '은', '는')} 재는 중이라 답이 아직 비어 있습니다. ${until}`, 'stay');
  say(`${at.toDateString() === new Date().toDateString() ? '오늘' : `${at.getMonth() + 1}월 ${at.getDate()}일`} ${at.getHours()}시 GenRank API로 확인.`);
}
