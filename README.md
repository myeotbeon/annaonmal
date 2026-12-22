# 안 나온 말

**상담에서 안 나온 말을 찾아 줍니다. 폰을 탁자에 두기만 하세요.**

인테리어, 이사, 헬스장, 필라테스, 산후조리원, 장례식장. 자주 하지 않는 계약이라 상담을 받고 나와도 무엇을 못 들었는지 모릅니다. 이 사이트는 들어야 할 말을 굵은 글자로 띄워 두고, 상담에서 그 말이 나올 때마다 글자를 홀쭉하게 만듭니다. 상담이 끝나면 굵게 남은 말을 그 자리에서 묻거나, 문자로 보내거나, 계약서 문장으로 옮겨 적습니다.

![휴대폰 화면 여섯: 업종마다 종이색이 다르고, 상담에서 나온 말은 홀쭉하다](docs/screens.png)

- 쓰는 곳: https://annaonmal.vercel.app
- 들어야 할 말의 목록과 글자 크기는 [GenRank.com](https://www.genrank.com/ko-kr)이 매주 모으는 AI 답의 원문에서 나왔습니다. AI에게 업체를 추천받을 때 거의 안 나오는 말일수록 크게 보입니다.
- 소리는 폰을 떠나지 않습니다. 말소리를 글자로 바꾸는 모델이 브라우저 안에서 돌고, 이 사이트에는 소리를 받을 서버가 없습니다.

## 데이터에서 찾은 것: 고르는 법은 말해 주는데 그만두는 법은 말해 주지 않는다

여섯 업종의 AI 답 408편(인테리어는 11월 15일~12월 20일, 나머지 업종은 12월 20일 한 주 측정)을 한 문장씩 뒤졌습니다. **환불이나 위약금, 취소를 한 번이라도 입에 올린 답은 8편(2.0%)** 입니다. 정작 피해는 거기서 났습니다. 한국소비자원 피해구제에서 필라테스는 열 건 가운데 아홉 건이, 산후조리원은 절반이 넘게 계약을 끝내다 생긴 일이었고, 헬스장은 절반이 PT 계약을 끝내다 생긴 일이었습니다.

| 업종 | 상담에서 물을 말 | 그 말을 한 AI 답 | 한국소비자원 피해구제 |
| --- | --- | --- | --- |
| [이사](https://annaonmal.vercel.app/moving/) | [내가 취소하면](https://annaonmal.vercel.app/moving/icancel/) | 18편 가운데 **0편** | [2025년 소규모 이사(10만~100만 원) 피해구제 241건의 유형 281건](https://www.kca.go.kr/home/sub.do?menukey=4005&mode=view&no=1004458186) 가운데 취소하거나 바꿀 때 과도한 위약금 9.6%, 27건 |
| [인테리어](https://annaonmal.vercel.app/interior/) | [계약을 물리면](https://annaonmal.vercel.app/interior/cancel/) | 336편 가운데 **2편** | [피해구제 335건(2014년 1월~2016년 6월)](https://eiec.kdi.re.kr/policy/materialView.do?num=175950) 가운데 계약 취소 등 계약 관련 분쟁 28건, 8.4% |
| [헬스장](https://annaonmal.vercel.app/gym/) | [중간에 그만두면](https://annaonmal.vercel.app/gym/refund/) | 24편 가운데 **2편** | [피해구제 1만 3,700건(2022년~2026년 6월)](https://www.kca.go.kr/home/sub.do?menukey=4002&mode=view&no=1004591117) 가운데 PT 계약해지 관련 6,836건 |
| [산후조리원](https://annaonmal.vercel.app/postpartum/) | [입실 전 취소](https://annaonmal.vercel.app/postpartum/cancel/) | 12편 가운데 **1편** | [한국소비자원이 국회에 낸 피해구제 자료 189건(2022년~2026년 7월)](https://www.m-economynews.com/news/article.html?no=69829) 가운데 입실 전후를 나누지 않은 계약해제·해지 및 위약금 분쟁 55.6%, 105건 |
| [장례식장](https://annaonmal.vercel.app/funeral/) | [중간에 옮기면](https://annaonmal.vercel.app/funeral/cancel/) | 12편 가운데 **1편** | 따로 낸 통계를 찾지 못함 |
| [필라테스](https://annaonmal.vercel.app/pilates/) | [중간에 그만두면](https://annaonmal.vercel.app/pilates/refund/) | 6편 가운데 **2편** | [피해구제 2,487건(2021년~2023년)](https://www.kca.go.kr/home/sub.do?menukey=4002&mode=view&no=1003709733) 가운데 계약 해지 관련 2,273건 |

그만둘 때의 약속은 공정거래위원회가 여섯 업종 모두에 표준약관이나 표준계약서로 만들어 두었습니다. 그 이름을 댄 AI 답은 35편이고, 이사, 헬스장, 필라테스, 산후조리원, 장례식장 답에는 한 편도 없습니다. 이 사이트는 그 조항과 AI 답을 나란히 놓고, 빠진 말을 상담 자리에서 묻게 합니다. 세는 규칙은 말마다 [`content/`](content)에, 그 말을 한 답의 인용은 말마다 쪽에 있습니다. 첫 화면의 이 절은 [`pages/six.mjs`](scripts/pages/six.mjs)가 만듭니다.

## 1분 안에 써 보기

1. 첫 화면을 열면 견본 상담이 소리 없이 한 번 빠르게 돕니다. [견본 상담 틀기]를 누르면 소리와 함께 들을 수 있습니다. 업종마다 견본이 다릅니다.
2. 마이크 없이도 됩니다. 글자를 누르면 그 말을 묻는 질문과 근거가 뜹니다. [AI에게 물은 말]에서 질문을 바꿔 보세요. 그 질문의 AI 답에 한 번도 안 나온 말이 커지고, 이미 나온 말이 작아집니다.
3. [상담 듣기]를 누르고 말해 보세요. 인테리어에서 “계약금은 십 퍼센트예요. 공사는 열흘 걸려요.”라고 하면 ‘계약금과 잔금’, ‘끝나는 날’이 홀쭉해집니다. 처음 한 번 23MB를 받습니다.
4. 전화로 상담했다면 [통화 녹음 넣기]로 녹음 파일을 고르세요. 파일도 폰 안에서만 듣습니다. 견적서나 안내 문자는 [견적서 넣기]에 붙여 넣습니다. [예문 넣어 보기]를 누르고 글을 바꾸면 남는 말도 바뀝니다.
5. 끝나면 굵게 남은 말을 [하나씩 묻기], [문자로 묻기], [계약서 문장]으로 이어 갑니다. [그림으로 보내기]는 함께 결정할 사람에게 보낼 그림 한 장을 폰에서 그립니다([`card.js`](src/card.js)).

## 다시 여는 날

이 계약들은 상담 한 번으로 끝나지 않고, 날마다 물을 말이 다릅니다. 날짜를 고르면 달력 파일(.ics)이나 구글 달력으로 그날 아침 9시 알림을 넣습니다. 알림의 링크(`/moving/?day=start`)를 누르면 그날 물을 말만 뜹니다.

| 업종 | 물을 말이 따로 있는 날 |
| --- | --- |
| 인테리어 | 계약서 쓰는 날, 공사 시작 전날, 잔금 치르기 전날, 무상 수리가 끝나기 한 달 전 |
| 이사 | 계약하는 날, 이사 전날, 흠집 알릴 기한이 끝나기 닷새 전 |
| 헬스장 | 등록하는 날, 할부를 물릴 수 있는 기간이 끝나기 하루 전, 회원권이 끝나기 3주 전 |
| 필라테스 | 계약하는 날, 할부를 물릴 수 있는 기간이 끝나기 하루 전, 회원권이 끝나기 3주 전 |
| 산후조리원 | 계약하는 날, 계약금을 모두 돌려받는 마지막 날, 입실 전날 |
| 장례식장 | 빈소를 정하기 전, 발인 전날 |

다음 업체에 갈 때는 [적어 두기]로 남긴 상담끼리 견주어 어디서도 안 나온 말만 골라 보여 주고, 고른 날짜가 오늘이면 그냥 열어도 그날 물을 말부터 보여 줍니다. 적어 둔 상담과 고른 날짜는 그 폰의 저장 공간에만 있습니다([`keep.js`](src/keep.js), [`days.js`](src/days.js)). 회원 가입이 없고, 서버로 보내지 않습니다.

## GenRank.com 데이터를 쓰는 방법

| 쓴 API 경로 | 얻는 것 | 쓰는 곳 |
| --- | --- | --- |
| `GET /api/v2/questions/{slug}/results?language=ko` | 가장 최근 측정 주의 답 원문 | 첫 화면을 열 때마다 새로 잰 주가 있는지 확인([`api/week.mjs`](api/week.mjs)) |
| `GET /api/v2/questions/{slug}/results?language=ko&week=YYYY-MM-DD` | 그 주에 AI마다 한 답의 원문, 언급된 업체 이름, 모델 이름 | 말마다 "이 말을 한 답"의 수 세기, 인용 |

첫 화면에서 데이터가 정하는 것은 이렇습니다.

- **무엇이 큰가**: 고른 질문의 답에 드물게 나온 말일수록 큽니다. 같은 상담을 들어도 AI에게 무엇을 물었느냐에 따라 크게 남는 말이 달라집니다. ‘보양과 사다리차’는 답 336편 가운데 27편에 나오지만, “턴키 인테리어 잘하는 업체 추천해 줘”의 답 42편에는 한 번도 안 나와 가장 커집니다.
- **차례**: 드문 말이 앞에 섭니다.
- **절과 쪽**: ‘표준약관에는 있는데 AI 답에는 거의 없던 말’은 답의 4% 아래로 나온 말만 뽑아 만듭니다. 다시 세어 4%를 넘으면 빠집니다.

1. 업종마다 "업체를 골라 달라"는 질문을 고르고, 최근 여섯 주의 답 원문을 받습니다.
2. 답을 문장으로 나눠, 말마다 정한 규칙에 걸리는 문장이 있으면 그 말을 한 답으로 셉니다. 규칙은 [`content/`](content)에 모두 적혀 있습니다.
3. 센 값과 짧은 인용만 [`data/`](data)에 남깁니다. 답 원문은 저장소에 올리지 않습니다.
4. 공정거래위원회 표준약관과 표준계약서의 조항과 나란히 놓습니다. 약관에는 있는데 AI 답에는 거의 없는 말이 여기서 드러납니다.

편수는 AI가 그 말을 했는지를 센 것입니다. 업체의 품질이나 판매 순위와는 관계가 없습니다.

### 새로 잰 주, 늦음, 빈 답, 오류

첫 화면은 저장해 둔 여섯 주로 먼저 뜨고, 그 사이에 [`api/week.mjs`](api/week.mjs)가 GenRank.com에 새로 잰 주가 있는지 묻습니다. 있으면 그 주의 답을 받아 그 자리에서 다시 세고 글자 크기를 고칩니다. 무슨 일이 있었는지는 출처 옆에 그대로 적습니다([`fresh.js`](src/fresh.js)).

| 일어난 일 | 화면에 적는 말 | 그동안 보여 주는 것 |
| --- | --- | --- |
| 묻는 중 | 새로 잰 주가 있는지 GenRank.com에 묻는 중입니다. | 저장해 둔 여섯 주 |
| 3.5초가 지나도 대답이 없음 | GenRank.com의 대답이 늦습니다. 그동안 12월 20일 측정까지로 보여 줍니다. | 저장해 둔 여섯 주 |
| 새 주가 있음 | 12월 28일 9시에 GenRank.com에 물어 12월 27일 측정 48편을 더해 다시 셌습니다. | 새 주를 더하고 가장 오래된 주를 뺀 여섯 주 |
| 새 주가 있는데 답이 비었음 | 12월 27일은 재는 중이라 답이 아직 비어 있습니다. | 저장해 둔 여섯 주 |
| 하루 한도를 넘김 | 오늘 GenRank.com에 물을 수 있는 횟수를 다 썼습니다. | 저장해 둔 여섯 주 |
| 오류, 15초 넘김 | GenRank.com이 답하지 않습니다. [다시 묻기] | 저장해 둔 여섯 주 |
| 폰이 인터넷에 안 붙음 | 인터넷이 끊겨 폰에 남은 12월 20일 측정까지로 보여 줍니다. | 폰에 남은 쪽 |

받은 결과는 배포망이 여섯 시간 동안 들고 있습니다. 방문이 늘어도 GenRank.com에는 하루 몇 번만 묻습니다. 일곱 경우 모두 [`week.test.mjs`](test/week.test.mjs)가 검사합니다.

## 주소

업종, 말, 질문마다 따로 열리는 쪽이 163개 있습니다. [`scripts/build.mjs`](scripts/build.mjs)가 쪽마다 제목, 설명, 공유 그림, 대표 주소를 다르게 넣어 HTML로 만들고 [`sitemap.xml`](https://annaonmal.vercel.app/sitemap.xml)에 올립니다. 스크립트 없이도 글이 모두 보입니다.

| 업종 | 상담 듣는 화면 | 말마다 한 쪽 | 질문마다 한 쪽 |
| --- | --- | --- | --- |
| 인테리어 | [`/interior/`](https://annaonmal.vercel.app/interior/) | [`/interior/cancel/`](https://annaonmal.vercel.app/interior/cancel/) 등 24쪽 | [`/q/home-remodeling-best-apartment-2/`](https://annaonmal.vercel.app/q/home-remodeling-best-apartment-2/) 등 8쪽 |
| 이사 | [`/moving/`](https://annaonmal.vercel.app/moving/) | [`/moving/icancel/`](https://annaonmal.vercel.app/moving/icancel/) 등 22쪽 | [`/q/logistics-moving-best-packing-moving-3/`](https://annaonmal.vercel.app/q/logistics-moving-best-packing-moving-3/) 등 3쪽 |
| 헬스장 | [`/gym/`](https://annaonmal.vercel.app/gym/) | [`/gym/refund/`](https://annaonmal.vercel.app/gym/refund/) 등 22쪽 | [`/q/gyms-offer-value-memberships-ko/`](https://annaonmal.vercel.app/q/gyms-offer-value-memberships-ko/) 등 4쪽 |
| 필라테스 | [`/pilates/`](https://annaonmal.vercel.app/pilates/) | [`/pilates/refund/`](https://annaonmal.vercel.app/pilates/refund/) 등 22쪽 | [`/q/fitness-yoga-best-apparatus-pilates/`](https://annaonmal.vercel.app/q/fitness-yoga-best-apparatus-pilates/) 등 1쪽 |
| 산후조리원 | [`/postpartum/`](https://annaonmal.vercel.app/postpartum/) | [`/postpartum/cancel/`](https://annaonmal.vercel.app/postpartum/cancel/) 등 22쪽 | [`/q/care-postpartum-best-general-3/`](https://annaonmal.vercel.app/q/care-postpartum-best-general-3/) 등 2쪽 |
| 장례식장 | [`/funeral/`](https://annaonmal.vercel.app/funeral/) | [`/funeral/cancel/`](https://annaonmal.vercel.app/funeral/cancel/) 등 22쪽 | [`/q/care-funeral-transactional-general/`](https://annaonmal.vercel.app/q/care-funeral-transactional-general/) 등 2쪽 |

| 주소 | 쪽 | 만드는 코드 |
| --- | --- | --- |
| [`/`](https://annaonmal.vercel.app/) | 상담 듣는 화면(인테리어)과 여섯 업종을 가로질러 센 절 | [`pages/field.mjs`](scripts/pages/field.mjs), [`pages/six.mjs`](scripts/pages/six.mjs) |
| [`/q/`](https://annaonmal.vercel.app/q/) | AI에게 물은 질문 모두 | [`pages/question.mjs`](scripts/pages/question.mjs) |
| [`/how/`](https://annaonmal.vercel.app/how/) | 세는 법과 알아듣는 정확도 | [`pages/how.mjs`](scripts/pages/how.mjs) |
| `/gym/?q=<질문>` | 그 질문의 답으로 글자 크기를 정한 첫 화면 | [`app.js`](src/app.js) |
| `/moving/?day=start` | 그날 물을 말만 띄운 화면 | [`app.js`](src/app.js) |

## 디자인을 정한 이유

- **굵기가 상태다.** 상담 중에는 폰을 들여다볼 수 없습니다. 탁자에 놓고 곁눈으로 봐도 보이도록, 색이나 체크 표시 대신 함렛 한 벌의 굵기(880, 430, 150)로 안 나온 말과 나온 말을 갈랐습니다. 색을 구별하기 어려운 사람에게도 같은 화면입니다.
- **크기가 데이터다.** 다섯 단의 크기는 GenRank.com 답에서 센 값이 정합니다. 장식으로 키운 글자가 없습니다.
- **종이색 하나와 먹 하나.** 업종을 바꾸면 종이색만 바뀝니다. 인테리어는 옛 아파트 욕실의 옥색(`#9fd0c0`), 이사는 이삿짐 바구니의 노랑(`#F2C230`), 헬스장은 바닥에 붙인 형광 테이프의 연두(`#C8E24B`), 필라테스는 운동 매트의 살구색(`#F0A889`), 산후조리원은 아기 이불의 연노랑(`#F3E3A8`), 장례식장은 삼베의 누런빛(`#D8CDB4`)입니다. 종이와 먹의 대비는 가장 낮은 필라테스도 9:1입니다. 그림자, 그러데이션 배경, 둥근 카드, 아이콘, 그림이 없습니다. 칸은 금 하나로 나눕니다.
- **휴대폰이 먼저다.** 390×664(주소창이 있는 아이폰)에서 첫 화면이 스크롤 없이 한 화면에 차고, 단추는 엄지가 닿는 아래에 58px 높이로 붙습니다. 화면이 달라지면 [`fit()`](src/app.js)이 들어가는 가장 큰 글자 크기를 다시 찾습니다. 더 작은 폰에서는 글자를 11px 아래로 줄이지 않고 단추만 붙들어 둡니다.
- **차례는 읽는 순서대로.** 무엇을 하는 곳인지, 들어야 할 말, 그 말의 근거, 누를 단추가 위에서 아래로 놓입니다.

  | 위에서부터 | 휴대폰 390×664 | PC 1440×900 |
  | --- | --- | --- |
  | 이름과 업종 | 48px | 60px |
  | 하는 일 두 줄, 지금 상태 한 줄 | 105px, 글자 20px | 142px, 글자 28px |
  | 들어야 할 말 24개 | 219px, 글자 11~32px 다섯 단 | 왼쪽 칸 550px, 글자 30~84px 다섯 단 |
  | 들린 말 | 상태 줄 자리에 한 줄 | 오른쪽 칸에 시각과 함께 |
  | AI에게 물은 말, 출처, 측정 주 | 고르는 칸 46px과 작은 글 세 줄 | 왼쪽 아래 |
  | 단추 | 맨 아래 130px, 단추 높이 58px | 오른쪽 아래 |
- **여백은 두 가지.** 양옆은 화면 폭의 5%(20~72px), 절 사이는 56~112px입니다. 수치와 이유는 [`app.css`](src/app.css) 첫머리에 적었고, 쪽을 만들 때 HTML 안에 그대로 넣어 첫 화면이 한 번의 요청으로 그려집니다.

## 돌려 보기

Node 20 이상만 있으면 됩니다. 설치할 패키지가 없습니다.

```sh
node scripts/model.mjs     # 듣기 파일을 받아 줄인다(약 20MB)
node scripts/build.mjs     # public/에 쪽을 만든다
node scripts/serve.mjs     # http://localhost:4173
node --test test/*.test.mjs   # 검사
```

답을 직접 받아 다시 세려면 GenRank.com 키가 필요합니다. 키는 환경 변수로만 읽습니다.

```sh
GENRANK_API_KEY=… node scripts/collect.mjs             # 새 주의 답을 받고 다시 센다
node scripts/collect.mjs --offline                     # 받아 둔 답(.cache/)으로 다시 세기만 한다
node scripts/read.mjs interior late                    # 그 말에 걸린 문장을 모두 읽는다
```

배포할 때 환경 변수 `GENRANK_API_KEY`를 넣으면 첫 화면이 새로 잰 주를 묻습니다. 넣지 않아도 저장해 둔 값으로 모두 돌아갑니다.

받은 답은 `.cache/`에 남아 다시 받지 않습니다. 저장소의 Secrets에도 키를 넣어 두면 매주 월요일 낮 12시에 [`weekly.yml`](.github/workflows/weekly.yml)이 여섯 주의 답을 받아 다시 세고 `data/`를 고칩니다. 가장 오래된 주는 빠집니다. 키가 없으면 저장해 둔 숫자를 그대로 두고 검사만 합니다.

## 말을 알아채는 방법

1. **소리를 글자로**: Silero VAD가 말소리 구간을 자르고, Moonshine tiny-ko가 글자로 바꿉니다. 둘 다 8비트로 줄인 모델이고 ONNX Runtime Web으로 돌립니다([`src/ear/`](src/ear)).
2. **낱말 규칙**: 받아 적은 글에서 말마다 정한 표현을 찾습니다. 받아쓰기가 자모 한두 개를 틀려도 같은 말로 봅니다([`match.js`](src/ear/match.js)).
3. **풀어서 한 말**: "뜯어낸 거 갖다 버리는 값은 누가 냅니까"처럼 낱말이 안 나온 말은 작은 분류기가 알아챕니다. 글자와 자모 조각에 점수를 매긴 표 하나이고, 상담 말투를 모아 가르쳤습니다([`sense.js`](src/ear/sense.js), [`scripts/learn/`](scripts/learn)).

2와 3은 따로 놀지 않습니다. 낱말 규칙에 걸렸다는 사실도 점수표의 한 줄이라, 점수는 말마다 하나입니다. 짧은 대답은 앞뒤 말을 함께 봐야 알 수 있으므로, 앞뒤 두 토막 안에서 가장 높은 점수를 조금 줄여 나눠 받습니다.

점수에 따라 글자는 셋 가운데 하나가 됩니다.

| 글자 | 뜻 | 상담이 끝나면 |
| --- | --- | --- |
| 홀쭉함 | 분명히 나왔다 | 화면에서 빠진다 |
| 반쯤 홀쭉함 | 비슷한 말만 들렸다 | 남아서 “이 말이었나요?”라고 묻는다 |
| 굵음 | 안 나왔다 | 남는다 |

두 문턱은 ‘상담 백 줄에 잘못 지우는 말’의 수로 정했습니다. 나왔는데 남은 말은 한 번 더 물으면 되지만, 안 나왔는데 지운 말은 끝내 묻지 못하기 때문입니다.

가르칠 때 빼 둔 인테리어 상담 대본으로 잰 결과입니다. 여섯 편은 목소리로 만들어 29분 동안 듣게 했습니다.

| 들려준 방법 | 나온 말 가운데 지운 것 | 안 나온 말 가운데 잘못 지운 것 |
| --- | --- | --- |
| 대본 글자를 그대로(8편 511줄) | 72 / 76 | 9 / 116 |
| 조용한 자리(6편 29분) | 50 / 59 | 5 / 85 |
| 옆자리에서 다른 상담이 들리는 자리(6편 29분) | 47 / 59 | 4 / 85 |

대본은 “운전은 네가 해, 나 장롱면허잖아”처럼 낱말만 스치는 잡담을 일부러 섞어 어렵게 썼고, 목소리는 합성한 것입니다. 실제 손님의 녹음은 쓰지 않았습니다. 문턱은 시험 대본을 포함한 서른두 편을 여섯 몫으로 나눈 교차 검증으로 정했고, 위 표는 시험 대본을 뺀 채 가르친 점수표로 쟀습니다. 시험에서 드러난 낱말 셋(‘장롱면허’ 따위)은 그 뒤에 고쳤고, 표는 고치기 전의 값입니다. 사이트에는 모두 넣어 가르친 점수표를 싣습니다.

나머지 다섯 업종은 가르칠 때 빼 둔 상담 대본의 글자로만 쟀습니다. 목소리로 들려주면 인테리어처럼 이보다 조금 더 놓칩니다.

| 업종 | 대본 | 나온 말 가운데 지운 것 | 안 나온 말 가운데 잘못 지운 것 |
| --- | --- | --- | --- |
| 이사 | 4편 131줄 | 27 / 29 | 1 / 59 |
| 헬스장 | 4편 131줄 | 29 / 32 | 6 / 56 |
| 필라테스 | 4편 134줄 | 28 / 31 | 2 / 57 |
| 산후조리원 | 4편 134줄 | 27 / 31 | 4 / 57 |
| 장례식장 | 4편 131줄 | 26 / 29 | 4 / 59 |

헬스장, 필라테스, 산후조리원은 “중간에 나가면”이 환불과 사은품에 함께 걸리던 것처럼 시험에서 섞인 말을 그 뒤에 더 가르쳤습니다. 위의 수는 그 전 것입니다.

```sh
node scripts/eval/run.mjs interior test                     # 대본 글자 그대로
node scripts/eval/run.mjs interior test <소리 폴더> calm     # 16kHz 소리로 받아쓰기부터
```

판정이 틀렸으면 글자를 눌러 고칩니다.

## 폴더

| 폴더 | 내용 |
| --- | --- |
| `content/` | 업종별 말 목록: 물을 말, 조항, 계약서 문장, 세는 규칙, 알아듣는 표현 |
| `data/` | GenRank.com 답을 센 값과 인용(스크립트가 만든다) |
| `src/` | 브라우저에서 도는 코드. `src/ear/`가 듣기 |
| `api/` | 배포 서버에서 도는 코드. 새로 잰 주를 GenRank.com에 묻는다 |
| `scripts/` | 받기·세기(`collect.mjs`, `lib/count.mjs`), 쪽 만들기(`build.mjs`, `pages/`), 모델 준비, 정확도 재기, 분류기 가르치기 |
| `test/` | 검사, 정답을 붙인 상담 대본, 말투 자료 |

## AI를 쓴 범위

- **Claude Code(Opus 5.6)**: 기획, 코드, 말 목록 초안, 시험용 상담 대본과 말투 자료. 조항은 공정거래위원회의 표준약관과 표준계약서 원문과 대조했습니다.
- **ElevenLabs**: 견본 상담과 정확도 시험에 쓴 목소리. 실제 상담을 녹음한 것이 아닙니다.
- **Moonshine tiny-ko, Silero VAD**: 사용자의 폰 안에서 말소리를 알아듣는 모델.

사이트를 쓰는 동안에는 외부 AI를 부르지 않습니다.

## 허락서

코드와 말 목록은 [MIT](LICENSE). 모델·글꼴·자료의 허락서는 [NOTICE.md](NOTICE.md)에 있습니다. 데이터 출처: **GenRank.com**
