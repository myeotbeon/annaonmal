// 마이크를 열고 듣기 일꾼과 말을 주고받는다. 화면은 모른다.
// iOS 16.4는 SIMD 곱셈 하나를 잘못 계산해 받아쓰기가 안 된다(WebKit 253307, 16.5에서 고침). 그 판은 손으로 지우는 길로 보낸다
export const engine = () => !!(window.Worker && window.DecompressionStream && window.WebAssembly) && !/OS 16_4|Version\/16\.4/.test(navigator.userAgent);
export const supported = () => engine() && !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode);

/** 마이크 허락을 받는다. 듣기 파일을 받는 동안에도 열어 두어, 허락 창이 [마이크 켜기]를 누른 바로 그때 뜨게 한다 */
export const microphone = () => { light(); return navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); };

/** 화면이 꺼지지 않게 잡아 둔다. 사파리는 방금 두드린 때에만 들어주므로(두드린 지 5초), 허락 창과 파일 받기보다 먼저 단추를 누른 그 자리에서 부른다 */
let lock = null;
export const light = () => { if (lock) return; const l = lock = navigator.wakeLock?.request('screen').then(s => { s.addEventListener('release', off); return s; }, off); function off() { if (lock === l) lock = null; } };   // 배터리 절약 중이면 거절된다
export const dark = async () => { const l = lock; lock = null; (await l)?.release(); };

export class Listener extends EventTarget {
  #worker; #ready; #ctx; #stream; #kept;
  words = [];   // 이 업종 화면의 말. 닮게 들리면 일꾼이 한 번 더 확인한다
  sent = 0;     // 일꾼에게 넘긴 소리 조각(0.1초)의 수
  say(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }

  /** 듣는 데 필요한 파일을 받는다. 한 번 받으면 서비스 워커가 폰에 남겨 둔다 */
  prepare() {
    return this.#ready ??= new Promise((ok, no) => {
      const w = this.#worker = new Worker('/ear/worker.js', { type: 'module' });
      w.onerror = e => { this.#ready = null; no(new Error(e.message || '듣기 일꾼을 열지 못했습니다')); };
      w.onmessage = ({ data }) => {
        if (data.type === 'ready') ok(data);
        else if (data.type === 'error' && data.at === 'load') { this.#ready = null; w.terminate(); no(new Error(data.message)); }
        this.say(data.type, data);
      };
      w.postMessage({ type: 'load' });
    });
  }

  /** 마이크를 연다. 듣기 파일을 여는 몇 초 사이에 한 말도 놓치지 않게, 듣기 시작할 때까지 마지막 10초를 들고 있는다 */
  async open(stream) {
    this.#stream = stream; this.#kept = [];
    const ctx = this.#ctx = new AudioContext(); await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 3000))]);   // 소리 장치가 답하지 않아도 여기서 멈춰 있지 않는다
    await ctx.audioWorklet.addModule('/ear/mic.js');
    if (this.#ctx !== ctx) return;   // 여는 사이에 그만두었다
    const mic = new AudioWorkletNode(ctx, 'mic', { numberOfOutputs: 0 });
    mic.port.onmessage = ({ data }) => {
      if (this.#kept) return void (this.#kept.push(data) > 100 && this.#kept.shift());   // 0.1초씩 들어온다
      let sum = 0; for (const v of data) sum += v * v;
      this.say('level', Math.min(1, Math.sqrt(sum / data.length) * 9));
      this.#worker.postMessage({ type: 'pcm', data }, [data.buffer]); this.sent++;
    };
    ctx.createMediaStreamSource(stream).connect(mic);
    const track = stream.getAudioTracks()[0]; track.onended = () => this.say('lost'); track.onmute = () => this.say('mute', true); track.onunmute = () => this.say('mute', false);   // 전화가 오면 아이폰은 마이크를 끊지 않고 소리만 막는다
    this.#awake(); for (const on of ['visibilitychange', 'click']) document.addEventListener(on, this.#awake);
  }
  /** 들고 있던 소리부터 일꾼에게 넘기고 이어서 듣는다. 들고 있던 길이(초)를 돌려준다 */
  start() {
    if (this.#stream.getAudioTracks()[0].readyState === 'ended') throw new DOMException('lost', 'NotReadableError');   // 여는 사이에 전화가 왔거나 이어폰이 빠졌다
    const kept = this.#kept; this.#kept = null; this.sent = kept.length;
    this.#worker.postMessage({ type: 'start', sampleRate: this.#ctx.sampleRate, words: this.words });
    for (const data of kept) this.#worker.postMessage({ type: 'pcm', data }, [data.buffer]);
    return kept.length / 10;
  }
  /** 듣는 동안 화면이 꺼지지 않게 한다. 화면이 꺼지면 폰이 마이크를 닫는다. 다른 앱에 다녀온 사이 멈춘 소리 장치도 다시 켠다 */
  #awake = () => { if (this.#ctx && document.visibilityState === 'visible') { if (this.#ctx.state !== 'running') this.#ctx.resume().catch(() => {}); light(); } };

  /** 마이크를 닫고 들고 있던 소리를 버린다 */
  async close() {
    for (const on of ['visibilitychange', 'click']) document.removeEventListener(on, this.#awake);
    this.#stream?.getTracks().forEach(t => { t.onended = t.onmute = t.onunmute = null; t.stop(); });
    const ctx = this.#ctx; this.#ctx = this.#stream = this.#kept = null; dark(); await ctx?.close();
  }
  async stop() {
    await this.close();
    const end = new Promise(r => this.addEventListener('stopped', r, { once: true }));
    this.#worker.postMessage({ type: 'stop' }); await end;
  }

  /**
   * 소리 파일을 마이크 대신 넣는다(통화 녹음). 4초씩 넣고 다 들을 때까지 기다린 뒤 다음을 넣어, 그만두면 바로 멈춘다.
   * go(들은 초, 전체 초)가 false를 돌려주면 거기서 그친다. 들은 초를 돌려준다
   */
  async feed(file, go = () => true) {
    const audio = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await file.arrayBuffer()), sides = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));   // 통화 녹음은 두 사람을 왼쪽과 오른쪽에 나눠 담기도 한다
    const tell = message => new Promise(r => { this.addEventListener(message.type === 'stop' ? 'stopped' : 'heard', r, { once: true }); this.#worker.postMessage(message); });
    light();
    this.#worker.postMessage({ type: 'start', sampleRate: 16000, words: this.words });
    let i = 0;
    for (; i < audio.length && go(i / 16000, audio.duration); i += 64000) {
      const data = sides[0].slice(i, i + 64000); for (const side of sides.slice(1)) for (let k = 0; k < data.length; k++) data[k] += side[i + k];
      await tell({ type: 'pcm', data, back: true });
    }
    await tell({ type: 'stop' }); dark(); return Math.min(i / 16000, audio.duration);
  }
}
