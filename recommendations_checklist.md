# OcaTech Media Player - Improvements Checklist

## 1. Architecture & Background Playback
- [x] Integrate Background Mode instead of replacing HTML5 `<audio>` entirely (this preserves the WebAudio visualizer!).
- [x] Install and configure `cordova-plugin-background-mode` to prevent background suspension.
- [x] Install and configure `cordova-plugin-music-controls2` to enable lock-screen media controls.

## 2. Visualizer Battery Optimization
- [ ] Connect `requestAnimationFrame` loop to the Page Visibility API (`document.addEventListener("visibilitychange")`).
- [ ] Pause the canvas rendering completely when the app is minimized/hidden to save CPU and battery.

## 3. State Persistence
- [x] Use `localStorage` or `IndexedDB` to save app state between sessions.
- [x] Persist the `recentlyPlayed` history array.
- [x] Persist the Equalizer (EQ) filter values and Audio Effects (Echo) settings.

## 4. CORS Issues with Streams
- [x] Identify streams that fail due to strict CORS policies enforced by `audio.crossOrigin = "anonymous"`.
- [x] Implement an automated fallback that disables `audioContext` routing (the visualizer/EQ) so the stream can still play even if visualization fails.

## 5. Native Hardware Back Button
- [x] Add an event listener for the Cordova `backbutton` event in [index.js](file:///c:/Users/oluegwuc/Desktop/projects/cordova/audio-player/www/js/index.js).
- [x] Map the back button to close any open modals, sidebars, or search overlays before exiting the app.

## 6. Code Organization
- [x] Refactor the monolithic [index.js](file:///c:/Users/oluegwuc/Desktop/projects/cordova/audio-player/www/js/index.js) file into smaller, targeted modules.
- [x] Create [audio-engine.js](file:///c:/Users/oluegwuc/Desktop/projects/cordova/audio-player/www/js/audio-engine.js) (core playback logic).
- [x] Create [visualizer.js](file:///c:/Users/oluegwuc/Desktop/projects/cordova/audio-player/www/js/visualizer.js) (Canvas and Web Audio API logic).
- [x] Create [ui-modals.js](file:///c:/Users/oluegwuc/Desktop/projects/cordova/audio-player/www/js/ui-modals.js) (DOM manipulation for overlays and the sidebar).

## 7. Accessibility (A11y)
- [x] Add appropriate `role="button"` attributes to interactive elements like the playlist items (`.playlist-item`).
- [x] Ensure all custom interactive elements have a `tabindex="0"` for keyboard navigation.
- [x] Add `aria-label` attributes to any icon-only buttons for screen reader support.

---
# Phase 2: Premium Enhancements & UX Polish

## 8. Metadata Parsing (ID3 Tags) & Album Art
- [x] Implement `jsmediatags` (or similar) to parse genuine song metadata when a user adds a `.mp3` file.
- [x] Display the extracted Song Title, Artist name, and extract the encoded Album Art/Cover Image to replace the default track UI icon.
- [x] Send the real Title, Artist, and Cover Image natively to the Android Lockscreen Music Controls plugin for a genuine premium feel!

## 9. Next-Gen Dynamic App Theming
- [x] If Album Art is detected, run an algorithm to extract the dominant background color from the image!
- [x] Add a "Dynamic" theme that automatically morphs the App's Glassmorphism CSS gradients and accent colors to elegantly match the currently playing song's cover art (exactly like Spotify does).

## 10. Native Haptic Feedback UX
- [x] Install `cordova-plugin-vibration`.
- [x] Inject tiny, instantaneous ~15ms haptic vibration pulses whenever a user touches interactive UI elements (Play, Pause, Next, Prev, Equalizer dials, dragging playlist elements). This simple hardware trick mentally separates "websites" from perfectly engineered "native android apps". 

## 11. Custom Visualizer Modes
- [x] Add a "Visualizer Settings" toggle switch right next to the Canvas.
- [x] Allow the users to switch from the currently built standard Linear Bar visualizer to an Oscilloscope Waveform format, or a Circular/Radial Burst visualization! 

## 12. Soft Audio Fade Transitions
- [x] Currently, when pausing or skipping a song, it executes a harsh cut. Since we have a fully developed `WebAudio` graph, execute a 500ms `gainNode.exponentialRampToValueAtTime` to softly fade out the volume to zero, and gently fade the incoming track back in.

## 13. Playlist Drag & Drop Real-time Reordering
- [x] Allow the user to physically drag items around the `.playlist` element queue so they can customize which song plays next dynamically. Use HTML5 Touch drag integrations or a lightweight library perfectly suited for `mobile`.
