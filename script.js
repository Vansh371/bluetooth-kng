/* =========================================
   BLUETOOTH KING — CLEAN JAVASCRIPT
========================================= */

let youtubePlayer = null;
let progressTimer = null;
let currentIndex = 0;
let isPlaying = false;


/* =========================================
   SONG DATA
   Only embed-safe videos — tested manually.
   Add more here once new ones are confirmed.
========================================= */

const songs = [
    { title: "Kalaastar",     videoId: "5oExKMYIE9U" },
    { title: "Achko Machko",  videoId: "HGCYdZUfSWk" },
    { title: "Bebo",          videoId: "fB15QJmX7GM" }
];


/* =========================================
   YOUTUBE API
========================================= */

function loadYouTubeAPI() {
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
}

loadYouTubeAPI();

function onYouTubeIframeAPIReady() {

    youtubePlayer = new YT.Player("youtubePlayer", {

        width: "300",
        height: "300",

        playerVars: {
            playsinline: 1,
            controls: 0,
            rel: 0,
            origin: window.location.origin
        },

        events: {

            onReady: function () {
                console.log("Bluetooth King player ready");
                renderPlaylist();
            },

            onStateChange: function (event) {
                handleStateChange(event.data);
            },

            onError: function (event) {

                const errorMessages = {
                    2: "Invalid video ID",
                    5: "HTML5 player error",
                    100: "Video not found / removed",
                    101: "Embedding disabled by video owner",
                    150: "Embedding disabled by video owner"
                };

                console.error("YouTube player error:", event.data, "-", errorMessages[event.data] || "Unknown error");

                connectionText.textContent = "CAN'T PLAY THIS SONG";
                setPlayingState(false);
            }
        }
    });
}


/* =========================================
   ELEMENTS
========================================= */

const cassette        = document.getElementById("cassette");
const nowPlaying       = document.getElementById("nowPlaying");
const prevBtn           = document.getElementById("prevBtn");
const playPauseBtn      = document.getElementById("playPauseBtn");
const nextBtn           = document.getElementById("nextBtn");
const connectionText    = document.getElementById("connectionText");
const playlistBtn       = document.getElementById("playlistBtn");
const playlistOverlay   = document.getElementById("playlistOverlay");
const closePlaylist     = document.getElementById("closePlaylist");
const playlistList      = document.getElementById("playlistList");
const progressBar       = document.getElementById("progressBar");
const progressFill      = document.getElementById("progressFill");
const timeCurrent       = document.getElementById("timeCurrent");
const timeTotal         = document.getElementById("timeTotal");


/* =========================================
   RENDER PLAYLIST FROM songs[]
========================================= */

function renderPlaylist() {

    playlistList.innerHTML = "";

    songs.forEach(function (song, index) {

        const btn = document.createElement("button");
        btn.className = "playlist-song";
        btn.dataset.index = index;

        btn.innerHTML =
            "<span>" + String(index + 1).padStart(2, "0") + "</span>" +
            "<strong>" + song.title + "</strong>" +
            "<small></small>";

        btn.addEventListener("click", function () {
            playSong(index);
            playlistOverlay.classList.remove("show");
        });

        playlistList.appendChild(btn);
    });
}


/* =========================================
   FORMAT SECONDS -> M:SS
========================================= */

function formatTime(seconds) {
    seconds = Math.floor(seconds || 0);
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m + ":" + String(s).padStart(2, "0");
}


/* =========================================
   PLAY / PAUSE STATE
========================================= */

function setPlayingState(playing) {

    isPlaying = playing;

    cassette.classList.toggle("playing", playing);
    document.querySelector(".connection-dot").classList.toggle("live", playing);

    if (playing) {
        connectionText.textContent = "CONNECTED";
        playPauseBtn.textContent = "⏸";
        playPauseBtn.setAttribute("aria-label", "Pause");
        startProgressTimer();
    } else {
        playPauseBtn.textContent = "▶";
        playPauseBtn.setAttribute("aria-label", "Play");
        stopProgressTimer();
    }
}

function handleStateChange(state) {

    // 1 = playing, 2 = paused, 0 = ended
    if (state === 1) {
        setPlayingState(true);
    } else if (state === 2) {
        setPlayingState(false);
    } else if (state === 0) {
        // song ended — auto-advance
        playSong((currentIndex + 1) % songs.length);
    }
}


/* =========================================
   PLAY A SONG BY INDEX
========================================= */

function playSong(index) {

    if (!youtubePlayer || typeof youtubePlayer.loadVideoById !== "function") {
        connectionText.textContent = "LOADING PLAYER...";
        return;
    }

    const song = songs[index];
    if (!song) return;

    currentIndex = index;

    connectionText.textContent = "CONNECTING...";
    nowPlaying.textContent = song.title.toUpperCase();

    youtubePlayer.loadVideoById(song.videoId);

    highlightActiveSong();
}


/* =========================================
   TOGGLE PLAY / PAUSE ON MAIN BUTTON
========================================= */

if (playPauseBtn) {

    playPauseBtn.addEventListener("click", function () {

        if (!youtubePlayer || typeof youtubePlayer.getPlayerState !== "function") {
            playSong(0);
            return;
        }

        if (isPlaying) {
            youtubePlayer.pauseVideo();
        } else if (youtubePlayer.getPlayerState() === -1 || youtubePlayer.getPlayerState() === 5) {
            playSong(currentIndex);
        } else {
            youtubePlayer.playVideo();
        }

    });
}

if (prevBtn) {
    prevBtn.addEventListener("click", function () {
        playSong((currentIndex - 1 + songs.length) % songs.length);
    });
}

if (nextBtn) {
    nextBtn.addEventListener("click", function () {
        playSong((currentIndex + 1) % songs.length);
    });
}


/* =========================================
   PROGRESS BAR
========================================= */

function startProgressTimer() {

    stopProgressTimer();

    progressTimer = setInterval(function () {

        if (!youtubePlayer || typeof youtubePlayer.getCurrentTime !== "function") return;

        const current = youtubePlayer.getCurrentTime();
        const duration = youtubePlayer.getDuration();

        if (duration > 0) {
            progressFill.style.width = (current / duration) * 100 + "%";
        }

        timeCurrent.textContent = formatTime(current);
        timeTotal.textContent = formatTime(duration);

    }, 500);
}

function stopProgressTimer() {
    clearInterval(progressTimer);
}

if (progressBar) {

    progressBar.addEventListener("click", function (event) {

        if (!youtubePlayer || typeof youtubePlayer.getDuration !== "function") return;

        const rect = progressBar.getBoundingClientRect();
        const ratio = (event.clientX - rect.left) / rect.width;
        const duration = youtubePlayer.getDuration();

        youtubePlayer.seekTo(duration * ratio, true);
    });
}


/* =========================================
   HIGHLIGHT ACTIVE SONG IN PLAYLIST
========================================= */

function highlightActiveSong() {

    document.querySelectorAll(".playlist-song").forEach(function (el) {
        el.classList.toggle("active", Number(el.dataset.index) === currentIndex);
    });
}


/* =========================================
   OPEN / CLOSE PLAYLIST
========================================= */

if (playlistBtn) {
    playlistBtn.addEventListener("click", function () {
        playlistOverlay.classList.add("show");
    });
}

if (closePlaylist) {
    closePlaylist.addEventListener("click", function () {
        playlistOverlay.classList.remove("show");
    });
}

if (playlistOverlay) {
    playlistOverlay.addEventListener("click", function (event) {
        if (event.target === playlistOverlay) {
            playlistOverlay.classList.remove("show");
        }
    });
}

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        playlistOverlay.classList.remove("show");
    }
});