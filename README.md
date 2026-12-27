# 안 나온 말

**상담에서 안 나온 말을 찾아 줍니다. [마이크 켜기]를 누르고 폰을 탁자에 두세요.** [GenRank.com](https://www.genrank.com/ko-kr)이 모은 AI 답에 거의 없고 업체도 하지 않은 말이 가장 크게 남습니다.

<img src="docs/listen.gif" width="340" alt="예시 상담을 다섯 배 빠르게 튼 화면. 나온 말이 하나씩 홀쭉해지고 안 나온 말 15가지가 굵게 남는다">

- **쓰는 곳**: https://annaonmal.vercel.app ([시연 영상](https://youtu.be/I5T0c1TTWFw))
- **쓰는 사람과 때**: 인테리어 견적을 받으러 업체와 마주 앉은 사람이, 견적서가 펼쳐졌을 때 켭니다. “더 궁금한 거 있으세요?”라는 말을 들으면 굵게 남은 글자를 물으면 됩니다. 이사, 헬스장, 필라테스, 산후조리원, 장례식장 상담에서도 씁니다.
- **하는 일**: 들어야 할 말 22~24개를 띄워 두고 상담을 듣습니다. 나온 말은 홀쭉해집니다. 끝나면 안 나온 말이 ‘먼저 물어볼 말’(AI 답에 거의 없음)과 ‘이어서 물어볼 말’(AI 답에도 나옴)로 나뉘고, 약속받은 말은 계약서에 적을 문장이 됩니다.
- **다른 점**: 질문지는 상담이 끝나도 그대로입니다. 여기서는 그 자리에서 아무도 하지 않은 말만 남아, 같은 업체를 만나도 상담마다 결과가 다릅니다. 소리는 폰 안에서 글자로 바꾸고 내보내지 않습니다.
- **다시 여는 때**: 다음 업체를 만날 때. 적어 둔 상담이 둘이 되면 어디서도 안 나온 말을 골라 줍니다. 날짜를 골라 두면 계약서 쓰는 날과 공사 시작 전날에 그날 물어볼 말이 뜹니다.

## 데이터에서 찾은 것: 위약금으로 얼마를 떼는지 말한 AI 답은 1,449편에 1편뿐입니다

- GenRank.com에서 여섯 업종의 업체를 고르는 질문 42개에 AI가 한 답 1,449편(2026년 11월 22일~12월 27일 측정)을 한 문장씩 뒤졌습니다. 그만두거나 취소할 때를 말한 답은 148편(10.2%)이고, 위약금을 금액이나 비율로 적은 답은 1편입니다. 필라테스는 2021년부터 2023년까지 한국소비자원에 들어온 피해구제 신청 2,487건 가운데 2,273건이 계약 해지와 관련된 것이었습니다([원문](https://www.kca.go.kr/home/sub.do?menukey=4005&mode=view&no=1003714524)).
- 인테리어 답 269편 가운데 242편이 하자보수를 말합니다. 그런데 하자가 보였을 때 손에 쥐고 있어야 할 둘, 타일로 덮기 전에 찍은 사진과 하자를 확인하고 치르는 잔금은 2편씩만 말합니다.
- 같은 질문을 같은 주에 물어도 빠뜨리는 말은 AI마다 다릅니다. 상담 전에 네이버 AI 브리핑에 물어봤다면 첫 화면에서 그 이름을 고르세요. 그 AI가 한 번도 안 한 말이 가장 커집니다([네이버 AI 브리핑이 빠뜨린 말](https://annaonmal.vercel.app/ai/naver-ai-briefing/)).
- “아무도 말하지 않았다”는 답을 모두 모아 세어야 알 수 있습니다. AI에게 한 번 물어서는 무엇이 빠졌는지 보이지 않습니다([업종마다 센 값](docs/findings.md)). 세는 규칙은 12월 28일에 검사해, 말했는데 놓친 287번(4.8%)과 말하지 않았는데 센 94번(1.6%)을 바로잡았습니다([기록](https://annaonmal.vercel.app/how/#checked)).

## 1분 안에 써 보기

1. 첫 화면에서 [마이크 켜기]를 누르고 가장 큰 글자를 읽어 보세요. “계약을 취소하면요?” 그 글자가 홀쭉해집니다. 처음 한 번 23MB를 받습니다.
2. [상담 끝], [하나씩 묻기], [약속받았어요]를 차례로 누르면 [계약서 문장]에 그 말의 문장이 골라져 있습니다.
3. 마이크 없이도 됩니다. 첫 화면 바로 아래 [예시 결과 열기]를 누르거나, [상담이 벌써 끝났나요?]에 견적서나 통화 녹음을 넣습니다.

## 돌려 보기

Node 20.11 이상, 설치할 패키지 없음. 키는 환경 변수로만 읽고, 없으면 저장해 둔 여섯 주로 돌아갑니다.

```sh
git clone https://github.com/myeotbeon/annaonmal && cd annaonmal
node scripts/model.mjs                             # 듣기 모델 20MB를 받는다
node scripts/build.mjs && node scripts/serve.mjs   # http://localhost:4173
node --test test/*.test.mjs                        # 검사
GENRANK_API_KEY=… node scripts/collect.mjs         # 최근 여섯 주를 받아 data/를 새로 만든다
```

## 쓴 GenRank.com API

`GET /api/v2/questions/{slug}/results?language=ko&week={측정 주}` 하나로 화면의 편수, 글자 크기, 차례, 인용, ‘먼저 물어볼 말’을 모두 만듭니다. 가장 큰 글자는 이렇게 나옵니다.

```
GET /api/v2/questions/home-remodeling-best-apartment-3/results?language=ko&week=2026-11-22
  코파일럿의 답: “공사 지연, 하자보수, 계약 해지 조건 명시”
data/interior.json   "cancel": { "n": 1 }     답 269편 가운데 이런 말이 나온 답
첫 화면              ‘계약을 취소하면’            28.5px, 맨 앞. 상담이 끝나면 가장 먼저 물어볼 말
```

- **저장과 갱신**: 받은 응답은 저장해 두고 씁니다([`collect.mjs`](scripts/collect.mjs)). 새로 잰 주가 나오면 [`api/week.mjs`](api/week.mjs)가 그 주만 받아 다시 세고 CDN이 여섯 시간 들고 있습니다. 그래서 첫 화면의 편수는 이 글보다 새것일 수 있습니다.
- **출처**: 수를 적은 곳마다 그 업종이나 질문의 GenRank.com 쪽으로 가는 링크와 측정 주를 붙였습니다.
- **늦거나 비거나 막히면** 까닭을 첫 화면의 출처 옆에 적고, 저장해 둔 여섯 주로 계속 듣습니다([일곱 경우](docs/api.md)).

```js
// src/fresh.js. until은 “12월 27일 측정까지 보여 줍니다.”
const slow = setTimeout(() => say(`GenRank.com의 대답이 늦습니다. 그동안 ${until}`), SLOW);
if (r.why === 'limit') return say(`오늘 GenRank.com에 물을 수 있는 횟수를 다 썼습니다. ${until}`, 'stay');
if (r.why || !r.added) return say(`GenRank.com이 답하지 않아 ${until}`, true);   // [다시 묻기]가 붙는다
```

## 휴대폰 화면

![업종 여섯의 휴대폰 화면: 업종마다 종이색이 다르고, 나온 말은 홀쭉하다](docs/screens.png)

상담 중에는 폰을 들여다볼 수 없으니 **굵기가 상태**입니다. 안 나온 말은 880, 나온 말은 150이라 탁자에 놓고 곁눈으로 봐도 갈립니다. 크기는 AI 답에 드문 정도라, 장식으로 키운 글자가 없습니다. 390×664(주소창이 있는 아이폰)에서 위부터 잰 값입니다.

| 위에서 | 보이는 것 | 글자 |
| --- | --- | --- |
| 36px | 업종 여섯 | IBM Plex Sans KR 14.8px |
| 91px | 상담에서 안 나온 말을 찾아 줍니다. 마이크를 켜고 폰을 탁자에 두세요. | 함렛 760, 20.3px |
| 210px | 들어야 할 말 24개, AI 답에 드문 말부터 | 함렛 880, 28.5·23.1·17.6·14.1·12px |
| 462px | 질문과 AI 고르기, 답 269편, 출처 GenRank.com, 측정 주 | IBM Plex Sans KR 12.5px |
| 554px | [마이크 켜기] [예시 상담 틀기] | 600, 17px, 높이 58px |

- **색**: 종이색 하나와 먹 하나. 업종을 바꾸면 종이색이 바뀝니다(인테리어는 옛 아파트 욕실의 옥색, 이사는 이삿짐 바구니의 노랑). 대비는 가장 낮은 업종도 9.0:1, 홀쭉한 글자도 4.7:1입니다.
- **여백**: 좌우 20px, 말 사이 .46em, 단추 사이 10px. 칸은 상자 대신 가는 금 하나로 나눕니다.
- **누르는 곳**: 단추 58px, 업종 이름 44px. 단추는 엄지가 닿는 맨 아래에 붙습니다.
- **쓰지 않는 것**: 그라데이션, 그림자, 유리 상자, 둥근 카드, 아이콘, 이모지. 들어오면 [검사](test/look.test.mjs)가 실패합니다.
- **폭**: 320~430px 여섯 폭에서 옆으로 넘친 화면이 없고, 아이폰 SE(375×547)에서도 첫 화면과 끝난 화면이 스크롤 없이 들어갑니다([잰 값](docs/phone.md), [정한 까닭](docs/design.md)).

```css
/* src/app.css. 폰이 기본이고 900px부터 단추와 들린 말이 오른쪽 칸으로 간다 */
:root { --paper: #9fd0c0; --ink: #0f1f1a; --side: clamp(20px, 5vw, 72px) }
.stage { min-height: 100svh; padding: 0 var(--side); background: var(--paper); display: grid; grid-template: auto auto 1fr auto auto / minmax(0, 1fr) }
.w { font-weight: 880; letter-spacing: -.045em; line-height: 1.13; margin-right: .46em }   /* 안 나온 말 */
.w.said { font-weight: 150; color: var(--thin) }   /* 나온 말 */
.dock { position: sticky; bottom: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 10px }
.b { min-height: 58px; border: 2px solid var(--ink); background: none; border-radius: 3px }
```

## 쪽마다 다른 제목, 설명, 공유 그림

업종 6쪽(`/gym/`), 말 134쪽([`/gym/refund/`](https://annaonmal.vercel.app/gym/refund/)), 질문 42쪽([`/q/gym-chains-overall-ko/`](https://annaonmal.vercel.app/q/gym-chains-overall-ko/)), AI 6쪽(`/ai/naver-ai-briefing/`)이 저마다 제목, 설명, 공유 그림을 가진 HTML입니다([`build.mjs`](scripts/build.mjs), [`sitemap.xml`](https://annaonmal.vercel.app/sitemap.xml)). `/gym/refund/`에는 이렇게 들어 있습니다.

```html
<title>중간에 그만두면: 헬스장 상담에서 물어볼 말 | 안 나온 말</title>
<meta name="description" content="“다니다가 그만두면 얼마를 돌려받나요?” 관련 조항은 표준약관 제8조 ②입니다. AI 답 444편 가운데 89편에 나온 말입니다.">
<meta property="og:image" content="https://annaonmal.vercel.app/og/gym-refund.png">
```

## AI를 쓴 범위

- **Claude Code(Opus 5.6)**: 기획, 코드, 말 목록 초안, 시험용 상담 대본. 조항은 표준약관 원문과 대조했습니다.
- **ElevenLabs**: 예시 상담과 시험에 쓴 목소리. 실제 상담을 녹음한 것이 아닙니다.
- **Moonshine tiny-ko, Silero VAD**: 폰 안에서 말소리를 알아듣는 모델. 쓰는 동안 외부 AI를 부르지 않습니다. 시험 상담 14편에서 나온 말 119개 가운데 105개를 지웠고, 안 나온 말 201개 가운데 4개를 잘못 지웠습니다. 사람이 읽은 녹음 80분에서는 안 나온 말의 2.4%를 잘못 지웠습니다([정확도](docs/hearing.md)).

코드와 말 목록은 [MIT](LICENSE), 모델·글꼴·자료의 라이선스는 [NOTICE.md](NOTICE.md). 데이터 출처: **GenRank.com**
