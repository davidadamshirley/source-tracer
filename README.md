# Source Tracer

Explore where the parts of an everyday product may come from, then turn the findings into a 60-second Short.

[Live demo](https://davidadamshirley.github.io/source-tracer/)

![screenshot](docs/screenshot.png)

## Features

Three clearly marked bundled examples open without an API key. Leaflet world map with component confidence and source links. The lines end at a fixed example destination without requesting location. Copy or download a timed 60-second Short script.

Inspired by the YouTube channel [Hand to Source](https://www.youtube.com/@handtosource).

## Run locally

From the repository root, run:

```sh
python3 -m http.server
```

Open <http://localhost:8000/>. GitHub Pages can serve the repository root without a build step.

## Live mode and privacy

Enter your own xAI API key and choose a model. The default is `grok-4.7`. Live search uses `POST https://api.x.ai/v1/responses` with `web_search`. The no-search option uses `POST https://api.x.ai/v1/chat/completions` and labels answers “model knowledge (cutoff May 2026), not live.”

The app sends your key and prompt directly from your browser to api.x.ai. The key is held in memory by default. **Remember on this device** stores the key in this site's browser storage. Unchecking it clears the stored copy.

## Limitations

Product origins are plausible examples, and country centroids and map lines are approximate. Specific items require supplier or manufacturer disclosures. Production statistics do not identify the origin of a specific component. OpenStreetMap tiles and the Leaflet library require an internet connection.

## Licence

MIT © 2026 David Adam Shirley. See [LICENSE](LICENSE).
