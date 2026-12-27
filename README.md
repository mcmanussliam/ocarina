# Ocarina

Learn the 12-hole ocarina, one tune at a time. Nine short lessons and 35 songs, with a 3D ocarina that shows every fingering and can listen to you play.

It is a static site: plain HTML, CSS and JavaScript, with [three.js](https://threejs.org) for the ocarina. There is no build step.

## Run it

```sh
python3 -m http.server
```

Then open <http://localhost:8000>. The microphone needs `localhost` or HTTPS.

## Keyboard

Press `?` on any page for its shortcuts. The home row is your fingers:

| Keys            | Fingers                     |
| --------------- | --------------------------- |
| `A` `S` `D` `F` | Left hand, little to index  |
| `J` `K` `L` `;` | Right hand, index to little |
| `V` `N`         | Thumbs                      |
| `G` `H`         | The two tiny holes          |
| `Space`         | Blow                        |

`Shift` with `L` opens the lessons and songs, and with `P` opens Play. `M` turns the microphone on and off.

## Files

| File                            | What it does                                        |
| ------------------------------- | --------------------------------------------------- |
| `js/music.js`                   | Fingerings, tune notation, MIDI and MusicXML import |
| `js/songs.js`                   | The songs and the order of the course               |
| `js/lessons.js`, `js/lesson.js` | Lesson content and the page that runs it            |
| `js/player.js`                  | Playing a song: Learn, In time and Memory           |
| `js/maker.js`                   | The tune editor                                     |
| `js/audio.js`, `js/capture.js`  | Sound, microphone and pitch detection               |
| `js/keys.js`                    | Keyboard control                                    |
| `js/model.js`, `js/models.js`   | The 3D ocarina and its shape                        |
| `js/app.js`                     | The front page, Play, settings and addresses        |
| `js/ui.js`                      | Dialogs and note input shared by every page         |
| `js/store.js`                   | Progress, saved in the browser                      |
| `sw.js`                         | Keeps the site working offline                      |

If you add a file that the site loads, add it to the list in `sw.js` too.

## Licences

Instrument Sans is under the [SIL Open Font License](fonts/OFL-Instrument-Sans.txt). three.js is under the MIT License.
