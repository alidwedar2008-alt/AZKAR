# Rose Experience

A small Arabic dedication page with a procedural Three.js rose reveal.

## Run locally

1. Use Node.js 24 or newer.
2. Run npm install.
3. Run npm run dev.
4. Open the local address printed by Vite.

The rose is generated from custom petal and leaf geometry. Click it for a small particle burst, use the replay control to restart its growth, and turn the original ambient loop on or off with the music control.

## Deploy on Render

The included render.yaml configures a Render Static Site. Connect this project repository to Render and create a Blueprint from the repository. Render builds with npm ci && npm run build and publishes dist/.

You can also create a Static Site manually in the Render Dashboard with those same build and publish settings.

## Build and check

Run npm test to check the petal, leaf, and growth timeline code.
Run npm run build to create the production site in dist/.
