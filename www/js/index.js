// --- index.js ---
const canvas = document.querySelector("#visualizer");
const ctx = canvas.getContext("2d");
const fileInput = document.querySelector("#file");
const streamInput = document.querySelector(".stream");
const playPauseBtn = document.querySelector(".play-pause-btn");
const stopBtn = document.querySelector(".stop-btn");
const prevBtn = document.querySelector(".prev-btn");
const nextBtn = document.querySelector(".next-btn");
const shuffleBtn = document.querySelector("#shuffle-btn");
const repeatBtn = document.querySelector("#repeat-btn");
const volumeRange = document.querySelector("#range");
const progressBar = document.querySelector(".progress-bar");
const currentTimeSpan = document.querySelector(".current-time");
const durationSpan = document.querySelector(".duration");
const fileNameContainer = document.querySelector(".file-name");
const artistNameSpan = document.querySelector("#artist-name");
const coverArtImg = document.querySelector("#cover-art");
const visModeBtn = document.querySelector("#vis-mode-btn");
const playlistItemsUl = document.querySelector("#playlist-items");
const loadStreamBtn = document.querySelector("#load-stream-btn");
const clearPlaylistBtn = document.querySelector("#clear-playlist");

const hamburgerBtn = document.querySelector("#hamburger-menu");
const sidebar = document.querySelector("#sidebar");
const sidebarOverlay = document.querySelector("#sidebar-overlay");
const closeSidebarBtn = document.querySelector("#close-sidebar");
const modalOverlay = document.querySelector("#modal-overlay");
const menuSleep = document.querySelector("#menu-sleep");
const menuTheme = document.querySelector("#menu-theme");
const menuEffects = document.querySelector("#menu-effects");
const menuEqualizer = document.querySelector("#menu-equalizer");
const menuAbout = document.querySelector("#menu-about");
const timerBtns = document.querySelectorAll(".timer-btn[data-time]");
const cancelTimerBtn = document.querySelector("#cancel-timer");
const modalTimerDisplay = document.querySelector("#modal-timer-display");
const customTimerInput = document.querySelector("#custom-timer-input");
const customTimerBtn = document.querySelector("#custom-timer-btn");

const themeModalOverlay = document.querySelector("#theme-modal-overlay");
const themeBtns = document.querySelectorAll(".theme-btn");

const eqModalOverlay = document.querySelector("#equalizer-modal-overlay");
const eqBandsContainer = document.querySelector("#eq-bands");
const resetEqBtn = document.querySelector("#reset-eq");

const aboutModalOverlay = document.querySelector("#about-modal-overlay");

const effectsModalOverlay = document.querySelector("#effects-modal-overlay");
const echoToggle = document.querySelector("#echo-toggle");
const echoDelay = document.querySelector("#echo-delay");
const echoFeedback = document.querySelector("#echo-feedback");
const crossfadeSlider = document.querySelector("#crossfade-duration");
const crossfadeValueDisplay = document.querySelector("#crossfade-value");

const libModalOverlay = document.querySelector("#library-modal-overlay");
const libTotalTracks = document.querySelector("#lib-total-tracks");
const libTotalStreams = document.querySelector("#lib-total-streams");
const libHistoryList = document.querySelector("#lib-history-list");
const libExportBtn = document.querySelector("#lib-export-playlist");

const searchOverlay = document.querySelector("#search-overlay-bar");
const searchInput = document.querySelector("#playlist-search");
const closeSearchBtn = document.querySelector("#close-search");
const searchToggleBtn = document.querySelector("#search-toggle-btn");

const tabItems = document.querySelectorAll(".tab-item");

// Globals
let playlist = [];
let currentIndex = -1;
let currentObjectURL = null;
let isShuffle = false;
let repeatMode = 0;
let recentlyPlayed = JSON.parse(localStorage.getItem("ocatech-history")) || [];
const audio = new Audio();
audio.crossOrigin = "anonymous";
const audio2 = new Audio();
audio2.crossOrigin = "anonymous";
let crossfadeDuration = parseInt(localStorage.getItem("ocatech-crossfade")) || 0;
let activePlayer = 1; // 1 or 2
let primaryAudio = audio; // pointer
let secondaryAudio = audio2; 
let player1Source, player2Source;
let currentObjectURL2 = null;
let fallbackAudio = null;
let sleepInterval = null;
let timeLeft = 0;

