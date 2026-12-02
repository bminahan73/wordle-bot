(() => {
    "use strict";

    const MAX_GUESSES = 6;
    const DATA_FILE = "./daily-solutions.json";
    const WORD_LIST_FILE = "./solutions.txt";
    const elements = {};

    function getLocalDate() {
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        const parts = new Intl.DateTimeFormat("en-US", {
            timeZone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());
        const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
        return {
            date: values.year + "-" + values.month + "-" + values.day,
            timeZone
        };
    }

    function calculateFeedback(guess, answer, frequencies, pattern) {
        pattern.fill(0);
        for (let i = 0; i < 5; i++) frequencies[answer[i]] = 0;

        for (let i = 0; i < 5; i++) {
            if (guess[i] === answer[i]) pattern[i] = 2;
            else frequencies[answer[i]]++;
        }

        for (let i = 0; i < 5; i++) {
            if (pattern[i] === 2) continue;
            const letter = guess[i];
            if (frequencies[letter] > 0) {
                pattern[i] = 1;
                frequencies[letter]--;
            }
        }

        for (let i = 0; i < 5; i++) frequencies[answer[i]] = 0;

        return pattern[0] * 81 + pattern[1] * 27 + pattern[2] * 9 +
            pattern[3] * 3 + pattern[4];
    }

    function solveWordle(solution, words) {
        // The NYT can use a valid answer that is missing from our curated local
        // solution list. Include today's answer so it can still be evaluated
        // as a candidate and used as a guess if the bot narrows it down.
        if (!words.includes(solution)) {
            words = words.concat(solution);
        }

        const solutionIndex = words.indexOf(solution);
        const wordCount = words.length;
        const encodedWords = words.map(word =>
            Uint8Array.from(word, letter => letter.charCodeAt(0) - 97)
        );
        const feedbackMatrix = new Uint8Array(wordCount * wordCount);
        const frequencies = new Uint8Array(26);
        const pattern = new Uint8Array(5);

        for (let guessIndex = 0; guessIndex < wordCount; guessIndex++) {
            const rowOffset = guessIndex * wordCount;
            for (let answerIndex = 0; answerIndex < wordCount; answerIndex++) {
                feedbackMatrix[rowOffset + answerIndex] = calculateFeedback(
                    encodedWords[guessIndex], encodedWords[answerIndex], frequencies, pattern
                );
            }
        }

        const counts = new Uint16Array(243);
        function entropyForGuess(guessIndex, candidates) {
            counts.fill(0);
            const rowOffset = guessIndex * wordCount;
            for (let i = 0; i < candidates.length; i++) {
                counts[feedbackMatrix[rowOffset + candidates[i]]]++;
            }

            let entropy = 0;
            for (let i = 0; i < counts.length; i++) {
                const count = counts[i];
                if (count === 0) continue;
                const probability = count / candidates.length;
                entropy -= probability * Math.log2(probability);
            }
            return entropy;
        }

        let firstGuessIndex = 0;
        let bestEntropy = -1;
        const allCandidates = Array.from({ length: wordCount }, (_, index) => index);
        for (let guessIndex = 0; guessIndex < wordCount; guessIndex++) {
            const entropy = entropyForGuess(guessIndex, allCandidates);
            if (entropy > bestEntropy) {
                bestEntropy = entropy;
                firstGuessIndex = guessIndex;
            }
        }

        const attempts = [];
        let candidates = allCandidates;
        let solved = false;

        for (let turn = 0; turn < MAX_GUESSES; turn++) {
            let guessIndex;
            if (turn === 0) {
                guessIndex = firstGuessIndex;
            } else if (candidates.length === 1) {
                guessIndex = candidates[0];
            } else {
                guessIndex = 0;
                bestEntropy = -1;
                for (let candidateGuess = 0; candidateGuess < wordCount; candidateGuess++) {
                    const entropy = entropyForGuess(candidateGuess, candidates);
                    if (entropy > bestEntropy) {
                        bestEntropy = entropy;
                        guessIndex = candidateGuess;
                    }
                }
            }

            const feedback = feedbackMatrix[guessIndex * wordCount + solutionIndex];
            const states = [];
            for (let position = 0; position < 5; position++) {
                const placeValue = Math.pow(3, 4 - position);
                const state = Math.floor(feedback / placeValue) % 3;
                states.push(state === 2 ? "correct" : state === 1 ? "present" : "absent");
            }
            attempts.push({ word: words[guessIndex], states });

            if (feedback === 242) {
                solved = true;
                break;
            }

            const remaining = [];
            const rowOffset = guessIndex * wordCount;
            for (let i = 0; i < candidates.length; i++) {
                const candidate = candidates[i];
                if (feedbackMatrix[rowOffset + candidate] === feedback) remaining.push(candidate);
            }
            candidates = remaining;
            if (candidates.length === 0) break;
        }

        return { solution, solved, attempt: attempts };
    }

    function renderResults(result, date) {
        elements.solution.textContent = result.solution.toUpperCase();
        elements.solved.textContent = result.solved
            ? "YES! (" + result.attempt.length + " guesses)"
            : "NO 😢";

        elements.attempts.replaceChildren();
        result.attempt.forEach((guess, rowIndex) => {
            const row = document.createElement("li");
            row.setAttribute("aria-label", "Guess " + (rowIndex + 1) + ": " + guess.word);

            for (let position = 0; position < 5; position++) {
                const tile = document.createElement("span");
                tile.className = "letter-tile";
                tile.textContent = guess.word[position];
                tile.dataset.state = guess.states[position];
                tile.style.setProperty("--tile-delay", (rowIndex * 0.18 + position * 0.12) + "s");
                tile.setAttribute("aria-label", guess.word[position] + ": " + guess.states[position]);
                row.appendChild(tile);
            }

            elements.attempts.appendChild(row);
        });

        elements.status.textContent = "Results loaded for " + date + ".";
        elements.toggle.disabled = false;
    }

    function setupToggle() {
        let resultsVisible = false;

        function animateAttempts() {
            elements.attempts.querySelectorAll(".letter-tile").forEach(tile => {
                tile.style.animationPlayState = "running";
            });
        }

        elements.toggle.addEventListener("click", () => {
            resultsVisible = !resultsVisible;
            elements.results.style.display = resultsVisible ? "block" : "none";
            elements.toggle.innerHTML = resultsVisible
                ? 'Hide Results <span class="icon">▼</span>'
                : 'Show Results <span class="icon">▼</span>';
            elements.toggle.classList.toggle("active", resultsVisible);
            elements.toggle.setAttribute("aria-expanded", String(resultsVisible));
            elements.spoiler.style.display = resultsVisible ? "none" : "block";
            if (resultsVisible) animateAttempts();
        });
    }

    async function loadResults() {
        const localDate = getLocalDate();
        const date = localDate.date;
        elements.status.textContent = "Loading today's results...";
        elements.toggle.disabled = true;

        const responses = await Promise.all([
            fetch(DATA_FILE, { cache: "no-store" }),
            fetch(WORD_LIST_FILE)
        ]);
        const dailyResponse = responses[0];
        const wordsResponse = responses[1];

        if (!dailyResponse.ok) throw new Error("Could not load the daily Wordle data file.");
        if (!wordsResponse.ok) throw new Error("Could not load the Wordle solution list.");

        const dailySolutions = await dailyResponse.json();
        const solution = dailySolutions[date];
        if (!solution) {
            throw new Error(
                "Daily data for " + date + " is not available yet. The site refreshes its Wordle data automatically; please try again shortly."
            );
        }

        const words = (await wordsResponse.text())
            .split(/\r?\n/)
            .map(word => word.trim().toLowerCase())
            .filter(word => /^[a-z]{5}$/.test(word));

        const cacheKey = "wordle-bot:v3:" + date + ":" + solution;
        let result = null;
        try {
            const cached = localStorage.getItem(cacheKey);
            if (cached) result = JSON.parse(cached);
        } catch (_) {
            // Storage may be disabled; solving still works without it.
        }

        if (!result || !Array.isArray(result.attempt) ||
            !result.attempt.every(guess => guess && typeof guess.word === "string" &&
                Array.isArray(guess.states) && guess.states.length === 5)) {
            elements.status.textContent = "Calculating the bot's guesses...";
            await new Promise(resolve => setTimeout(resolve, 30));
            result = solveWordle(solution.toLowerCase(), words);
            try {
                localStorage.setItem(cacheKey, JSON.stringify(result));
            } catch (_) {
                // Ignore full or unavailable browser storage.
            }
        }

        renderResults(result, date);
        elements.status.title = "Your browser timezone: " + localDate.timeZone;
    }

    document.addEventListener("DOMContentLoaded", () => {
        elements.solution = document.getElementById("todays-solution");
        elements.solved = document.getElementById("todays-solved");
        elements.attempts = document.getElementById("todays-attempts");
        elements.toggle = document.getElementById("toggleResults");
        elements.results = document.getElementById("todays-results");
        elements.spoiler = document.querySelector(".spoiler-warning");
        elements.status = document.getElementById("loading-status");

        setupToggle();
        loadResults().catch(error => {
            console.error("Unable to load Wordle results:", error);
            elements.status.textContent = error.message || "Unable to load today's results.";
            elements.toggle.disabled = true;
        });
    });
})();