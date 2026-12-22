// 듣기 파일을 준비한다: model/의 원본을 gzip으로 줄여 model/dist에 두고 전체 크기를 적는다.
// 원본은 저장소에 없다. 없으면 허깅페이스에서 받는다(Moonshine AI Community License, NOTICE.md 참고).
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const DIR = path.resolve(import.meta.dirname, '../model'), OUT = path.join(DIR, 'dist');
const HF = 'https://huggingface.co', KO = `${HF}/onnx-community/moonshine-tiny-ko-ONNX/resolve/main`;
const FROM = { 'encoder.onnx': `${KO}/onnx/encoder_model_quantized.onnx`, 'decoder.onnx': `${KO}/onnx/decoder_model_merged_quantized.onnx`, 'vad.onnx': `${HF}/onnx-community/silero-vad/resolve/main/onnx/model_quantized.onnx`, 'vocab.json': `${KO}/tokenizer.json` };
fs.mkdirSync(OUT, { recursive: true }); let total = 0;
for (const [name, url] of Object.entries(FROM)) {
  const file = path.join(DIR, name);
  if (!fs.existsSync(file)) {
    const res = await fetch(url); if (!res.ok) throw new Error(`${name} ${res.status}`);
    let body = Buffer.from(await res.arrayBuffer());
    if (name === 'vocab.json') { const list = []; for (const [piece, id] of Object.entries(JSON.parse(body).model.vocab)) list[id] = piece; body = Buffer.from(JSON.stringify(list)); } // 글자 조각 표만 남긴다
    fs.writeFileSync(file, body);
  }
  const small = zlib.gzipSync(fs.readFileSync(file), { level: 9 }); fs.writeFileSync(path.join(OUT, name + '.gz'), small); total += small.length;
}
fs.writeFileSync(path.join(OUT, 'size.json'), JSON.stringify({ total })); console.log(`듣기 파일 ${(total / 1e6).toFixed(1)}MB`);
