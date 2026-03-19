// --- ui-modals.js ---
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
    searchOverlay.classList.toggle("active");
    if (searchOverlay.classList.contains("active")) {
        searchInput.focus();
    } else {
        searchInput.value = "";
        renderPlaylist();
    }
};

const setSleepTimer = (minutes) => {
    clearInterval(sleepInterval);
    timeLeft = minutes * 60;
    const update = () => {
        const m = Math.floor(timeLeft / 60); const s = timeLeft % 60;
        modalTimerDisplay.textContent = `Sleeping in ${m}:${s.toString().padStart(2, '0')}`;
    };
    update();
    sleepInterval = setInterval(() => {
        timeLeft--; update();
        if (timeLeft <= 0) { 
            audio.pause(); if (fallbackAudio) fallbackAudio.pause();
            clearInterval(sleepInterval); modalTimerDisplay.textContent = "Offline"; 
        }
    }, 1000);
    timerBtns.forEach(btn => btn.classList.toggle("active", parseInt(btn.dataset.time) === minutes));
};
