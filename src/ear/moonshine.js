// 말소리(16kHz)를 한국어 글자로 바꾼다. 모델은 Moonshine tiny-ko(8비트), 실행은 onnxruntime.
// 라이브러리 없이 인코더 한 번, 디코더를 글자가 끝날 때까지 돌리는 것이 전부다. 화면의 말과 닮게 적힌 토막이 있으면 한 번 더 묻는다(again.js).
import { again } from './again.js';

const LAYERS = 6, HEADS = 8, DIM = 36, START = 1, END = 2;

export class Moonshine {
  /** ort: onnxruntime-web 또는 onnxruntime-node, vocab: 글자 조각 배열 */
  constructor(ort, encoder, decoder, vocab) {
    Object.assign(this, { ort, encoder, decoder, vocab }); this.at = new Map(vocab.map((t, i) => [t, i]));
    this.no = new ort.Tensor('bool', [false], [1]);
    this.yes = new ort.Tensor('bool', [true], [1]);
  }

  static async load(ort, files, options = {}) {
    const open = bytes => ort.InferenceSession.create(bytes, options);
    return new Moonshine(ort, await open(files.encoder), await open(files.decoder), files.vocab);
  }

  /** words: 되물을 말(again.js의 wanted). 비우면 처음 적은 글을 그대로 돌려준다 */
  async write(pcm, words = []) {
    const { ort } = this, int = n => new ort.Tensor('int64', [BigInt(n)], [1, 1]), past = this.fresh();
    const { last_hidden_state: heard } = await this.encoder.run({ input_values: new ort.Tensor('float32', pcm, [1, pcm.length]) });

    const ids = [], limit = Math.min(190, Math.ceil(pcm.length / 16000 * 13) + 4);
    let next = START, first = true;
    while (ids.length < limit) {
      const out = await this.decoder.run({ input_ids: int(next), encoder_hidden_states: heard, use_cache_branch: first ? this.no : this.yes, ...past });
      const { data, dims } = out.logits, size = dims.at(-1), from = data.length - size;
      let best = 0;
      for (let i = 1; i < size; i++) if (data[from + i] > data[from + best]) best = i;
      if (best === END || looping(ids, best)) break;
      ids.push(next = best);
      for (const key in out) if (key.startsWith('present.') && (first || key.includes('.decoder.'))) past[key.replace('present', 'past_key_values')] = out[key];
      first = false;
    }
    const text = this.spell(ids);
    try { return await again(text, words, t => this.odds(heard, t)); } catch { return text; }   // 되묻다가 메모리가 모자라도 처음 적은 글은 잃지 않는다
  }

  /** 아직 아무것도 적지 않은 디코더의 기억 */
  fresh() {
    const past = {};
    for (let i = 0; i < LAYERS; i++) for (const side of ['decoder', 'encoder']) for (const kv of ['key', 'value']) past[`past_key_values.${i}.${side}.${kv}`] = new this.ort.Tensor('float32', new Float32Array(0), [1, HEADS, 0, DIM]);
    return past;
  }

  /** 이 소리를 이 글로 적는 것이 얼마나 그럴듯한가 → 조각마다 [번호, 로그 확률] */
  async odds(heard, text) {
    const ids = [...this.cut(' ' + text), END], { logits: { data, dims } } = await this.decoder.run({ input_ids: new this.ort.Tensor('int64', BigInt64Array.from([START, ...ids.slice(0, -1)], BigInt), [1, ids.length]), encoder_hidden_states: heard, use_cache_branch: this.no, ...this.fresh() }, ['logits']), size = dims.at(-1);
    return ids.map((id, i) => { let top = -Infinity, sum = 0; const from = i * size; for (let k = 0; k < size; k++) if (data[from + k] > top) top = data[from + k]; for (let k = 0; k < size; k++) sum += Math.exp(data[from + k] - top); return [id, data[from + id] - top - Math.log(sum)]; });
  }

  /** 글자 → 조각 번호. 목록에 없는 글자는 바이트 셋으로 쪼갠다(spell의 반대) */
  cut(text) {
    const utf8 = new TextEncoder();
    return [...text.replaceAll(' ', '▁')].flatMap(ch => this.at.has(ch) ? [this.at.get(ch)] : [...utf8.encode(ch)].map(b => this.at.get(`<0x${b.toString(16).toUpperCase().padStart(2, '0')}>`)));
  }

  /** 조각 번호 → 글자. 한글 음절은 <0xEC> 같은 바이트 셋으로 나오기도 한다. */
  spell(ids) {
    const bytes = [], utf8 = new TextEncoder();
    for (const id of ids) {
      const piece = this.vocab[id] ?? '', raw = /^<0x([0-9A-F]{2})>$/.exec(piece);
      if (raw) bytes.push(parseInt(raw[1], 16));
      else if (id > 2 && id < 32000) bytes.push(...utf8.encode(piece.replaceAll('▁', ' ')));
    }
    return new TextDecoder().decode(new Uint8Array(bytes)).replaceAll('\uFFFD', '').trim();
  }
}

// 잡음만 들리면 같은 조각을 끝없이 되풀이하기도 한다. 세 번 겹치면 멈춘다.
function looping(ids, next) {
  const list = [...ids, next];
  for (const n of [3, 6, 9, 12]) {
    if (list.length < n * 3) continue;
    const a = list.slice(-n).join(), b = list.slice(-2 * n, -n).join(), c = list.slice(-3 * n, -2 * n).join();
    if (a === b && b === c) return true;
  }
  return false;
}
