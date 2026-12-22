# 상담 말투로 말 찾기 분류기를 가르쳐 src/ear/sense/<업종>.json을 만든다.
#   node scripts/learn/export.mjs interior rows.json
#   python scripts/learn/train.py interior rows.json [wrong=0.7] [vague=1.5] [show] [dry] [grid]
#   python scripts/learn/train.py interior rows.json blind=<나갈 파일>   시험 대본을 빼고 가르친 표(정확도를 잴 때만 쓴다)
#
# 1. 말마다 '나왔다/아니다'를 가르는 로지스틱 회귀 하나씩. 가르치는 자료는 말투 자료와 dev 대본의 줄이다.
# 2. 말마다 점수의 눈금이 달라 한 문턱으로 자를 수 없으므로, 자기를 뺀 나머지로 가르친 점수에 말마다 눈금을 맞춘다(Platt).
# 3. 문턱은 대본에서 '상담 100줄에 잘못 지우는 말의 수'(wrong)로 고른다. 나오지 않은 말을 지우면 물어야 할 말이 숨으므로,
#    놓치는 것보다 이쪽을 먼저 막는다. 대본에는 낱말만 스치는 줄을 일부러 열 줄에 하나쯤 넣어 두었다.
# 대본은 편 단위로 여섯 몫으로 나눠, 채점하는 몫은 1과 2 어디에도 넣지 않는다.
# 사이트에 싣는 표는 대본을 모두 넣어 가르친다. 정확도는 시험 대본(test)을 빼고 가르친 표로 따로 잰다.
import json, sys, os, base64, collections
import numpy as np, scipy.sparse as sp
from joblib import Parallel, delayed
from sklearn.linear_model import LogisticRegression

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
field, path = sys.argv[1], sys.argv[2]; opt = dict(a.split('=') for a in sys.argv[3:] if '=' in a); num = lambda k, v: float(opt.get(k, v))
C, POS, KEEP, WRONG, VAGUE, FOLDS = num('C', 30), num('pos', 4), int(num('keep', 12000)), num('wrong', .7), num('vague', 1.5), 6
NEAR = {'width': int(num('width', 2)), 'share': num('share', .9), 'floor': num('floor', -4)}   # 앞뒤 토막의 가장 높은 점수를 이만큼 나눠 받는다(src/ear/sense.js와 같은 셈)

d = json.load(open(path, encoding='utf-8')); ids, K = d['ids'], len(d['ids'])
TALK = ('dev', 'test'); rows = [r for r in d['rows'] if not (opt.get('blind') and r['src'] == 'test')]
count = collections.Counter(g for r in rows for g in r['grams']); names = sorted(g for g, n in count.items() if n >= 2); vocab = {g: i for i, g in enumerate(names)}
ip, ix, v = [0], [], []
for r in rows:
    k = [vocab[g] for g in r['grams'] if g in vocab]; ix += k; v += [1 / np.sqrt(len(k) or 1)] * len(k); ip.append(len(ix))
rule = np.array([[w in r['rule'] for w in ids] for r in rows], float)   # 낱말 규칙에 걸렸는지도 단서로 준다
seen = collections.Counter(g for r in rows for g in r['gist']); gists = sorted(g for g, n in seen.items() if n >= 3); spot = {g: i for i, g in enumerate(gists)}; GIST = num('gist', .3)   # 뜻 묶음과 그 짝(src/ear/gist.js)
G = sp.lil_matrix((len(rows), len(gists)))
for i, r in enumerate(rows):
    for g in r['gist']:
        if g in spot: G[i, spot[g]] = GIST
X = sp.hstack([sp.csr_matrix((v, ix, ip), shape=(len(rows), len(names))), G.tocsr(), sp.csr_matrix(rule)]).tocsr()
Y = np.array([[w in r['labels'] for w in ids] for r in rows]); ALMOST = np.array([[w in r.get('near', ()) for w in ids] for r in rows]); DEV = np.array([r['src'] in TALK for r in rows])
talk = np.array([r['group'].split(':')[0] if r['src'] in TALK else '' for r in rows]); talks = sorted(set(talk) - {''}); part = {t: i % FOLDS for i, t in enumerate(talks)}
rng = np.random.default_rng(7); fold = np.array([part[t] if t else rng.integers(FOLDS) for t in talk])
lines = {t: len({r['group'] for r, g in zip(rows, talk) if g == t}) for t in talks}
want = {t: set().union(*(set(r['labels']) for r, g in zip(rows, talk) if g == t)) for t in talks}

