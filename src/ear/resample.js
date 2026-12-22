// 마이크 소리(보통 48kHz)를 모델이 듣는 16kHz로 줄인다. 창을 씌운 sinc로 높은 소리를 걸러 낸 뒤 뽑는다.
export class Resampler {
  constructor(from, to = 16000) {
    this.step = from / to; this.half = Math.ceil(10 * this.step);
    this.cut = Math.min(1, to / from) * 0.94;
    this.tail = new Float32Array(this.half * 2); this.pos = this.half;
  }
  push(pcm) {
    if (this.step === 1) return pcm;
    const x = new Float32Array(this.tail.length + pcm.length); x.set(this.tail); x.set(pcm, this.tail.length);
    const out = [], { half, cut, step } = this;
    for (; this.pos + half < x.length; this.pos += step) {
      const c = Math.floor(this.pos), f = this.pos - c; let sum = 0, all = 0;
      for (let k = -half + 1; k <= half; k++) {
        const t = k - f, a = Math.PI * t * cut;
        const w = (Math.abs(a) < 1e-6 ? 1 : Math.sin(a) / a) * (0.5 + 0.5 * Math.cos(Math.PI * t / (half + 1)));
        sum += x[c + k] * w; all += w;
      }
      out.push(sum / all);
    }
    const keep = Math.max(0, Math.min(x.length, Math.floor(this.pos) - half)); this.tail = x.slice(keep); this.pos -= keep;
    return Float32Array.from(out);
  }
}
