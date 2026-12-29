# Ndops's Converter

A clean, responsive media converter for turning local video and audio files into downloadable MP3 or MP4 files.

## Features

- Optional YouTube link as a source reference.
- Drag-and-drop media uploads up to 250 MB.
- MP3 audio conversion and MP4 video conversion.
- Conversion status and direct file downloads.
- Responsive desktop and mobile layout.

## Getting started

Install Node.js and FFmpeg. The optional npm dependency can supply FFmpeg, or you can install it separately and add it to your PATH.

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

1. Optionally enter a YouTube link to identify the source.
2. Upload your local media file.
3. Select MP3 or MP4 and click **Convert file**.
4. Download the resulting file.

## Configuration

- **PORT** — local server port (default 3000).
- **FFMPEG_PATH** — optional path to the FFmpeg executable.

Temporary files are removed after processing. Use media you own or have permission to convert.

## Hosting

The repository includes a Dockerfile with Node.js and FFmpeg and a Render Blueprint for a free web service. Connect the repository in Render and deploy the Blueprint. The container uses the hosting provider's PORT and listens on all container interfaces.

Free hosting may take time to wake after inactivity.

## GitHub Pages

The GitHub Actions workflow deploys a browser-based version to [GitHub Pages](https://ndozer.github.io/Youtube-to-mp3/). It uses FFmpeg WebAssembly to convert uploaded media inside the browser. Media files stay on your device, and the first conversion downloads the converter engine. Browser memory and processing speed may limit large files.
