// 업종의 차례. 업종을 더하려면 content/<이름>.mjs를 쓰고 여기에 이름을 더한 뒤 scripts/collect.mjs로 답을 모아 센다
import fs from 'node:fs';
const has = file => fs.existsSync(new URL(`../../${file}`, import.meta.url));
export const FIELDS = ['interior', 'moving', 'gym', 'pilates', 'postpartum', 'funeral'].filter(id => has(`content/${id}.mjs`) && has(`data/${id}.json`));
