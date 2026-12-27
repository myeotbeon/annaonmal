// 새로 잰 주가 있으면 GenRank.com에서 그 주의 답을 받아 그 자리에서 다시 센다.
//   GET /api/week/?field=interior
//   → { checked, weeks, answers, words: { 말: 편수 }, asks, ais, of, by, marks, added: [{ week, answers }] }   더한 주가 없으면 added는 빈 목록
//     asks부터 marks까지는 답 번호마다 어느 질문에 어느 AI가 한 답인지, 무슨 말을 했는지 적은 표다(src/count.js). 화면에서 질문이나 AI를 고르면 이 표로 다시 센다
//   → { why: 'limit' | 'slow' | 'down' | 'key' }   받지 못한 까닭(한도, 늦음, 오류, 키 없음). 화면은 저장해 둔 값으로 보여 준다
// 답 원문은 내보내지 않는다. 결과는 배포망이 여섯 시간 동안 들고 있어, 방문이 늘어도 GenRank.com에 더 묻지 않는다.
// 못 받은 까닭도 200으로 준다. 그래야 배포망이 2분(한도에 걸렸으면 30분) 동안 들고 있고, 막힌 API를 방문자 수만큼 다시 두드리지 않는다.
import interior from '../content/interior.mjs';
import moving from '../content/moving.mjs';
import gym from '../content/gym.mjs';
import pilates from '../content/pilates.mjs';
import postpartum from '../content/postpartum.mjs';
import funeral from '../content/funeral.mjs';
import interiorData from '../data/interior.json' with { type: 'json' };
import movingData from '../data/moving.json' with { type: 'json' };
import gymData from '../data/gym.json' with { type: 'json' };
import pilatesData from '../data/pilates.json' with { type: 'json' };
import postpartumData from '../data/postpartum.json' with { type: 'json' };
import funeralData from '../data/funeral.json' with { type: 'json' };
import { recount } from '../scripts/lib/count.mjs';

const FIELDS = { interior: [interior, interiorData], moving: [moving, movingData], gym: [gym, gymData], pilates: [pilates, pilatesData], postpartum: [postpartum, postpartumData], funeral: [funeral, funeralData] };
const API = 'https://www.genrank.com/api/v2';

async function ask(slug, week) {
  const query = new URLSearchParams({ language: 'ko', ...(week && { week }) });
  const res = await fetch(`${API}/questions/${slug}/results?${query}`, { headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY}` }, signal: AbortSignal.timeout(9000) });
  if (res.status === 404) return null;   // GenRank.com이 재기를 끝낸 질문
  if (!res.ok) throw Object.assign(new Error(`GenRank.com ${res.status}`), { status: res.status });
  return res.json();
}

const why = e => e.status === 429 ? 'limit' : e.name === 'TimeoutError' ? 'slow' : 'down';

export default async function handler(req, res) {
  const id = new URL(req.url, 'http://localhost').searchParams.get('field') || 'interior';
  const send = (body, seconds, status = 200) => {
    res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=${seconds * 4}`);
    res.end(JSON.stringify(body));
  };
  if (!FIELDS[id]) return send({ why: 'field' }, 3600, 404);
  if (!process.env.GENRANK_API_KEY) return send({ why: 'key' }, 60);
  try { send({ checked: new Date().toISOString(), ...await recount(...FIELDS[id], ask) }, 21600); }
  catch (e) { console.warn(id, e.message); send({ why: why(e) }, e.status === 429 ? 1800 : 120); }
}
