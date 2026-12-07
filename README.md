# Spatial Desk — improved phone prototype

## What this build does
- Uses MediaPipe hand landmarks in the phone camera.
- Index fingertip moves a screen cursor.
- Thumb-index pinch clicks interface buttons.
- Pinching a window title bar lets you move that window.
- Holding an open palm toggles the app menu.
- Two-hand pinch resize is experimental.

## Install
Upload all files to the root of your GitHub repository, replacing the previous files. Keep GitHub Pages on `main` and `/ (root)`. Open the GitHub Pages HTTPS address, refresh, and allow camera permission.

## Important limitations
This is a camera-based 2D hand-controlled interface, not a true 3D AR headset or a copy of the original creator's private program. A phone screen cannot provide the same optical see-through, depth-anchored 3D experience as a dedicated AR/VR headset. Gesture accuracy depends on lighting, camera angle, and device performance. The app needs internet to load MediaPipe from its CDN.
