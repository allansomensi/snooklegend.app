"""Copies what the site shows of the game from the game's repository.

    python3 scripts/sync-game-data.py ../snook-legend

- The rules, as the game shows them (crates/client/rules/{brazilian,official}/
  {en,pt-BR,es}.md), to src/content/rules/: the rules guide is made of them.
- The profile pictures (crates/client/assets/avatars.png), one file each, to
  public/avatars/<code>.webp.
- src/lib/game-data.ts: the pictures' codes (AVATARS, RETIRED_AVATARS in
  crates/proto/src/lib.rs), the cues and the frames of the shop and each
  league's own item (crates/proto/src/shop.rs) and the achievements
  (crates/proto/src/achievements.rs), with their names in Portuguese and
  Spanish from the game's own translations (crates/client/lang/). What the
  game retired (the achievements and items of the tiers before the leagues)
  is marked `retired`: whoever has one keeps it, and nobody else can get it.
  The secret achievements are left out: their names are the server's to tell.

Run it again when the game adds any of these. Needs Pillow (pip install pillow).
"""
import json, os, re, shutil, sys
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else '../snook-legend'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LANGS = {'en': 'en', 'pt': 'pt-BR', 'es': 'es'}

# The rules
out = os.path.join(ROOT, 'src', 'content', 'rules')
os.makedirs(out, exist_ok=True)
for rules in ('brazilian', 'official'):
    for site, game in LANGS.items():
        shutil.copyfile(f'{SRC}/crates/client/rules/{rules}/{game}.md', f'{out}/{rules}.{site}.md')

def read(p):
    with open(f'{SRC}/{p}', encoding='utf8') as f:
        return f.read()

def translations(game):
    t = {}
    for line in read(f'crates/client/lang/{game}.txt').splitlines():
        if '\t' in line and not line.startswith('#'):
            k, v = line.split('\t', 1)
            t[k] = v
    return t

TR = {site: translations(game) for site, game in LANGS.items() if site != 'en'}

def names(en):
    return {'en': en, **{site: TR[site].get(en, en) for site in TR}}

lib = read('crates/proto/src/lib.rs')
avatars = re.findall(r'"(pic_\w+)"', re.search(r'pub const AVATARS[^=]*=\s*\[(.*?)\];', lib, re.S).group(1))
retired = dict(re.findall(r'\("(\w+)",\s*"(pic_\w+)"\)', re.search(r'pub const RETIRED_AVATARS[^=]*=\s*\[(.*?)\];', lib, re.S).group(1)))

def args(text):
    """The top-level arguments of a call (strings unquoted)."""
    out, depth, cur, q = [], 0, '', False
    for i, ch in enumerate(text):
        if q:
            cur += ch
            if ch == '"' and text[i - 1] != '\\':
                q = False
        elif ch == '"':
            q = True
            cur += ch
        elif ch in '([':
            depth += 1
            cur += ch
        elif ch in ')]':
            if depth == 0:
                break
            depth -= 1
            cur += ch
        elif ch == ',' and depth == 0:
            out.append(cur.strip())
            cur = ''
        else:
            cur += ch
    if cur.strip():
        out.append(cur.strip())
    return [json.loads(a) if a.startswith('"') else a for a in out]

MEDALS = ['bronze', 'silver', 'gold', 'diamond', 'ruby']
ach = read('crates/proto/src/achievements.rs')
body = re.search(r'pub const ACHIEVEMENTS: &\[Achievement\] = &\[(.*?)\n\];', ach, re.S).group(1)
achievements = {}
# a(code, title, description, stat, goal, level), and retired(code, title,
# description, level): one that is no longer won.
for m in re.finditer(r'(?<![\w:])(a|retired)\(', body):
    call = args(body[m.end():])
    code, title, desc, level = call[0], call[1], call[2], call[-1]
    level = 4 if level == 'RUBY' else int(level)
    achievements[code] = {'name': names(title), 'description': names(desc), 'medal': MEDALS[level]}
    if m.group(1) == 'retired':
        achievements[code]['retired'] = True
gone = {code for code, a in achievements.items() if a.get('retired')}

# The leagues, as the public API writes them (`Tier::code`), and the
# achievement that comes with reaching each (`league_<code>`).
tier_code = re.search(r'pub fn code\(self\) -> &\'static str \{\s*match self \{\s*(Tier::.*?)\n        \}', lib, re.S).group(1)
leagues = re.findall(r'Tier::\w+ => "(\w+)"', tier_code)

