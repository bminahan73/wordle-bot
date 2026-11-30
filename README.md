# Wordle Bot

Mr. Roboto plays Wordle using an entropy-based strategy. The website is a static frontend and is designed to run on GitHub Pages without a Python API server.

## Static website

The GitHub Pages site uses:

- \`index.html\` — the website.
- \`wordlebot.js\` — the browser-based Wordle solver and UI.
- \`solutions.txt\` — the existing list of possible Wordle solutions.
- \`daily-solutions.json\` — a small rolling cache of daily answers, refreshed by GitHub Actions.

The browser runs the same highest-entropy guessing strategy as the original Python implementation. It calculates the feedback matrix locally, chooses guesses, and displays the result. The calculation is cached in the visitor's browser for that puzzle date.

A scheduled GitHub Actions workflow fetches the NYT daily puzzle data every six hours and commits the small JSON file. This avoids browser CORS restrictions and means no API server is required. The workflow also runs when it is first added to the \`main\` branch.

## Enable GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose branch **main** and folder **/(root)**.
4. Save. GitHub Pages will publish the root \`index.html\`.

The default site address will be:

\`https://bminahan73.github.io/wordle-bot/\`

The existing \`static/index.html\` path redirects to the root site for compatibility.

## Original Python solver

The original command-line solver remains in \`wordle_bot.py\`. Its word lists and algorithm are retained for local experimentation. The GitHub Pages website does not run Python, FastAPI, Docker, or the old \`main.py\` API.

## Historical algorithm stats

The original precomputed run reported:

\`\`\`text
Total solutions: 2309
Solved solutions: 2309
Solved percent: 100.0%
Average number of guesses: 3.67
First guess: 1
Second guess: 34
Third guess: 841
Fourth guess: 1286
Fifth guess: 144
Sixth guess: 3
\`\`\`

## License

See [LICENSE.txt](./LICENSE.txt).
