# explore

**Explore Scilly:** fly round the Isles of Scilly in a browser, change the weather, the tide, the time of day and the time of year, and read the histories of places. It is at <https://scilly3d.github.io/explore/>.

It works on a phone, with a stick and buttons on the screen, and on a computer.

## Flying

Drag to look round. W A S D or the arrows move, Space goes up and X down, Shift is faster, and the wheel sets the speed. The menu has scenes, weather, tide, time and date, the boats in the harbour, and the histories.
C makes a comment with a picture, and P a photo on a computer with a strong graphics card.

The map in the corner has an arrow where you are flying, pointing the way you look. Press the map to see all of Scilly.
On Scilly, **Where am I?** shows where you really are instead, with an arrow on the map and one among the islands, turned the way you face by the phone's compass. The browser asks first. Your place stays on the phone: it is not stored, not sent, and left out of the address.

The address follows what you see, so a copied one brings someone else to the same view. Switches, after `?`, joined by `&`:

| Switch | What |
|---|---|
| `fly=x,y,z,yaw,pitch` | where the eye is |
| `sea=live`, `calm`, `light`, `fresh`, `rough`; `tide=now`, `low`, `mid`, `high`, `day` or a date and time; `height=` | the weather and the tide |
| `date=YYYY-MM-DD`, `time=HH:MM` | the light, and how the plants stand |
| `story=the-forge` | opens a history |
| `scene=tide`, `at=0..1` | a scene, and how far through it |
| `ship=`, `lifeboats=`, `year=` | the boats in the harbour |

## Working on it

```bash
git clone https://github.com/scilly3d/explore && cd explore
npm install      # also fetches world and the histories from data, and puts them beside this folder
npm run dev      # http://localhost:5173, and on your network for a phone
npm test
npm run build    # the page, in dist/
```

After `npm install SOMETHING`, run `npm run setup`, as npm takes the links to the other repositories away.

| Part | What |
|---|---|
| `index.html`, `src/explore/main.js` | the page |
| `scenes.js` | the scenes: one entry each |
| `weather.js`, `harbour.js` | the menus for the weather, tide, time and boats |
| `history.js`, `history-page.js` | the signs over places and their pages. The histories themselves are in [data](https://github.com/scilly3d/data/tree/main/histories) |
| `map.js`, `me.js` | the map in the corner, and the arrow that shows where you are |
| `here.js` | the phone's place and compass in the islands' axes. It knows nothing of the page, so other features can use it |
| [world](https://github.com/scilly3d/world) | the islands, sea, sky and boats |
| `parts.json` | the version of world it is built from |

Every pull request is tested. A merge to main is published. World starts a run when it has a new version: the newest world is tested, noted in `parts.json` and published; one that fails opens an issue here instead.

## Licence

The code is under the [MIT licence](LICENSE). Everything that somebody else made is listed in world's [assets.md](https://github.com/scilly3d/world/blob/main/docs/assets.md). Not for navigation.