// Device Ready
document.addEventListener('deviceready', () => {
    document.addEventListener("backbutton", (e) => {
        const isModalOpen = document.querySelectorAll('.modal-overlay.active').length > 0;
        const isSearchOpen = searchOverlay.classList.contains("active");
        const isSidebarOpen = sidebar.classList.contains("active");

        if (isModalOpen || isSearchOpen || isSidebarOpen) {
            e.preventDefault();
            if (isModalOpen) closeModal();
            if (isSearchOpen) toggleSearch();
            if (isSidebarOpen) toggleSidebar();
        } else {
            e.preventDefault();
            if (window.cordova && cordova.plugins && cordova.plugins.backgroundMode) {
                cordova.plugins.backgroundMode.moveToBackground();
            }
        }
    }, false);
}, false);

// Init Methods
createEqBands();

// Event Listeners
hamburgerBtn.addEventListener("click", toggleSidebar);
sidebarOverlay.addEventListener("click", toggleSidebar);
closeSidebarBtn.addEventListener("click", toggleSidebar);
menuSleep.addEventListener("click", openModal);
menuTheme.addEventListener("click", openThemeModal);
menuEffects.addEventListener("click", openEffectsModal);
menuEqualizer.addEventListener("click", openEqModal);
menuAbout.addEventListener("click", openAboutModal);
const allCloseModalBtns = document.querySelectorAll(".close-modal");
allCloseModalBtns.forEach(btn => btn.addEventListener("click", closeModal));

modalOverlay.addEventListener("click", (e) => e.target === modalOverlay && closeModal());
themeModalOverlay.addEventListener("click", (e) => e.target === themeModalOverlay && closeModal());
eqModalOverlay.addEventListener("click", (e) => e.target === eqModalOverlay && closeModal());
aboutModalOverlay.addEventListener("click", (e) => e.target === aboutModalOverlay && closeModal());
libModalOverlay.addEventListener("click", (e) => e.target === libModalOverlay && closeModal());
effectsModalOverlay.addEventListener("click", (e) => e.target === effectsModalOverlay && closeModal());

searchToggleBtn.addEventListener("click", toggleSearch);
closeSearchBtn.addEventListener("click", toggleSearch);
searchInput.addEventListener("input", (e) => renderPlaylist(e.target.value));

tabItems.forEach(tab => {
    tab.addEventListener("click", () => {
        tabItems.forEach(item => item.classList.remove("active"));
        tab.classList.add("active");
        const tabName = tab.id.replace("tab-", "");
        if (tabName === "search") toggleSearch();
        else if (tabName === "library") openLibModal();
        else if (tabName === "settings") toggleSidebar();
        else if (tabName !== "home") alert(tabName.charAt(0).toUpperCase() + tabName.slice(1) + " feature coming soon!");
    });
});

resetEqBtn.addEventListener("click", () => {
    filters.forEach(f => f.gain.value = 0);
    document.querySelectorAll(".eq-slider").forEach(s => s.value = 0);
    localStorage.removeItem("ocatech-eq");
});

const saveEchoState = () => {
    localStorage.setItem("ocatech-echo", JSON.stringify({
        toggle: echoToggle.checked,
        delay: parseFloat(echoDelay.value),
        feedback: parseFloat(echoFeedback.value)
    }));
};

echoToggle.addEventListener("change", (e) => {
    if (echoGainNode) echoGainNode.gain.value = e.target.checked ? 0.5 : 0;
    saveEchoState();
});
echoDelay.addEventListener("input", (e) => {
    if (delayNode) delayNode.delayTime.value = parseFloat(e.target.value);
    saveEchoState();
});
echoFeedback.addEventListener("input", (e) => {
    if (feedbackNode) feedbackNode.gain.value = parseFloat(e.target.value);
    saveEchoState();
});

