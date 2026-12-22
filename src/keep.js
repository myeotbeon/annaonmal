// 상담을 이 폰에만 적어 둔다(localStorage). 서버로 보내지 않는다.
const KEY = 'annaonmal.visits';
const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const put = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
export const visits = field => all().filter(v => v.field === field);
export const add = visit => put([...all(), { ...visit, id: Date.now().toString(36), date: new Date().toISOString().slice(0, 10) }]);
export const remove = id => put(all().filter(v => v.id !== id));
