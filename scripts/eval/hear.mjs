// 소리 파일을 사이트와 같은 듣기 엔진에 넣어 본다(Node에서는 onnxruntime-node로 실행).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { Moonshine } from '../../src/ear/moonshine.js';
import { wanted } from '../../src/ear/again.js';
import { Segmenter, RATE } from '../../src/ear/segment.js';
const ROOT = path.resolve(import.meta.dirname, '../..');
const ort = createRequire(process.env.ORT_FROM || import.meta.url)('onnxruntime-node');

export function wav(file) {
  const b = fs.readFileSync(file); let o = 12, format = 3;
  while (o < b.length) {
    const id = b.toString('ascii', o, o + 4), size = b.readUInt32LE(o + 4);
    if (id === 'fmt ') format = b.readUInt16LE(o + 8);
    if (id === 'data') {
      const m = b.subarray(o + 8, o + 8 + size);
      if (format !== 1) return new Float32Array(m.buffer.slice(m.byteOffset, m.byteOffset + (m.length & ~3)));
      return Float32Array.from({ length: m.length >> 1 }, (_, i) => m.readInt16LE(i * 2) / 32768);
    }
    o += 8 + size + (size & 1);
  }
}
const file = f => fs.readFileSync(path.join(ROOT, 'model', f));
let ready;
/** words: 되물어 볼 말(again.js의 asks). 주면 사이트처럼 닮은 토막을 되묻는다 */
export async function hear(pcm, words = []) {
  ready ??= (async () => ({
    ear: await Moonshine.load(ort, { encoder: file('encoder.onnx'), decoder: file('decoder.onnx'), vocab: JSON.parse(file('vocab.json')) }),
    vad: await ort.InferenceSession.create(file('vad.onnx')) }))();
  const { ear, vad } = await ready, ask = wanted(words), parts = [], out = [];
  const cut = new Segmenter(ort, vad, s => parts.push(s));
  for (let i = 0; i < pcm.length; i += RATE) await cut.push(pcm.subarray(i, i + RATE));
  await cut.push(new Float32Array(RATE)); cut.flush();
  for (const p of parts) out.push({ at: +p.at.toFixed(2), to: +p.to.toFixed(2), text: await ear.write(p.pcm, ask) });
  return out;
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const t = Date.now(), pcm = wav(process.argv[2]), out = await hear(pcm);
  for (const s of out) console.log(`${s.at.toFixed(1).padStart(6)}~${s.to.toFixed(1).padStart(5)}  ${s.text}`);
  console.log(`${(pcm.length / RATE).toFixed(1)}초 소리를 ${((Date.now() - t) / 1000).toFixed(1)}초에`);
}
