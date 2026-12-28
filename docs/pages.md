# 따로 열리는 주소와 폴더

업종, 말, 질문, AI마다 따로 열리는 쪽이 있습니다. [`scripts/build.mjs`](../scripts/build.mjs)가 쪽마다 제목, 설명, 공유 그림, 대표 주소를 다르게 넣어 HTML로 만들고 [`sitemap.xml`](https://annaonmal.vercel.app/sitemap.xml)에 올립니다. 스크립트 없이도 글이 모두 보입니다.

| 업종 | 상담 듣는 화면 | 말마다 한 쪽 | 질문마다 한 쪽 |
| --- | --- | --- | --- |
| 인테리어 | [`/interior/`](https://annaonmal.vercel.app/interior/) | [`/interior/cancel/`](https://annaonmal.vercel.app/interior/cancel/) 등 24쪽 | [`/q/home-remodeling-best-apartment-2/`](https://annaonmal.vercel.app/q/home-remodeling-best-apartment-2/) 등 8쪽 |
| 이사 | [`/moving/`](https://annaonmal.vercel.app/moving/) | [`/moving/icancel/`](https://annaonmal.vercel.app/moving/icancel/) 등 22쪽 | [`/q/logistics-moving-best-packing-moving/`](https://annaonmal.vercel.app/q/logistics-moving-best-packing-moving/) 등 7쪽 |
| 헬스장 | [`/gym/`](https://annaonmal.vercel.app/gym/) | [`/gym/refund/`](https://annaonmal.vercel.app/gym/refund/) 등 22쪽 | [`/q/gym-chains-overall-ko/`](https://annaonmal.vercel.app/q/gym-chains-overall-ko/) 등 13쪽 |
| 필라테스 | [`/pilates/`](https://annaonmal.vercel.app/pilates/) | [`/pilates/refund/`](https://annaonmal.vercel.app/pilates/refund/) 등 22쪽 | [`/q/fitness-yoga-best-apparatus-pilates/`](https://annaonmal.vercel.app/q/fitness-yoga-best-apparatus-pilates/) 등 5쪽 |
| 산후조리원 | [`/postpartum/`](https://annaonmal.vercel.app/postpartum/) | [`/postpartum/cancel/`](https://annaonmal.vercel.app/postpartum/cancel/) 등 22쪽 | [`/q/care-postpartum-best-general/`](https://annaonmal.vercel.app/q/care-postpartum-best-general/) 등 6쪽 |
| 장례식장 | [`/funeral/`](https://annaonmal.vercel.app/funeral/) | [`/funeral/cancel/`](https://annaonmal.vercel.app/funeral/cancel/) 등 22쪽 | [`/q/care-funeral-best-general/`](https://annaonmal.vercel.app/q/care-funeral-best-general/) 등 3쪽 |

| 주소 | 쪽 | 만드는 코드 |
| --- | --- | --- |
| [`/`](https://annaonmal.vercel.app/) | 상담 듣는 화면(인테리어), 예시 상담이 끝난 뒤의 결과, 여섯 업종을 가로질러 센 절, 답마다 나오는 말과 드문 말을 견준 절 | [`pages/field.mjs`](../scripts/pages/field.mjs), [`pages/left.mjs`](../scripts/pages/left.mjs), [`pages/six.mjs`](../scripts/pages/six.mjs), [`pages/pair.mjs`](../scripts/pages/pair.mjs) |
| [`/q/`](https://annaonmal.vercel.app/q/) | AI에게 물은 질문 모두 | [`pages/question.mjs`](../scripts/pages/question.mjs) |
| [`/ai/`](https://annaonmal.vercel.app/ai/) | 물어본 AI 고르기. AI마다 빠뜨린 말 둘을 크게 띄운다 | [`pages/ai.mjs`](../scripts/pages/ai.mjs) |
| [`/ai/naver-ai-briefing/`](https://annaonmal.vercel.app/ai/naver-ai-briefing/) 등 6쪽 | 그 AI의 답이 업종마다 모두 빠뜨린 말, 나머지 AI보다 드물게 말한 말 | [`pages/ai.mjs`](../scripts/pages/ai.mjs), [`lib/ais.mjs`](../scripts/lib/ais.mjs) |
| [`/how/`](https://annaonmal.vercel.app/how/) | 세는 법, 세는 규칙을 검사한 기록, 알아듣는 정확도 | [`pages/how.mjs`](../scripts/pages/how.mjs) |
| `/gym/?q=<질문>` | 그 질문의 답으로 글자 크기를 정한 첫 화면 | [`app.js`](../src/app.js) |
| `/gym/?ai=<AI>` | 그 AI의 답으로 글자 크기를 정한 첫 화면. `?q=`와 함께 쓸 수 있다 | [`app.js`](../src/app.js), [`count.js`](../src/count.js) |
| `/moving/?day=start` | 그날 물어볼 말만 띄운 화면. 달력 알림이 여는 주소. 이미 나온 말의 이름과 이 폰에 적어 둔 상담의 번호를 `#` 뒤에 붙인다. `#` 뒤는 서버로 가지 않는다 | [`app.js`](../src/app.js), [`days.js`](../src/days.js) |

## 물어볼 말이 따로 있는 날

| 업종 | 날 |
| --- | --- |
| 인테리어 | 상담받는 날, 계약하는 날, 공사 시작 전날, 공사 끝나기 전날, 집 안 하자를 찾아보는 날 |
| 이사 | 상담받는 날, 계약하는 날, 이사 전날, 짐에 난 흠집을 찾아보는 날 |
| 헬스장 | 상담받는 날, 등록하는 날, 할부를 취소할지 정하는 날, 회원권이 끝나기 3주 전 |
| 필라테스 | 상담받는 날, 계약하는 날, 할부를 취소할지 정하는 날, 회원권이 끝나기 3주 전 |
| 산후조리원 | 상담받는 날, 계약하는 날, 계약을 그대로 둘지 정하는 날, 입실 예정일 전날 |
| 장례식장 | 빈소를 정하기 전, 발인 전날 |

적어 둔 상담, 빈칸에 적은 값, 고른 날짜는 그 폰의 저장 공간에만 있습니다([`keep.js`](../src/keep.js)). 회원 가입이 없고, 서버로 보내지 않습니다. 달력에 넣는 글에도 업체 이름과 적은 값은 싣지 않습니다.

## 폴더

| 폴더 | 내용 |
| --- | --- |
| `content/` | 업종별 말 목록: 물어볼 말, 조항, 계약서 문장, 세는 규칙, 알아듣는 표현 |
| `data/` | GenRank.com 답을 센 값과 인용(스크립트가 만든다), 세는 규칙을 검사한 기록(`audit.json`), 알아듣는 정확도(`hearing.json`) |
| `src/` | 브라우저에서 도는 코드. `src/ear/`가 듣기 |
| `api/` | 배포 서버에서 도는 코드. 새로 잰 주를 GenRank.com에 묻는다 |
| `scripts/` | 받기·세기(`collect.mjs`, `lib/count.mjs`), 쪽 만들기(`build.mjs`, `pages/`), 모델 준비, 정확도 재기, 분류기 가르치기 |
| `test/` | 검사, 정답을 붙인 상담 대본, 말투 자료 |
