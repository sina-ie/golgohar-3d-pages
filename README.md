# Gol-Gohar public pages

This repository is a public, static copy of the three browser pages maintained
in the private `sina-ie/golgohar-3d` source repository.

## Open the pages

No account, installation, or authentication is needed. Open:

- [Public pages home](https://sina-ie.github.io/golgohar-3d-pages/)
- [Drone photogrammetry insight](https://sina-ie.github.io/golgohar-3d-pages/en/insights/what-is-drone-photogrammetry/)
- [Mine 3D map and aerial photo](https://sina-ie.github.io/golgohar-3d-pages/static/demos/mine-3d/index.html?lang=en)
- [Drone services](https://sina-ie.github.io/golgohar-3d-pages/en/services/#drone-services)

The home page contains links to all three pages. The 3D mine page includes
terrain controls, orthophoto tiles, contours, toe/crest overlays, and coordinate
readouts.

## Browser use

1. Open the [public pages home](https://sina-ie.github.io/golgohar-3d-pages/).
2. Select one of the three links.
3. For the 3D mine page, use the controls in the lower-left panel and drag the
   terrain to rotate it.

The pages use local CSS, JavaScript, fonts, images, and 3D data. An internet
connection is needed to load the GitHub Pages site, but the page assets are
served from this repository.

## Repository contents

- `index.html` is the public landing page.
- `en/insights/what-is-drone-photogrammetry/` contains the photogrammetry page.
- `static/demos/mine-3d/` contains the interactive mine 3D page and its data.
- `en/services/` contains the drone services page.
- `static/` and `media/` contain shared assets.

The private source repository is not published. This repository contains only
the static files needed for browser display. The interactive 3D demo is
bundled and minified by Vite; its source modules and raw geospatial files are
not published.