def one(k, pick):
    use = pick & ~(DEV & Y[:, k]) & ~ALMOST[:, k]   # 대본 줄은 여러 토막으로 잘려 어느 토막이 그 말인지 모른다. 그 말의 줄은 빼고, 아닌 줄만 가르친다
    m = LogisticRegression(C=C, class_weight={0: 1, 1: POS}, max_iter=200, solver='liblinear').fit(X[use], Y[use, k]); return m.coef_[0], m.intercept_[0]
def even(S, pick):   # 말마다 눈금 맞추기
    m = [LogisticRegression().fit(S[pick, k:k + 1], Y[pick, k]) for k in range(K)]; return np.array([x.coef_[0, 0] for x in m]), np.array([x.intercept_[0] for x in m])
def near(S, NEAR=NEAR):
    Z = S.copy()
    for t in talks:
        ii = np.where(talk == t)[0]; s = np.maximum(S[ii], NEAR['floor'])
        for n, i in enumerate(ii):
            js = [j for j in range(max(0, n - NEAR['width']), min(len(ii), n + NEAR['width'] + 1)) if j != n]
            if js: Z[i] = S[i] + NEAR['share'] * (s[js].max(0) - NEAR['floor'])
    return Z

with Parallel(n_jobs=4) as pool:
    got = pool(delayed(one)(k, fold != f) for f in [*range(FOLDS), -1] for k in range(K))
S = np.zeros((len(rows), K))
for n, (w, b) in enumerate(got[:-K]): f, k = divmod(n, K); S[fold == f, k] = X[fold == f] @ w + b
T = np.zeros_like(S)
for f in range(FOLDS): a, b = even(S, fold != f); T[fold == f] = S[fold == f] * a + b
WANT = np.array([[w in want[t] for w in ids] for t in talks]); total = sum(lines.values()); top = lambda Z: np.array([Z[talk == t].max(0) for t in talks])
if 'grid' in sys.argv:   # 앞뒤 토막을 얼마나 볼지 견준다
    import itertools
    for w, s, f in itertools.product((1, 2, 3), (0, .3, .5, .7, .9), (-5, -4, -3)):
        if s == 0 and (w, f) != (1, -4): continue
        P = top(near(T, {'width': w, 'share': s, 'floor': f})); bad = np.sort(P[~WANT])[::-1]; cuts = [bad[int(p * total / 100)] for p in (.5, 1, 2)]
        print(f'폭 {w} 몫 {s} 바닥 {f}:', ' '.join(f'{(P[WANT] > c).mean():.1%}' for c in cuts))
    sys.exit()
Z = near(T); TOP = np.array([Z[talk == t].max(0) for t in talks])
def choose(per):   # 100줄에 per개까지만 잘못 지우는 가장 낮은 문턱
    bad = np.sort(TOP[~WANT])[::-1]; cut = round(float(bad[int(per * total / 100)]) + .05, 1); return cut, (TOP[WANT] > cut).mean(), (TOP[~WANT] > cut).mean()
print('줄', len(rows), '조각', len(names), '| 대본', len(talks), '편', total, '줄 |', ' | '.join('100줄에 {}: 찾음 {:.1%} 잘못 {:.1%} @{}'.format(p, *[choose(p)[i] for i in (1, 2, 0)]) for p in (.3, .5, .7, 1, 2, 3)))
(cut, found, bad), (maybe, some, vague) = choose(WRONG), choose(VAGUE)   # maybe 위는 '비슷한 말이 들렸다'
NONE = np.array([r['src'] == 'none' for r in rows]); chat = lambda c: (T[NONE].max(1) > c).mean()   # 대본이 아닌 잡담 한 마디가 혼자서 문턱을 넘는 비율
print('잡담', NONE.sum(), '마디 가운데 나옴 {:.1%}, 비슷 {:.1%}'.format(chat(cut), chat(maybe)))
SAY = np.array([r['src'] == 'said' for r in rows]); hear = {w: T[SAY & Y[:, k], k] for k, w in enumerate(ids)}   # 처음 듣는 말투 한 마디만으로 알아채는 비율
print('말투 한 마디로', ' '.join('@{} {:.1%}'.format(c, np.mean(np.concatenate(list(hear.values())) > c)) for c in sorted({cut, choose(.5)[0], choose(.7)[0]})), '| 약한 말:', ' '.join('{} {:.0%}'.format(w, (v > cut).mean()) for w, v in sorted(hear.items(), key=lambda x: (x[1] > cut).mean())[:int(num('weak', 6))]))
SHORT = np.array([r['group'] == 'short' for r in rows])   # 짧게 묻고 답한 말 한 줄을 혼자 들었을 때
if SHORT.any():
    M = np.where(np.array([[w in r['must'] for w in ids] for r in rows]), np.maximum(T, cut + .1), T)[SHORT]; y, almost = Y[SHORT], ALMOST[SHORT]
    print('짧은 말', SHORT.sum(), '줄 혼자:', ' | '.join('문턱 {:+.1f} 찾음 {:.0%} 잘못 {} 가까운 말 {}'.format(o, (M[y] > cut + o).mean(), (M[~y & ~almost] > cut + o).sum(), (M[almost] > cut + o).sum()) for o in (0, -.5, -1, -1.5, -2, -2.5)))
