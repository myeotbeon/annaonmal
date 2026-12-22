// 상담과 물을 날을 이 폰에만 적어 둔다(localStorage). 서버로 보내지 않는다.
const KEY = 'annaonmal.visits';
const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const put = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
export const visits = field => all().filter(v => v.field === field);
export const add = visit => put([...all(), { ...visit, id: Date.now().toString(36), date: new Date().toISOString().slice(0, 10) }]);
/** 달력에 넣으려고 고른 날짜: { sign, start, end } */
const DAYS = 'annaonmal.days';
export const dates = field => { try { return JSON.parse(localStorage.getItem(DAYS))?.[field] || {}; } catch { return {}; } };
export const setDates = (field, value) => { try { localStorage.setItem(DAYS, JSON.stringify({ ...JSON.parse(localStorage.getItem(DAYS) || '{}'), [field]: value })); return true; } catch { return false; } };
export const remove = id => put(all().filter(v => v.id !== id));
