# Nashville Number System Cipher Wheel

Interactive Nashville Number System teaching wheel for classroom use.

## What this does
- Renders a two-ring cipher wheel with 12 equal slices.
- Outer ring shows all chromatic notes (with dual enharmonic labels where helpful).
- Inner ring shows major-scale degrees and the active 7 notes of the selected key.
- Inner degree labels include Nashville triad quality marks:
  - `2-`, `3-`, `6-` for minor
  - `7°` for diminished
- Students can rotate either ring by dragging directly on the wheel.
- Left/right step buttons provide an accessibility-friendly fallback.
- Enharmonic keys include a sharp/flat spelling toggle (for example `A#` vs `Bb`).
- Rare sharp/flat spellings are theoretically correct (example: `A# major` shows `B#`, `C##`, `F##`).
- Readout below the wheel shows:
  - selected major key
  - the 7 scale notes
  - the 7 Nashville diatonic triads (1 through 7)

## Project files
- `index.html` - app structure and controls.
- `style.css` - responsive styling for desktop and mobile.
- `script.js` - wheel rendering, rotation, and key/scale/chord logic.

## Run locally
1. Open `index.html` in a browser, or
2. Serve the folder with any static server:
   - `python3 -m http.server 8000`
   - then visit `http://localhost:8000`

## Deploy to GitHub Pages (root publish)
1. Create a GitHub repository and push these files to the default branch.
2. In GitHub, open `Settings` -> `Pages`.
3. Under **Build and deployment**, choose:
   - **Source**: `Deploy from a branch`
   - **Branch**: your default branch
   - **Folder**: `/ (root)`
4. Save. GitHub will publish the site and show the URL.

## Interaction notes
- Drag in the **outer band** to rotate chromatic notes.
- Drag in the **inner band** to rotate the major-scale ring.
- Rotation snaps to semitone steps (30-degree increments).
- The selected key is derived from ring alignment:
  - `selectedTonicIndex = (innerRotationSteps - outerRotationSteps) mod 12`

## Musical assumptions
- Uses major-key Nashville diatonic triads:
  - `1, 4, 5` major
  - `2, 3, 6` minor
  - `7` diminished
- No seventh chords or modal variants in this version.
