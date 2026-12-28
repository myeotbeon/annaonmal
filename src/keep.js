// 상담과 물어볼 날을 이 폰에만 적어 둔다(localStorage). 서버로 보내지 않는다.
import { brief, empty } from './fill.js';
const KEY = 'annaonmal.visits';
const all = () => { try { return JSON.parse(localStorage.getItem(KEY)).map(v => ({ said: [], left: [], ...v })); } catch { return []; } };   // 적어 둔 것이 없거나 읽을 수 없으면 빈 목록. 칸이 빠진 상담도 열리게 채운다
const put = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
export const visits = field => all().filter(v => v.field === field);
/** 가장 나중에 적은 상담의 업종과 거기 적어 둔 수. 첫 주소나 다른 업종 쪽으로 열어도 찾아갈 수 있게 한다 */
export const last = () => { const list = all(), v = list.at(-1); return v ? { field: v.field, n: list.filter(x => x.field === v.field).length } : null; };
/** 새로 적거나, id가 있으면 그 상담을 고쳐 적는다. 적은 상담을 돌려준다(저장이 막혀 있으면 null) */
export const save = visit => {
  const now = new Date(), v = { id: now.getTime().toString(36), date: [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-'), ...visit }, list = all(), i = list.findIndex(x => x.id === v.id);
  if (i < 0) list.push(v); else list[i] = { ...list[i], ...visit };
  return put(list) ? v : null;
};
/** 방금 끝난 상담. 쪽을 벗어나거나 새로 고쳐도 다시 볼 수 있게 이 탭에만 둔다(sessionStorage). 탭을 닫으면 지워진다 */
const JUST = 'annaonmal.just';
export const just = field => { try { return JSON.parse(sessionStorage.getItem(JUST))?.[field] || null; } catch { return null; } };
export const setJust = (field, value) => { try { sessionStorage.setItem(JUST, JSON.stringify({ ...JSON.parse(sessionStorage.getItem(JUST) || '{}'), [field]: value })); } catch { /* 저장을 막아 둔 브라우저 */ } };
/** 달력에 넣으려고 고른 날짜: { sign, start, end } */
const DAYS = 'annaonmal.days';
export const dates = field => { try { return JSON.parse(localStorage.getItem(DAYS))?.[field] || {}; } catch { return {}; } };
export const setDates = (field, value) => { try { localStorage.setItem(DAYS, JSON.stringify({ ...JSON.parse(localStorage.getItem(DAYS) || '{}'), [field]: value })); return true; } catch { return false; } };
/** 이 업종에 적어 둔 것 전부를 한 줄로. 다른 탭이 고쳤는지 견줄 때 쓴다 */
export const raw = field => JSON.stringify([visits(field), dates(field)]);
export const remove = id => put(all().filter(v => v.id !== id));
/** 그 상담에서 빈칸에 적은 값: ‘실내건축 1년, 창호 2년’. 없으면 빈 글. 내 몸 이야기(write.own)는 업체의 답이 아니라서 내지 않는다 */
export const worth = (v, w) => v.fills?.[w.id] && !w.write.own ? brief(w.write, v.fills[w.id]) : '';
/** 그 상담에서 들은 대답. 적은 값이 있으면 그 값, 없으면 눌렀던 단추의 말. 대답을 못 들었으면 빈 글이다. 안 나온 말의 문장에 내가 미리 적어 둔 값은 업체의 대답이 아니다. 말이 나왔다는 것만으로는 무어라 답했는지 모른다 */
export const stood = (v, w) => { const [no, yes] = w.reply || ['안 된대요', '약속받았어요']; return !v.said.includes(w.id) ? '' : v.no?.includes(w.id) ? no : worth(v, w) || (v.told?.includes(w.id) ? yes : ''); };
/** 적어 둔 상담끼리 견준다. never: 어디서도 안 나온 말. apart: 대답이 갈린 말과 곳마다의 대답. same: 모두 같은 대답을 한 말. owed: 다른 곳의 답만 있는 말(상담마다 한 묶음). 약속은 받았지만 다른 곳이 적은 값을 여기서는 비워 두었으면, 다른 대답이 아니라 아직 물어볼 말이다 */
export const compare = (words, list) => {
  const bare = (v, w) => v.told?.includes(w.id) && !worth(v, w) && empty(w.write.text, v.fills?.[w.id]) && list.some(o => worth(o, w));
  const told = words.map(w => ({ w, says: list.map(v => bare(v, w) ? '' : stood(v, w)) })).filter(x => x.says.some(Boolean)), kinds = x => new Set(x.says.filter(Boolean)).size, many = list.length > 1;
  return { never: words.filter(w => list.length && list.every(v => v.left.includes(w.id))), apart: told.filter(x => kinds(x) > 1), same: many ? told.filter(x => kinds(x) === 1 && x.says.every(Boolean)).map(x => x.w) : [], owed: list.map((_, i) => many ? told.filter(x => !x.says[i]).map(x => x.w) : []) };
};
