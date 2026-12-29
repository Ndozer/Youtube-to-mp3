import { FFmpeg } from './vendor/ffmpeg/index.js';

export async function convertInBrowser(file, format, showStatus) {
  const ffmpeg = new FFmpeg();
  try {
    showStatus('Loading the converter. This may take a moment on your first visit.');
    await ffmpeg.load({
      coreURL: new URL('./vendor/core/ffmpeg-core.js', import.meta.url).href,
      wasmURL: new URL('./vendor/core/ffmpeg-core.wasm', import.meta.url).href
    });
    showStatus('Converting your media. Please keep this page open.');
    ffmpeg.on('progress', ({ progress }) => {
      if (Number.isFinite(progress)) {
        const percent = Math.min(99, Math.max(0, Math.round(progress * 100)));
        showStatus('Converting your media… ' + percent + '%');
      }
    });
    await ffmpeg.writeFile('source', new Uint8Array(await file.arrayBuffer()));
    const output = 'converted.' + format;
    const codec = format === 'mp3'
      ? ['-vn', '-c:a', 'libmp3lame', '-b:a', '192k']
      : ['-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-c:a', 'aac', '-movflags', '+faststart'];
    const result = await ffmpeg.exec(['-i', 'source', ...codec, '-y', output]);
    if (result !== 0) {
      throw new Error(format === 'mp4'
        ? 'Conversion failed. Choose a valid video file for MP4.'
        : 'Conversion failed. Choose a valid media file with audio.');
    }
    const bytes = await ffmpeg.readFile(output);
    return new Blob([bytes], { type: format === 'mp3' ? 'audio/mpeg' : 'video/mp4' });
  } finally {
    ffmpeg.terminate();
  }
}
