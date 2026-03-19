// --- audio-engine.js ---
const formatTime = (s) => {
    if (isNaN(s) || s < 0) return "00:00";
    if (s === Infinity) return "LIVE";
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const fetchLyrics = async (artist, title) => {
    if (!artist || !title || artist === "OcaTech Player") return;
    lyricsContent.textContent = "";
    lyricsLoader.style.display = "flex";
    try {
        const res = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`);
        const data = await res.json();
        if (data.lyrics) {
            lyricsContent.textContent = data.lyrics;
        } else {
            lyricsContent.textContent = "Lyrics not found for this track.";
        }
    } catch (e) {
        lyricsContent.textContent = "Error fetching lyrics. Check connection.";
    } finally {
        lyricsLoader.style.display = "none";
    }
};

const toggleLyrics = () => {
    const isVisible = lyricsOverlay.style.display === "flex";
    lyricsOverlay.style.display = isVisible ? "none" : "flex";
    lyricsToggleBtn.classList.toggle("active", !isVisible);
};

const searchRadio = async (query) => {
    if (!query || query.length < 2) return;
    radioResults.innerHTML = `<div class="search-empty-state"><i class="fa-solid fa-spinner fa-spin"></i><p>Scanning global servers for "${query}"...</p></div>`;
    
    // Using the global DNS load-balancer for better reliability
    const apiUrl = `https://all.api.radio-browser.info/json/stations/search?name=${encodeURIComponent(query)}&limit=50&hidebroken=true&order=clickcount&reverse=true`;
    
    try {
        const res = await fetch(apiUrl);
        if (!res.ok) throw new Error("API Limit");
        const data = await res.json();
        renderRadioResults(data);
    } catch (e) {
        console.warn("Primary Server Failed, trying backup...", e);
        try {
            const backupRes = await fetch(apiUrl.replace("all.api", "de1.api"));
            const data = await backupRes.json();
            renderRadioResults(data);
        } catch (e2) {
            radioResults.innerHTML = `<div class="search-empty-state"><i class="fa-solid fa-circle-exclamation"></i><p>Connection issue. Use a VPN or check internet.</p></div>`;
        }
    }
};

const renderRadioResults = (stations) => {
    radioResults.innerHTML = "";
    if (stations.length === 0) {
        radioResults.innerHTML = `<div class="search-empty-state"><i class="fa-solid fa-face-frown"></i><p>No stations found for that search.</p></div>`;
        return;
    }
    stations.forEach(s => {
        const div = document.createElement("div");
        div.className = "playlist-item";
        div.style.marginBottom = "8px";
        
        // Upgrade favicon to https if possible
        const favicon = s.favicon ? s.favicon.replace("http://", "https://") : "";
        
        div.innerHTML = `
            <div style="width: 38px; height: 38px; background: rgba(255,255,255,0.05); border-radius: 8px; display: flex; align-items: center; justify-content: center; margin-right: 12px; flex-shrink: 0; overflow: hidden;">
                <img src="${favicon}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';" style="width: 100%; height: 100%; object-fit: cover;">
                <i class="fa-solid fa-tower-broadcast" style="display: none; opacity: 0.3;"></i>
            </div>
            <div style="flex: 1; overflow: hidden;">
                <p style="font-weight: 800; font-size: 0.85rem; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${s.name}</p>
                <p style="font-size: 0.7rem; opacity: 0.5; margin: 2px 0 0;">${s.country} • ${s.tags ? s.tags.split(',')[0] : 'Radio'}</p>
            </div>
            <i class="fa-solid fa-circle-play" style="color: var(--primary-color); font-size: 1.2rem;"></i>
        `;
        div.onclick = () => playRadioStream(s);
        radioResults.appendChild(div);
    });
};

const playRadioStream = (station) => {
    if (!audioContext) initVisualizer();
    if (audioContext.state === 'suspended') audioContext.resume();

    // Strategy: Prefer resolved URL, try to upgrade to https
    let streamUrl = station.url_resolved || station.url;
    if (streamUrl.startsWith("http://")) {
        console.log("Upgrading stream to HTTPS for security...");
        streamUrl = streamUrl.replace("http://", "https://");
    }

    fadeAudioOut(() => {
        primaryAudio.src = streamUrl;
        fileNameContainer.textContent = station.name;
        artistNameSpan.textContent = "Live from " + station.country;
        artistNameSpan.style.display = "block";
        coverArtImg.src = (station.favicon) ? station.favicon.replace("http://", "https://") : '';
        coverArtImg.style.display = station.favicon ? "block" : "none";
        currentIndex = -1;
        renderPlaylist();
        
        // Use a simpler play attempt for radio streams
        primaryAudio.play().then(() => {
            fadeAudioIn();
            toggleSearch();
        }).catch(err => {
            console.warn("HTTPS Play failed, attempting original URL...", err);
            // Fallback to original URL even if insecure (browser might still block it)
            primaryAudio.src = station.url_resolved || station.url;
            primaryAudio.play().catch(e => {
                alert("This stream is restricted (HTTP). Try a different station.");
            });
        });
    });
};


const fadeAudioOut = (callback) => {
    const tgt = primaryAudio;
    const gainNode = (tgt === audio) ? player1Gain : player2Gain;
    
    if (typeof audioContext !== 'undefined' && gainNode && !tgt.paused) {
        const now = audioContext.currentTime;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(gainNode.gain.value, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        setTimeout(() => { 
            tgt.pause(); 
            gainNode.gain.setValueAtTime(0, audioContext.currentTime);
            if(callback) callback(); 
        }, 400);
    } else {
        tgt.pause(); if(callback) callback();
    }
};

const fadeAudioIn = () => {
    const tgt = primaryAudio;
    const gainNode = (tgt === audio) ? player1Gain : player2Gain;

    if (typeof audioContext !== 'undefined' && gainNode) {
        if (audioContext.state === 'suspended') audioContext.resume();
        const now = audioContext.currentTime;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(0.001, now);
        gainNode.gain.exponentialRampToValueAtTime(1, now + 0.4);
    }
    tgt.play().catch(e => console.log("Play error:", e));
};

const setupPlayerListeners = (player) => {
    player.addEventListener("playing", () => {
        if (player !== primaryAudio) return;
        playPauseBtn.innerHTML = `<i class="fa-solid fa-pause"></i>`;
        playPauseBtn.classList.add("playing");
        updateMusicControls(true);
    });

    player.addEventListener("pause", () => {
        if (player !== primaryAudio) return;
        playPauseBtn.innerHTML = `<i class="fa-solid fa-play"></i>`;
        playPauseBtn.classList.remove("playing");
        if (window.MusicControls) MusicControls.updateIsPlaying(false);
    });

    player.addEventListener("timeupdate", () => {
        if (player !== primaryAudio) return;
        if (player.duration && player.duration !== Infinity) {
            progressBar.value = (player.currentTime / player.duration) * 100;
            currentTimeSpan.textContent = formatTime(player.currentTime);
            
            // --- Auto Crossfade Trigger ---
            if (crossfadeDuration > 0 && !isTransitioning && (player.duration - player.currentTime) <= crossfadeDuration) {
                console.log("Auto-triggering crossfade to next track...");
                playNext(true); // true means 'isCrossfade'
            }
        } else if (player.duration === Infinity) {
            progressBar.value = 100; // Visual "Live" fill
            currentTimeSpan.textContent = "LIVE";
        }
    });

    player.addEventListener("loadedmetadata", () => {
        if (player !== primaryAudio) return;
        durationSpan.textContent = formatTime(player.duration);
    });

    player.addEventListener("ended", () => {
        if (player !== primaryAudio) return;
        if (repeatMode === 1) {
            player.currentTime = 0;
            player.play();
        } else {
            playNext();
        }
    });
};

setupPlayerListeners(audio);
setupPlayerListeners(audio2);

const setupFallbackAudio = () => {
    if (!fallbackAudio) {
        fallbackAudio = new Audio();
        fallbackAudio.addEventListener("playing", () => {
            playPauseBtn.innerHTML = `<i class="fa-solid fa-pause"></i>`;
            playPauseBtn.classList.add("playing");
            updateMusicControls(true);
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

const playTrack = (index, isCrossfade = false) => {
    if (fallbackAudio) { fallbackAudio.pause(); fallbackAudio.src = ""; }
    if (index < 0 || index >= playlist.length) return;
    if (!audioContext) initVisualizer();
    if (audioContext.state === 'suspended') audioContext.resume();

    const track = playlist[index];
    const oldPrimary = primaryAudio;
    const oldSecondary = secondaryAudio;
    
    // Swap Roles
    if (isCrossfade || crossfadeDuration > 0) {
        isTransitioning = true;
        primaryAudio = oldSecondary;
        secondaryAudio = oldPrimary;
        activePlayer = (activePlayer === 1) ? 2 : 1;
    }

    currentIndex = index;
    const primaryGain = (primaryAudio === audio) ? player1Gain : player2Gain;
    const secondaryGain = (secondaryAudio === audio) ? player1Gain : player2Gain;

    const executeLoad = () => {
        const url = URL.createObjectURL(track.file);
        primaryAudio.src = url;
        
        if (isCrossfade && crossfadeDuration > 0) {
            // Start primary silently
            primaryGain.gain.setValueAtTime(0.001, audioContext.currentTime);
            primaryAudio.play().then(() => {
                const now = audioContext.currentTime;
                primaryGain.gain.exponentialRampToValueAtTime(1, now + crossfadeDuration);
                secondaryGain.gain.exponentialRampToValueAtTime(0.001, now + crossfadeDuration);
                
                setTimeout(() => {
                    secondaryAudio.pause();
                    secondaryAudio.src = "";
                    isTransitioning = false;
                }, crossfadeDuration * 1000 + 100);
            });
        } else {
            // Regular switch
            secondaryAudio.pause();
            secondaryAudio.src = "";
            primaryGain.gain.setValueAtTime(1, audioContext.currentTime);
            secondaryGain.gain.setValueAtTime(0, audioContext.currentTime);
            fadeAudioIn();
            isTransitioning = false;
        }
    };

    executeLoad();

    // UI & Metadata Updates
    if (!recentlyPlayed.includes(track.name)) {
        recentlyPlayed.unshift(track.name);
        if (recentlyPlayed.length > 20) recentlyPlayed.pop();
        localStorage.setItem("ocatech-history", JSON.stringify(recentlyPlayed));
    }
    fileNameContainer.textContent = track.name;
    artistNameSpan.style.display = "none";
    coverArtImg.style.display = "none";
    currentCover = "";
    currentArtist = "OcaTech Player";

    if (window.jsmediatags) {
        window.jsmediatags.read(track.file, {
            onSuccess: (tag) => {
                const tags = tag.tags;
                if (tags.title) fileNameContainer.textContent = tags.title;
                if (tags.artist) { currentArtist = tags.artist; artistNameSpan.textContent = tags.artist; artistNameSpan.style.display = "block"; }
                if (tags.picture) {
                    const blob = new Blob([new Uint8Array(tags.picture.data)], { type: tags.picture.format });
                    currentCover = URL.createObjectURL(blob);
                    coverArtImg.src = currentCover;
                    coverArtImg.style.display = "block";
                    coverArtImg.onload = () => { if (typeof getAverageColor === 'function') applyDynamicTheme(getAverageColor(coverArtImg)); };
                }
                const trackTitle = tags.title || track.name;
                const trackArtist = tags.artist || "Unknown";
                fetchLyrics(trackArtist, trackTitle);
                updateMusicControls(true);
            }
        });
    }
    renderPlaylist();
    updateControls();
};

const playNext = (isCrossfade = false) => {
    if (playlist.length === 0) return;
    let next;
    if (isShuffle) {
        do { next = Math.floor(Math.random() * playlist.length); } while (next === currentIndex && playlist.length > 1);
    } else {
        next = (currentIndex < playlist.length - 1) ? (currentIndex + 1) : (repeatMode === 2 ? 0 : null);
    }
    if (next !== null) playTrack(next, isCrossfade);
};

const playPrev = () => {
    if (playlist.length === 0) return;
    let prev;
    if (isShuffle) {
        do { prev = Math.floor(Math.random() * playlist.length); } while (prev === currentIndex && playlist.length > 1);
    } else {
        prev = (currentIndex > 0) ? (currentIndex - 1) : (repeatMode === 2 ? playlist.length - 1 : null);
    }
    if (prev !== null) playTrack(prev);
};

const removeFromPlaylist = (index) => {
    playlist.splice(index, 1);
    if (index === currentIndex) { primaryAudio.pause(); primaryAudio.src = ""; currentIndex = -1; }
    else if (index < currentIndex) currentIndex--;
    renderPlaylist(); updateControls();
};

const updateControls = () => { prevBtn.disabled = playlist.length <= 1; nextBtn.disabled = playlist.length <= 1; };
const renderPlaylist = (filter = "") => {
    const targetUl = (typeof searchMode !== 'undefined' && searchMode === "local" && filter) ? localResults : playlistItemsUl;
    if (!targetUl) return;
    targetUl.innerHTML = "";
    
    const filtered = playlist.filter(t => t.name.toLowerCase().includes(filter.toLowerCase()));
    
    if (filtered.length === 0 && playlist.length > 0) {
        targetUl.innerHTML = `<div class="search-empty-state"><i class="fa-solid fa-face-frown"></i><p>No matches found</p></div>`;
        return;
    }
    
    filtered.forEach((t) => {
        const i = playlist.indexOf(t);
        const li = document.createElement("li");
        li.className = "playlist-item" + (i === currentIndex ? " active" : "");
        li.dataset.index = i;
        li.draggable = true;
        
        li.innerHTML = `
            <i class="fa-solid fa-grip-lines drag-handle" style="opacity:0.4; cursor:grab; padding: 4px 8px 4px 0; flex-shrink:0;" title="Drag to reorder"></i>
            <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${t.name}</span>
            <div class="playlist-item-actions">
                <i class="fa-solid ${i === currentIndex ? 'fa-volume-high' : 'fa-music'}"></i>
                <i class="fa-solid fa-xmark playlist-item-remove" title="Remove" aria-label="Remove track" role="button" tabindex="0" onclick="event.stopPropagation(); removeFromPlaylist(${i})"></i>
            </div>
        `;

        li.onclick = (e) => { 
            if (!e.target.classList.contains('drag-handle') && 
                !e.target.classList.contains('playlist-item-remove')) {
                playTrack(i);
                if (filter) toggleSearch(); 
            }
        };
        const handle = li.querySelector('.drag-handle');
        if (handle) {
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

                const els = document.elementsFromPoint(touch.clientX, touch.clientY);
                const item = els.find(el => el.classList && el.classList.contains('playlist-item') && el !== dragGhost);
                
                document.querySelectorAll('.playlist-item').forEach(el => el.style.borderTop = '');
                if (item) {
                    item.style.borderTop = '2px solid var(--primary-color)';
                    dropTargetIndex = parseInt(item.dataset.index);
                } else {
                    dropTargetIndex = -1;
                }
            }, { passive: false });

            handle.addEventListener('touchend', () => {
                if (dragGhost) {
                    dragGhost.remove();
                    dragGhost = null;
                    li.style.opacity = '1';
                    document.querySelectorAll('.playlist-item').forEach(el => el.style.borderTop = '');
                    
                    if (dropTargetIndex !== -1 && dropTargetIndex !== dragFromIndex) {
                        const movedItem = playlist.splice(dragFromIndex, 1)[0];
                        playlist.splice(dropTargetIndex, 0, movedItem);
                        if (currentIndex === dragFromIndex) currentIndex = dropTargetIndex;
                        else if (dragFromIndex < currentIndex && dropTargetIndex >= currentIndex) currentIndex--;
                        else if (dragFromIndex > currentIndex && dropTargetIndex <= currentIndex) currentIndex++;
                        renderPlaylist();
                    }
                }
            });
        }

        targetUl.appendChild(li);
    });
};

const updateMusicControls = (isPlaying) => {
    if (window.MusicControls && (playlist[currentIndex] || primaryAudio.src)) {
        MusicControls.create({
            track: fileNameContainer.textContent,
            artist: currentArtist,
            cover: currentCover,
            isPlaying: isPlaying,
            dismissable: true,
            hasPrev: playlist.length > 1, hasNext: playlist.length > 1, hasClose: true
        }, () => {}, () => {});
        MusicControls.subscribe((action) => {
            const message = JSON.parse(action).message;
            switch(message) {
                case 'music-controls-next': playNext(); break;
                case 'music-controls-previous': playPrev(); break;
                case 'music-controls-pause': fadeAudioOut(); break;
                case 'music-controls-play': fadeAudioIn(); break;
                case 'music-controls-destroy': primaryAudio.pause(); MusicControls.destroy(); break;
            }
        });
        MusicControls.listen();
    }
};
