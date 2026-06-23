document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const audio = document.getElementById('audio-element');
    const playBtn = document.getElementById('play-btn');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const progressBar = document.getElementById('progress-bar');
    const volumeBar = document.getElementById('volume-bar');
    const volumeIcon = document.getElementById('volume-icon');
    const currentTimeEl = document.getElementById('current-time');
    const totalDurationEl = document.getElementById('total-duration');
    
    const fileUpload = document.getElementById('file-upload');
    const playlistEl = document.getElementById('playlist');
    const trackCountEl = document.getElementById('track-count');
    const searchInput = document.getElementById('search-input');
    
    const currentTitleEl = document.getElementById('current-title');
    const currentArtistEl = document.getElementById('current-artist');
    const albumArt = document.querySelector('.album-art');
    const themeToggle = document.getElementById('theme-toggle');

    // State
    let playlist = [];
    let currentTrackIndex = 0;
    let isPlaying = false;

    // Theme Toggle
    themeToggle.addEventListener('click', () => {
        const body = document.body;
        const icon = themeToggle.querySelector('i');
        if (body.classList.contains('dark-mode')) {
            body.classList.remove('dark-mode');
            body.classList.add('light-mode');
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        } else {
            body.classList.remove('light-mode');
            body.classList.add('dark-mode');
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        }
    });

    // File Upload Handler
    fileUpload.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        files.forEach(file => {
            if (file.type.startsWith('audio/')) {
                // Remove extension for title
                const nameParts = file.name.split('.');
                nameParts.pop(); // remove extension
                const title = nameParts.join('.') || 'Unknown Title';

                // Simple heuristic for artist/title split (e.g. "Artist - Title")
                let artist = 'Local File';
                let parsedTitle = title;
                if (title.includes(' - ')) {
                    const parts = title.split(' - ');
                    artist = parts[0].trim();
                    parsedTitle = parts.slice(1).join(' - ').trim();
                } else if (title.includes('-')) {
                    const parts = title.split('-');
                    artist = parts[0].trim();
                    parsedTitle = parts.slice(1).join('-').trim();
                }

                playlist.push({
                    file: file,
                    title: parsedTitle,
                    artist: artist,
                    url: URL.createObjectURL(file)
                });
            }
        });

        renderPlaylist(searchInput.value);
        
        // If it's the first batch of uploads and no track is loaded, load the first track
        if (playlist.length > 0 && audio.src === '') {
            loadTrack(0);
        }
    });

    // Render Playlist
    function renderPlaylist(filterText = '') {
        playlistEl.innerHTML = '';
        trackCountEl.textContent = `${playlist.length} track${playlist.length !== 1 ? 's' : ''}`;

        if (playlist.length === 0) {
            playlistEl.innerHTML = '<li class="empty-state">Upload some music to get started</li>';
            return;
        }

        const filteredList = playlist.map((track, index) => ({ ...track, originalIndex: index }))
            .filter(track => 
                track.title.toLowerCase().includes(filterText.toLowerCase()) || 
                track.artist.toLowerCase().includes(filterText.toLowerCase())
            );

        if (filteredList.length === 0) {
            playlistEl.innerHTML = '<li class="empty-state">No matching tracks found</li>';
            return;
        }

        filteredList.forEach(track => {
            const li = document.createElement('li');
            li.className = `track-item ${currentTrackIndex === track.originalIndex ? 'active' : ''}`;
            li.innerHTML = `
                <div class="track-icon">
                    <i class="fa-solid fa-music"></i>
                </div>
                <div class="track-details">
                    <div class="track-name">${track.title}</div>
                    <div class="track-artist">${track.artist}</div>
                </div>
            `;
            li.addEventListener('click', () => loadTrack(track.originalIndex));
            playlistEl.appendChild(li);
        });
    }

    // Search functionality
    searchInput.addEventListener('input', (e) => {
        renderPlaylist(e.target.value);
    });

    // Load Track
    function loadTrack(index) {
        if (index < 0 || index >= playlist.length) return;
        
        currentTrackIndex = index;
        const track = playlist[index];
        
        audio.src = track.url;
        currentTitleEl.textContent = track.title;
        currentArtistEl.textContent = track.artist;
        
        renderPlaylist(searchInput.value); // Re-render to update active state
        
        // Start playing automatically if we loaded a track via click or it was already playing
        // If it's the first track loaded during initial upload, don't autoplay unless we want to. Let's autoplay for better UX.
        // Wait, most browsers block autoplay without interaction, but since it's triggered by a click/upload event, it might work. Let's just call togglePlay().
        isPlaying = false; // Reset so togglePlay works correctly
        audio.play().then(() => {
            isPlaying = true;
            playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
            albumArt.classList.add('playing');
        }).catch((err) => {
            // Autoplay prevented
            isPlaying = false;
            playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            albumArt.classList.remove('playing');
        });
    }

    // Play/Pause
    function togglePlay() {
        if (playlist.length === 0) return;
        
        if (audio.paused) {
            audio.play().then(() => {
                isPlaying = true;
                playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
                albumArt.classList.add('playing');
            }).catch(e => console.error("Playback failed:", e));
        } else {
            audio.pause();
            isPlaying = false;
            playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            albumArt.classList.remove('playing');
        }
    }

    playBtn.addEventListener('click', togglePlay);

    // Prev/Next
    function prevTrack() {
        if (playlist.length === 0) return;
        if (currentTrackIndex > 0) {
            loadTrack(currentTrackIndex - 1);
        } else {
            loadTrack(playlist.length - 1); // Loop to end
        }
    }

    function nextTrack() {
        if (playlist.length === 0) return;
        if (currentTrackIndex < playlist.length - 1) {
            loadTrack(currentTrackIndex + 1);
        } else {
            loadTrack(0); // Loop to start
        }
    }

    prevBtn.addEventListener('click', prevTrack);
    nextBtn.addEventListener('click', nextTrack);

    // Audio Event Listeners
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', nextTrack);
    audio.addEventListener('loadedmetadata', () => {
        totalDurationEl.textContent = formatTime(audio.duration);
        progressBar.max = audio.duration;
    });

    // Progress Bar
    function updateProgress() {
        const { duration, currentTime } = audio;
        if (isNaN(duration)) return;
        
        progressBar.value = currentTime;
        currentTimeEl.textContent = formatTime(currentTime);
    }

    progressBar.addEventListener('input', (e) => {
        audio.currentTime = e.target.value;
    });

    // Volume Control
    volumeBar.addEventListener('input', (e) => {
        const volume = e.target.value / 100;
        audio.volume = volume;
        updateVolumeIcon(volume);
    });

    function updateVolumeIcon(volume) {
        volumeIcon.className = '';
        if (volume > 0.5) {
            volumeIcon.className = 'fa-solid fa-volume-high';
        } else if (volume > 0) {
            volumeIcon.className = 'fa-solid fa-volume-low';
        } else {
            volumeIcon.className = 'fa-solid fa-volume-xmark';
        }
    }

    // Set initial volume
    audio.volume = volumeBar.value / 100;

    // Utility: Format Time
    function formatTime(seconds) {
        if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
});
