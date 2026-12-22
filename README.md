# <img src="icons/icon48.png" width="32" height="32" alt=""> Good Enough

A lightweight Chrome extension that tries to match YouTube video quality to the size of the video on screen.

Resolution changes are best-effort through YouTube's player API. The extension cannot guarantee the final stream quality or network bitrate.

<p align="center">
  <img src="images/Screenshot%201%20Overview%20Concept.jpeg" alt="Concept preview of Good Enough comparing video quality across viewport sizes" width="800">
</p>
<p align="center"><em>Concept preview; the illustrated interface and bandwidth figures are not measured results.</em></p>

## What It Does
- **Viewport-aware quality requests:** Measures the rendered video and DPI-scaling (with a cap) to request a "good enough" resolution instead of automatically pulling higher tiers for small windows.
- **Presets (planned / popup UI):** Intended to support *Data Saver*, *Balanced*, *Max 1080p*, *4K*, *8K* and *Highest Quality* modes with an on/off toggle.

- **Data Saver:** Prioritizes low bitrates for podcasts, interviews, and split-screen viewing.
- **Balanced:** Matches quality to the actual video box and HiDPI scaling, saving data in small windows while staying crisp in larger ones.
- **Cap 1080p:** Limits YouTube to 1080p while allowing smaller embeds to use lower formats.
- **Cap 4K:** Prevents resolutions above 4K on supported displays and videos.
- **Cap 8K:** Allows the highest supported resolution up to 8K.
- **Highest Quality:** Requests the highest format YouTube currently offers.

## Honest Limitations
- **Not a hard bandwidth cap:** YouTube frequently ignores, resets, or restricts programmatic player API calls (`setPlaybackQuality` / `setPlaybackQualityRange`).
- **FPS is observational, not a network throttle:** Monitoring frames with `requestVideoFrameCallback` does not reliably force YouTube to stream lower-FPS chunks from the server.
- **No guarantee of savings:** For strict data caps, use YouTube's built-in quality controls and router/network-level bandwidth limits.

## Load Unpacked in Chrome (Dev Mode)
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select this folder.
3. Open a YouTube watch page and check **Stats for nerds** to see what YouTube actually delivers.

## License
Released under the [MIT License](LICENSE). You can reuse or modify the code freely, and it comes with no warranty—especially important since YouTube player APIs and bandwidth behavior are outside this extension's control.