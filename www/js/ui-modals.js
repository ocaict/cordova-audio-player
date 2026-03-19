// --- ui-modals.js ---

const getAverageColor = (imgElement) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = imgElement.width || 100;
    canvas.height = imgElement.height || 100;
    ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);
    let data;
    try {
        data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    } catch(e) { return [40, 40, 40]; }
    
    let r = 0, g = 0, b = 0, count = 0;
    for (let i = 0; i < data.length; i += 16) { 
        r += data[i]; g += data[i+1]; b += data[i+2];
        count++;
    }
    return [Math.floor(r/count), Math.floor(g/count), Math.floor(b/count)];
};

const applyDynamicTheme = (rgbArr) => {
    if (localStorage.getItem("ocatech-theme") === 'dynamic') {
        const [r, g, b] = rgbArr || [40, 40, 40];
        document.body.style.background = `linear-gradient(135deg, rgba(${r}, ${g}, ${b}, 0.8), rgba(${Math.max(0, r-40)}, ${Math.max(0, g-40)}, ${Math.max(0, b-40)}, 1))`;
        document.body.style.backgroundSize = "cover";
        document.body.style.backgroundAttachment = "fixed";
    } else {
        document.body.style.background = '';
    }
};

const toggleSidebar = () => {
    sidebar.classList.toggle("active");
    sidebarOverlay.classList.toggle("active");
};

const openModal = () => {
    modalOverlay.classList.add("active");
    toggleSidebar();
};

const openThemeModal = () => {
    themeModalOverlay.classList.add("active");
    toggleSidebar();
};

const openEqModal = () => {
    eqModalOverlay.classList.add("active");
    toggleSidebar();
};

const openAboutModal = () => {
    aboutModalOverlay.classList.add("active");
    toggleSidebar();
};

const openEffectsModal = () => {
    effectsModalOverlay.classList.add("active");
    toggleSidebar();
};

const openLibModal = () => {
    libTotalTracks.textContent = playlist.length;
    libTotalStreams.textContent = audio.src && currentIndex === -1 ? 1 : 0;
    
    libHistoryList.innerHTML = recentlyPlayed.length === 0 ? 
        `<li class="playlist-item" style="justify-content: center; opacity: 0.5;">No history yet</li>` :
        recentlyPlayed.map(name => `<li class="playlist-item"><span>${name}</span><i class="fa-solid fa-clock-rotate-left"></i></li>`).join("");
        
    libModalOverlay.classList.add("active");
};

const closeModal = () => {
    modalOverlay.classList.remove("active");
    themeModalOverlay.classList.remove("active");
    eqModalOverlay.classList.remove("active");
    aboutModalOverlay.classList.remove("active");
    libModalOverlay.classList.remove("active");
    effectsModalOverlay.classList.remove("active");
};

const toggleSearch = () => {
    const isVisible = searchOverlay.classList.contains("active");
    if (!isVisible) {
        searchOverlay.classList.add("active");
        setTimeout(() => searchInput.focus(), 300);
    } else {
        searchOverlay.classList.remove("active");
        searchInput.value = "";
        if (typeof radioResults !== 'undefined') radioResults.style.display = "none";
        if (typeof localResults !== 'undefined') localResults.style.display = "block"; // Reset to local
        renderPlaylist("");
    }
};

const setSleepTimer = (minutes) => {
    clearInterval(sleepInterval);
    timeLeft = minutes * 60;
    let fadeStarted = false;

    const update = () => {
        const m = Math.floor(timeLeft / 60); const s = timeLeft % 60;
        modalTimerDisplay.textContent = `Sleeping in ${m}:${s.toString().padStart(2, '0')}`;
        
        // --- 30 Second Gentle Fade Out ---
        if (timeLeft <= 30 && !fadeStarted && !audio.paused && typeof masterFadeNode !== 'undefined' && masterFadeNode) {
            fadeStarted = true;
            const now = audioContext.currentTime;
            masterFadeNode.gain.cancelScheduledValues(now);
            masterFadeNode.gain.setValueAtTime(masterFadeNode.gain.value, now);
            masterFadeNode.gain.exponentialRampToValueAtTime(0.001, now + timeLeft);
            console.log("Sleep Timer: Starting 30s final fade-out...");
        }
    };

    update();
    sleepInterval = setInterval(() => {
        timeLeft--; 
        update();
        if (timeLeft <= 0) { 
            clearInterval(sleepInterval);
            audio.pause();
            if (fallbackAudio) fallbackAudio.pause();
            
            modalTimerDisplay.textContent = "Shutting Down...";
            console.log("Sleep Timer: Time up. Exiting app.");
            
            // Give 1s to ensure audio is fully paused before exit
            setTimeout(() => {
                if (window.navigator && window.navigator.app && window.navigator.app.exitApp) {
                    window.navigator.app.exitApp();
                } else {
                    window.close(); // Fallback for browser testing
                }
            }, 1000);
        }
    }, 1000);
    timerBtns.forEach(btn => btn.classList.toggle("active", parseInt(btn.dataset.time) === minutes));
};

// --- HAPTIC FEEDBACK UX (Native Vibration) ---
document.addEventListener("click", (e) => {
    const t = e.target.closest("button, .tab-item, .playlist-item, .fa-solid, .theme-btn, .timer-btn, .switch");
    if (t && navigator.vibrate) {
        navigator.vibrate(15);
    }
}, { capture: true, passive: true });

let lastVibe = 0;
document.addEventListener("input", (e) => {
    if (e.target.tagName.toLowerCase() === "input" && e.target.type === "range") {
        const now = Date.now();
        if (now - lastVibe > 40) {
            if (navigator.vibrate) navigator.vibrate(5);
            lastVibe = now;
        }
    }
}, { capture: true, passive: true });