crossfadeSlider.addEventListener("input", (e) => {
    crossfadeDuration = parseInt(e.target.value);
    crossfadeValueDisplay.textContent = `${crossfadeDuration}s`;
    localStorage.setItem("ocatech-crossfade", crossfadeDuration);
});

// Init value from storage
crossfadeSlider.value = crossfadeDuration;
crossfadeValueDisplay.textContent = `${crossfadeDuration}s`;

libExportBtn.addEventListener("click", () => {
    if (playlist.length === 0) return alert("Playlist is empty.");
    const data = playlist.map(t => ({ name: t.name, ext: t.ext }));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ocatech_playlist.json";
    a.click();
    URL.revokeObjectURL(url);
});

timerBtns.forEach(btn => btn.addEventListener("click", () => setSleepTimer(parseInt(btn.dataset.time))));
cancelTimerBtn.addEventListener("click", () => { clearInterval(sleepInterval); modalTimerDisplay.textContent = "Timer OFF"; });

customTimerBtn.addEventListener("click", () => {
    const val = parseInt(customTimerInput.value);
    if (val > 0) {
        setSleepTimer(val);
        customTimerInput.value = "";
    } else {
        alert("Please enter a valid number of minutes.");
    }
});

themeBtns.forEach(btn => btn.addEventListener("click", () => {
    const theme = btn.dataset.theme;
    document.body.className = theme === 'blue' ? '' : `theme-${theme}`;
    themeBtns.forEach(b => b.classList.toggle("active", b === btn));
    localStorage.setItem("ocatech-theme", theme);
    if (typeof applyDynamicTheme === 'function') applyDynamicTheme(currentCoverColor);
    closeModal();
}));

const savedTheme = localStorage.getItem("ocatech-theme");
if (savedTheme && savedTheme !== 'blue') {
    document.body.className = `theme-${savedTheme}`;
    themeBtns.forEach(b => b.classList.toggle("active", b.dataset.theme === savedTheme));
}
if (savedTheme === 'dynamic' && typeof applyDynamicTheme === 'function') applyDynamicTheme(currentCoverColor);

const savedEcho = JSON.parse(localStorage.getItem("ocatech-echo"));
if (savedEcho) {
    echoToggle.checked = savedEcho.toggle;
    echoDelay.value = savedEcho.delay;
    echoFeedback.value = savedEcho.feedback;
}

loadStreamBtn.addEventListener("click", () => {
    const url = streamInput.value.trim();
    if (url) {
        if (!audioContext) initVisualizer();
        if (audioContext.state === 'suspended') audioContext.resume();
        currentIndex = -1;
        audio.src = url;
        audio.play().catch(e => {
            console.warn("CORS/Context error on stream. Triggering standard fallback player...", e);
            audio.pause(); audio.src = "";
            setupFallbackAudio();
            fallbackAudio.src = url;
            fallbackAudio.volume = volumeRange.value / 100;
            fallbackAudio.play().catch(err => alert("Error playing stream completely. Check the URL."));
        });
        fileNameContainer.textContent = "Live Stream";
        renderPlaylist();
        updateControls();
        streamInput.value = "";
    }
});

const visModes = ['bars', 'wave', 'circle'];
const visIcons = ['fa-chart-simple', 'fa-wave-square', 'fa-compact-disc'];

visModeBtn.addEventListener('click', () => {
    let mIndex = visModes.indexOf(typeof visMode !== 'undefined' ? visMode : 'bars');
    mIndex = (mIndex + 1) % visModes.length;
    visMode = visModes[mIndex];
    localStorage.setItem("ocatech-vismode", visMode);
    visModeBtn.innerHTML = `<i class="fa-solid ${visIcons[mIndex]}"></i>`;
});

let initVisIndex = visModes.indexOf(typeof visMode !== 'undefined' ? visMode : 'bars');
if(initVisIndex === -1) initVisIndex = 0;
visModeBtn.innerHTML = `<i class="fa-solid ${visIcons[initVisIndex]}"></i>`;

clearPlaylistBtn.addEventListener("click", () => {
    if (playlist.length === 0) return;
    if (confirm("Clear current playlist?")) {
        playlist = [];
        currentIndex = -1;
        audio.pause();
        audio.src = "";
        if (fallbackAudio) { fallbackAudio.pause(); fallbackAudio.src = ""; }
        fileNameContainer.textContent = "OcaTech Player";
        renderPlaylist();
        updateControls();
    }
});

