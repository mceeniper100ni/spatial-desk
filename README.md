# Spatial Desk — Android phone prototype

This is an installable web-app prototype inspired by the supplied Instagram Reel. It uses the phone camera as a passthrough view and MediaPipe hand landmarks for gesture input.

## What is included
- Rear/front camera switching
- MediaPipe hand landmark overlay
- Circular radial app launcher
- Pinch interaction and pinch-drag window movement
- Two-hand resize gesture (experimental)
- YouTube embed, TradingView chart embed, Spotify launch link
- Clock, weather (Open-Meteo + location permission), notes, browser/game launchers
- Drawing toolbar with four colours, undo, clear and done
- Gesture help panel
- PWA manifest and service worker

## Important limitations
- This is a first working prototype, not a byte-for-byte copy of the creator's private source code.
- It is a 2D camera-passthrough interface, not a true optical see-through AR headset.
- For reliable use, serve it over HTTPS. Camera access is blocked on ordinary insecure web pages.
- MediaPipe model and runtime are loaded from CDNs, so first launch needs internet.
- Embedded YouTube / TradingView content may be restricted by the provider.
- Gesture mapping is experimental and needs device-specific calibration.
- Two-hand resizing, drawing and selection need further tuning for robust production use.
- Spotify playback is not embedded; the app opens Spotify because account playback restrictions apply.
- Android browser security prevents unrestricted access to local files and other apps.

## Run on Android
1. Upload this folder to a static HTTPS host (for example GitHub Pages, Netlify, or Cloudflare Pages).
2. Open the HTTPS URL in Chrome on the phone.
3. Allow camera permission. Allow location if you want weather.
4. Chrome menu -> Add to Home screen / Install app.
5. Launch Spatial Desk from the home screen and tap START CAMERA.

## Next engineering steps
- Add calibration screen and gesture thresholds.
- Add true multi-window 3D scene with Three.js/WebXR where supported.
- Persist workspace layouts.
- Add robust pinch state machine, occlusion handling and gesture cooldowns.
- Replace demo media links with user-configured app integrations.
- Package as a native Android app if background services, native file access or headset integration is required.
