# Wordle Bot

Mr. Roboto plays Wordle using an entropy-based strategy. The website is a static frontend and is designed to run on GitHub Pages without a Python API server.

## Static website

The GitHub Pages site uses:

- `index.html` — the website.
- `wordlebot.js` — the browser-based Wordle solver and UI.
- `solutions.txt` — the existing list of possible Wordle solutions.
- `daily-solutions.json` — a small rolling cache of daily answers generated during deployment.

The browser runs the same highest-entropy guessing strategy as the original Python implementation. It calculates the feedback matrix locally, chooses guesses, and displays the result. The calculation is cached in the visitor's browser for that puzzle date.

GitHub Actions fetches the NYT daily puzzle data every six hours and deploys the static site with the updated JSON file. The data is generated during deployment rather than committed to the repository. This avoids browser CORS restrictions and means no API server is required.

## Enable GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. The workflow deploys automatically on pushes to `main`, every six hours, and when manually run from the Actions tab.

The default site address will be:

`https://bminahan73.github.io/wordle-bot/`

The existing `static/index.html` path redirects to the root site for compatibility.

## Original Python solver

The original command-line solver remains in `wordle_bot.py`. Its word lists and algorithm are retained for local experimentation. The GitHub Pages website does not run Python, FastAPI, Docker, or the old `main.py` API.

## Historical algorithm stats

The original precomputed run reported:

```text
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
```

## License

See [LICENSE.txt](./LICENSE.txt).
