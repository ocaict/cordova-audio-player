// --- visualizer.js ---
let audioContext;
let analyser;
let source, source2;
let player1Gain, player2Gain;
let filters = [];
let delayNode, feedbackNode, echoGainNode, masterFadeNode;
const frequencies = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000];
let animationId;
let visMode = localStorage.getItem("ocatech-vismode") || "bars";

const initVisualizer = () => {
    if (audioContext) return;
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();
    source = audioContext.createMediaElementSource(audio);
    source2 = audioContext.createMediaElementSource(audio2);

    player1Gain = audioContext.createGain();
    player2Gain = audioContext.createGain();
    player1Gain.gain.value = 1;
    player2Gain.gain.value = 0;

    source.connect(player1Gain);
    source2.connect(player2Gain);
    
    // Create an internal merge node or just connect both to first filter
    const mergeInput = audioContext.createGain(); 
    player1Gain.connect(mergeInput);
    player2Gain.connect(mergeInput);

    let prevFilter = mergeInput;
    const currentEq = JSON.parse(localStorage.getItem("ocatech-eq")) || {};
    frequencies.forEach((freq, i) => {
        const filter = audioContext.createBiquadFilter();
        filter.type = "peaking";
        filter.frequency.value = freq;
        filter.Q.value = 1;
        filter.gain.value = currentEq[i] || 0;
        prevFilter.connect(filter);
        prevFilter = filter;
        filters.push(filter);
    });
    
    prevFilter.connect(analyser);
    masterFadeNode = audioContext.createGain();
    masterFadeNode.connect(audioContext.destination);
    analyser.connect(masterFadeNode);

    delayNode = audioContext.createDelay();
    feedbackNode = audioContext.createGain();
    echoGainNode = audioContext.createGain();

    delayNode.delayTime.value = parseFloat(echoDelay.value);
    feedbackNode.gain.value = parseFloat(echoFeedback.value);
    echoGainNode.gain.value = echoToggle.checked ? 0.5 : 0;

    analyser.connect(delayNode);
    delayNode.connect(feedbackNode);
    feedbackNode.connect(delayNode);
    delayNode.connect(echoGainNode);
    echoGainNode.connect(masterFadeNode);

    analyser.fftSize = 256;
    const draw = () => {
        animationId = requestAnimationFrame(draw);
        if ((audio.paused && audio2.paused) || document.hidden) return;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (visMode === "bars") {
            analyser.fftSize = 256;
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteFrequencyData(dataArray);
            const barWidth = (canvas.width / dataArray.length) * 2.5;
            let x = 0;
            for (let i = 0; i < dataArray.length; i++) {
                const barHeight = (dataArray[i] / 255) * canvas.height;
                const grad = ctx.createLinearGradient(0, canvas.height, 0, canvas.height - barHeight);
                grad.addColorStop(0, "rgba(0, 210, 255, 0.4)"); grad.addColorStop(1, "rgba(58, 123, 213, 1)");
                ctx.fillStyle = grad; ctx.fillRect(x, canvas.height - barHeight, barWidth - 2, barHeight);
                x += barWidth;
            }
        } else if (visMode === "wave") {
            analyser.fftSize = 2048;
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteTimeDomainData(dataArray);
            ctx.lineWidth = 2;
            ctx.strokeStyle = "rgba(0, 210, 255, 0.8)";
            ctx.beginPath();
            const sliceWidth = canvas.width * 1.0 / dataArray.length;
            let x = 0;
            for (let i = 0; i < dataArray.length; i++) {
                const v = dataArray[i] / 128.0;
                const y = v * canvas.height / 2;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
                x += sliceWidth;
            }
            ctx.lineTo(canvas.width, canvas.height / 2);
            ctx.stroke();
        } else if (visMode === "circle") {
            analyser.fftSize = 256;
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteFrequencyData(dataArray);
            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;
            const radius = Math.min(centerX, centerY) * 0.4;
            for (let i = 0; i < dataArray.length; i++) {
                if(i % 2 === 0) continue; // Skip every other frequency bin to make lines look cleaner
                const barHeight = (dataArray[i] / 255) * (radius * 1.5);
                const a = (i * Math.PI * 2) / (dataArray.length/2);
                const x1 = centerX + Math.cos(a) * radius;
                const y1 = centerY + Math.sin(a) * radius;
                const x2 = centerX + Math.cos(a) * (radius + barHeight);
                const y2 = centerY + Math.sin(a) * (radius + barHeight);
                ctx.strokeStyle = `currentColor`; 
                ctx.strokeStyle = `hsl(${(i/dataArray.length)*360}, 100%, 70%)`;
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
            }
        }
    };
    const resize = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; };
    window.addEventListener("resize", resize); resize(); draw();
};

const createEqBands = () => {
    eqBandsContainer.innerHTML = "";
    const savedEq = JSON.parse(localStorage.getItem("ocatech-eq")) || {};
    frequencies.forEach((freq, i) => {
        const band = document.createElement("div");
        band.className = "eq-band";
        const label = freq >= 1000 ? `${freq / 1000}k` : freq;
        band.innerHTML = `
            <span>${label}</span>
            <input type="range" class="eq-slider" min="-20" max="20" value="${savedEq[i] || 0}" step="0.1" data-index="${i}">
        `;
        eqBandsContainer.appendChild(band);
    });

    eqBandsContainer.addEventListener("input", (e) => {
        if (e.target.classList.contains("eq-slider")) {
            const index = e.target.dataset.index;
            const gain = e.target.value;
            if (filters[index]) filters[index].gain.value = gain;
            const curEq = JSON.parse(localStorage.getItem("ocatech-eq")) || {};
            curEq[index] = gain;
            localStorage.setItem("ocatech-eq", JSON.stringify(curEq));
        }
    });
};