playPauseBtn.addEventListener("click", () => {
    const isFallback = (fallbackAudio && fallbackAudio.src);
    if (playlist.length === 0 && !audio.src && !isFallback) { fileInput.click(); return; }
    if (!isFallback) {
        if (!audioContext) initVisualizer();
        if (audioContext.state === 'suspended') audioContext.resume();
    }
    const tgt = isFallback ? fallbackAudio : audio;
    if (tgt.paused) {
        (isFallback) ? tgt.play() : fadeAudioIn();
    } else {
        (isFallback) ? tgt.pause() : fadeAudioOut();
    }
});

stopBtn.addEventListener("click", () => { 
    const isFallback = (fallbackAudio && fallbackAudio.src);
    if (isFallback) { fallbackAudio.currentTime = 0; fallbackAudio.pause(); }
    else { fadeAudioOut(() => { audio.currentTime = 0; }); }
});
prevBtn.addEventListener("click", playPrev);
nextBtn.addEventListener("click", playNext);

shuffleBtn.addEventListener("click", () => {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle("active", isShuffle);
});

repeatBtn.addEventListener("click", () => {
    repeatMode = (repeatMode + 1) % 3;
    const icon = repeatBtn.querySelector("i");
    repeatBtn.classList.toggle("active", repeatMode > 0);
    if (repeatMode === 1) {
        icon.className = "fa-solid fa-repeat";
        repeatBtn.title = "Repeat One";
        repeatBtn.innerHTML = `<i class="fa-solid fa-repeat"></i><span style="font-size: 0.5rem; position: absolute;">1</span>`;
    } else if (repeatMode === 2) {
        repeatBtn.innerHTML = `<i class="fa-solid fa-repeat"></i>`;
        repeatBtn.title = "Repeat All";
    } else {
        repeatBtn.innerHTML = `<i class="fa-solid fa-repeat"></i>`;
        repeatBtn.title = "Repeat Off";
    }
});

volumeRange.addEventListener("input", (e) => {
    audio.volume = e.target.value / 100;
    if (fallbackAudio) fallbackAudio.volume = e.target.value / 100;
});
progressBar.addEventListener("input", (e) => {
    const tgt = (fallbackAudio && fallbackAudio.src) ? fallbackAudio : audio;
    tgt.duration && (tgt.currentTime = (e.target.value / 100) * tgt.duration);
});

audio.addEventListener("playing", () => {
    playPauseBtn.innerHTML = `<i class="fa-solid fa-pause"></i>`;
    playPauseBtn.classList.add("playing");
    if (typeof updateMusicControls === 'function') updateMusicControls(true);
});
audio.addEventListener("pause", () => {
    playPauseBtn.innerHTML = `<i class="fa-solid fa-play"></i>`;
    playPauseBtn.classList.remove("playing");
    if (window.MusicControls) MusicControls.updateIsPlaying(false);
});
audio.addEventListener("timeupdate", () => {
    if (audio.duration) { 
        progressBar.value = (audio.currentTime / audio.duration) * 100;
        currentTimeSpan.textContent = formatTime(audio.currentTime);
    }
});
audio.addEventListener("loadedmetadata", () => durationSpan.textContent = formatTime(audio.duration));
audio.addEventListener("ended", () => {
    if (repeatMode === 1) {
        audio.currentTime = 0;
        audio.play();
    } else {
        playNext();
    }
});

fileInput.addEventListener("change", (e) => {
    Array.from(e.target.files).forEach(f => {
        const ext = f.name.slice((f.name.lastIndexOf(".") - 1 >>> 0) + 2).toLowerCase();
        if (["mp3", "wav", "m4a", "ogg", "aac"].includes(ext)) {
            playlist.push({ name: f.name.replace(/\.[^/.]+$/, ""), file: f, ext });
        }
    });
    if (playlist.length > 0) { renderPlaylist(); if (currentIndex === -1) playTrack(0); }
});
