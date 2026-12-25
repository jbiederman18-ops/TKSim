# 3D card poses: a trial
Poses MakeHuman's body (real finger bones) and turns each pose into a map that `models.js` dresses. Not used by the game.

1. `pip install numpy scipy pillow`, `pip download anny --no-deps`, unzip the wheel; `export MPFB2=<it>/anny/data/mpfb2`
2. In an empty folder outside the repo: `git -C <repo> archive eec7f41 | tar x -C v1024` (make the folder first), and the same into `trial`
3. From that folder: `python3 <repo>/tools/pose-trial/patch.py` (writes `trial/models.js`), `python3 .../card.py` (writes `maps.json`; copy it into `trial/`), `python3 .../looks.py`
4. `mkdir new; NODE_PATH=$(npm root -g) node .../draw.js trial new eight.json` draws the cards at 96x128

`poses.py` holds the poses (bone directions, finger curls, sizes for each build), `body.py` the posing, `card.py` the card map.
A look with `fist3:1` puts the game's drawn fist on the 3D arm.

`B2` in `card.py` holds the thirteen body types (the ring's own, `SHAPES` in bout.js); `python3 card.py giant,round` redoes only those. A look with `bt:'giant'` is
drawn on that body. `roster.js` draws every cast member whose pose is done, now and on their 3D body (into `ro/`); `types_sheet.py` lays out the sheets.
Still to do: the other poses, long gloves and sleeves on the forearm, the gap between the legs, wiring into the game and the creator.
