// 마이크 소리를 0.1초씩 모아 넘긴다(AudioWorklet).
registerProcessor('mic', class extends AudioWorkletProcessor {
  size = Math.round(sampleRate / 10); buf = new Float32Array(this.size); n = 0;
  process([input]) {
    for (const v of input[0] || []) {
      this.buf[this.n++] = v;
      if (this.n < this.size) continue;
      this.port.postMessage(this.buf, [this.buf.buffer]); // 넘기고 나면 이 배열은 비므로 새로 만든다
      this.buf = new Float32Array(this.size); this.n = 0;
    }
    return true;
  }
});
