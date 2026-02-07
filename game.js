let data = {};
let speakers = [];
let target = null;
let attempts = 8;


//load quotes json to set proper question and answer
fetch("res/quotes/quotes.json")
  .then(r => r.json())
  .then(json => {
    data = json;
    speakers = Object.keys(data);
    target = getDailyTarget(data);

    //set question line
    document.getElementById("question").innerText = target.line;
    //then start the game
    initGame();
  });

// get date to make it a daily -dle game
function getDailyTarget(data) {
    const today = new Date().toISOString().slice(0, 10);
    const saved = JSON.parse(localStorage.getItem("dailyTarget"));

    if (saved && saved.date === today) {
        const speaker = saved.speaker;
        const lineIndex = saved.lineIndex;
        return { speaker, line: data[speaker][lineIndex] };
    }

    const speaker = speakers[Math.floor(Math.random() * speakers.length)];
    const lines = data[speaker];
    const lineIndex = Math.floor(Math.random() * lines.length);

    localStorage.setItem("dailyTarget", JSON.stringify({
        date: today,
        speaker: speaker,
        lineIndex: lineIndex
    }));

    return { speaker, line: lines[lineIndex] };
}




//actual game logic
function initGame() {

    let attemptLog = [];
    let validSuggestions = [];

    // fuzzy search alg
    function levenshtein(a, b) {
        const matrix = [];
        const lenA = a.length;
        const lenB = b.length;

        for (let i = 0; i <= lenA; i++) matrix[i] = [i];
        for (let j = 0; j <= lenB; j++) matrix[0][j] = j;

        for (let i = 1; i <= lenA; i++) {
            for (let j = 1; j <= lenB; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                matrix[i][j] = Math.min(
                    matrix[i - 1][j] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j - 1] + cost
                );
            }
        }
        return matrix[lenA][lenB];
    }

    // live search
    document.getElementById("guess").addEventListener("input", function() {
        const val = this.value.toLowerCase();
        const resultsContainer = document.getElementById("results");
        resultsContainer.innerHTML = "";

        const results = speakers.filter(name => {
        const speaker = name.toLowerCase();

        if (speaker.startsWith(val)) return true;
        if (val.length >= 3 && speaker.includes(val)) return true;

        return levenshtein(val, speaker) <= 2;
    });


        validSuggestions = results.map(r => r.toLowerCase());

        if (results.length === 0) return;

        //only shop the top 5 results
        results.slice(0, 5).forEach(name => {
            const el = document.createElement("div");
            el.className = "suggestion";
            el.innerText = name;

            el.addEventListener("click", () => {
                document.getElementById("guess").value = name;
                resultsContainer.innerHTML = "";
            });

            resultsContainer.appendChild(el);
        });

    });

    // check answer logic
    document.getElementById("guess").addEventListener("keydown", function(e) {
        if (e.key !== "Enter") return;

        const guess = this.value.trim();

        if (!validSuggestions.includes(guess.toLowerCase())) {
            return;
        }

        const button = document.getElementById("submitGuess");
        button.classList.add("active");
        setTimeout(() => button.classList.remove("active"), 150);

        attempts--;
        attemptLog.push(guess);

        const history = document.getElementById("attempt-history");
        history.innerHTML = "";
        attemptLog.forEach((entry, index) => {
            const line = document.createElement("div");
            line.className = "attempt-line";
            line.innerText = `Attempt ${index + 1}: ${entry}`;
            history.appendChild(line);
        });

        const info = document.getElementById("attempt-info");
        const input = document.getElementById("guess");

        // correct guess handling
        if (guess.toLowerCase() === target.speaker.toLowerCase()) {
            flashOverlay("success");
            info.innerText = `Correct! The solution is: ${target.speaker}`;
            info.classList.add("flash-correct");
            setTimeout(() => info.classList.remove("flash-correct"), 600);

            input.disabled = true;
            button.disabled = true;
            return;
        }

        // wrong guess but attempts left
        if (attempts > 0) {
            flashOverlay("failure");
            info.innerText = `Wrong! You have ${attempts} attempts left.`;
            info.classList.add("flash-wrong");
            setTimeout(() => info.classList.remove("flash-wrong"), 600);
            return;
        }

        // no guesses left, game over
        flashOverlay("failure");
        info.innerText = `No attempts left! The correct answer was: ${target.speaker}`;
        info.classList.add("flash-wrong");
        setTimeout(() => info.classList.remove("flash-wrong"), 600);

        input.disabled = true;
        button.disabled = true;
    });

    // enter to guess
    document.getElementById("submitGuess").addEventListener("click", function() {
        const input = document.getElementById("guess");
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    });
}

// correct or wrong overlay flash anim
function flashOverlay(type) {
    const success = document.getElementById("successOverlay");
    const failure = document.getElementById("failureOverlay");

    if (type === "success") {
        success.classList.add("show");
        setTimeout(() => success.classList.remove("show"), 300);
    } else {
        failure.classList.add("show");
        setTimeout(() => failure.classList.remove("show"), 300);
    }
}
