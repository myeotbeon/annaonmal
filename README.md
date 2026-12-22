# 안 나온 말

**상담에서 안 나온 말을 찾아 줍니다. 폰을 탁자에 두기만 하세요.** AI도 업체도 하지 않은 말이 가장 크게 남습니다.

- **쓰는 곳**: https://annaonmal.vercel.app (시연 영상 https://youtu.be/21bDpcs4qOU)
- **쓰는 사람과 때**: 인테리어 견적을 받으러 업체와 마주 앉은 사람이, 견적서가 펼쳐졌을 때 켭니다. 처음 하는 계약이라 “더 궁금한 거 있으세요?”라는 말을 들어도 무엇을 못 들었는지 모릅니다. 그때 굵게 남은 글자를 물으면 됩니다.
- **하는 일**: 들어야 할 말 24개를 굵은 글자로 띄워 두고 상담을 듣습니다. 그 말이 나올 때마다 홀쭉하게 만들어, 끝나면 안 나온 말만 굵게 남깁니다. 남은 말은 GenRank.com 답이 둘로 가릅니다. ‘꼭 물을 말’은 AI에게 물어도 듣기 어려운 말, ‘마저 물을 말’은 AI 답에는 나오는 말입니다. 드문 말일수록 글자가 크고 먼저 묻게 합니다.
- **다른 점**: 물을 말을 미리 적어 주는 질문지가 아니고, 업체가 한 말이 맞는지 따지는 도구도 아닙니다. 그 자리에서 아무도 하지 않은 말을 찾습니다. 그래서 같은 사람이 같은 업체를 만나도 상담마다 남는 말이 다릅니다. 소리는 폰을 떠나지 않습니다. 말소리를 글자로 바꾸는 모델이 브라우저 안에서 돌아, 한 번 받아 두면 인터넷 없이도 듣습니다.
- **다시 여는 때**: 다음 업체와 마주 앉을 때. [적어 두기]로 남긴 상담이 둘이 되면 어디서도 안 나온 말을 골라 줍니다. 계약하는 날, 공사 시작 전날, 잔금 치르기 전날에는 그날 물을 말이 뜹니다.

