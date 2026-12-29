# Ceramic Astrolabe — Pottery Observatory

An HTML5 Canvas puzzle-platformer set in an ancient pottery observatory. Guide the ceramic astronomer across kiln chambers, align rotating celestial astrolabe rings with target stars, and place glazed ceramic tokens onto astrolabe nodes before the countdown expires.

## Levels
1. **Beginner's Kiln**: 2 rotating rings, 2 astrolabe nodes (`Sol`, `Luna`), 2 ceramic tokens, and forgiving alignment tolerance.
2. **Advanced Winding Kiln**: 3 rotating rings, 3 nodes (`Sol`, `Luna`, `Stella`), narrow winding platforms, and periodic wind gusts.
3. **Final Celestial Kiln**: 4 rotating rings with inner/zenith coupling, 4 nodes (`Sol`, `Luna`, `Stella`, `Nova`), stronger winds, faster thermal cracks, and a 90-second countdown.

## Controls
| Action | Input |
| --- | --- |
| Move Left / Right | `A` / `D` or `←` / `→` |
| Jump | `W`, `↑`, or `Space` |
| Pick Up / Place Token | `F` |
| Recover Loose Tokens | `T` |
| Select Astrolabe Ring | `Tab` or Click & Drag Ring |
| Rotate Selected Ring | `Q` / `E` or Mouse Drag |
| Reset Player | `R` |
| Switch Unlocked Level | `1` / `2` / `3` |

## Run Locally
Open `index.html` directly in a modern browser, or serve the folder with:
```bash
python -m http.server 8080
```
Then visit `http://localhost:8080`.
