# 📻 OcaTech Media Player (v1.0) 🎶✨

A professional-grade, high-fidelity mobile audio player built with **Cordova, HTML5, CSS3, and JavaScript**. Experience a seamless blend of local library management and global radio discovery.

![App Icon](res/icon/android/icon-192.png)

---

## 💎 Premium Features

### 📡 Worldwide Online Radio Directory
Tuning into the world has never been easier. Search over **30,000 live stations** by genre, country, or name using the built-in search hub.
- **Smart HTTPS Upgrade:** Automatic secure connection for global streams.
- **Live Metadata:** Real-time stream info (Station Name, Country, and Origin).

### 🎼 Pro-Audio Engine (Powered by Web Audio API)
- **Seamless Crossfade:** Configurable 0-12s audio overlap for professional transitions.
- **Dynamic Visualizer:** Real-time frequency bars that respond to your music's beat.
- **Equalizer Hub:** 5-band custom tuning with glassmorphism UI.

### 📱 Native Mobile Experience
- **Immersive Search Hub:** A full-screen search experience with dedicated Local and Radio tabs.
- **Lyrics Display:** One-tap lyrics fetching via the `lyrics.ovh` API.
- **Smart App Controls:** Lock-screen media controls (MusicControls2) and background playback support.

---

## 🛠️ Technical Stack
- **Framework:** [Apache Cordova](https://cordova.apache.org/)
- **UI:** Vanilla CSS3 with Custom Glassmorphism Design System.
- **Icons:** FontAwesome 6 Pro integration.
- **Metadata:** [jsmediatags](https://github.com/aadsm/jsmediatags) for local ID3 parsing.
- **Radio API:** [Radio Browser API](https://www.radio-browser.info/)

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) installed.
- [Cordova CLI](https://cordova.apache.org/docs/en/latest/guide/cli/) (`npm install -g cordova`).
- [Android SDK](https://developer.android.com/studio) (for Android builds).

### Installation
1. **Clone the Repo:**
   ```bash
   git clone https://github.com/ocaict/cordova-audio-player.git
   cd cordova-audio-player
   ```
2. **Setup Plugins & Platform:**
   ```bash
   cordova platform add android
   cordova plugin add cordova-plugin-music-controls2 cordova-plugin-background-mode cordova-plugin-splashscreen
   ```
3. **Run Locally (LiveReload):**
   ```bash
   npm run dev
   ```
4. **Build APK:**
   ```bash
   cordova build android
   ```

---

## 🗂️ Project Structure
- **/www**: Core application files (HTML/CSS/JS).
- **/res**: High-definition launcher icons and splash screens.
- **/js/audio-engine.js**: The heart of the audio and radio logic.
- **/js/globals.js**: State-management hub for the player.

---

## 📜 License
Developed by **OcaTech Ltd**. All rights reserved. 💎🎨