if opt.get('dump'): np.savez_compressed(opt['dump'], T=T, S=S, Y=Y, almost=ALMOST, src=np.array([r['src'] for r in rows]), group=np.array([r['group'] for r in rows]), text=np.array([r['text'] for r in rows]), ids=np.array(ids), cut=cut, maybe=maybe, must=np.array([[w in r['must'] for w in ids] for r in rows]), rule=rule)
if 'show' in sys.argv:   # 어디서 틀리는지 읽어 본다
    for i in np.where(NONE & (T.max(1) > cut))[0]: print(f'  잡담 {ids[T[i].argmax()]} {T[i].max():.1f} {"낱말" if ids[T[i].argmax()] in rows[i]["rule"] else "말투"} {rows[i]["text"]}')
    for n, t in enumerate(talks):
        ii = np.where(talk == t)[0]
        for k, w in enumerate(ids):
            i = ii[Z[ii, k].argmax()]; s = Z[i, k]
            if s > maybe and not WANT[n, k]: print(f'  {"잘못" if s > cut else "비슷"} {t} {w} {s:.1f} {rows[i]["text"]} {rows[i]["labels"]}')
            if s <= cut and WANT[n, k]: print(f'  {"놓침" if s <= maybe else "덜봄"} {t} {w} {s:.1f}', ' / '.join(rows[j]['text'] for j in ii if w in rows[j]['labels']))

if 'dry' in sys.argv: sys.exit()
p = os.path.join(ROOT, 'src/ear/sense', field + '.json')
if opt.get('blind'): now = json.load(open(p, encoding='utf-8')); cut, maybe, NEAR, p = now['cut'], now['maybe'], now['near'], opt['blind']   # 문턱은 싣는 표의 것을 그대로 쓴다
W, b0 = np.stack([w for w, _ in got[-K:]], 1), np.array([b for _, b in got[-K:]]); a, b = even(S, np.ones(len(rows), bool)); W, bias = W * a, b0 * a + b
RW, GW, W = W[-K:], W[len(names):-K] * GIST, W[:len(names)]
best = np.sort(np.argsort(-np.abs(W).max(1))[:KEEP]); scale = np.abs(W[best]).max(0) / 127; Q = np.round(W[best] / scale).astype(np.int8); Q[np.abs(Q) < 3] = 0
gs = np.abs(GW).max(0) / 127; GQ = np.round(GW / gs).astype(np.int8); light = np.abs(GQ).max(1) >= 6; pack = lambda q: base64.b64encode(q.tobytes()).decode()
out = {'ids': ids, 'cut': cut, 'maybe': maybe, 'near': NEAR, 'rule': [[round(float(x), 2) for x in r] for r in RW], 'bias': [round(float(x), 3) for x in bias], 'scale': [round(float(x), 5) for x in scale],
       'must': d.get('must', {}), 'gist': {'names': [g for g, k in zip(gists, light) if k], 'scale': [round(float(x), 5) for x in gs], 'w': pack(GQ[light])}, 'grams': [names[i] for i in best], 'w': pack(Q)}
json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'나옴 {cut}: 나온 말의 {found:.1%}를 지우고 안 나온 말의 {bad:.1%}를 잘못 지움. 비슷 {maybe}: 나온 말의 {some:.1%}, 안 나온 말의 {vague:.1%}가 이 위. {os.path.getsize(p) // 1024}KB')
