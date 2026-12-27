# GenRank.com의 AI 답에서 찾은 것

여섯 업종의 업체를 고르는 질문 42개에 AI가 한 답 1,556편(2026년 11월 15일~12월 20일 측정)을 한 문장씩 뒤져 센 값입니다. 세는 방법은 [api.md](api.md)에 있습니다. 편수는 AI가 그 말을 했는지를 센 것이고, 업체의 품질이나 판매 순위와는 관계가 없습니다.

## 고르는 법은 말해 주는데 그만두는 법은 열 편에 한 편뿐입니다

그만두거나 취소할 때를 한 번이라도 말한 답은 158편(10.2%)입니다. 읽어 보면 대개 환불 규정이나 위약금 조건을 확인하라는 데서 끝나고, 위약금으로 얼마를 떼는지 말한 답은 한 편도 없습니다. 필라테스와 헬스장 PT는 피해구제 신청 열 건에 아홉 건이 그만둘 때 났습니다.

| 업종 | 상담에서 물어볼 말 | 그 말을 한 AI 답 | 한국소비자원 피해구제 신청 |
| --- | --- | --- | --- |
| 인테리어 | [계약을 취소하면](https://annaonmal.vercel.app/interior/cancel/) | 289편 가운데 **2편** | [2,243건(2023년~2026년 6월)](https://www.kca.go.kr/home/sub.do?menukey=4005&mode=view&no=1004580544) 가운데 계약해제 297건(13.2%) |
| 산후조리원 | [입실 전 취소](https://annaonmal.vercel.app/postpartum/cancel/) | 226편 가운데 **12편** | [189건(2022년~2026년 7월, 기사에서 옮김)](https://www.m-economynews.com/news/article.html?no=69829) 가운데 입실 전후를 나누지 않은 계약해제·해지 및 위약금 분쟁 105건(55.6%) |
| 이사 | [내가 취소하면](https://annaonmal.vercel.app/moving/icancel/) | 280편 가운데 **15편** | [2025년 소규모 이사(10만~100만 원) 241건을 유형으로 겹쳐 센 281건](https://www.kca.go.kr/home/sub.do?menukey=4005&mode=view&no=1004458186) 가운데 취소하거나 바꿀 때 과도한 위약금 27건(9.6%) |
| 장례식장 | [취소하거나 옮기면](https://annaonmal.vercel.app/funeral/cancel/) | 113편 가운데 **13편** | 따로 낸 통계를 찾지 못함 |
| 필라테스 | [중간에 그만두면](https://annaonmal.vercel.app/pilates/refund/) | 169편 가운데 **24편** | [2,487건(2021년~2023년)](https://www.kca.go.kr/home/sub.do?menukey=4005&mode=view&no=1003714524) 가운데 계약 해지 관련 2,273건(91.4%) |
| 헬스장 | [중간에 그만두면](https://annaonmal.vercel.app/gym/refund/) | 479편 가운데 **92편** | [1만 3,700건(2022년~2026년 6월)](https://www.kca.go.kr/home/sub.do?menukey=4002&mode=view&no=1004591117) 가운데 PT 계약이 7,423건이고 그중 6,836건(92.1%)이 계약해지 관련 |

공정거래위원회는 여섯 업종 모두에 표준약관이나 표준계약서를 만들어 두었습니다. ‘표준약관’이나 ‘표준계약서’라는 말이 나온 답은 45편, 공정거래위원회 것이라고까지 말한 답은 12편입니다.

## 빠뜨리는 말은 AI마다 다르다

GenRank.com은 같은 질문을 같은 주에 여러 AI에게 묻습니다. 그만두거나 취소할 때를 말한 답을 AI마다 세었습니다.

| 물어본 AI | 센 답 | 그만둘 때를 말한 답 | 되묻기만 해서 뺀 답 |
| --- | --- | --- | --- |
| [네이버 AI 브리핑](https://annaonmal.vercel.app/ai/naver-ai-briefing/) | 251편 | 13편(5.2%) | 0편 |
| [구글 AI 개요](https://annaonmal.vercel.app/ai/google-ai-overviews/) | 251편 | 15편(6.0%) | 0편 |
| [GPT-6 Luna](https://annaonmal.vercel.app/ai/gpt-6-luna/) | 128편 | 25편(19.5%) | 124편 |
| [Gemini 3.5 Flash-Lite](https://annaonmal.vercel.app/ai/gemini-3-5-flash-lite/) | 252편 | 11편(4.4%) | 0편 |
| [Claude Haiku 5.5](https://annaonmal.vercel.app/ai/claude-haiku-5-5/) | 252편 | 47편(18.7%) | 0편 |
| [네이버 AI 탭](https://annaonmal.vercel.app/ai/naver-ai-tab/) | 170편 | 26편(15.3%) | 81편 |

“어느 지역에서 찾으세요?”처럼 되묻기만 하고 끝난 답은 셈에서 뺐습니다. 이런 답이 많은 AI는 남은 답이 몇몇 질문에 몰려 있어 다른 AI와 견주지 않습니다. 측정이 끝나 최근 답이 없는 AI는 표에 없습니다. 첫 화면에서 물어본 AI를 고르면 그 AI가 빠뜨린 말이 커지고, 상담이 끝난 뒤 먼저 물어볼 말도 그 AI의 답으로 정합니다.

## 하자보수는 260편이 말하는데 덮기 전 사진은 1편뿐이다

인테리어 답 289편 가운데 260편에 하자보수나 A/S 이야기가 나옵니다. 그런데 하자가 보였을 때 손에 쥐고 있어야 할 둘은 거의 말하지 않습니다. 타일이나 벽지로 덮기 전에 찍어 둔 사진은 1편, 하자를 확인하고 치르는 잔금은 2편입니다. 표의 인테리어 피해구제 신청도 2,243건 중 1,275건이 하자보수 불만입니다. [첫 화면 아래](https://annaonmal.vercel.app/#pair)에 답 한 편을 세로줄 하나로 그려 두었습니다.
