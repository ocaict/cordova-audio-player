// --- audio-engine.js ---
const formatTime = (s) => (isNaN(s) || s < 0) ? "00:00" : `${Math.floor(s / 60).toString().padStart(2, '0')}:${Math.floor(s % 60).toString().padStart(2, '0')}`;

const setupFallbackAudio = () => {
    if (!fallbackAudio) {
        fallbackAudio = new Audio();
        fallbackAudio.addEventListener("playing", () => {
            playPauseBtn.innerHTML = `<i class="fa-solid fa-pause"></i>`;
            playPauseBtn.classList.add("playing");
            if (typeof updateMusicControls === 'function') updateMusicControls(true);
        });
        fallbackAudio.addEventListener("pause", () => {
            playPauseBtn.innerHTML = `<i class="fa-solid fa-play"></i>`;
            playPauseBtn.classList.remove("playing");
            if (window.MusicControls) MusicControls.updateIsPlaying(false);
        });
        fallbackAudio.addEventListener("timeupdate", () => {
            if (fallbackAudio.duration) { 
                progressBar.value = (fallbackAudio.currentTime / fallbackAudio.duration) * 100;
                currentTimeSpan.textContent = formatTime(fallbackAudio.currentTime);
            }
        });
        fallbackAudio.addEventListener("loadedmetadata", () => durationSpan.textContent = formatTime(fallbackAudio.duration));
        fallbackAudio.addEventListener("ended", () => {
            if (repeatMode === 1) { fallbackAudio.currentTime = 0; fallbackAudio.play(); } 
            else { playNext(); }
        });
    }
};

const playTrack = (index) => {
    if (fallbackAudio) { fallbackAudio.pause(); fallbackAudio.src = ""; }
    if (index < 0 || index >= playlist.length) return;
    if (!audioContext) initVisualizer();
    if (audioContext.state === 'suspended') audioContext.resume();

    currentIndex = index; const track = playlist[index];
    const old = currentObjectURL; currentObjectURL = URL.createObjectURL(track.file);
    audio.src = currentObjectURL; audio.play().catch(e => console.log(e));
    if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
    
    if (!recentlyPlayed.includes(track.name)) {
        recentlyPlayed.unshift(track.name);
        if (recentlyPlayed.length > 10) recentlyPlayed.pop();
        localStorage.setItem("ocatech-history", JSON.stringify(recentlyPlayed));
    }
    
    fileNameContainer.textContent = track.name;
    renderPlaylist();
    updateControls();
    
    if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: track.name, artist: "OcaTech Player" });
        navigator.mediaSession.setActionHandler('play', () => audio.play());
        navigator.mediaSession.setActionHandler('pause', () => audio.pause());
        navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
        navigator.mediaSession.setActionHandler('nexttrack', () => playNext());
    }
};

const playNext = () => {
    if (playlist.length === 0) return;
    if (isShuffle) {
        let next;
        do { next = Math.floor(Math.random() * playlist.length); } while (next === currentIndex && playlist.length > 1);
        playTrack(next);
    } else {
        currentIndex < playlist.length - 1 ? playTrack(currentIndex + 1) : (repeatMode === 2 ? playTrack(0) : null);
    }
};

const playPrev = () => {
    if (playlist.length === 0) return;
    if (isShuffle) {
        let prev;
        do { prev = Math.floor(Math.random() * playlist.length); } while (prev === currentIndex && playlist.length > 1);
        playTrack(prev);
    } else {
        currentIndex > 0 ? playTrack(currentIndex - 1) : (repeatMode === 2 ? playTrack(playlist.length - 1) : null);
    }
};

const removeFromPlaylist = (index) => {
    playlist.splice(index, 1);
    if (index === currentIndex) {
        audio.pause();
        audio.src = "";
        currentIndex = -1;
        fileNameContainer.textContent = "OcaTech Player";
    } else if (index < currentIndex) {
        currentIndex--;
    }
    renderPlaylist();
    updateControls();
};

const updateControls = () => {
    prevBtn.disabled = playlist.length <= 1;
    nextBtn.disabled = playlist.length <= 1;
};

const renderPlaylist = (filter = "") => {
    playlistItemsUl.innerHTML = "";
    const filtered = playlist.filter(t => t.name.toLowerCase().includes(filter.toLowerCase()));
    
    if (filtered.length === 0 && playlist.length > 0) {
        playlistItemsUl.innerHTML = `<li class="playlist-item" style="justify-content: center; opacity: 0.5;">No results found</li>`;
        return;
    }

    filtered.forEach((t) => {
        const i = playlist.indexOf(t);
        const li = document.createElement("li");
        li.className = `playlist-item ${i === currentIndex ? 'active' : ''}`;
        li.setAttribute("role", "button");
        li.setAttribute("tabindex", "0");
        li.setAttribute("aria-label", `Play track: ${t.name}`);
        li.innerHTML = `
            <span>${t.name}</span>
            <div class="playlist-item-actions">
                <i class="fa-solid ${i === currentIndex ? 'fa-volume-high' : 'fa-music'}"></i>
                <i class="fa-solid fa-xmark playlist-item-remove" title="Remove" aria-label="Remove track" role="button" tabindex="0" onclick="event.stopPropagation(); removeFromPlaylist(${i})"></i>
            </div>
        `;
        li.onclick = () => playTrack(i);
        playlistItemsUl.appendChild(li);
    });
};

const updateMusicControls = (isPlaying) => {
    if (window.MusicControls && (playlist[currentIndex] || audio.src)) {
        const title = playlist[currentIndex] ? playlist[currentIndex].name : "Live Stream";
        MusicControls.create({
            track: title,
            artist: "OcaTech Player",
            isPlaying: isPlaying,
            dismissable: true,
            hasPrev: playlist.length > 1,
            hasNext: playlist.length > 1,
            hasClose: true
        }, () => {}, () => {});

        MusicControls.subscribe((action) => {
            const message = JSON.parse(action).message;
            const tgt = (fallbackAudio && fallbackAudio.src) ? fallbackAudio : audio;
            switch(message) {
                case 'music-controls-next': playNext(); break;
                case 'music-controls-previous': playPrev(); break;
                case 'music-controls-pause': tgt.pause(); break;
                case 'music-controls-play': tgt.play(); break;
                case 'music-controls-destroy': tgt.pause(); MusicControls.destroy(); break;
                case 'music-controls-media-button-play-pause': tgt.paused ? tgt.play() : tgt.pause(); break;
            }
        });
        MusicControls.listen();
    }
};
