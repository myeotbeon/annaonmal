// 받아 둔 GenRank 응답(.cache/results/<측정 주>/<질문>.json.gz)을 읽고 쓴다. 이 폴더는 저장소에 올리지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { answersOf } from './count.mjs';

export const CACHE = process.env.GENRANK_CACHE || path.resolve(import.meta.dirname, '../../.cache/results');
const file = (week, slug) => path.join(CACHE, week, slug + '.json.gz');

export const weeks = () => fs.existsSync(CACHE) ? fs.readdirSync(CACHE).filter(w => /^\d{4}-\d\d-\d\d$/.test(w)).sort() : [];
export const has = (week, slug) => fs.existsSync(file(week, slug));
export const read = (week, slug) => JSON.parse(zlib.gunzipSync(fs.readFileSync(file(week, slug))));
export function write(week, slug, body) {
  fs.mkdirSync(path.join(CACHE, week), { recursive: true });
  fs.writeFileSync(file(week, slug), zlib.gzipSync(JSON.stringify(body)));
}

/** 받아 둔 답을 측정 주, 질문 차례로 한 편씩 */
export function* answers(slugs, only = weeks()) {
  for (const week of only) for (const slug of slugs) if (has(week, slug)) yield* answersOf(read(week, slug), week, slug);
}
