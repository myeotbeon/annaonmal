// 다시 여는 날을 달력에 넣는다. 고른 날짜는 이 폰 안에서만 쓴다.
import { madi } from './ko.js';

const HOUR = '09';   // 그날 아침 9시에 울린다
export const move = (date, n) => { const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** 고른 날짜({ sign, start, end })로 울릴 날을 정한다. 날짜를 안 고른 날은 뺀다 */
export const plan = (days, dates) => days.filter(d => dates[d.of]).map(d => ({ ...d, date: move(dates[d.of], d.shift || 0) }));

const stamp = (date, minute = '00') => `${date.replace(/-/g, '')}T${HOUR}${minute}00`;
const about = (d, field, site) => {
  const asks = d.words.map((id, i) => `${i + 1}. ${field.words.find(w => w.id === id).ask}`);
  return { title: `${d.name}: 물을 말 ${madi(d.words.length)}`, text: `${asks.join('\n')}\n\n${d.why}`, link: `${site}/${field.id}/?day=${d.id}` };
};

/** 달력 파일은 한 줄이 75바이트를 넘으면 안 된다. 한글은 석 바이트라 글자 단위로 재며 접는다 */
const bytes = new TextEncoder();
const fold = line => { let out = '', room = 74; for (const c of line) { const n = bytes.encode(c).length; if (n > room) { out += '\r\n '; room = 73; } out += c; room -= n; } return out; };
const safe = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

export function ics(events, field, site, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//annaonmal//KO', 'CALSCALE:GREGORIAN'];
  for (const d of events) {
    const { title, text, link } = about(d, field, site);
    lines.push('BEGIN:VEVENT', `UID:${field.id}-${d.id}-${d.date}@annaonmal`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
      `DTSTART:${stamp(d.date)}`, `DTEND:${stamp(d.date, '15')}`, `SUMMARY:${safe(title)}`, `DESCRIPTION:${safe(`${text}\n${link}`)}`, `URL:${link}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${safe(title)}`, 'END:VALARM', 'END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

/** 달력 파일을 못 여는 컴퓨터에서는 구글 달력의 새 일정 화면으로 넘긴다 */
export function google(d, field, site) {
  const { title, text, link } = about(d, field, site);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(d.date)}/${stamp(d.date, '15')}`, ctz: 'Asia/Seoul', details: `${text}\n${link}` })}`;
}
