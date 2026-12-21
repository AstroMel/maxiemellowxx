/* Shield Scan engine. Everything here runs inside the browser tab: files are never uploaded.
 *
 * What is real today
 *   - Metadata check for photos: reads GPS, device make/model and capture time from
 *     JPEG, PNG and WebP, and builds a clean copy by redrawing the image on a canvas
 *     (which drops all embedded metadata).
 *   - Metadata check for video: looks for embedded GPS atoms in the first and last 8 MB.
 *
 * What is NOT wired up yet
 *   - "The frame" (mirrors, mail, screens) and "The audio" (names, places).
 *     These come from the privacy-shield spec. Until they exist the engine says so and the
 *     verdict can never be PASS. To connect them, replace `run` on the matching entry in
 *     SH.engine.checks. It must resolve to { ran: true, findings: [...] } where each finding is
 *       { time: seconds | null, text: 'Street sign in the window', fix: 'Blur it', tone: 'fix' | 'ok' }
 */
(function () {
  'use strict';
  const SH = window.SH;

  /* ---------------------------------------------------------------- EXIF reader */
  function readTiff(dv, base) {
    const little = dv.getUint16(base) === 0x4949;
    const u16 = (o) => dv.getUint16(base + o, little);
    const u32 = (o) => dv.getUint32(base + o, little);
    const size = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1 };
    const ifd = (o) => {
      const n = u16(o), tags = {};
      for (let i = 0; i < n; i++) {
        const e = o + 2 + i * 12, type = u16(e + 2), count = u32(e + 4);
        const bytes = (size[type] || 1) * count;
        tags[u16(e)] = { type, count, at: bytes > 4 ? u32(e + 8) : e + 8, v: bytes <= 4 && type === 4 ? u32(e + 8) : u32(e + 8) };
      }
      return tags;
    };
    const str = (t) => {
      if (!t) return '';
      let s = '';
      for (let i = 0; i < t.count; i++) { const c = dv.getUint8(base + t.at + i); if (!c) break; s += String.fromCharCode(c); }
      return s.trim();
    };
    const rats = (t) => Array.from({ length: t.count }, (_, i) => u32(t.at + i * 8) / (u32(t.at + i * 8 + 4) || 1));
    const out = { make: '', model: '', software: '', date: '', gps: null };
    const t0 = ifd(u32(4));
    out.make = str(t0[0x010f]); out.model = str(t0[0x0110]); out.software = str(t0[0x0131]); out.date = str(t0[0x0132]);
    if (t0[0x8769]) { const ex = ifd(t0[0x8769].v); if (ex[0x9003]) out.date = str(ex[0x9003]) || out.date; }
    if (t0[0x8825]) {
      const g = ifd(t0[0x8825].v);
      if (g[2] && g[4]) {
        const dms = (r) => r[0] + (r[1] || 0) / 60 + (r[2] || 0) / 3600;
        let lat = dms(rats(g[2])), lon = dms(rats(g[4]));
        if (str(g[1]) === 'S') lat = -lat;
        if (str(g[3]) === 'W') lon = -lon;
        out.gps = { lat, lon };
      }
    }
    return out;
  }

  function exifFromJpeg(dv) {
    let off = 2;
    while (off + 4 < dv.byteLength) {
      if (dv.getUint8(off) !== 0xff) break;
      const marker = dv.getUint8(off + 1), len = dv.getUint16(off + 2);
      if (marker === 0xe1 && dv.getUint32(off + 4) === 0x45786966) return readTiff(dv, off + 10);
      if (marker === 0xda) break;
      off += 2 + len;
    }
    return null;
  }
  function exifFromPng(dv) {
    let off = 8;
    while (off + 8 < dv.byteLength) {
      const len = dv.getUint32(off), type = dv.getUint32(off + 4);
      if (type === 0x65584966) return readTiff(dv, off + 8); // eXIf
      off += 12 + len;
    }
    return null;
  }
  function exifFromWebp(dv) {
    let off = 12;
    while (off + 8 < dv.byteLength) {
      const type = dv.getUint32(off), len = dv.getUint32(off + 4, true);
      if (type === 0x45584946) { // EXIF
        const start = off + 8;
        return readTiff(dv, dv.getUint32(start) === 0x45786966 ? start + 6 : start);
      }
      off += 8 + len + (len % 2);
    }
    return null;
  }

  async function photoMetadata(file) {
    const meta = { kind: 'photo', readable: true, make: '', model: '', date: '', gps: null, found: [] };
    const type = file.type;
    if (!/^image\/(jpeg|png|webp)$/.test(type)) { meta.readable = false; return meta; }
    try {
      const dv = new DataView(await file.arrayBuffer());
      const ex = type === 'image/jpeg' ? exifFromJpeg(dv) : type === 'image/png' ? exifFromPng(dv) : exifFromWebp(dv);
      if (ex) Object.assign(meta, ex);
    } catch (_) { meta.readable = false; }
    if (meta.gps) meta.found.push('GPS');
    if (meta.make || meta.model) meta.found.push('phone model');
    if (meta.date) meta.found.push('time');
    return meta;
  }

  async function videoMetadata(file) {
    const meta = { kind: 'video', readable: true, gps: null, found: [] };
    const read = async (blob) => new TextDecoder('latin1').decode(new Uint8Array(await blob.arrayBuffer()));
    const MB8 = 8 * 1048576;
    const text = (await read(file.slice(0, MB8))) + (file.size > MB8 ? await read(file.slice(Math.max(MB8, file.size - MB8))) : '');
    const m = text.match(/[+-]\d{1,3}\.\d+[+-]\d{1,3}\.\d+(?:[+-]\d+(?:\.\d+)?)?\//);
    if (m && (text.includes('\u00a9xyz') || text.includes('ISO6709'))) {
      const mm = m[0].match(/([+-]\d{1,3}\.\d+)([+-]\d{1,3}\.\d+)/);
      meta.gps = { lat: +mm[1], lon: +mm[2] };
      meta.found.push('GPS');
    }
    return meta;
  }

  /* ----------------------------------------------------------------- clean copy */
  async function cleanImage(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      const type = /^image\/(png|webp)$/.test(file.type) ? file.type : 'image/jpeg';
      const blob = await new Promise((res) => c.toBlob(res, type, 0.92));
      const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
      return blob ? { blob, name: 'clean-' + Math.random().toString(36).slice(2, 8) + '.' + ext } : null;
    } catch (_) { return null; } finally { URL.revokeObjectURL(url); }
  }

  /* --------------------------------------------------------------------- checks */
  const notConnected = async () => ({ ran: false, findings: [] });
  const checks = [
    { id: 'metadata', label: 'Metadata', hint: 'GPS, device, time' },
    { id: 'frame', label: 'The frame', hint: 'mirrors, mail, screens', run: notConnected },
    { id: 'audio', label: 'The audio', hint: 'names, places', run: notConnected },
  ];
  const wait = (ms) => new Promise((r) => setTimeout(r, SH.reduceMotion() ? 0 : ms));

  async function scan(file, onStep) {
    const isVideo = file.type.startsWith('video/');
    const result = {
      id: 'sc' + Date.now(), t: Date.now(), kind: isVideo ? 'Video' : 'Photo', name: file.name, size: file.size,
      url: URL.createObjectURL(file), isVideo, findings: [], clean: null, ran: {}, sample: false,
    };
    // 1. metadata (real)
    onStep(0, 'run'); await wait(500);
    const meta = isVideo ? await videoMetadata(file) : await photoMetadata(file);
    result.meta = meta; result.ran.metadata = true;
    if (!isVideo && meta.readable && meta.found.length) result.clean = await cleanImage(file);
    if (!meta.readable) {
      result.findings.push({ time: null, text: 'A file type we can’t read yet', fix: 'Convert to JPEG', tone: 'fix' });
    } else if (meta.found.length) {
      const text = meta.found.join(' + ') + ' data';
      if (result.clean) result.findings.push({ time: null, text, fix: 'Stripped', tone: 'ok' });
      else result.findings.push({ time: null, text, fix: 'Remove it', tone: 'fix' });
    }
    onStep(0, 'done');
    // 2 + 3. frame and audio (not connected)
    for (let i = 1; i < checks.length; i++) {
      onStep(i, 'run'); await wait(380);
      const r = await checks[i].run(file);
      result.ran[checks[i].id] = !!r.ran;
      if (r.findings) result.findings.push(...r.findings);
      onStep(i, r.ran ? 'done' : 'skipped');
    }
    // 4. verdict
    onStep(3, 'run'); await wait(300);
    finish(result);
    onStep(3, 'done');
    return result;
  }

  function finish(r) {
    r.leaks = r.findings.filter((f) => f.tone === 'fix').length;
    r.verdict = r.leaks ? 'block' : r.ran.frame && r.ran.audio ? 'pass' : 'partial';
    return r;
  }

  const sample = () => finish({
    id: 'sample', t: Date.now(), kind: 'Video', name: 'sample-clip.mp4', size: 0, url: '', isVideo: true, sample: true, duration: 90,
    meta: { kind: 'video', readable: true, found: ['GPS', 'phone model', 'time'] },
    ran: { metadata: true, frame: true, audio: true }, clean: null,
    findings: [
      { time: 12, text: 'Street sign in the window', fix: 'Blur it', tone: 'fix' },
      { time: 41, text: 'A real name said out loud', fix: 'Mute it', tone: 'fix' },
      { time: null, text: 'GPS + phone model data', fix: 'Stripped', tone: 'ok' },
    ],
  });

  SH.engine = { checks, scan, sample, last: null };
})();
