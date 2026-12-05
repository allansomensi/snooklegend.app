"""The game's screenshots on the site (public/shots/<locale>/), taken from the
game itself by its tools/screens.py, with a few scenes of the site's own: a
game in progress rather than the opening rack, and the game on a phone.

    cd ../snook-legend
    cargo build -p snook-legend
    cargo build -p snook_legend_server --example ux_seed
    cd -
    python3 scripts/make-shots.py ../snook-legend                 # all of them
    python3 scripts/make-shots.py ../snook-legend --only 01-aim,phone --langs en

The game draws offscreen in software (Xvfb, Mesa), so it takes a while: an
hour or so for everything. Needs Xvfb and Pillow (pip install pillow). The
names are those of src/lib/shots.ts (and `phone`, components/AndroidTest.tsx);
the captions are in the dictionaries (`gallery.items`).
"""

import argparse
import json
import os
import pathlib
import subprocess
import sys
import tempfile

from PIL import Image

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "shots"
LOCALES = {"en": "en", "pt": "pt-BR", "es": "es"}

# A game against Nina (her portrait and name at the top): the computer plays
# the first shots for the player (the break and a few more), then the cue is
# theirs. The game's clock moves at most a tenth of a second a frame, and
# drawn in software the game is far slower than ten frames a second: 360
# frames are 36 seconds of the game.
PLAY = {"SNOOK_LEGEND_AUTOPLAY_SHOTS": "3"}
FRAMES = 360

# The site's own scenes, added to the game's (tools/screens.py: arguments,
# environment, online, frames).
SCENES = {
    # Behind the cue ball, the player's own eyes (the "first-person" camera).
    "site-aim": (["--vs", "nina"], {**PLAY, "SNOOK_LEGEND_VIEW": "3d", "_ini": "quality=ultra\ncamera_pov=true"}, False, FRAMES),
    "site-top": (["--vs", "nina"], {**PLAY, "_ini": "quality=ultra"}, False, FRAMES),
    "site-elevation": (
        ["--vs", "nina"],
        {**PLAY, "SNOOK_LEGEND_VIEW": "3d", "SNOOK_LEGEND_ELEVATION": "24", "_ini": "quality=ultra"},
        False,
        FRAMES,
    ),
    # The beach bar at sunset, from a corner of the room.
    "site-hall": (
        ["--vs", "nina"],
        {**PLAY, "SNOOK_LEGEND_VIEW": "3d", "SNOOK_LEGEND_CAM": "2.5,1.55,-2.1,-0.4,0.8,0.25", "_ini": "quality=ultra\nhall=hall_beach"},
        False,
        FRAMES,
    ),
    # A phone held sideways: the touch screen's controls.
    "site-phone": (
        ["--vs", "nina"],
        {**PLAY, "SNOOK_LEGEND_VIEW": "3d", "SNOOK_LEGEND_TOUCH": "1", "SNOOK_LEGEND_DPI": "420", "_ini": "quality=ultra"},
        False,
        FRAMES,
    ),
}

# The site's picture: the game's screen, and the window it is taken at.
PICTURES = {
    "01-aim": "site-aim",
    "02-top": "site-top",
    "03-elevation": "site-elevation",
    "04-hall": "site-hall",
    "05-opponents": "setup-free",
    "06-lounge": "lounge-players",
    "07-pictures": "avatars",
    "08-rules": "rules",
    "09-menu": "menu-online",
    "10-drills": "setup-drills",
    "11-league-up": "league-up",
    "12-journey": "profile-journey",
    "13-ranking": "ranking",
    "14-online": "match-chat",
    "phone": "site-phone",
}
WINDOW = {"phone": "2400x1080"}
WIDTHS = {"phone": (2400, 1200)}


def webp(im, path, w, q):
    im = im.convert("RGB")
    h = round(im.height * w / im.width)
    im.resize((w, h), Image.LANCZOS).save(path, "WEBP", quality=q, method=6)


def run_screens(game, out, screens, langs, size, jobs):
    """The game's tools/screens.py, with the scenes above."""
    boot = (
        "import json, sys; sys.path.insert(0, sys.argv[1]); import screens; "
        "screens.SCREENS.update({k: tuple(v) for k, v in json.loads(sys.argv[2]).items()}); "
        "sys.argv = ['screens.py'] + sys.argv[3:]; screens.main()"
    )
    cmd = [sys.executable, "-c", boot, str(game / "tools"), json.dumps(SCENES)]
    cmd += ["--out", str(out), "--only", ",".join(screens), "--langs", ",".join(langs)]
    cmd += ["--sizes", size, "--jobs", str(jobs), "--timeout", "3600"]
    subprocess.run(cmd, cwd=game, check=False)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("game", nargs="?", default="../snook-legend", help="the game's repository, built (see above)")
    p.add_argument("--only", default="", help="pictures, by name: '01-aim,phone'")
    p.add_argument("--langs", default="en,pt,es")
    p.add_argument("--jobs", type=int, default=os.cpu_count() or 2)
    a = p.parse_args()
    game = pathlib.Path(a.game).resolve()
    names = [n for n in a.only.split(",") if n] or list(PICTURES)
    for n in names:
        if n not in PICTURES:
            sys.exit(f"unknown picture {n}; known: {', '.join(PICTURES)}")
    locales = [l for l in a.langs.split(",") if l]
    langs = [LOCALES[l] for l in locales]
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="site-shots-"))
    sizes = {}
    for n in names:
        sizes.setdefault(WINDOW.get(n, "1920x1080"), []).append(PICTURES[n])
    for size, screens in sizes.items():
        run_screens(game, tmp, screens, langs, size, a.jobs)
    missing = 0
    for loc, lang in zip(locales, langs):
        (OUT / loc).mkdir(parents=True, exist_ok=True)
        for n in names:
            src = tmp / WINDOW.get(n, "1920x1080") / lang / f"{PICTURES[n]}.png"
            if not src.exists():
                print(f"missing {loc} {n} ({src})")
                missing += 1
                continue
            im = Image.open(src)
            for i, w in enumerate(WIDTHS.get(n, (1920, 1280, 960))):
                webp(im, OUT / loc / f"{n}-{w}.webp", w, 84 if i == 0 else 80)
            print(f"ok {loc} {n}")
    sys.exit(1 if missing else 0)


if __name__ == "__main__":
    main()
