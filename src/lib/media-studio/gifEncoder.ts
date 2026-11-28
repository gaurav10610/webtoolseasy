/**
 * Pure TypeScript GIF89a LZW animated encoder.
 * Uses a fast 256-color RGB 6x7x6 palette + 4 greyscales so any canvas frame
 * encodes deterministically without heavy median-cut stalls, yielding to the
 * event loop cleanly between frames.
 */

export interface GifFrameInput {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  delayCs: number; // centiseconds (1/100 s)
}

async function yieldMainThread(): Promise<void> {
  const sched = (globalThis as unknown as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (sched?.yield) {
    await sched.yield();
    return;
  }
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

function buildPalette676(): { table: Uint8Array; lookup: Uint8Array } {
  // 6 * 7 * 6 = 252 colors + 4 greyscale steps = 256 entries
  const table = new Uint8Array(256 * 3);
  let idx = 0;

  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 7; g++) {
      for (let b = 0; b < 6; b++) {
        table[idx++] = Math.round((r * 255) / 5);
        table[idx++] = Math.round((g * 255) / 6);
        table[idx++] = Math.round((b * 255) / 5);
      }
    }
  }

  const greys = [42, 106, 170, 224];
  for (const val of greys) {
    table[idx++] = val;
    table[idx++] = val;
    table[idx++] = val;
  }

  // Build 15-bit RGB (32x32x32) fast nearest-palette lookup table
  const lookup = new Uint8Array(32 * 32 * 32);
  for (let r5 = 0; r5 < 32; r5++) {
    const r = Math.round((r5 * 255) / 31);
    for (let g5 = 0; g5 < 32; g5++) {
      const g = Math.round((g5 * 255) / 31);
      for (let b5 = 0; b5 < 32; b5++) {
        const b = Math.round((b5 * 255) / 31);
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let p = 0; p < 256; p++) {
          const dr = r - table[p * 3];
          const dg = g - table[p * 3 + 1];
          const db = b - table[p * 3 + 2];
          const dist = dr * dr + dg * dg + db * db;
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = p;
          }
        }
        lookup[(r5 << 10) | (g5 << 5) | b5] = bestIdx;
      }
    }
  }

  return { table, lookup };
}

function quantizeFrame(rgba: Uint8ClampedArray, lookup: Uint8Array): Uint8Array {
  const pixelCount = rgba.length >> 2;
  const indices = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    const off = i << 2;
    const r5 = rgba[off] >> 3;
    const g5 = rgba[off + 1] >> 3;
    const b5 = rgba[off + 2] >> 3;
    indices[i] = lookup[(r5 << 10) | (g5 << 5) | b5];
  }
  return indices;
}

class ByteWriter {
  private chunks: number[] = [];

  writeByte(b: number): void {
    this.chunks.push(b & 0xff);
  }

  writeU16LE(v: number): void {
    this.chunks.push(v & 0xff, (v >> 8) & 0xff);
  }

  writeBytes(arr: ArrayLike<number>): void {
    for (let i = 0; i < arr.length; i++) {
      this.chunks.push(arr[i] & 0xff);
    }
  }

  writeAscii(str: string): void {
    for (let i = 0; i < str.length; i++) {
      this.chunks.push(str.charCodeAt(i) & 0xff);
    }
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.chunks);
  }
}

function encodeLzw(indices: Uint8Array, minCodeSize: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const out = new ByteWriter();
  const subBlock = new Uint8Array(255);
  let subPos = 0;

  let bitAcc = 0;
  let bitCount = 0;

  const flushSubBlock = () => {
    if (subPos > 0) {
      out.writeByte(subPos);
      for (let i = 0; i < subPos; i++) {
        out.writeByte(subBlock[i]);
      }
      subPos = 0;
    }
  };

  const emitCode = (code: number, size: number) => {
    bitAcc |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      subBlock[subPos++] = bitAcc & 0xff;
      if (subPos === 255) {
        flushSubBlock();
      }
      bitAcc >>= 8;
      bitCount -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map<number, number>();

  const resetDict = () => {
    dict = new Map<number, number>();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  out.writeByte(minCodeSize);
  emitCode(clearCode, codeSize);

  let prefix = indices.length > 0 ? indices[0] : 0;
  for (let i = 1; i < indices.length; i++) {
    const suffix = indices[i];
    const key = (prefix << 9) | suffix;
    const existing = dict.get(key);
    if (existing !== undefined) {
      prefix = existing;
    } else {
      emitCode(prefix, codeSize);
      if (nextCode < 4096) {
        dict.set(key, nextCode);
        if (nextCode === 1 << codeSize && codeSize < 12) {
          codeSize++;
        }
        nextCode++;
      } else {
        emitCode(clearCode, codeSize);
        resetDict();
      }
      prefix = suffix;
    }
  }

  if (indices.length > 0) {
    emitCode(prefix, codeSize);
  }
  emitCode(eoiCode, codeSize);

  if (bitCount > 0) {
    subBlock[subPos++] = bitAcc & 0xff;
  }
  flushSubBlock();
  out.writeByte(0); // block terminator
  return out.toUint8Array();
}

export async function encodeAnimatedGif(
  frames: GifFrameInput[],
  onProgress?: (progress: number) => void,
): Promise<Uint8Array> {
  if (frames.length === 0) {
    throw new Error("At least one video frame is required to build a GIF.");
  }

  const width = frames[0].width;
  const height = frames[0].height;
  const { table, lookup } = buildPalette676();
  const writer = new ByteWriter();

  // Header + Logical Screen Descriptor
  writer.writeAscii("GIF89a");
  writer.writeU16LE(width);
  writer.writeU16LE(height);
  writer.writeByte(0xf7); // GCT present, color res 7, 256 colors (2^(7+1))
  writer.writeByte(0); // background color index
  writer.writeByte(0); // pixel aspect ratio
  writer.writeBytes(table);

  // Netscape 2.0 infinite loop extension
  writer.writeByte(0x21);
  writer.writeByte(0xff);
  writer.writeByte(11);
  writer.writeAscii("NETSCAPE2.0");
  writer.writeByte(3);
  writer.writeByte(1);
  writer.writeU16LE(0); // loop forever
  writer.writeByte(0);

  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    // Graphic Control Extension
    writer.writeByte(0x21);
    writer.writeByte(0xf9);
    writer.writeByte(4);
    writer.writeByte(0x04); // dispose = do not dispose
    writer.writeU16LE(Math.max(2, Math.round(frame.delayCs)));
    writer.writeByte(0); // transparent color index (unused)
    writer.writeByte(0);

    // Image Descriptor
    writer.writeByte(0x2c);
    writer.writeU16LE(0);
    writer.writeU16LE(0);
    writer.writeU16LE(width);
    writer.writeU16LE(height);
    writer.writeByte(0); // no local color table

    const indices = quantizeFrame(frame.rgba, lookup);
    const lzw = encodeLzw(indices, 8);
    writer.writeBytes(lzw);

    onProgress?.((i + 1) / frames.length);
    await yieldMainThread();
  }

  writer.writeByte(0x3b); // GIF trailer
  return writer.toUint8Array();
}
