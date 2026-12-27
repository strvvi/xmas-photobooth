/**
 * Pure-JS GIF89a animated GIF encoder with Adaptive 256-Color Median-Cut Palette + 4x4 Bayer Dithering.
 * Produces smooth skin tones, crisp text, and zero inter-frame flicker.
 */
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export class SimpleGifEncoder {
  constructor(width, height, delayMs = 135) {
    this.width = width;
    this.height = height;
    this.delayCs = Math.max(2, Math.round(delayMs / 10));
    this.out = [];
    this.palette = null;
    this.lut = null; // 32x32x32 RGB555 -> palette index fast lookup cache
    this.headerWritten = false;
  }

  buildAdaptivePalette(rgba) {
    // Collect 5-bit RGB histogram (32x32x32 = 32768 buckets) for ultra-fast median cut
    const hist = new Uint32Array(32768);
    const totalPixels = this.width * this.height;
    const step = totalPixels > 120000 ? 2 : 1; // Sample every 2nd pixel for speed
    for (let i = 0; i < totalPixels; i += step) {
      const p = i * 4;
      const key = ((rgba[p] >> 3) << 10) | ((rgba[p + 1] >> 3) << 5) | (rgba[p + 2] >> 3);
      hist[key]++;
    }

    // Gather non-empty buckets
    const buckets = [];
    for (let k = 0; k < 32768; k++) {
      if (hist[k] > 0) {
        buckets.push({
          r: ((k >> 10) & 31) * 8 + 4,
          g: ((k >> 5) & 31) * 8 + 4,
          b: (k & 31) * 8 + 4,
          count: hist[k],
        });
      }
    }

    // Median-cut split into up to 256 boxes
    const boxes = [buckets];
    while (boxes.length < 256) {
      // Pick box with largest color range * log(count)
      let bestIdx = -1;
      let bestScore = -1;
      let bestAxis = 'r';

      for (let i = 0; i < boxes.length; i++) {
        const box = boxes[i];
        if (box.length <= 1) continue;
        let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
        let sum = 0;
        for (let j = 0; j < box.length; j++) {
          const c = box[j];
          if (c.r < minR) minR = c.r;
          if (c.r > maxR) maxR = c.r;
          if (c.g < minG) minG = c.g;
          if (c.g > maxG) maxG = c.g;
          if (c.b < minB) minB = c.b;
          if (c.b > maxB) maxB = c.b;
          sum += c.count;
        }
        const dR = maxR - minR;
        const dG = maxG - minG;
        const dB = maxB - minB;
        const maxD = Math.max(dR, dG, dB);
        if (maxD === 0) continue;
        const score = maxD * Math.sqrt(sum);
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
          bestAxis = dR >= dG && dR >= dB ? 'r' : dG >= dB ? 'g' : 'b';
        }
      }

      if (bestIdx === -1) break;
      const box = boxes.splice(bestIdx, 1)[0];
      box.sort((a, b) => a[bestAxis] - b[bestAxis]);
      const mid = box.length >> 1;
      boxes.push(box.slice(0, mid), box.slice(mid));
    }

    // Compute weighted average color for each box
    const pal = new Uint8Array(256 * 3);
    for (let i = 0; i < boxes.length && i < 256; i++) {
      const box = boxes[i];
      let rSum = 0, gSum = 0, bSum = 0, total = 0;
      for (let j = 0; j < box.length; j++) {
        const c = box[j];
        rSum += c.r * c.count;
        gSum += c.g * c.count;
        bSum += c.b * c.count;
        total += c.count;
      }
      if (total > 0) {
        pal[i * 3] = Math.round(rSum / total);
        pal[i * 3 + 1] = Math.round(gSum / total);
        pal[i * 3 + 2] = Math.round(bSum / total);
      }
    }
    this.palette = pal;
    this.lut = new Int16Array(32768).fill(-1);
  }

  nearestColorIndex(r, g, b) {
    const cr = r < 0 ? 0 : r > 255 ? 255 : r;
    const cg = g < 0 ? 0 : g > 255 ? 255 : g;
    const cb = b < 0 ? 0 : b > 255 ? 255 : b;
    const key = ((cr >> 3) << 10) | ((cg >> 3) << 5) | (cb >> 3);
    const cached = this.lut[key];
    if (cached !== -1) return cached;

    let bestIdx = 0;
    let bestDist = Infinity;
    const pal = this.palette;
    for (let i = 0; i < 256; i++) {
      const dr = cr - pal[i * 3];
      const dg = cg - pal[i * 3 + 1];
      const db = cb - pal[i * 3 + 2];
      // Perceptual RGB weights (human eye is most sensitive to green & skin tones)
      const dist = dr * dr * 2 + dg * dg * 4 + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
        if (dist === 0) break;
      }
    }
    this.lut[key] = bestIdx;
    return bestIdx;
  }

  writeByte(b) {
    this.out.push(b & 0xff);
  }

  writeShort(v) {
    this.out.push(v & 0xff, (v >> 8) & 0xff);
  }

  writeString(str) {
    for (let i = 0; i < str.length; i++) {
      this.out.push(str.charCodeAt(i));
    }
  }

  writeHeader() {
    this.writeString('GIF89a');
    this.writeShort(this.width);
    this.writeShort(this.height);
    // Global Color Table Flag (1), Color Res (7), Sort (0), Size of GCT (7 -> 256 colors)
    this.writeByte(0xf7);
    this.writeByte(0);
    this.writeByte(0);
    for (let i = 0; i < this.palette.length; i++) {
      this.out.push(this.palette[i]);
    }
    // Netscape 2.0 Application Extension for infinite looping
    this.writeByte(0x21);
    this.writeByte(0xff);
    this.writeByte(11);
    this.writeString('NETSCAPE2.0');
    this.writeByte(3);
    this.writeByte(1);
    this.writeShort(0);
    this.writeByte(0);
    this.headerWritten = true;
  }

  quantizeRGBA(rgba) {
    const w = this.width;
    const h = this.height;
    const indices = new Uint8Array(w * h);
    let idx = 0;
    for (let y = 0; y < h; y++) {
      const row = BAYER_4X4[y & 3];
      for (let x = 0; x < w; x++) {
        const p = idx * 4;
        // Subtle ordered dither (-10..+10) for smooth skin gradients without frame flicker
        const d = (row[x & 3] - 7.5) * 1.25;
        indices[idx] = this.nearestColorIndex(rgba[p] + d, rgba[p + 1] + d, rgba[p + 2] + d);
        idx++;
      }
    }
    return indices;
  }

  addFrame(ctx) {
    const imgData = ctx.getImageData(0, 0, this.width, this.height);
    if (!this.headerWritten) {
      this.buildAdaptivePalette(imgData.data);
      this.writeHeader();
    }
    const indices = this.quantizeRGBA(imgData.data);

    // Graphic Control Extension
    this.writeByte(0x21);
    this.writeByte(0xf9);
    this.writeByte(4);
    this.writeByte(0x04);
    this.writeShort(this.delayCs);
    this.writeByte(0);
    this.writeByte(0);

    // Image Descriptor
    this.writeByte(0x2c);
    this.writeShort(0);
    this.writeShort(0);
    this.writeShort(this.width);
    this.writeShort(this.height);
    this.writeByte(0);

    this.encodeLZW(indices, 8);
  }

  encodeLZW(pixels, minCodeSize) {
    this.writeByte(minCodeSize);
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;

    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    const MAX_CODE = 4095;

    const table = new Map();
    const resetTable = () => {
      table.clear();
      codeSize = minCodeSize + 1;
      nextCode = eoiCode + 1;
    };

    const bytes = [];
    let bitBuf = 0;
    let bitCount = 0;

    const emit = (code) => {
      bitBuf |= code << bitCount;
      bitCount += codeSize;
      while (bitCount >= 8) {
        bytes.push(bitBuf & 0xff);
        bitBuf >>= 8;
        bitCount -= 8;
      }
    };

    emit(clearCode);
    let prefix = pixels[0];

    for (let i = 1; i < pixels.length; i++) {
      const k = pixels[i];
      const key = (prefix << 8) | k;
      const found = table.get(key);
      if (found !== undefined) {
        prefix = found;
      } else {
        emit(prefix);
        if (nextCode <= MAX_CODE) {
          table.set(key, nextCode++);
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++;
          }
        } else {
          emit(clearCode);
          resetTable();
        }
        prefix = k;
      }
    }

    emit(prefix);
    emit(eoiCode);
    if (bitCount > 0) {
      bytes.push(bitBuf & 0xff);
    }

    let offset = 0;
    while (offset < bytes.length) {
      const chunkLen = Math.min(255, bytes.length - offset);
      this.writeByte(chunkLen);
      for (let i = 0; i < chunkLen; i++) {
        this.out.push(bytes[offset + i]);
      }
      offset += chunkLen;
    }
    this.writeByte(0);
  }

  finish() {
    this.writeByte(0x3b);
    return new Blob([new Uint8Array(this.out)], { type: 'image/gif' });
  }
}
