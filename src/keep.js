// 상담과 물어볼 날을 이 폰에만 적어 둔다(localStorage). 서버로 보내지 않는다.
const KEY = 'annaonmal.visits';
const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const put = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
export const visits = field => all().filter(v => v.field === field);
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
export const remove = id => put(all().filter(v => v.id !== id));
