/**
 * Lightweight pure-JS GIF89a animated GIF encoder.
 * Uses a fast 6-6-6 RGB + grayscale 256-color palette (zero external dependencies, fast on mobile & desktop).
 */
export class SimpleGifEncoder {
  constructor(width, height, delayMs = 130) {
    this.width = width;
    this.height = height;
    this.delayCs = Math.max(2, Math.round(delayMs / 10));
    this.out = [];
    this.palette = this.buildPalette();
    this.writeHeader();
  }

  buildPalette() {
    // 216 web-safe 6x6x6 cube + 40 warm/grayscale ramp = 256 colors
    const pal = new Uint8Array(256 * 3);
    let idx = 0;
    const levels = [0, 51, 102, 153, 204, 255];
    for (let r = 0; r < 6; r++) {
      for (let g = 0; g < 6; g++) {
        for (let b = 0; b < 6; b++) {
          pal[idx++] = levels[r];
          pal[idx++] = levels[g];
          pal[idx++] = levels[b];
        }
      }
    }
    // 40 fine grayscale steps for crisp B&W & skin tones
    for (let i = 0; i < 40; i++) {
      const v = Math.round((i / 39) * 255);
      pal[idx++] = v;
      pal[idx++] = v;
      pal[idx++] = v;
    }
    return pal;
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
    this.writeByte(0); // bg color index
    this.writeByte(0); // pixel aspect ratio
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
    this.writeShort(0); // loop forever
    this.writeByte(0);
  }

  quantizeRGBA(rgba) {
    const len = this.width * this.height;
    const indices = new Uint8Array(len);
    for (let i = 0, p = 0; i < len; i++, p += 4) {
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];

      // Check if near-grayscale to use the smooth 40-level gray ramp
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      if (maxC - minC <= 10) {
        const lum = (r * 77 + g * 150 + b * 29) >> 8;
        indices[i] = 216 + Math.min(39, Math.round((lum / 255) * 39));
      } else {
        const ri = Math.round((r / 255) * 5);
        const gi = Math.round((g / 255) * 5);
        const bi = Math.round((b / 255) * 5);
        indices[i] = ri * 36 + gi * 6 + bi;
      }
    }
    return indices;
  }

  addFrame(ctx) {
    const imgData = ctx.getImageData(0, 0, this.width, this.height);
    const indices = this.quantizeRGBA(imgData.data);

    // Graphic Control Extension
    this.writeByte(0x21);
    this.writeByte(0xf9);
    this.writeByte(4);
    this.writeByte(0x04); // disposal method 1
    this.writeShort(this.delayCs);
    this.writeByte(0); // transparent color index (unused)
    this.writeByte(0);

    // Image Descriptor
    this.writeByte(0x2c);
    this.writeShort(0);
    this.writeShort(0);
    this.writeShort(this.width);
    this.writeShort(this.height);
    this.writeByte(0); // no local color table

    // LZW Image Data
    this.encodeLZW(indices, 8);
  }

  encodeLZW(pixels, minCodeSize) {
    this.writeByte(minCodeSize);
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;

    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    const MAX_CODE = 4095;

    // Fast typed-array hash table for LZW dictionary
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

    // Write sub-blocks of max 255 bytes
    let offset = 0;
    while (offset < bytes.length) {
      const chunkLen = Math.min(255, bytes.length - offset);
      this.writeByte(chunkLen);
      for (let i = 0; i < chunkLen; i++) {
        this.out.push(bytes[offset + i]);
      }
      offset += chunkLen;
    }
    this.writeByte(0); // block terminator
  }

  finish() {
    this.writeByte(0x3b); // GIF trailer
    return new Blob([new Uint8Array(this.out)], { type: 'image/gif' });
  }
}