shop = read('crates/proto/src/shop.rs')
hexc = lambda rgb: '#%02x%02x%02x' % tuple(json.loads(rgb))
cues, frames, league_items = {}, {}, {}
# cue(code, name, price, butt, accent, ring, style), frame(code, name, price,
# a, b, shine) and cloth(code, name, price, colour) in the shop's list.
for m in re.finditer(r'\b(cue|cue_carbon|frame|cloth)\(\s*(?=")', shop):
    kind, call = m.group(1), args(shop[m.end():])
    code, name, price = call[:3]
    if kind == 'frame':
        item = frames[code] = {'name': names(name), 'a': hexc(call[3]), 'b': hexc(call[4]), 'shine': call[5] == 'true'}
    elif kind != 'cloth':
        item = cues[code] = {'name': names(name), 'butt': hexc(call[3]), 'accent': hexc(call[4]), 'ring': hexc(call[5]),
                             'carbon': kind == 'cue_carbon'}
    else:
        item = {}
    # What it takes to have it: an achievement since retired (no longer
    # won), or a league's own (never sold).
    won = re.fullmatch(r'Price::Achievement\("(\w+)"\)', price)
    if won and won.group(1) in gone:
        item['retired'] = True
    if won and won.group(1).startswith('league_'):
        league_items[won.group(1)[len('league_'):]] = {'code': code, 'kind': 'cue' if kind == 'cue_carbon' else kind}
# Each league but the first has its achievement and its item.
assert len(leagues) == 12 and leagues[0] == 'rookie', leagues
assert all(f'league_{l}' in achievements and l in league_items for l in leagues[1:]), (leagues, league_items)
league_items = {l: league_items[l] for l in leagues[1:]}

# The profile pictures: one small file each (the atlas has them 8 a row, 128 pixels each).
atlas = Image.open(f'{SRC}/crates/client/assets/avatars.png').convert('RGBA')
os.makedirs(os.path.join(ROOT, 'public', 'avatars'), exist_ok=True)
for i, code in enumerate(avatars):
    x, y = (i % 8) * 128, (i // 8) * 128
    atlas.crop((x, y, x + 128, y + 128)).save(os.path.join(ROOT, 'public', 'avatars', f'{code}.webp'), 'WEBP', quality=86, method=6)

assert len(avatars) == 64 and len(cues) > 20 and len(frames) > 5 and len(achievements) >= 50, (len(avatars), len(cues), len(frames), len(achievements))

def ts(v):
    return json.dumps(v, ensure_ascii=False, indent=2)

with open(os.path.join(ROOT, 'src', 'lib', 'game-data.ts'), 'w', encoding='utf8') as f:
    f.write(f'''// Made by scripts/sync-game-data.py from the game's repository: don't edit by hand.

type Names = {{ en: string; pt: string; es: string }};

/** The profile pictures (public/avatars/<code>.webp). */
export const AVATARS: readonly string[] = {ts(avatars)};

/** Faces the pictures once had, each shown as one of today's pictures. */
export const RETIRED_AVATARS: Record<string, string> = {ts(retired)};

/** The cues of the shop: their names and colours (`retired`: no longer won, kept by who has it). */
export const CUES: Record<string, {{ name: Names; butt: string; accent: string; ring: string; carbon: boolean; retired?: true }}> = {ts(cues)};

/** The frames of the shop, around a player's name card (`retired`: no longer won, kept by who has it). */
export const FRAMES: Record<string, {{ name: Names; a: string; b: string; shine: boolean; retired?: true }}> = {ts(frames)};

/** Each league's own item, by the league's code: never sold, it comes with reaching the league. */
export const LEAGUE_ITEMS: Record<string, {{ code: string; kind: "frame" | "cloth" | "cue" }}> = {ts(league_items)};

/** The achievements: names, descriptions and medals (`retired`: no longer won, kept by who has it). */
export const ACHIEVEMENTS: Record<string, {{ name: Names; description: Names; medal: "bronze" | "silver" | "gold" | "diamond" | "ruby"; retired?: true }}> = {ts(achievements)};
''')
print('ok', len(avatars), 'pictures,', len(cues), 'cues,', len(frames), 'frames,', len(league_items), 'league items,', len(achievements), 'achievements')
