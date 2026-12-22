// 이어지는 소리에서 말소리 토막을 잘라 낸다. 말소리 판정은 Silero VAD v5(MIT).
export const RATE = 16000;
const FRAME = 512, CONTEXT = 64;
const ON = 0.45, OFF = 0.3;                 // 말이 시작됐다 / 멎었다고 보는 확률
const QUIET = Math.round(0.55 * RATE / FRAME); // 이만큼 조용하면 토막을 닫는다
const LONG = Math.round(11 * RATE / FRAME);    // 11초를 넘으면 가장 조용한 곳에서 자른다
const SHORT = Math.round(0.35 * RATE / FRAME); // 이보다 짧은 소리는 버린다
const BEFORE = 8, AFTER = 5;                   // 앞뒤로 조금 여유를 둔다(프레임 수)

export class Segmenter {
  constructor(ort, vad, onSegment) {
    Object.assign(this, { ort, vad, onSegment });
    this.sr = new ort.Tensor('int64', [BigInt(RATE)], []);
    this.reset();
  }
  reset() {
    this.state = new this.ort.Tensor('float32', new Float32Array(2 * 128), [2, 1, 128]);
    this.context = new Float32Array(CONTEXT);
    this.rest = new Float32Array(0);
    this.frames = [];      // {pcm, p}
    this.start = -1;       // 토막이 시작된 프레임(this.frames 안에서)
    this.quiet = 0;
    this.count = 0;        // 지금까지 지나간 프레임 수
  }

  async speech(frame) {
    const x = new Float32Array(CONTEXT + FRAME);
    x.set(this.context); x.set(frame, CONTEXT);
    this.context = frame.slice(-CONTEXT);
    const out = await this.vad.run({ input: new this.ort.Tensor('float32', x, [1, x.length]), state: this.state, sr: this.sr });
    this.state = out.stateN;
    return out.output.data[0];
  }

  /** 소리를 아무 길이로나 넣는다. 돌려주는 값은 마지막 프레임의 말소리 확률 */
  async push(pcm) {
    const all = new Float32Array(this.rest.length + pcm.length);
    all.set(this.rest); all.set(pcm, this.rest.length);
    let i = 0, p = 0;
    for (; i + FRAME <= all.length; i += FRAME) p = await this.step(all.slice(i, i + FRAME));
    this.rest = all.slice(i);
    return p;
  }

  async step(pcm) {
    const p = await this.speech(pcm);
    this.frames.push({ pcm, p }); this.count++;
    if (this.start < 0) {
      if (p >= ON) { this.start = Math.max(0, this.frames.length - 1 - BEFORE); this.quiet = 0; }
      else if (this.frames.length > BEFORE) this.frames.shift();
      return p;
    }
    this.quiet = p < OFF ? this.quiet + 1 : 0;
    const length = this.frames.length - this.start;
    if (this.quiet >= QUIET) this.close(this.frames.length - this.quiet + AFTER);
    else if (length >= LONG) {
      // 뒤쪽 절반에서 말소리 확률이 가장 낮은 자리를 찾아 자르고, 남은 소리는 다음 토막으로 넘긴다
      let cut = this.frames.length - 1;
      for (let k = this.start + (length >> 1); k < this.frames.length; k++) if (this.frames[k].p < this.frames[cut].p) cut = k;
      this.close(cut + 1, true);
    }
    return p;
  }

  close(end, going = false) {
    const part = this.frames.slice(this.start, end), voiced = part.filter(f => f.p >= OFF).length;
    if (voiced >= SHORT) {
      const pcm = new Float32Array(part.length * FRAME);
      part.forEach((f, k) => pcm.set(f.pcm, k * FRAME));
      const from = this.count - this.frames.length + this.start;
      this.onSegment({ pcm, at: from * FRAME / RATE, to: (from + part.length) * FRAME / RATE });
    }
    this.frames = this.frames.slice(going ? end : -BEFORE);
    this.start = going ? 0 : -1; this.quiet = 0;
  }

  /** 듣기를 끝낼 때 남은 토막을 마저 내보낸다 */
  flush() { if (this.start >= 0) this.close(this.frames.length); this.reset(); }
}
