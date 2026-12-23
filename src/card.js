// 상담 결과를 그림 한 장으로 그린다. 화면과 같은 종이색, 같은 글자다. 그림은 이 폰에서 만들고 어디에도 올리지 않는다.
const W = 1080, H = 1350, SIDE = 84, EM = [0, 14.2, 11.2, 8.1, 6.15, 5];   // EM: 첫 화면과 같은 다섯 단

/** words: [{ word, size: 1~5, said, maybe, no }]. 안 나온 말은 굵게, 비슷하게만 들린 말은 반쯤, 나온 말은 홀쭉하게, 불리한 답을 들은 말은 밑줄을 긋는다 */
export async function draw({ paper, ink, title, words, foot }) {
  await document.fonts.load('880 80px Hahmlet', title);
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'); canvas.width = W; canvas.height = H;
  const pen = (weight, px) => { g.font = `${weight} ${px}px Hahmlet, serif`; if ('letterSpacing' in g) g.letterSpacing = px * -.045 + 'px'; };
  g.fillStyle = paper; g.fillRect(0, 0, W, H); g.fillStyle = ink; g.textBaseline = 'alphabetic';
  pen(860, 40); g.fillText('안 나온 말', SIDE, 122);
  let y = 214; pen(820, 62); for (const line of title) { g.fillText(line, SIDE, y); y += 82; }
  const top = y - 6, low = H - 206;

  // 한 화면에 꼭 차는 가장 큰 크기를 찾는다
  const lay = u => {
    const rows = []; let row = [], x = 0, tall = 0;
    for (const w of words) {
      const px = EM[w.size] * u; pen(880, px); const wide = g.measureText(w.word).width;
      if (x + wide > W - SIDE * 2 && row.length) { rows.push({ row, tall }); row = []; x = 0; tall = 0; }
      if (wide > W - SIDE * 2) return null;
      row.push({ ...w, px, x }); x += wide + px * .5; tall = Math.max(tall, px * 1.16);
    }
    rows.push({ row, tall }); return rows.reduce((n, r) => n + r.tall, 0) <= low - top ? rows : null;
  };
  let lo = 2, hi = 30; for (let i = 0; i < 14; i++) { const u = (lo + hi) / 2; if (lay(u)) lo = u; else hi = u; }
  y = top; for (const { row, tall } of lay(lo) || []) { y += tall; for (const w of row) { const at = y - tall * .16; g.globalAlpha = w.said && !w.no ? .62 : 1; pen(w.no || w.maybe ? 430 : w.said ? 150 : 880, w.px); g.fillText(w.word, SIDE + w.x, at); if (w.no) g.fillRect(SIDE + w.x, at + w.px * .14, g.measureText(w.word).width, Math.max(3, w.px * .06)); } }

  g.globalAlpha = 1; g.fillRect(SIDE, H - 170, W - SIDE * 2, 3); if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.font = '400 27px Plex, sans-serif'; foot.forEach((line, i) => g.fillText(line, SIDE, H - 126 + i * 38));
  return new Promise(done => canvas.toBlob(done, 'image/png'));
}

/** 폰이면 보내기 창을 열고, 안 되면 파일로 내려받는다. 내려받았으면 'saved'를 돌려준다 */
export async function send(blob, name) {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'saved';
}
