// 마이크를 열고 듣기 일꾼과 말을 주고받는다. 화면은 모른다.
export const supported = () => !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode && window.DecompressionStream && window.WebAssembly);

export class Listener extends EventTarget {
  #worker; #ready; #ctx; #stream; #lock;
  say(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }

  /** 듣는 데 필요한 파일을 받는다. 한 번 받으면 서비스 워커가 폰에 남겨 둔다 */
  prepare() {
    return this.#ready ??= new Promise((ok, no) => {
      const w = this.#worker = new Worker('/ear/worker.js', { type: 'module' });
      w.onerror = e => { this.#ready = null; no(new Error(e.message || '듣기 일꾼을 열지 못했습니다')); };
      w.onmessage = ({ data }) => {
        if (data.type === 'ready') ok(data);
        else if (data.type === 'error' && !this.#ctx) { this.#ready = null; w.terminate(); no(new Error(data.message)); }
        this.say(data.type, data);
      };
      w.postMessage({ type: 'load' });
    });
  }

  async start() {
    this.#stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    this.#ctx = new AudioContext(); await this.#ctx.resume();
    await this.#ctx.audioWorklet.addModule('/ear/mic.js');
    const mic = new AudioWorkletNode(this.#ctx, 'mic', { numberOfOutputs: 0 });
    this.#worker.postMessage({ type: 'start', sampleRate: this.#ctx.sampleRate });
    mic.port.onmessage = ({ data }) => {
      let sum = 0; for (const v of data) sum += v * v;
      this.say('level', Math.min(1, Math.sqrt(sum / data.length) * 9));
      this.#worker.postMessage({ type: 'pcm', data }, [data.buffer]);
    };
    this.#ctx.createMediaStreamSource(this.#stream).connect(mic);
    this.#stream.getAudioTracks()[0].onended = () => this.say('lost');
    this.#awake(); document.addEventListener('visibilitychange', this.#awake);
  }
  /** 듣는 동안 화면이 꺼지지 않게 한다. 화면이 꺼지면 폰이 마이크를 닫는다 */
  #awake = async () => { if (this.#ctx && document.visibilityState === 'visible') { try { this.#lock = await navigator.wakeLock?.request('screen'); } catch { /* 배터리 절약 중이면 거절된다 */ } } };

  async stop() {
    document.removeEventListener('visibilitychange', this.#awake);
    this.#stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); await this.#ctx?.close(); this.#lock?.release?.();
    this.#ctx = this.#stream = null;
    const end = new Promise(r => this.addEventListener('stopped', r, { once: true }));
    this.#worker.postMessage({ type: 'stop' }); await end;
  }

  /** 소리 파일을 마이크 대신 넣는다(견본을 이 폰으로 직접 알아듣게 할 때) */
  async feed(url) {
    const ctx = new OfflineAudioContext(1, 1, 16000), audio = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
    const pcm = audio.getChannelData(0);
    this.#worker.postMessage({ type: 'start', sampleRate: 16000 });
    for (let i = 0; i < pcm.length; i += 16000) { const data = pcm.slice(i, i + 16000); this.#worker.postMessage({ type: 'pcm', data }, [data.buffer]); }
    const end = new Promise(r => this.addEventListener('stopped', r, { once: true }));
    this.#worker.postMessage({ type: 'stop' }); await end;
  }
}
