document.addEventListener("DOMContentLoaded", function(event) {

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const waveformSelect = document.getElementById("waveform");
    const globalGain = audioCtx.createGain();
    globalGain.gain.setValueAtTime(0.8, audioCtx.currentTime);
    globalGain.connect(audioCtx.destination);

    const catContainer = document.getElementById("cat-container");

    const funnyCatGIFs = [
    "https://media.giphy.com/media/JIX9t2j0ZTN9S/giphy.gif",   // typing cat
    "https://media.giphy.com/media/mlvseq9yvZhba/giphy.gif",   // dancing cat
    "https://media.giphy.com/media/13borq7Zo2kulO/giphy.gif", // surprised cat
    "https://media.giphy.com/media/10dU7AN7xsi1I4/giphy.gif", // cat jump
    "https://media.giphy.com/media/3oriO0OEd9QIDdllqo/giphy.gif", // funny cat fall
    "https://media.giphy.com/media/VbnUQpnihPSIgIXuZv/giphy.gif", // crazy cat
    "https://media.giphy.com/media/12PA1eI8FBqEBa/giphy.gif", // crazy eyes
    ];
    const preloadedGIFs = {};

    funnyCatGIFs.forEach(url => {
    const img = new Image();
    img.src = url;
    preloadedGIFs[url] = img;
    });





    const keyboardFrequencyMap = {
    '90': 261.625565300598634,  //Z - C
    '83': 277.182630976872096, //S - C#
    '88': 293.664767917407560,  //X - D
    '68': 311.126983722080910, //D - D#
    '67': 329.627556912869929,  //C - E
    '86': 349.228231433003884,  //V - F
    '71': 369.994422711634398, //G - F#
    '66': 391.995435981749294,  //B - G
    '72': 415.304697579945138, //H - G#
    '78': 440.000000000000000,  //N - A
    '74': 466.163761518089916, //J - A#
    '77': 493.883301256124111,  //M - B
    '81': 523.251130601197269,  //Q - C
    '50': 554.365261953744192, //2 - C#
    '87': 587.329535834815120,  //W - D
    '51': 622.253967444161821, //3 - D#
    '69': 659.255113825739859,  //E - E
    '82': 698.456462866007768,  //R - F
    '53': 739.988845423268797, //5 - F#
    '84': 783.990871963498588,  //T - G
    '54': 830.609395159890277, //6 - G#
    '89': 880.000000000000000,  //Y - A
    '55': 932.327523036179832, //7 - A#
    '85': 987.766602512248223,  //U - B
    }
    const ATTACK_TIME = 0.02;
    const DECAY_TIME = 0.1;
    const SUSTAIN_LEVEL = 0.6;
    const RELEASE_TIME = 0.25;

    window.addEventListener('keydown', keyDown, false);
    window.addEventListener('keyup', keyUp, false);

    function highlightKey(key, active) {
        const keyDiv = document.querySelector(`.key[data-key='${key}']`);
        if(keyDiv) {
            if(active) keyDiv.classList.add("active");
            else keyDiv.classList.remove("active");
        }
    }

    function getFunnyCatGIFForKey(key) {
        const waveform = activeNotes[key]?.waveform || waveformSelect.value;// "sine" or "sawtooth"
        const hash = parseInt(key, 10) * (waveform === "sine" ? 1 : 3);
        const index = hash % funnyCatGIFs.length;
        return funnyCatGIFs[index];
    }      


    function spawnCatForKey(key) {
        const url = getFunnyCatGIFForKey(key);
        const img = preloadedGIFs[url].cloneNode();
        img.className = "cat";
        img.style.left = Math.random() * (window.innerWidth - 150) + "px";
        img.style.top = Math.random() * (window.innerHeight - 150) + "px";
        img.style.width = "150px";
        img.style.transform = `rotate(${Math.random() * 20 - 10}deg)`;

        catContainer.appendChild(img);

        setTimeout(() => img.remove(), 5000);
    }





    function rebalanceGains() {
        const numNotes = Object.keys(activeNotes).length;
        if (numNotes === 0) return;

        const perNoteGain = 1 / numNotes;

        Object.values(activeNotes).forEach(({ gainNode }) => {
            gainNode.gain.setTargetAtTime(
            perNoteGain * SUSTAIN_LEVEL,
            audioCtx.currentTime,
            0.01
            );
        });
    }

    const activeNotes = {};
    function keyDown(event) {
        const key = (event.detail || event.which).toString();
        if (keyboardFrequencyMap[key] && !activeNotes[key]) {
            highlightKey(key, true);
        playNote(key);
        document.body.style.backgroundColor =
            `hsl(${Math.random() * 360}, 70%, 85%)`;
        spawnCatForKey(key);
        }
    }

    function keyUp(event) {
        const key = (event.detail || event.which).toString();
        if (keyboardFrequencyMap[key] && activeNotes[key]) {
            highlightKey(key, false);
            const { osc, gainNode } = activeNotes[key];
            gainNode.gain.cancelScheduledValues(audioCtx.currentTime);
            gainNode.gain.setTargetAtTime(0.0001, audioCtx.currentTime, RELEASE_TIME / 3);
            gainNode.gain.linearRampToValueAtTime(
                0,
                audioCtx.currentTime + RELEASE_TIME
            );
            osc.stop(audioCtx.currentTime + RELEASE_TIME);
            delete activeNotes[key];
            rebalanceGains();
        }
    }


    function playNote(key) {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.frequency.setValueAtTime(keyboardFrequencyMap[key], audioCtx.currentTime)
        // osc.type = 'sine' //choose your favorite waveform
        const waveform = waveformSelect.value; 
        osc.type = waveform;

        // ADSR envelope
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime); 
        gainNode.gain.linearRampToValueAtTime(
            0.0001,
            audioCtx.currentTime + 0.005
        );
        gainNode.gain.exponentialRampToValueAtTime(1.0,  audioCtx.currentTime + ATTACK_TIME); // Attack
        gainNode.gain.exponentialRampToValueAtTime(
            SUSTAIN_LEVEL,
             audioCtx.currentTime + ATTACK_TIME + DECAY_TIME
        ); // Decay → Sustain

        osc.connect(gainNode).connect(globalGain);
        osc.start();
        activeNotes[key] = { osc, gainNode, waveform };
        rebalanceGains();
    }

})
