# Fantasy Dart Builder

Build your own giant 3D-printed decoration dart. Mix tips, barrel halves, shafts and flights, choose colours and size, and download it as a Bambu Studio project.

**[Try it here](https://iterathor.github.io/Fantasy-Dart-Builder/)**

![A dart in the builder](pictures/preview.png)

## How it works

1. Pick a tip, nose half, tail half, shaft and flight. All designs fit together.
2. Choose colours and a size: 80% is 4:1, 100% is 5:1 and 120% is 6:1.
3. Tap **Download for Bambu Studio**. The 3MF holds all parts in the right size, with your colours and named plates.
4. Check the plates in Bambu Studio and print, without supports.

Everything runs in your browser. Nothing is uploaded, and your saved darts stay on your device.

## Part codes

`S201` is a sculpted (S) nose half (2) in design 01.

- **Letter:** P plain, S sculpted, E engraved, M minimal
- **First digit:** 1 tip, 2 nose half, 3 tail half, 4 shaft, 5 flight, 6 extras
- **Last two digits:** the design

Flights have two plates, A and B. You can link to a dart by its codes: `#S101-S201-S301-S401-S501`.

![All parts with their codes](pictures/part-codes.png)

## Change the MakerWorld links

Open `settings.js` and paste the links between the quotes. Codes then become links in the builder.

## Run it on your computer

```bash
python3 -m http.server
```

Then open http://localhost:8000. Opening `index.html` directly does not work, because browsers block loading the models that way.

## Files

- `index.html`, `css/`, `js/app.js`: the page
- `settings.js`: links to MakerWorld
- `parts.json`: every part with its code, size and colours
- `models/print/`, `models/whole/`: full models for the print file and for zooming in, and light ones for the first view
- `js/export.js`, `bambu-p1s.json`: the 3MF export and its print settings
- `pictures/`, `fonts/`, `lib/`: pictures, fonts and the 3D library

## Included work by others

[three.js](https://threejs.org) (MIT) and the Barlow and Sansita fonts (SIL Open Font License). Their licences are in `lib/` and `fonts/`.
