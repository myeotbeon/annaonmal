// 업종의 차례. 업종을 더하려면 content/<이름>.mjs를 쓰고 여기에 이름을 더한 뒤 scripts/collect.mjs로 답을 모아 센다
import fs from 'node:fs';
const has = file => fs.existsSync(new URL(`../../${file}`, import.meta.url));
/** 상담받는 날: 처음 온 사람이 달력에 넣을 첫 날. 물어볼 말은 그 주까지 센 AI 답에 가장 드문 다섯 가지라, 매주 다시 세면 함께 바뀐다. words는 답에 드문 차례 */
export const visit = f => f.dates.visit ? [{ id: 'visit', name: f.dates.visit, of: 'visit', why: `마이크를 켜고 폰을 탁자에 두세요. [이 ${f.other} 적어 두기]로 두 곳을 남기면 어디서도 안 나온 말만 굵게 남습니다.`, words: f.words.slice(0, 5).map(w => w.id) }] : [];
export const FIELDS = ['interior', 'moving', 'gym', 'pilates', 'postpartum', 'funeral'].filter(id => has(`content/${id}.mjs`) && has(`data/${id}.json`));
