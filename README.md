# Ocarina

Learn the 12-hole ocarina. There are nine short lessons and 48 songs, and a 3D ocarina shows every fingering. It can listen to you play, too.

It's plain HTML, CSS and JavaScript, with no framework, no dependencies and no build step.

## Run it

```sh
python3 -m http.server
```

Then open <http://localhost:8000>. The microphone needs `localhost` or HTTPS.

## How it fits together

`js/app.js` picks a page from the address and shows it. Every page is a function that gives back its element and how to open and close it.

| File                                               | What it does                                                    |
| -------------------------------------------------- | --------------------------------------------------------------- |
| `app.js`                                           | The front page, the Play page and addresses                     |
| `player.js`, `ribbon.js`, `swipe.js`, `backing.js` | Playing a song, the notes drifting past and the accompaniment   |
| `lesson.js`, `lessons.js`                          | The page that runs a lesson, and the lessons                    |
| `maker.js`, `import.js`                            | The tune editor, and reading letters, MIDI files and recordings |
| `songs.js`, `notation.js`                          | The songs and the course, and how tunes are written down        |
| `fingering.js`, `hands.js`                         | Every fingering, in holes and in words, and moving fingers      |
| `ocarina.js`, `gl.js`, `shape.js`                  | The 3D ocarina, a small WebGL renderer and the ocarina's shape  |
| `audio.js`                                         | Sound                                                           |
| `ear.js`, `pitch.js`, `capture.js`                 | The microphone, and splitting what it hears into tones          |
| `tuning.js`, `tuner.js`                            | Learning how the player's own ocarina sounds                    |
| `follow.js`                                        | Following a player through a tune, mistakes and all             |
| `store.js`, `ui.js`                                | Progress, saved in the browser, and page helpers                |

`sw.js` keeps a copy of the site so that it opens at once and works offline. If you add a file, add it there and to the preload list in `index.html`.

## Add a song

Add an entry to `SONGS` in `js/songs.js`. Only `id`, `title`, `by`, `bpm` and `tune` are needed:

```js
{
  id: 'buns',
  title: 'Hot Cross Buns',
  by: 'Traditional, England',
  bpm: 96,
  tune: `B2 A2 | G4`,
},
```

The notation is described in `js/notation.js`, with one phrase on each line. The tune is moved to fit the ocarina if it needs to be. New songs appear under "More songs", easiest first. To put one in the course, add `song/buns` to `COURSE` further down the same file.

## Licences

[Instrument Sans](https://github.com/Instrument/instrument-sans) is under the [SIL Open Font License](fonts/OFL-Instrument-Sans.txt).
