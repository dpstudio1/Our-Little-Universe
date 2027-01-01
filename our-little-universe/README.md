# Our Little Universe

A premium, cinematic, single-page interactive web experience built with HTML, CSS, and vanilla JavaScript.

## Run locally

Because this is a static project, you can open `index.html` directly, or serve the folder with a simple local server (recommended for audio loading behavior):

```bash
cd /home/anasahmed/Downloads/our-little-universe
python3 -m http.server 8000
```

Then open: `http://localhost:8000`

## Customize

All main content is centralized in `js/script.js` inside the `CONFIG` object:

- `password` — secret entrance word (default: `2027`)
- `year` — New Year label
- `starMessages` — the 8 memory messages
- `revealLines` — Scene 2 cinematic lines
- `shootingLines` — Scene 4 wish lines
- `constellationLines` — Scene 5 heart message
- `finale` — Scene 6 final message content
- `musicPath` — background music file path

## Music

The project is configured to use:

```
assets/music/w-malo.mp3
```

To use **Amr Diab - W Malo** (or any other song), place your own legally obtained MP3 file at that path (or update `CONFIG.musicPath` in `js/script.js`).

Note: the music starts after the user enters the universe (button click), and the sound toggle defaults to ON.

## Structure

```
our-little-universe/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   └── script.js
└── assets/
    ├── music/
    │   └── w-malo.mp3   (add your own audio file here)
    └── images/
```

## Notes

- No frameworks or build step required.
- Responsive for desktop and mobile.
- Respects `prefers-reduced-motion`.
- The entrance password is a visual access gate (front-end only), not real security.