똑같이 마주 앉는 자리가 있는 다섯 업종도 넣었습니다: [이사](https://annaonmal.vercel.app/moving/), [헬스장](https://annaonmal.vercel.app/gym/), [필라테스](https://annaonmal.vercel.app/pilates/), [산후조리원](https://annaonmal.vercel.app/postpartum/), [장례식장](https://annaonmal.vercel.app/funeral/).

![휴대폰 화면 여섯: 업종마다 종이색이 다르고, 상담에서 나온 말은 홀쭉하다](docs/screens.png)

## 돌려 보기

Node 20 이상이면 됩니다. 설치할 패키지가 없습니다.

```sh
git clone https://github.com/myeotbeon/annaonmal && cd annaonmal
node scripts/build.mjs          # public/에 쪽을 만든다
node scripts/serve.mjs          # http://localhost:4173 에서 연다
node scripts/model.mjs          # 듣기 파일 약 20MB를 받아 줄인다. [상담 듣기]를 써 볼 때만. 끝나면 build를 다시
node --test test/*.test.mjs     # 검사
```

GenRank.com 키가 있으면 답을 직접 받아 다시 셉니다. 키는 환경 변수로만 읽습니다. 없어도 저장해 둔 값으로 모두 돌아갑니다.

```sh
GENRANK_API_KEY=… node scripts/collect.mjs     # 최근 여섯 주의 답을 받아 data/를 새로 만든다
```

## 쓴 GenRank.com API

| 경로 | 얻는 것 | 이 응답으로 만드는 것 |
| --- | --- | --- |
| `GET /api/v2/questions/{slug}/results?language=ko&week={측정 주}` | 그 주에 AI마다 한 답의 원문, 업체 이름, 모델 이름 | 글자 크기와 놓이는 차례, 편수, 인용, 상담 끝에 먼저 물을 말, 약관에는 있는데 답에는 없던 말 |
| `GET /api/v2/questions/{slug}/results?language=ko` | 가장 최근 측정 주의 답 원문 | 새로 잰 주가 있는지 확인하고 그 자리에서 다시 세기([`api/week.mjs`](api/week.mjs)) |

화면의 편수와 글자 크기는 모두 이 응답을 센 값입니다. 첫 화면에서 가장 큰 글자는 이렇게 나옵니다.

```
GET /api/v2/questions/interior-remodeling-companies-offer-value-ko/results?language=ko&week=2026-12-20
  Naver AI Tab의 답: “창호·단열·배관·욕실 방수처럼 마감재로 덮이는 공정은 … 사진을 공유받을 수 있는지 확인해 보세요”
data/interior.json    "hidden": { "n": 1 }      답 289편 가운데 이 말을 한 답
첫 화면               ‘덮기 전 사진’                31.6px, 맨 앞. 상담이 끝나면 가장 먼저 물을 말
```

[`collect.mjs`](scripts/collect.mjs)가 응답 252개에 든 답 1,556편을 한 문장씩 뒤져(“어느 지역에서 찾으세요?”처럼 되묻고 끝난 205편은 뺐습니다) [`data/`](data)를 만들고, 파일마다 머리에 어느 경로에서 온 값인지 적습니다. 말 목록은 그 답과 공정거래위원회 표준약관을 읽고 골랐고, 세는 규칙과 함께 [`content/`](content)에 있습니다.

받은 응답은 저장해 두고 씁니다. 첫 화면을 열 때 새로 잰 주가 있으면 그 주만 더 받아 다시 세고, 그 결과를 배포망이 여섯 시간 들고 있습니다. 늦은 응답, 빈 답, 한도 초과, 오류를 화면에 어떻게 적는지는 [docs/api.md](docs/api.md)에 있습니다.

## 휴대폰 화면

390×664(주소창이 있는 아이폰)에서 첫 화면을 위에서부터 잰 값입니다. 종이색 `#9fd0c0`, 먹 `#0f1f1a`.

| 위에서 | 보이는 것 | 글자 |
| --- | --- | --- |
| 36px | 업종 여섯 | IBM Plex Sans KR 400, 14.8px. 지금 업종만 600에 밑줄 |
| 91px | 제목 두 줄 | 함렛 760, 20.3px |
| 210px | 들어야 할 말 24개, AI 답에 드문 말부터 | 함렛 880, 다섯 단 31.6·24.9·18·13.7·11.1px |
| 442px | 어떤 질문의 답 몇 편에서 센 값인지, 출처와 측정 주 | IBM Plex Sans KR 400, 12.5px |
| 554px | [상담 듣기] [견본 상담 틀기 56초] | IBM Plex Sans KR 600, 17px, 높이 58px. 화면 아래에 붙는다 |

업종 여섯을 폰 크기 여섯(320~430px)으로 열어 [`phone.mjs`](scripts/phone.mjs)로 쟀습니다. 옆으로 넘친 화면이 없고, 단추의 누를 자리는 모두 44px 이상이며, 360px부터는 첫 화면과 끝난 화면이 스크롤 없이 다 들어갑니다. 끝난 화면은 가는 금으로 칸을 나눠 꼭 물을 말, 마저 물을 말을 차례로 놓습니다([두 화면을 모두 잰 값](docs/phone.md)).

배치를 정하는 규칙만 [`src/app.css`](src/app.css)에서 옮기면 이렇습니다. 폰이 기본이고, 900px부터 두 칸이 됩니다.

```css
.stage { min-height: 100svh; padding: 0 var(--side); display: grid; grid-template: auto auto 1fr auto auto / minmax(0, 1fr) }   /* 한 화면에 업종, 제목, 말, 출처, 단추 */
.w { font-weight: 880; letter-spacing: -.045em; line-height: 1.13 }   /* 안 나온 말 */
.w.said { font-weight: 150; color: var(--thin) }   /* 나온 말 */
.s1 { font-size: calc((5 + 9.2 * var(--k)) * var(--u)) }   /* AI 답에 가장 드문 말. --u는 화면이 꽉 차게 폰마다 잰다 */
.s5 { font-size: calc(5 * var(--u)) }   /* 가장 흔한 말 */
.dock { position: sticky; bottom: 0; grid-template-columns: 1fr 1fr; gap: 10px }   /* 엄지가 닿는 아래에 붙는 단추 둘 */
.b { min-height: 58px; font: 600 17px/1.25 var(--read) }
@media (min-width: 900px) {
  .stage { grid-template: auto auto 1fr auto auto / minmax(0, 1fr) clamp(280px, 25vw, 400px) }   /* 오른쪽에 단추와 들린 말 */
  .dock { grid-column: 2; position: static }
}
```

상담 중에는 폰을 들여다볼 수 없으니 **굵기가 상태**입니다. 안 나온 말은 880, 나온 말은 150이라 곁눈으로도 갈리고, 색을 구별하기 어려운 사람에게도 같은 화면입니다. **종이색 하나와 먹 하나**만 씁니다. 업종을 바꾸면 종이색만 바뀌고, 대비는 가장 낮은 업종도 9.0:1, 홀쭉한 글자도 4.7:1입니다. 그림자, 번지는 배경, 둥근 카드, 아이콘이 없습니다. 글꼴, 색, 여백을 정한 까닭은 [docs/design.md](docs/design.md)에 있습니다.

## 데이터에서 찾은 것: 고르는 법은 말해 주는데 그만두는 법은 열 편에 한 편뿐이다

여섯 업종의 AI 답 1,556편(2026년 11월 15일~12월 20일 측정) 가운데 **그만두거나 취소할 때를 한 번이라도 말한 답은 169편(10.9%)입니다.** 그 답도 대개 “환불 규정을 확인하세요”까지입니다. **위약금이 얼마인지 말한 답은 한 편도 없습니다.** 필라테스, 산후조리원, 헬스장은 정작 피해가 거기서 났습니다.

| 업종 | 상담에서 물을 말 | 그 말을 한 AI 답 | 한국소비자원 피해구제 |
| --- | --- | --- | --- |
| 인테리어 | [계약을 물리면](https://annaonmal.vercel.app/interior/cancel/) | 289편 가운데 **2편** | [피해구제 335건(2014년 1월~2016년 6월)](https://eiec.kdi.re.kr/policy/materialView.do?num=175950) 가운데 계약 취소 등 계약 관련 분쟁 28건, 8.4% |
| 산후조리원 | [입실 전 취소](https://annaonmal.vercel.app/postpartum/cancel/) | 226편 가운데 **12편** | [한국소비자원이 국회에 낸 피해구제 자료 189건(2022년~2026년 7월)](https://www.m-economynews.com/news/article.html?no=69829) 가운데 입실 전후를 나누지 않은 계약해제·해지 및 위약금 분쟁 55.6%, 105건 |
| 이사 | [내가 취소하면](https://annaonmal.vercel.app/moving/icancel/) | 280편 가운데 **18편** | [2025년 소규모 이사(10만~100만 원) 피해구제 241건의 유형 281건](https://www.kca.go.kr/home/sub.do?menukey=4005&mode=view&no=1004458186) 가운데 취소하거나 바꿀 때 과도한 위약금 9.6%, 27건 |
| 장례식장 | [중간에 옮기면](https://annaonmal.vercel.app/funeral/cancel/) | 113편 가운데 **15편** | 따로 낸 통계를 찾지 못함 |
| 필라테스 | [중간에 그만두면](https://annaonmal.vercel.app/pilates/refund/) | 169편 가운데 **26편** | [피해구제 2,487건(2021년~2023년)](https://www.kca.go.kr/home/sub.do?menukey=4002&mode=view&no=1003709733) 가운데 계약 해지 관련 2,273건 |
| 헬스장 | [중간에 그만두면](https://annaonmal.vercel.app/gym/refund/) | 479편 가운데 **96편** | [피해구제 1만 3,700건(2022년~2026년 6월)](https://www.kca.go.kr/home/sub.do?menukey=4002&mode=view&no=1004591117) 가운데 PT 계약해지 관련 6,836건 |

공정거래위원회는 여섯 업종 모두에 표준약관이나 표준계약서를 만들어 두었습니다. 그 이름을 댄 AI 답은 45편이고, 산후조리원 답에는 한 편도 없습니다. 편수는 AI가 그 말을 했는지를 센 것이고, 업체의 품질이나 판매 순위와는 관계가 없습니다.

## 쪽마다 다른 제목, 설명, 공유 그림

쪽 185개를 [`build.mjs`](scripts/build.mjs)가 HTML로 미리 만듭니다. 스크립트 없이도 글이 모두 보이고, 제목과 설명과 `og:image`, 그 그림에 적힌 것을 옮긴 `og:image:alt`가 쪽마다 다릅니다([sitemap.xml](https://annaonmal.vercel.app/sitemap.xml), [만드는 코드](docs/pages.md)).

| 주소 | 제목 | 공유 그림에 적힌 것 |
| --- | --- | --- |
| [`/moving/`](https://annaonmal.vercel.app/moving/) | 이사 상담에서 안 나온 말 찾기 | [이사 상담에서 가장 크게 남는 말](https://annaonmal.vercel.app/og/moving.png) |
| [`/gym/refund/`](https://annaonmal.vercel.app/gym/refund/) | 중간에 그만두면: 헬스장 상담에서 물어볼 말 | [말 하나와 물을 말, 편수](https://annaonmal.vercel.app/og/gym-refund.png) |
| [`/q/home-remodeling-best-turnkey/`](https://annaonmal.vercel.app/q/home-remodeling-best-turnkey/) | “턴키 인테리어 잘하는 업체 추천해 줘” AI 답에 안 나온 말 다섯 마디 | [그 질문의 답에 한 번도 안 나온 말](https://annaonmal.vercel.app/og/q-home-remodeling-best-turnkey.png) |

## 1분 안에 써 보기

1. 첫 화면에서 바로 [상담 듣기]를 누르고 “계약금은 십 퍼센트예요. 공사는 열흘 걸려요.”라고 말하면 ‘계약금과 잔금’, ‘끝나는 날’이 홀쭉해집니다. 처음 한 번 23MB를 받습니다.
2. [상담 끝]을 누르면 [하나씩 묻기], [문자로 묻기], [계약서 문장]으로 이어 갑니다. [적어 두기]로 남기면 다음 업체와 견주고, [더 보기]의 [물을 날 달력에 넣기]는 그날 아침 9시에 물을 말을 알립니다.
3. 마이크 없이도 됩니다. 첫 화면 바로 아래 [이 결과 화면 열기]를 누르면 견본 상담이 끝난 화면이 열립니다. [견본 상담 틀기]로 56초를 들어 보거나, [상담이 벌써 끝났나요?]에서 견적서를 붙여 넣거나 통화 녹음을 넣습니다. “업체를 물은 질문”을 바꾸면 글자 크기가 그 질문의 답으로 바뀝니다.

더 읽기: [답을 받고 세는 순서와 오류를 적는 말](docs/api.md), [알아듣는 방법과 정확도](docs/hearing.md), [디자인을 정한 까닭](docs/design.md), [휴대폰에서 잰 값](docs/phone.md), [주소와 폴더](docs/pages.md)

## AI를 쓴 범위

- **Claude Code(Opus 5.6)**: 기획, 코드, 말 목록 초안, 시험용 상담 대본과 말투 자료. 조항은 표준약관과 표준계약서 원문과 대조했습니다.
- **ElevenLabs**: 견본 상담과 정확도 시험에 쓴 목소리. 실제 상담을 녹음한 것이 아닙니다.
- **Moonshine tiny-ko, Silero VAD**: 사용자의 폰 안에서 말소리를 알아듣는 모델. 사이트를 쓰는 동안 외부 AI를 부르지 않습니다.

코드와 말 목록은 [MIT](LICENSE), 모델·글꼴·자료의 허락서는 [NOTICE.md](NOTICE.md). 데이터 출처: **GenRank.com**
