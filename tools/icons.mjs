// Minimalist Nordic house & stepped amortization icon for se-bolan-amortering.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedRect(x, y, left, top, right, bottom, r) {
  if (x < left || x > right || y < top || y > bottom) return false;
  const cx = x < left + r ? left + r : x > right - r ? right - r : x;
  const cy = y < top + r ? top + r : y > bottom - r ? bottom - r : y;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const cx = n * 0.5;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let color = 0x244c5a; // Nordic slate-pine background

      // House outer silhouette (roof triangle + rounded body)
      const roofTop = n * 0.19;
      const roofBase = n * 0.44;
      const halfSpan = n * 0.30;
      const inRoof = py >= roofTop && py <= roofBase &&
        Math.abs(px - cx) <= ((py - roofTop) / (roofBase - roofTop)) * halfSpan;
      const inBody = inRoundedRect(px, py, n * 0.25, n * 0.42, n * 0.75, n * 0.80, n * 0.045);

      if (inRoof || inBody) {
        color = 0xf5f3ec; // Warm paper house

        // Stepped amortization bars inside the house (1%, 2%, +1%)
        const barBottom = n * 0.73;
        const barW = n * 0.085;
        const gap = n * 0.04;
        const startX = n * 0.33;

        const inBar1 = px >= startX && px <= startX + barW && py >= n * 0.62 && py <= barBottom;
        const inBar2 = px >= startX + barW + gap && px <= startX + 2 * barW + gap && py >= n * 0.53 && py <= barBottom;
        const inBar3 = px >= startX + 2 * (barW + gap) && px <= startX + 3 * barW + 2 * gap && py >= n * 0.45 && py <= barBottom;

        if (inBar1 || inBar2) color = 0x244c5a;
        else if (inBar3) color = 0xc5933a; // Warm Swedish gold accent for +1% DTI step
      }

      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
