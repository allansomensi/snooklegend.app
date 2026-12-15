"""Copies what the website and the staff portal show of the game from the
game's repository.

    python3 scripts/sync-game-data.py ../snook-legend

- The rules, as the game shows them (crates/client/rules/{brazilian,official}/
  {en,pt-BR,es}.md), to apps/site/src/content/rules/: the rules guide is made
  of them.
- The profile pictures (crates/client/assets/avatars.png), one file each, to
  apps/admin/static/avatars/<code>.webp, and their codes (AVATARS and
  RETIRED_AVATARS in crates/proto/src/lib.rs) to
  apps/admin/src/lib/game-data.ts: the portal shows the players' pictures.

Run it again when the game changes any of these. Needs Pillow (pip install pillow).
"""
import json, os, re, shutil, sys
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else '../snook-legend'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SITE = os.path.join(ROOT, 'apps', 'site')
ADMIN = os.path.join(ROOT, 'apps', 'admin')
LANGS = {'en': 'en', 'pt': 'pt-BR', 'es': 'es'}

# The rules
out = os.path.join(SITE, 'src', 'content', 'rules')
os.makedirs(out, exist_ok=True)
for rules in ('brazilian', 'official'):
    for site, game in LANGS.items():
        shutil.copyfile(f'{SRC}/crates/client/rules/{rules}/{game}.md', f'{out}/{rules}.{site}.md')

with open(f'{SRC}/crates/proto/src/lib.rs', encoding='utf8') as f:
    lib = f.read()
avatars = re.findall(r'"(pic_\w+)"', re.search(r'pub const AVATARS[^=]*=\s*\[(.*?)\];', lib, re.S).group(1))
retired = dict(re.findall(r'\("(\w+)",\s*"(pic_\w+)"\)', re.search(r'pub const RETIRED_AVATARS[^=]*=\s*\[(.*?)\];', lib, re.S).group(1)))
assert len(avatars) == 64, len(avatars)

# The profile pictures: one small file each (the atlas has them 8 a row, 128 pixels each).
atlas = Image.open(f'{SRC}/crates/client/assets/avatars.png').convert('RGBA')
pics = os.path.join(ADMIN, 'static', 'avatars')
os.makedirs(pics, exist_ok=True)
for i, code in enumerate(avatars):
    x, y = (i % 8) * 128, (i // 8) * 128
    atlas.crop((x, y, x + 128, y + 128)).save(os.path.join(pics, f'{code}.webp'), 'WEBP', quality=86, method=6)

def ts(v):
    return json.dumps(v, ensure_ascii=False, indent=2)

with open(os.path.join(ADMIN, 'src', 'lib', 'game-data.ts'), 'w', encoding='utf8') as f:
    f.write(f'''// The game's profile pictures (static/avatars/<code>.webp), made by
// scripts/sync-game-data.py from the game's repository: don't edit by hand.

/** The profile pictures (static/avatars/<code>.webp). */
export const AVATARS: readonly string[] = {ts(avatars)};

/** Faces the pictures once had, each shown as one of today's pictures. */
export const RETIRED_AVATARS: Record<string, string> = {ts(retired)};
''')
print('ok', len(avatars), 'pictures, the rules in', len(LANGS), 'languages')
