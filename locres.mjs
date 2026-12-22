// Pure JS UE4 Locres v3 (Optimized_CityHash64_UTF16) reader & patcher
function readFString(buf, o) {
  const len = buf.readInt32LE(o.p); o.p += 4;
  if (len === 0) return '';
  if (len > 0) {
    const s = buf.toString('utf8', o.p, o.p + len - 1);
    o.p += len;
    return s;
  } else {
    const u = -len;
    const s = buf.toString('utf16le', o.p, o.p + (u - 1) * 2);
    o.p += u * 2;
    return s;
  }
}

function writeFString(str) {
  if (!str) {
    const b = Buffer.alloc(4);
    b.writeInt32LE(0, 0);
    return b;
  }
  // Check if pure ASCII
  let isAscii = true;
  for (let i = 0; i < str.length; i++) {
    if (str.charCodeAt(i) > 127) { isAscii = false; break; }
  }
  if (isAscii) {
    const strBuf = Buffer.from(str + '\0', 'utf8');
    const b = Buffer.alloc(4 + strBuf.length);
    b.writeInt32LE(strBuf.length, 0);
    strBuf.copy(b, 4);
    return b;
  } else {
    const strBuf = Buffer.from(str + '\0', 'utf16le');
    const b = Buffer.alloc(4 + strBuf.length);
    b.writeInt32LE(-(str.length + 1), 0);
    strBuf.copy(b, 4);
    return b;
  }
}

export function parseLocres(buf) {
  const version = buf[16];
  if (version !== 2 && version !== 3) {
    throw new Error(`Unsupported locres version: ${version}`);
  }
  const strArrayOffset = Number(buf.readBigInt64LE(17));

  // Read LocalizedStringArray
  const s = { p: strArrayOffset };
  const strCount = buf.readInt32LE(s.p); s.p += 4;
  const strings = new Array(strCount);
  for (let i = 0; i < strCount; i++) {
    const text = readFString(buf, s);
    const refCount = buf.readInt32LE(s.p); s.p += 4;
    strings[i] = { text, refCount };
  }

  // Read Namespace/Key table (starts at offset 25)
  const o = { p: 25 };
  const totalEntries = buf.readUInt32LE(o.p); o.p += 4;
  const nsCount = buf.readUInt32LE(o.p); o.p += 4;

  const entries = [];
  for (let i = 0; i < nsCount; i++) {
    if (version >= 2) o.p += 4; // ns hash
    const ns = readFString(buf, o);
    const keyCount = buf.readUInt32LE(o.p); o.p += 4;
    for (let j = 0; j < keyCount; j++) {
      if (version >= 2) o.p += 4; // key hash
      const key = readFString(buf, o);
      o.p += 4; // sourceStringHash
      const strIndex = buf.readInt32LE(o.p); o.p += 4;
      entries.push({
        ns,
        key,
        index: strIndex,
        text: strings[strIndex]?.text ?? ''
      });
    }
  }

  return { version, strArrayOffset, totalEntries, strings, entries };
}

export function patchLocres(origBuf, editsByIndex) {
  const parsed = parseLocres(origBuf);
  const prefix = origBuf.subarray(0, parsed.strArrayOffset);
  const parts = [prefix];

  const countBuf = Buffer.alloc(4);
  countBuf.writeInt32LE(parsed.strings.length, 0);
  parts.push(countBuf);

  for (let i = 0; i < parsed.strings.length; i++) {
    const newText = Object.prototype.hasOwnProperty.call(editsByIndex, i)
      ? editsByIndex[i]
      : parsed.strings[i].text;
    parts.push(writeFString(newText));
    const rc = Buffer.alloc(4);
    rc.writeInt32LE(parsed.strings[i].refCount, 0);
    parts.push(rc);
  }
  return Buffer.concat(parts);
}
