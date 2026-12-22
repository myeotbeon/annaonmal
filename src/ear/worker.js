// 듣기 일꾼. 소리를 받아 토막 내고, 글자로 바꿔 돌려준다. 소리는 글자로 바꾼 즉시 버린다.
import * as ort from '/vendor/ort.wasm.min.mjs';
import { Moonshine } from './moonshine.js';
import { wanted } from './again.js';
import { Segmenter, RATE } from './segment.js';
import { Resampler } from './resample.js';

const FILES = ['encoder.onnx', 'decoder.onnx', 'vad.onnx', 'vocab.json'];
let ear, cutter, rate, words = [], queue = Promise.resolve(), waiting = 0;

// ONNX Runtime은 메모리를 4GB까지 쓰겠다고 예약한다. 아이폰 사파리는 버전에 따라 그 예약을 거절해 작은 모델도 열지 못한다(microsoft/onnxruntime 이슈 22086).
// 실제로 쓰는 것은 132MB라, ort-192mb.mjs에서 상한만 192MB로 낮췄다. 사파리 계열은 일꾼 여럿이 나눠 쓴 메모리를 늦게 비우기도 해서 하나로 돌린다.
const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent);
ort.env.wasm.wasmPaths = { mjs: '/vendor/ort-192mb.mjs', wasm: '/vendor/ort-wasm-simd-threaded.wasm' };
ort.env.wasm.numThreads = self.crossOriginIsolated && !webkit ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)) : 1;

/** 압축된 모델 파일을 받으며 진행을 알리고, 풀어서 돌려준다 */
async function get(name, progress) {
  const res = await fetch(`/model/${name}.gz`);
  if (!res.ok) throw new Error(`${name} ${res.status}`);
  const count = new TransformStream({ transform(chunk, out) { progress(chunk.length); out.enqueue(chunk); } });
  return new Uint8Array(await new Response(res.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

async function load() {
  const { total } = await (await fetch('/model/size.json')).json();
  let done = 0;
  const [encoder, decoder, vad, vocab] = await Promise.all(FILES.map(f => get(f, n => postMessage({ type: 'progress', done: done += n, total }))));
  postMessage({ type: 'opening' });
  ear = await Moonshine.load(ort, { encoder, decoder, vocab: JSON.parse(new TextDecoder().decode(vocab)) });
  const watch = await ort.InferenceSession.create(vad);
  cutter = new Segmenter(ort, watch, write);
  await ear.write(new Float32Array(RATE)); // 첫 실행이 느려서 미리 한 번 돌린다
  postMessage({ type: 'ready', threads: ort.env.wasm.numThreads });
}

const parts = [];
const write = s => parts.push(s);
async function hear(pcm) {
  await cutter.push(rate ? rate.push(pcm) : pcm);
  while (parts.length) {
    const s = parts.shift(), t = performance.now(), text = await ear.write(s.pcm, words);
    postMessage({ type: 'text', text, at: s.at, to: s.to, took: (performance.now() - t) / 1000, waiting });
  }
}

const jobs = {
  load,
  start({ sampleRate, words: list = [] }) { rate = sampleRate === RATE ? null : new Resampler(sampleRate); words = wanted(list); cutter.reset(); parts.length = 0; },
  // 한 토막을 못 알아들어도 답은 꼭 돌려준다. 기다리는 쪽이 멈추지 않는다
  async pcm({ data, back }) { try { await hear(data); } finally { if (back) postMessage({ type: 'heard' }); } },
  async stop() { try { cutter.flush(); await hear(new Float32Array(0)); } finally { postMessage({ type: 'stopped' }); } }
};
onmessage = ({ data }) => {
  waiting++;
  queue = queue.then(() => jobs[data.type](data)).catch(e => postMessage({ type: 'error', at: data.type, message: String(e?.message || e) })).finally(() => waiting--);
};
