import http from 'node:http';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, rm, stat, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';

const MAX_SIZE = 250 * 1024 * 1024;
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const bundled = await import('ffmpeg-static').catch(() => null);
const ffmpeg = process.env.FFMPEG_PATH || bundled?.default || 'ffmpeg';
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'application/javascript; charset=utf-8']]
]);

function fail(res, code, message) {
  if (res.headersSent) return res.destroy();
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: message }));
}

function transcode(input, output, format) {
  const codec = format === 'mp3'
    ? ['-vn', '-c:a', 'libmp3lame', '-b:a', '192k']
    : ['-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-c:a', 'aac', '-movflags', '+faststart'];
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, ['-nostdin', '-hide_banner', '-loglevel', 'error', '-protocol_whitelist', 'file,pipe', '-i', input, ...codec, '-y', output], { windowsHide: true });
    const timeout = setTimeout(() => child.kill(), 10 * 60 * 1000);
    child.stderr.resume();
    child.on('error', error => {
      clearTimeout(timeout);
      reject(new Error(error.code === 'ENOENT' ? 'FFmpeg is missing. Install FFmpeg or run npm install.' : 'Could not start conversion.'));
    });
    child.on('close', code => {
      clearTimeout(timeout);
      if (code === 0) resolve();
      else reject(new Error(format === 'mp4' ? 'Conversion failed. Choose a valid video file for MP4.' : 'Conversion failed. Choose a valid media file with audio.'));
    });
  });
}

async function convert(req, res, format) {
  if (!['mp3', 'mp4'].includes(format)) return fail(res, 400, 'Choose MP3 or MP4.');
  const length = Number(req.headers['content-length']);
  if (length > MAX_SIZE) return fail(res, 413, 'File exceeds the 250 MB limit.');
  const directory = await mkdtemp(join(tmpdir(), 'ndops-converter-'));
  try {
    const input = join(directory, 'source');
    const output = join(directory, 'converted.' + format);
    let bytes = 0;
    const limit = new Transform({
      transform(chunk, encoding, callback) {
        bytes += chunk.length;
        if (bytes > MAX_SIZE) return callback(new Error('File exceeds the 250 MB limit.'));
        callback(null, chunk);
      }
    });
    await pipeline(req, limit, createWriteStream(input));
    if (!bytes) return fail(res, 400, 'Choose a media file.');
    await transcode(input, output, format);
    const info = await stat(output);
    res.writeHead(200, {
      'Content-Type': format === 'mp3' ? 'audio/mpeg' : 'video/mp4',
      'Content-Length': info.size,
      'Content-Disposition': 'attachment; filename="converted.' + format + '"',
      'Cache-Control': 'no-store'
    });
    await pipeline(createReadStream(output), res);
  } catch (error) {
    fail(res, 422, error.message);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'POST' && url.pathname === '/api/convert') {
      await convert(req, res, url.searchParams.get('format'));
      return;
    }
    const asset = assets.get(url.pathname);
    if (req.method === 'GET' && asset) {
      const content = await readFile(new URL('./public/' + asset[0], import.meta.url));
      res.writeHead(200, { 'Content-Type': asset[1] });
      res.end(content);
      return;
    }
    fail(res, 404, 'Page not found.');
  } catch {
    fail(res, 500, 'Something went wrong. Try again.');
  }
}).listen(port, host, () => console.log("Ndops's Converter is running at http://localhost:" + port));
