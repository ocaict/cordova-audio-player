// --- audio-engine.js ---
const formatTime = (s) => (isNaN(s) || s < 0) ? "00:00" : `${Math.floor(s / 60).toString().padStart(2, '0')}:${Math.floor(s % 60).toString().padStart(2, '0')}`;
let currentArtist = "OcaTech Player";
let currentCover = "";

const fadeAudioOut = (callback) => {
    if (typeof masterFadeNode !== 'undefined' && masterFadeNode && audioContext && !audio.paused && audio.src) {
        if (audioContext.state === 'suspended') audioContext.resume();
        const now = audioContext.currentTime;
        masterFadeNode.gain.cancelScheduledValues(now);
        masterFadeNode.gain.setValueAtTime(masterFadeNode.gain.value, now);
        masterFadeNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        setTimeout(() => { audio.pause(); if(callback) callback(); }, 300);
    } else {
        audio.pause(); if(callback) callback();
    }
};

const fadeAudioIn = () => {
    if (typeof masterFadeNode !== 'undefined' && masterFadeNode && audioContext) {
        if (audioContext.state === 'suspended') audioContext.resume();
        const now = audioContext.currentTime;
        masterFadeNode.gain.cancelScheduledValues(now);
        masterFadeNode.gain.setValueAtTime(0.01, now);
        masterFadeNode.gain.exponentialRampToValueAtTime(1, now + 0.5);
    }
    audio.play().catch(e => console.log(e));
};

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
    
    const executeSwitch = () => {
        const old = currentObjectURL; currentObjectURL = URL.createObjectURL(track.file);
        audio.src = currentObjectURL; fadeAudioIn();
        if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
    };

    if (typeof masterFadeNode !== 'undefined' && masterFadeNode && !audio.paused && audio.src) {
        fadeAudioOut(() => executeSwitch());
    } else {
        executeSwitch();
    }
    
    if (!recentlyPlayed.includes(track.name)) {
        recentlyPlayed.unshift(track.name);
        if (recentlyPlayed.length > 10) recentlyPlayed.pop();
        localStorage.setItem("ocatech-history", JSON.stringify(recentlyPlayed));
    }
    fileNameContainer.textContent = track.name;
    artistNameSpan.style.display = "none";
    coverArtImg.style.display = "none";
    if (currentCover && currentCover.startsWith("blob:")) URL.revokeObjectURL(currentCover);
    currentArtist = "OcaTech Player";
    currentCover = "";
    
    if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: track.name, artist: "OcaTech Player" });
        navigator.mediaSession.setActionHandler('play', () => fadeAudioIn());
        navigator.mediaSession.setActionHandler('pause', () => fadeAudioOut());
        navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
        navigator.mediaSession.setActionHandler('nexttrack', () => playNext());
    }

    if (window.jsmediatags) {
        window.jsmediatags.read(track.file, {
            onSuccess: function(tag) {
                const tags = tag.tags;
                if (tags.title) fileNameContainer.textContent = tags.title;
                if (tags.artist) {
                    currentArtist = tags.artist;
                    artistNameSpan.textContent = tags.artist;
                    artistNameSpan.style.display = "block";
                }
                if (tags.picture) {
                    const data = tags.picture.data;
                    const format = tags.picture.format;
                    const blob = new Blob([new Uint8Array(data)], { type: format });
                    currentCover = URL.createObjectURL(blob);
                    coverArtImg.src = currentCover;
                    coverArtImg.style.display = "block";
                    coverArtImg.onload = () => {
                        if (typeof getAverageColor === 'function') {
                            currentCoverColor = getAverageColor(coverArtImg);
                            if (typeof applyDynamicTheme === 'function') applyDynamicTheme(currentCoverColor);
                        }
                    };
                } else {
                    currentCoverColor = [40, 40, 40];
                    if (typeof applyDynamicTheme === 'function') applyDynamicTheme(currentCoverColor);
                }
                
                if ('mediaSession' in navigator) {
                    navigator.mediaSession.metadata = new MediaMetadata({
                        title: tags.title || track.name,
                        artist: tags.artist || "Unknown Artist",
                        artwork: currentCover ? [{ src: currentCover, sizes: '512x512', type: tags.picture.format }] : []
                    });
                }
                updateMusicControls(!audio.paused);
                renderPlaylist();
            },
            onError: function(error) { console.log("ID3 Error:", error); }
        });
    }

    renderPlaylist();
    updateControls();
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
        li.dataset.index = i;
        li.innerHTML = `
            <i class="fa-solid fa-grip-lines drag-handle" style="opacity:0.4; cursor:grab; padding: 4px 8px 4px 0; flex-shrink:0;" title="Drag to reorder"></i>
            <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${t.name}</span>
            <div class="playlist-item-actions">
                <i class="fa-solid ${i === currentIndex ? 'fa-volume-high' : 'fa-music'}"></i>
                <i class="fa-solid fa-xmark playlist-item-remove" title="Remove" aria-label="Remove track" role="button" tabindex="0" onclick="event.stopPropagation(); removeFromPlaylist(${i})"></i>
            </div>
        `;
        li.onclick = (e) => { if (!e.target.classList.contains('drag-handle') && !e.target.classList.contains('playlist-item-remove')) playTrack(i); };

        // --- Touch Drag & Drop ---
        const handle = li.querySelector('.drag-handle');
        let dragGhost = null;
        let startY = 0;
        let dragFromIndex = -1;
        let dropTargetIndex = -1;

        handle.addEventListener('touchstart', (e) => {
            e.stopPropagation();
            startY = e.touches[0].clientY;
            dragFromIndex = parseInt(li.dataset.index);

            dragGhost = li.cloneNode(true);
            dragGhost.style.cssText = `position:fixed; z-index:9999; width:${li.offsetWidth}px; left:${li.getBoundingClientRect().left}px; top:${li.getBoundingClientRect().top}px; opacity:0.85; pointer-events:none; box-shadow: 0 8px 24px rgba(0,0,0,0.5); border-radius: 10px; transform: scale(1.03); transition: top 0.05s;`;
            document.body.appendChild(dragGhost);
            li.style.opacity = '0.3';
        }, { passive: true });

        handle.addEventListener('touchmove', (e) => {
            if (!dragGhost) return;
            const touch = e.touches[0];
            const dy = touch.clientY - startY;
            dragGhost.style.top = `${dragGhost.getBoundingClientRect().top + dy}px`;
            startY = touch.clientY;

            // Highlight potential drop target
            const els = document.elementsFromPoint(touch.clientX, touch.clientY);
            const target = els.find(el => el.classList.contains('playlist-item') && el !== li);
            document.querySelectorAll('.playlist-item').forEach(el => el.style.borderTop = '');
            if (target) {
                dropTargetIndex = parseInt(target.dataset.index);
                target.style.borderTop = '2px solid rgba(0,180,255,0.8)';
            } else {
                dropTargetIndex = -1;
            }
        }, { passive: true });

        handle.addEventListener('touchend', () => {
            if (dragGhost) { dragGhost.remove(); dragGhost = null; }
            li.style.opacity = '';
            document.querySelectorAll('.playlist-item').forEach(el => el.style.borderTop = '');

            if (dropTargetIndex !== -1 && dropTargetIndex !== dragFromIndex) {
                const movedTrack = playlist.splice(dragFromIndex, 1)[0];
                const insertAt = dropTargetIndex > dragFromIndex ? dropTargetIndex - 1 : dropTargetIndex;
                playlist.splice(insertAt, 0, movedTrack);
                if (currentIndex === dragFromIndex) currentIndex = insertAt;
                else if (currentIndex > dragFromIndex && currentIndex <= insertAt) currentIndex--;
                else if (currentIndex < dragFromIndex && currentIndex >= insertAt) currentIndex++;
                renderPlaylist(filter);
            }
        });

        playlistItemsUl.appendChild(li);
    });
};

const updateMusicControls = (isPlaying) => {
    if (window.MusicControls && (playlist[currentIndex] || audio.src)) {
        const title = playlist[currentIndex] ? (fileNameContainer.textContent !== "OcaTech Player" ? fileNameContainer.textContent : playlist[currentIndex].name) : "Live Stream";
        MusicControls.create({
            track: title,
            artist: currentArtist,
            cover: currentCover,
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
                case 'music-controls-pause': (tgt === fallbackAudio) ? tgt.pause() : fadeAudioOut(); break;
                case 'music-controls-play': (tgt === fallbackAudio) ? tgt.play() : fadeAudioIn(); break;
                case 'music-controls-destroy': (tgt === fallbackAudio) ? tgt.pause() : fadeAudioOut(); MusicControls.destroy(); break;
                case 'music-controls-media-button-play-pause': tgt.paused ? ((tgt === fallbackAudio) ? tgt.play() : fadeAudioIn()) : ((tgt === fallbackAudio) ? tgt.pause() : fadeAudioOut()); break;
            }
        });
        MusicControls.listen();
    }
};
