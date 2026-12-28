// 다시 여는 날을 달력에 넣는다. 고른 날짜는 이 폰 안에서만 쓴다.
import { gaji } from './ko.js';

const HOUR = '09';   // 그날 아침 9시에 울린다
export const move = (date, n) => { const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** 고른 날짜({ sign, start, end })로 울릴 날을 정한다. 날짜를 안 고른 날은 뺀다 */
export const plan = (days, dates) => days.filter(d => dates[d.of]).map(d => ({ ...d, date: move(dates[d.of], d.shift || 0) }));

const stamp = (date, minute = '00') => `${date.replace(/-/g, '')}T${HOUR}${minute}00`;
/** known: 상담에서 이미 나왔거나(said) 약속받았거나(told) 불리한 답을 들은(no) 말. 다시 묻지 않고 이름을 따로 적는다. 링크에도 실어, 적어 둔 것이 지워졌거나 다른 폰에서 열어도 그날 화면이 같게 한다. 계약하는 날에는 약속받은 말을 모두 계약서에 적으므로 그날 물어볼 말이 아닌 것도 싣는다.
 *  known.of는 이 폰에 적어 둔 상담의 번호다. 같은 폰에서 열면 그 상담을 그대로 편다. 다음 업체를 만나는 날에는 싣지 않는다. 업체 이름과 적은 값은 싣지 않는다. # 뒤는 서버로 가지 않는다 */
const about = (d, field, site, known = new Map()) => {
  const word = id => field.words.find(w => w.id === id), still = id => d.id === 'visit' || !known.has(id) || d.asks?.[id], ask = d.words.filter(still), had = d.words.filter(id => !still(id)), bad = had.filter(id => known.get(id) === 'no'), ok = had.filter(id => !bad.includes(id)), names = ids => ids.map(id => word(id).word).join(', ');   // 계약한 뒤의 질문(asks)은 상담에서 나온 말이어도 그날 다시 묻는다. 다음 업체를 만나는 날(visit)에는 앞의 상담에서 나온 말도 다시 묻는다
  const carry = d.id === 'sign' ? [...known.keys()] : had, tail = [...['told', 'said', 'no'].map(how => [how, carry.filter(id => known.get(id) === how).join('.')]), ['of', !/^(first|visit)$/.test(d.id) && known.of]].filter(([, x]) => x).map(x => x.join('=')).join('&');
  return { title: `${d.name}: ${ask.length ? `물어볼 말 ${gaji(ask.length)}` : ok.length ? `계약서에 적혔는지 볼 말 ${gaji(ok.length)}` : `불리한 답을 들은 말 ${gaji(bad.length)}`}`, link: `${site}/${field.id}/?day=${d.id}${tail && '#' + tail}`,
    text: [ask.map((id, i) => `${i + 1}. ${d.asks?.[id] || word(id).ask}`).join('\n'), ok.length && `상담에서 이미 나온 말 ${gaji(ok.length)}는 계약서에 적혔는지 보세요: ${names(ok)}`, bad.length && `불리한 답을 들은 말 ${gaji(bad.length)}: ${names(bad)}`, d.why].filter(Boolean).join('\n\n') };
};

/** 그 링크의 # 뒤를 되읽는다. 실린 말이 없으면 null */
export const carried = hash => { const q = new URLSearchParams(String(hash).replace(/^#/, '')), ids = k => (q.get(k) || '').split('.').filter(Boolean), told = ids('told'), no = ids('no'), said = [...ids('said'), ...told, ...no], of = q.get('of'); return said.length || of ? { said, told, no, of } : null; };

/** 달력 파일은 한 줄이 75바이트를 넘으면 안 된다. 한글은 석 바이트라 글자 단위로 재며 접는다 */
const bytes = new TextEncoder();
const fold = line => { let out = '', room = 74; for (const c of line) { const n = bytes.encode(c).length; if (n > room) { out += '\r\n '; room = 73; } out += c; room -= n; } return out; };
const safe = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

export function ics(events, field, site, known, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//annaonmal//KO', 'CALSCALE:GREGORIAN'];
  for (const d of events) {
    const { title, text, link } = about(d, field, site, known);
    lines.push('BEGIN:VEVENT', `UID:${field.id}-${d.id}-${d.date}@annaonmal`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
      `DTSTART:${stamp(d.date)}`, `DTEND:${stamp(d.date, '15')}`, `SUMMARY:${safe(title)}`, `DESCRIPTION:${safe(`${text}\n${link}`)}`, `URL:${link}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${safe(title)}`, 'END:VALARM', 'END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

/** 달력 파일을 못 여는 컴퓨터에서는 구글 달력의 새 일정 화면으로 넘긴다 */
export function google(d, field, site, known) {
  const { title, text, link } = about(d, field, site, known);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(d.date)}/${stamp(d.date, '15')}`, ctz: 'Asia/Seoul', details: `${text}\n${link}` })}`;
}
