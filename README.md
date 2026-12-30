# Rose Experience

A small Arabic dedication page with a procedural Three.js rose reveal.

## Run locally

1. Use Node.js 24 or newer.
2. Run npm install.
3. Run npm run dev.
4. Open the local address printed by Vite.

The silent reveal runs for ten seconds: five procedural roses grow and bloom at different sizes, a heart is drawn after them, and the name أذكار appears with a floral texture. Click a rose for a small particle burst or use the replay control to restart the sequence.

## Deploy on Render

The included render.yaml configures a Render Static Site. Connect this project repository to Render and create a Blueprint from the repository. Render builds with npm ci && npm run build and publishes dist/.

You can also create a Static Site manually in the Render Dashboard with those same build and publish settings.

## Build and check

Run npm test to check the petal, leaf, and growth timeline code.
Run npm run build to create the production site in dist/.
