// --- globals.js ---
const audio = new Audio();
audio.crossOrigin = "anonymous";
const audio2 = new Audio();
audio2.crossOrigin = "anonymous";

// Visualization & Effects Nodes
let audioContext, analyser, source, source2;
let player1Gain, player2Gain;
let filters = [];
let delayNode, feedbackNode, echoGainNode, masterFadeNode;
let animationId;
let visMode = localStorage.getItem("ocatech-vismode") || "bars";

// Pointers & State
let activePlayer = 1; 
let primaryAudio = audio; 
let secondaryAudio = audio2; 
let isTransitioning = false;
let crossfadeDuration = parseInt(localStorage.getItem("ocatech-crossfade")) || 0;

// Music Metadata
let currentIndex = -1;
let playlist = [];
let isShuffle = false;
let repeatMode = 0; // 0: off, 1: one, 2: all
let currentArtist = "OcaTech Player";
let currentCover = "";
let recentlyPlayed = JSON.parse(localStorage.getItem("ocatech-history")) || [];

// Timer & Navigation
let sleepInterval = null;
let timeLeft = 0;

// Helper pointers
let currentCoverColor = [40, 40, 40];
let currentObjectURL = null;
let currentObjectURL2 = null;
let fallbackAudio = null;
let searchMode = "local"; // local or radio
