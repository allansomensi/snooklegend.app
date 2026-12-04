// Made by scripts/sync-game-data.py from the game's repository: don't edit by hand.

type Names = { en: string; pt: string; es: string };

/** The profile pictures (public/avatars/<code>.webp). */
export const AVATARS: readonly string[] = [
  "pic_eight",
  "pic_cue_ball",
  "pic_stripe",
  "pic_rack",
  "pic_cues",
  "pic_chalk",
  "pic_trophy",
  "pic_star",
  "pic_crown",
  "pic_table",
  "pic_flame",
  "pic_bolt",
  "pic_medal",
  "pic_laurel",
  "pic_one",
  "pic_fifteen",
  "pic_fire_eight",
  "pic_spin",
  "pic_pocket",
  "pic_lamp",
  "pic_tip",
  "pic_diamond",
  "pic_shield",
  "pic_target",
  "pic_rocket",
  "pic_rosette",
  "pic_king_eight",
  "pic_cues_star",
  "pic_planet",
  "pic_comet",
  "pic_break",
  "pic_silver_cup",
  "pic_two",
  "pic_three",
  "pic_four",
  "pic_five",
  "pic_six",
  "pic_seven",
  "pic_nine",
  "pic_ten",
  "pic_eleven",
  "pic_twelve",
  "pic_thirteen",
  "pic_fourteen",
  "pic_triangle",
  "pic_bridge",
  "pic_cue_rack",
  "pic_net",
  "pic_beads",
  "pic_stopwatch",
  "pic_bank",
  "pic_curve",
  "pic_jump",
  "pic_combo",
  "pic_ghost_ball",
  "pic_kiss",
  "pic_brush",
  "pic_case",
  "pic_gold_eight",
  "pic_wings",
  "pic_podium",
  "pic_strike",
  "pic_reds",
  "pic_fire_cue"
];

/** Faces the pictures once had, each shown as one of today's pictures. */
export const RETIRED_AVATARS: Record<string, string> = {
  "sunny": "pic_two",
  "marco": "pic_three",
  "zuri": "pic_four",
  "kai": "pic_five",
  "mei": "pic_six",
  "omar": "pic_seven",
  "lena": "pic_nine",
  "theo": "pic_ten",
  "nia": "pic_eleven",
  "raul": "pic_twelve",
  "ana": "pic_thirteen",
  "joe": "pic_fourteen",
  "iris": "pic_triangle",
  "sam": "pic_bridge",
  "hugo": "pic_cue_rack",
  "lua": "pic_net",
  "duda": "pic_beads",
  "bento": "pic_stopwatch",
  "rex": "pic_bank",
  "yuki": "pic_curve",
  "malik": "pic_jump",
  "clara": "pic_combo",
  "dante": "pic_ghost_ball",
  "flor": "pic_kiss",
  "gus": "pic_brush",
  "tati": "pic_case",
  "nico": "pic_gold_eight",
  "jade": "pic_wings",
  "beto": "pic_podium",
  "vera": "pic_strike",
  "leon": "pic_reds",
  "kiara": "pic_fire_cue"
};

/** The cues of the shop: their names and colours (`retired`: no longer won, kept by who has it). */
export const CUES: Record<string, { name: Names; butt: string; accent: string; ring: string; carbon: boolean; retired?: true }> = {
  "cue_classic": {
    "name": {
      "en": "Classic",
      "pt": "Clássico",
      "es": "Clásico"
    },
    "butt": "#23140c",
    "accent": "#141418",
    "ring": "#f0eee4",
    "carbon": false
  },
  "cue_maple": {
    "name": {
      "en": "Natural maple",
      "pt": "Maple natural",
      "es": "Arce natural"
    },
    "butt": "#c49660",
    "accent": "#785028",
    "ring": "#1e1814",
    "carbon": false
  },
  "cue_rosewood": {
    "name": {
      "en": "Rosewood",
      "pt": "Jacarandá",
      "es": "Palisandro"
    },
    "butt": "#5c2216",
    "accent": "#28120c",
    "ring": "#c8aa6e",
    "carbon": false
  },
  "cue_walnut": {
    "name": {
      "en": "Walnut",
      "pt": "Nogueira",
      "es": "Nogal"
    },
    "butt": "#462c1a",
    "accent": "#bea06e",
    "ring": "#d2c8b4",
    "carbon": false
  },
  "cue_ebony": {
    "name": {
      "en": "Ebony & silver",
      "pt": "Ébano e prata",
      "es": "Ébano y plata"
    },
    "butt": "#0e0c0c",
    "accent": "#3c3c42",
    "ring": "#c8cdd7",
    "carbon": false
  },
  "cue_zebra": {
    "name": {
      "en": "Zebrawood",
      "pt": "Zebrano",
      "es": "Zebrano"
    },
    "butt": "#966e3c",
    "accent": "#281a10",
    "ring": "#e6dcc8",
    "carbon": false
  },
  "cue_bocote": {
    "name": {
      "en": "Bocote",
      "pt": "Bocote",
      "es": "Bocote"
    },
    "butt": "#8c602c",
    "accent": "#1e140c",
    "ring": "#c8a050",
    "carbon": false
  },
  "cue_carbon": {
    "name": {
      "en": "Carbon",
      "pt": "Carbono",
      "es": "Carbono"
    },
    "butt": "#1e2024",
    "accent": "#c81e1e",
    "ring": "#1e2024",
    "carbon": false
  },
  "cue_ocean": {
    "name": {
      "en": "Deep ocean",
      "pt": "Oceano profundo",
      "es": "Océano profundo"
    },
    "butt": "#102846",
    "accent": "#3caac8",
    "ring": "#dce6f0",
    "carbon": false
  },
  "cue_cherry": {
    "name": {
      "en": "Cherry",
      "pt": "Cerejeira",
      "es": "Cerezo"
    },
    "butt": "#781a1e",
    "accent": "#f0e6d2",
    "ring": "#c8aa6e",
    "carbon": false
  },
  "cue_jade": {
    "name": {
      "en": "Jade",
      "pt": "Jade",
      "es": "Jade"
    },
    "butt": "#18503c",
    "accent": "#c8e6d2",
    "ring": "#be9646",
    "carbon": false
  },
  "cue_ivory": {
    "name": {
      "en": "Ivory inlay",
      "pt": "Marchetado de marfim",
      "es": "Incrustación de marfil"
    },
    "butt": "#ebe1c8",
    "accent": "#23140c",
    "ring": "#be9646",
    "carbon": false
  },
  "cue_tiger": {
    "name": {
      "en": "Tiger",
      "pt": "Tigre",
      "es": "Tigre"
    },
    "butt": "#c8781e",
    "accent": "#14100c",
    "ring": "#14100c",
    "carbon": false
  },
  "cue_amethyst": {
    "name": {
      "en": "Amethyst",
      "pt": "Ametista",
      "es": "Amatista"
    },
    "butt": "#3c185a",
    "accent": "#c8aaf0",
    "ring": "#dcdce6",
    "carbon": false
  },
  "cue_arctic": {
    "name": {
      "en": "Arctic carbon",
      "pt": "Carbono ártico",
      "es": "Carbono ártico"
    },
    "butt": "#d2dce4",
    "accent": "#3c8cdc",
    "ring": "#282c32",
    "carbon": false
  },
  "cue_inferno": {
    "name": {
      "en": "Inferno",
      "pt": "Inferno",
      "es": "Infierno"
    },
    "butt": "#180a08",
    "accent": "#f05a14",
    "ring": "#fac83c",
    "carbon": false
  },
  "cue_welcome": {
    "name": {
      "en": "First break",
      "pt": "Primeira saída",
      "es": "Primer saque"
    },
    "butt": "#1e2c34",
    "accent": "#28bec8",
    "ring": "#ebebe4",
    "carbon": false
  },
  "cue_phoenix": {
    "name": {
      "en": "Phoenix",
      "pt": "Fênix",
      "es": "Fénix"
    },
    "butt": "#120a08",
    "accent": "#ff6010",
    "ring": "#ffd65a",
    "carbon": true
  },
  "cue_carrara": {
    "name": {
      "en": "Carrara marble",
      "pt": "Mármore de Carrara",
      "es": "Mármol de Carrara"
    },
    "butt": "#eceae6",
    "accent": "#5c606c",
    "ring": "#c8ccd4",
    "carbon": true
  },
  "cue_dragon": {
    "name": {
      "en": "Dragon scale",
      "pt": "Escama de dragão",
      "es": "Escama de dragón"
    },
    "butt": "#082e1e",
    "accent": "#46c878",
    "ring": "#d6b048",
    "carbon": true
  },
  "cue_chrome": {
    "name": {
      "en": "Chrome",
      "pt": "Cromado",
      "es": "Cromo"
    },
    "butt": "#aab0ba",
    "accent": "#181a1e",
    "ring": "#ebeef4",
    "carbon": true
  },
  "cue_galaxy": {
    "name": {
      "en": "Galaxy",
      "pt": "Galáxia",
      "es": "Galaxia"
    },
    "butt": "#0e0822",
    "accent": "#9646dc",
    "ring": "#bec8ff",
    "carbon": true
  },
  "cue_royal": {
    "name": {
      "en": "Crown",
      "pt": "Coroa",
      "es": "Corona"
    },
    "butt": "#101646",
    "accent": "#3c78ff",
    "ring": "#ecc460",
    "carbon": true
  },
  "cue_obsidian": {
    "name": {
      "en": "Obsidian gold",
      "pt": "Obsidiana e ouro",
      "es": "Obsidiana y oro"
    },
    "butt": "#0a0a0c",
    "accent": "#e2b44a",
    "ring": "#ecc86e",
    "carbon": true
  },
  "cue_ruby": {
    "name": {
      "en": "Ruby throne",
      "pt": "Trono de rubi",
      "es": "Trono de rubí"
    },
    "butt": "#1e060a",
    "accent": "#eb1e3c",
    "ring": "#ecc460",
    "carbon": true
  },
  "cue_league_skilled": {
    "name": {
      "en": "Skilled league cue",
      "pt": "Taco da liga Habilidoso",
      "es": "Taco de la liga Hábil"
    },
    "butt": "#103a24",
    "accent": "#73db85",
    "ring": "#e2eee4",
    "carbon": false
  },
  "cue_league_master": {
    "name": {
      "en": "Master league cue",
      "pt": "Taco da liga Mestre",
      "es": "Taco de la liga Maestro"
    },
    "butt": "#221040",
    "accent": "#c78fff",
    "ring": "#ece0fc",
    "carbon": true
  },
  "cue_legend": {
    "name": {
      "en": "Legend",
      "pt": "Lenda",
      "es": "Leyenda"
    },
    "butt": "#140e0a",
    "accent": "#e6a028",
    "ring": "#fad878",
    "carbon": true,
    "retired": true
  },
  "cue_level30": {
    "name": {
      "en": "Old hand",
      "pt": "Macaco velho",
      "es": "Perro viejo"
    },
    "butt": "#3a1e10",
    "accent": "#c49654",
    "ring": "#e6d6b4",
    "carbon": false
  },
  "cue_level50": {
    "name": {
      "en": "Lifer",
      "pt": "Vida inteira",
      "es": "Toda la vida"
    },
    "butt": "#0e1016",
    "accent": "#5abee6",
    "ring": "#dcecf6",
    "carbon": true
  },
  "cue_ladder": {
    "name": {
      "en": "Tour champion",
      "pt": "Campeão do circuito",
      "es": "Campeón del circuito"
    },
    "butt": "#241234",
    "accent": "#e2ba54",
    "ring": "#faecbe",
    "carbon": false
  },
  "cue_filigree": {
    "name": {
      "en": "Gold filigree",
      "pt": "Filigrana de ouro",
      "es": "Filigrana de oro"
    },
    "butt": "#0c0a0c",
    "accent": "#e8ba54",
    "ring": "#f6d682",
    "carbon": true
  },
  "cue_thunder": {
    "name": {
      "en": "Thunderbolt",
      "pt": "Raio",
      "es": "Rayo"
    },
    "butt": "#0e1022",
    "accent": "#78c8ff",
    "ring": "#e4ecff",
    "carbon": true
  },
  "cue_damascus": {
    "name": {
      "en": "Damascus steel",
      "pt": "Aço damasco",
      "es": "Acero de Damasco"
    },
    "butt": "#464a52",
    "accent": "#a8aeba",
    "ring": "#24262a",
    "carbon": true
  },
  "cue_glacier": {
    "name": {
      "en": "Glacier",
      "pt": "Geleira",
      "es": "Glaciar"
    },
    "butt": "#bedef0",
    "accent": "#5caae4",
    "ring": "#f0f8ff",
    "carbon": true
  },
  "cue_abalone": {
    "name": {
      "en": "Abalone",
      "pt": "Abalone",
      "es": "Abulón"
    },
    "butt": "#0a1e34",
    "accent": "#78dcd2",
    "ring": "#d696e6",
    "carbon": true
  },
  "cue_volcano": {
    "name": {
      "en": "Volcano",
      "pt": "Vulcão",
      "es": "Volcán"
    },
    "butt": "#16100e",
    "accent": "#ff6e14",
    "ring": "#ffd250",
    "carbon": true
  },
  "cue_aurora": {
    "name": {
      "en": "Aurora",
      "pt": "Aurora",
      "es": "Aurora"
    },
    "butt": "#060c1e",
    "accent": "#3cf0aa",
    "ring": "#be5aff",
    "carbon": true
  },
  "cue_emperor": {
    "name": {
      "en": "Emperor",
      "pt": "Imperador",
      "es": "Emperador"
    },
    "butt": "#2c0842",
    "accent": "#f6ca60",
    "ring": "#fafaff",
    "carbon": true
  },
  "cue_untouchable": {
    "name": {
      "en": "Untouchable",
      "pt": "Intocável",
      "es": "Intocable"
    },
    "butt": "#08080a",
    "accent": "#ffce46",
    "ring": "#fff4c8",
    "carbon": true
  },
  "cue_midas": {
    "name": {
      "en": "Midas",
      "pt": "Midas",
      "es": "Midas"
    },
    "butt": "#e2b246",
    "accent": "#78460a",
    "ring": "#ffecaa",
    "carbon": true
  },
  "cue_runner": {
    "name": {
      "en": "Table runner",
      "pt": "Limpa-mesa",
      "es": "Limpiamesas"
    },
    "butt": "#1e2028",
    "accent": "#d2463c",
    "ring": "#e6e8f0",
    "carbon": true
  },
  "cue_empire": {
    "name": {
      "en": "Empire",
      "pt": "Império",
      "es": "Imperio"
    },
    "butt": "#600612",
    "accent": "#f4c85c",
    "ring": "#ffecaa",
    "carbon": true
  },
  "cue_millennium": {
    "name": {
      "en": "Millennium",
      "pt": "Milênio",
      "es": "Milenio"
    },
    "butt": "#0a0618",
    "accent": "#ffbe5a",
    "ring": "#fff0c8",
    "carbon": true
  },
  "cue_four_corners": {
    "name": {
      "en": "Four corners",
      "pt": "Quatro cantos",
      "es": "Cuatro esquinas"
    },
    "butt": "#e2f0fa",
    "accent": "#4696ff",
    "ring": "#c8e6ff",
    "carbon": true
  },
  "cue_comeback": {
    "name": {
      "en": "Back from the dead",
      "pt": "De volta dos mortos",
      "es": "De vuelta de entre los muertos"
    },
    "butt": "#1a1412",
    "accent": "#78ff5a",
    "ring": "#dcffc8",
    "carbon": true
  },
  "cue_season_champion": {
    "name": {
      "en": "Season champion",
      "pt": "Campeão da temporada",
      "es": "Campeón de la temporada"
    },
    "butt": "#0c1438",
    "accent": "#face5a",
    "ring": "#fff6d2",
    "carbon": true
  },
  "cue_christmas": {
    "name": {
      "en": "Candy cane",
      "pt": "Bengala de Natal",
      "es": "Bastón de caramelo"
    },
    "butt": "#f6f4f0",
    "accent": "#d61828",
    "ring": "#288c46",
    "carbon": false
  },
  "cue_new_year": {
    "name": {
      "en": "Countdown",
      "pt": "Contagem regressiva",
      "es": "Cuenta atrás"
    },
    "butt": "#0a0a0e",
    "accent": "#f6ce60",
    "ring": "#d6dce8",
    "carbon": true
  },
  "cue_carnival": {
    "name": {
      "en": "Carnival",
      "pt": "Carnaval",
      "es": "Carnaval"
    },
    "butt": "#24145a",
    "accent": "#ff3caa",
    "ring": "#ffd628",
    "carbon": false
  },
  "cue_easter": {
    "name": {
      "en": "Easter egg",
      "pt": "Ovo de Páscoa",
      "es": "Huevo de Pascua"
    },
    "butt": "#d6c4f0",
    "accent": "#8cdcbe",
    "ring": "#ffc8dc",
    "carbon": false
  },
  "cue_festa_junina": {
    "name": {
      "en": "Festa junina",
      "pt": "Festa junina",
      "es": "Festa junina"
    },
    "butt": "#b08048",
    "accent": "#e6323c",
    "ring": "#2878dc",
    "carbon": false
  },
  "cue_halloween": {
    "name": {
      "en": "Spider web",
      "pt": "Teia de aranha",
      "es": "Telaraña"
    },
    "butt": "#120e14",
    "accent": "#ff8014",
    "ring": "#963cc8",
    "carbon": true
  },
  "cue_winter_cup": {
    "name": {
      "en": "Winter cup",
      "pt": "Copa de inverno",
      "es": "Copa de invierno"
    },
    "butt": "#142c5c",
    "accent": "#e2f0ff",
    "ring": "#b4c8e6",
    "carbon": true
  },
  "cue_summer_cup": {
    "name": {
      "en": "Summer cup",
      "pt": "Copa de verão",
      "es": "Copa de verano"
    },
    "butt": "#280a1e",
    "accent": "#ffaa28",
    "ring": "#ff5a78",
    "carbon": true
  },
  "cue_anniversary": {
    "name": {
      "en": "Anniversary",
      "pt": "Aniversário",
      "es": "Aniversario"
    },
    "butt": "#ece6da",
    "accent": "#c8a046",
    "ring": "#961e32",
    "carbon": true
  },
  "cue_world_cup": {
    "name": {
      "en": "World cup",
      "pt": "Copa do Mundo",
      "es": "Copa del Mundo"
    },
    "butt": "#10783c",
    "accent": "#fcd61e",
    "ring": "#1e3caa",
    "carbon": false
  },
  "vip_month_2027_01": {
    "name": {
      "en": "New dawn",
      "pt": "Novo amanhecer",
      "es": "Nuevo amanecer"
    },
    "butt": "#1e1032",
    "accent": "#ffbe6e",
    "ring": "#ffecc8",
    "carbon": true
  },
  "vip_month_2027_04": {
    "name": {
      "en": "Sakura",
      "pt": "Sakura",
      "es": "Sakura"
    },
    "butt": "#fadce4",
    "accent": "#e26e96",
    "ring": "#fff6f0",
    "carbon": false
  },
  "vip_month_2027_07": {
    "name": {
      "en": "Tide",
      "pt": "Maré",
      "es": "Marea"
    },
    "butt": "#0c3258",
    "accent": "#64d2e6",
    "ring": "#e6f6fa",
    "carbon": true
  },
  "vip_month_2027_10": {
    "name": {
      "en": "Witching hour",
      "pt": "Hora das bruxas",
      "es": "Hora de las brujas"
    },
    "butt": "#14081e",
    "accent": "#8cff78",
    "ring": "#be78ff",
    "carbon": true
  }
};

/** The frames of the shop, around a player's name card (`retired`: no longer won, kept by who has it). */
export const FRAMES: Record<string, { name: Names; a: string; b: string; shine: boolean; retired?: true }> = {
  "frame_none": {
    "name": {
      "en": "No frame",
      "pt": "Sem moldura",
      "es": "Sin marco"
    },
    "a": "#000000",
    "b": "#000000",
    "shine": false
  },
  "frame_bronze": {
    "name": {
      "en": "Bronze",
      "pt": "Bronze",
      "es": "Bronce"
    },
    "a": "#b0703c",
    "b": "#6e4222",
    "shine": false
  },
  "frame_silver": {
    "name": {
      "en": "Silver",
      "pt": "Prata",
      "es": "Plata"
    },
    "a": "#d6dae2",
    "b": "#828892",
    "shine": false
  },
  "frame_gold": {
    "name": {
      "en": "Gold",
      "pt": "Ouro",
      "es": "Oro"
    },
    "a": "#f0c85a",
    "b": "#aa7828",
    "shine": true
  },
  "frame_felt": {
    "name": {
      "en": "Green felt",
      "pt": "Feltro verde",
      "es": "Fieltro verde"
    },
    "a": "#288c50",
    "b": "#104628",
    "shine": false
  },
  "frame_wood": {
    "name": {
      "en": "Mahogany",
      "pt": "Mogno",
      "es": "Caoba"
    },
    "a": "#823c22",
    "b": "#461e10",
    "shine": false
  },
  "frame_ice": {
    "name": {
      "en": "Ice",
      "pt": "Gelo",
      "es": "Hielo"
    },
    "a": "#bee6fa",
    "b": "#5aa0d2",
    "shine": true
  },
  "frame_fire": {
    "name": {
      "en": "Fire",
      "pt": "Fogo",
      "es": "Fuego"
    },
    "a": "#ffb428",
    "b": "#d22814",
    "shine": true
  },
  "frame_neon": {
    "name": {
      "en": "Neon",
      "pt": "Neon",
      "es": "Neón"
    },
    "a": "#00f0dc",
    "b": "#dc28f0",
    "shine": true
  },
  "frame_diamond": {
    "name": {
      "en": "Diamond",
      "pt": "Diamante",
      "es": "Diamante"
    },
    "a": "#e6faff",
    "b": "#8cc8ff",
    "shine": true
  },
  "frame_crown": {
    "name": {
      "en": "VIP crown",
      "pt": "Coroa VIP",
      "es": "Corona VIP"
    },
    "a": "#fad66e",
    "b": "#be8228",
    "shine": true
  },
  "frame_amethyst": {
    "name": {
      "en": "Amethyst",
      "pt": "Ametista",
      "es": "Amatista"
    },
    "a": "#c896ff",
    "b": "#6428aa",
    "shine": true
  },
  "frame_champion": {
    "name": {
      "en": "Champion",
      "pt": "Campeão",
      "es": "Campeón"
    },
    "a": "#fadc78",
    "b": "#aa141e",
    "shine": true
  },
  "frame_obsidian": {
    "name": {
      "en": "Obsidian",
      "pt": "Obsidiana",
      "es": "Obsidiana"
    },
    "a": "#464654",
    "b": "#0a0a0e",
    "shine": true
  },
  "frame_prism": {
    "name": {
      "en": "Prism",
      "pt": "Prisma",
      "es": "Prisma"
    },
    "a": "#78f0ff",
    "b": "#ff5ac8",
    "shine": true
  },
  "frame_league_amateur": {
    "name": {
      "en": "Amateur league frame",
      "pt": "Moldura da liga Amador",
      "es": "Marco de la liga Aficionado"
    },
    "a": "#ede3cc",
    "b": "#966c42",
    "shine": false
  },
  "frame_league_skilled": {
    "name": {
      "en": "Skilled league frame",
      "pt": "Moldura da liga Habilidoso",
      "es": "Marco de la liga Hábil"
    },
    "a": "#73db85",
    "b": "#16683a",
    "shine": false
  },
  "frame_league_professional": {
    "name": {
      "en": "Professional league frame",
      "pt": "Moldura da liga Profissional",
      "es": "Marco de la liga Profesional"
    },
    "a": "#6bb8ff",
    "b": "#124296",
    "shine": true
  },
  "frame_league_master": {
    "name": {
      "en": "Master league frame",
      "pt": "Moldura da liga Mestre",
      "es": "Marco de la liga Maestro"
    },
    "a": "#c78fff",
    "b": "#4e2296",
    "shine": true
  },
  "frame_league_grandmaster": {
    "name": {
      "en": "Grandmaster league frame",
      "pt": "Moldura da liga Grão-Mestre",
      "es": "Marco de la liga Gran maestro"
    },
    "a": "#ffa138",
    "b": "#96260e",
    "shine": true
  },
  "frame_league_legend": {
    "name": {
      "en": "Legend league frame",
      "pt": "Moldura da liga Lenda",
      "es": "Marco de la liga Leyenda"
    },
    "a": "#ffe282",
    "b": "#b07010",
    "shine": true
  },
  "frame_legend": {
    "name": {
      "en": "Legend",
      "pt": "Lenda",
      "es": "Leyenda"
    },
    "a": "#ffdc78",
    "b": "#7828c8",
    "shine": true,
    "retired": true
  },
  "frame_ruby": {
    "name": {
      "en": "Ruby",
      "pt": "Rubi",
      "es": "Rubí"
    },
    "a": "#ff788c",
    "b": "#96001e",
    "shine": true
  },
  "frame_phantom": {
    "name": {
      "en": "Phantom",
      "pt": "Fantasma",
      "es": "Fantasma"
    },
    "a": "#c8fff0",
    "b": "#28465a",
    "shine": true
  },
  "frame_season": {
    "name": {
      "en": "Season champion",
      "pt": "Campeão da temporada",
      "es": "Campeón de la temporada"
    },
    "a": "#ffeca0",
    "b": "#1e3282",
    "shine": true
  },
  "frame_pro": {
    "name": {
      "en": "Pro tour",
      "pt": "Circuito profissional",
      "es": "Circuito profesional"
    },
    "a": "#f0f4fa",
    "b": "#1e78dc",
    "shine": true
  },
  "vip_month_2027_02": {
    "name": {
      "en": "Carnival",
      "pt": "Carnaval",
      "es": "Carnaval"
    },
    "a": "#ffd628",
    "b": "#dc1496",
    "shine": true
  },
  "vip_month_2027_05": {
    "name": {
      "en": "Rose garden",
      "pt": "Jardim de rosas",
      "es": "Rosaleda"
    },
    "a": "#ffbec8",
    "b": "#287846",
    "shine": true
  },
  "vip_month_2027_08": {
    "name": {
      "en": "Golden hour",
      "pt": "Hora dourada",
      "es": "Hora dorada"
    },
    "a": "#ffdc78",
    "b": "#e65a1e",
    "shine": true
  },
  "vip_month_2027_11": {
    "name": {
      "en": "Ember",
      "pt": "Brasa",
      "es": "Brasa"
    },
    "a": "#ffa03c",
    "b": "#320e0a",
    "shine": true
  }
};

/** Each league's own item, by the league's code: never sold, it comes with reaching the league. */
export const LEAGUE_ITEMS: Record<string, { code: string; kind: "frame" | "cloth" | "cue" }> = {
  "amateur_1": {
    "code": "frame_league_amateur",
    "kind": "frame"
  },
  "amateur_2": {
    "code": "cloth_league_amateur",
    "kind": "cloth"
  },
  "skilled_1": {
    "code": "frame_league_skilled",
    "kind": "frame"
  },
  "skilled_2": {
    "code": "cue_league_skilled",
    "kind": "cue"
  },
  "professional_1": {
    "code": "frame_league_professional",
    "kind": "frame"
  },
  "professional_2": {
    "code": "cloth_league_professional",
    "kind": "cloth"
  },
  "master_1": {
    "code": "frame_league_master",
    "kind": "frame"
  },
  "master_2": {
    "code": "cue_league_master",
    "kind": "cue"
  },
  "grandmaster_1": {
    "code": "frame_league_grandmaster",
    "kind": "frame"
  },
  "grandmaster_2": {
    "code": "cloth_league_grandmaster",
    "kind": "cloth"
  },
  "legend": {
    "code": "frame_league_legend",
    "kind": "frame"
  }
};

/** The achievements: names, descriptions and medals (`retired`: no longer won, kept by who has it). */
export const ACHIEVEMENTS: Record<string, { name: Names; description: Names; medal: "bronze" | "silver" | "gold" | "diamond" | "ruby"; retired?: true }> = {
  "games_1": {
    "name": {
      "en": "First break",
      "pt": "Primeira saída",
      "es": "Primer saque"
    },
    "description": {
      "en": "Play your first rated game.",
      "pt": "Jogue sua primeira partida valendo rating.",
      "es": "Juega tu primera partida con rating."
    },
    "medal": "bronze"
  },
  "games_10": {
    "name": {
      "en": "Regular",
      "pt": "Frequentador",
      "es": "Habitual"
    },
    "description": {
      "en": "Play 10 rated games.",
      "pt": "Jogue 10 partidas valendo rating.",
      "es": "Juega 10 partidas con rating."
    },
    "medal": "bronze"
  },
  "games_100": {
    "name": {
      "en": "Hustler",
      "pt": "Malandro da sinuca",
      "es": "Buscavidas"
    },
    "description": {
      "en": "Play 100 rated games.",
      "pt": "Jogue 100 partidas valendo rating.",
      "es": "Juega 100 partidas con rating."
    },
    "medal": "silver"
  },
  "games_500": {
    "name": {
      "en": "Pool hall legend",
      "pt": "Lenda do salão",
      "es": "Leyenda del salón"
    },
    "description": {
      "en": "Play 500 rated games.",
      "pt": "Jogue 500 partidas valendo rating.",
      "es": "Juega 500 partidas con rating."
    },
    "medal": "gold"
  },
  "games_1000": {
    "name": {
      "en": "Lives at the table",
      "pt": "Mora na mesa",
      "es": "Vive en la mesa"
    },
    "description": {
      "en": "Play 1,000 rated games.",
      "pt": "Jogue 1.000 partidas valendo rating.",
      "es": "Juega 1.000 partidas con rating."
    },
    "medal": "diamond"
  },
  "games_2500": {
    "name": {
      "en": "Institution",
      "pt": "Instituição",
      "es": "Institución"
    },
    "description": {
      "en": "Play 2,500 rated games.",
      "pt": "Jogue 2.500 partidas valendo rating.",
      "es": "Juega 2.500 partidas con rating."
    },
    "medal": "diamond"
  },
  "wins_1": {
    "name": {
      "en": "First blood",
      "pt": "Primeira vitória",
      "es": "Primera sangre"
    },
    "description": {
      "en": "Win a rated game.",
      "pt": "Vença uma partida valendo rating.",
      "es": "Gana una partida con rating."
    },
    "medal": "bronze"
  },
  "wins_10": {
    "name": {
      "en": "On a roll",
      "pt": "Embalado",
      "es": "En racha"
    },
    "description": {
      "en": "Win 10 rated games.",
      "pt": "Vença 10 partidas valendo rating.",
      "es": "Gana 10 partidas con rating."
    },
    "medal": "bronze"
  },
  "wins_50": {
    "name": {
      "en": "Shark",
      "pt": "Tubarão",
      "es": "Tiburón"
    },
    "description": {
      "en": "Win 50 rated games.",
      "pt": "Vença 50 partidas valendo rating.",
      "es": "Gana 50 partidas con rating."
    },
    "medal": "silver"
  },
  "wins_100": {
    "name": {
      "en": "Centurion",
      "pt": "Centurião",
      "es": "Centurión"
    },
    "description": {
      "en": "Win 100 rated games.",
      "pt": "Vença 100 partidas valendo rating.",
      "es": "Gana 100 partidas con rating."
    },
    "medal": "silver"
  },
  "wins_500": {
    "name": {
      "en": "Unstoppable",
      "pt": "Imparável",
      "es": "Imparable"
    },
    "description": {
      "en": "Win 500 rated games.",
      "pt": "Vença 500 partidas valendo rating.",
      "es": "Gana 500 partidas con rating."
    },
    "medal": "diamond"
  },
  "wins_1000": {
    "name": {
      "en": "Living legend",
      "pt": "Lenda viva",
      "es": "Leyenda viva"
    },
    "description": {
      "en": "Win 1,000 rated games.",
      "pt": "Vença 1.000 partidas valendo rating.",
      "es": "Gana 1.000 partidas con rating."
    },
    "medal": "diamond"
  },
  "eight_10": {
    "name": {
      "en": "Eight is enough",
      "pt": "A oito basta",
      "es": "Con la ocho basta"
    },
    "description": {
      "en": "Win 10 rated games on the 8-ball.",
      "pt": "Vença 10 partidas valendo rating na bola 8.",
      "es": "Gana 10 partidas con rating metiendo la 8."
    },
    "medal": "bronze"
  },
  "eight_50": {
    "name": {
      "en": "Black ball",
      "pt": "Bola preta",
      "es": "Bola negra"
    },
    "description": {
      "en": "Win 50 rated games on the 8-ball.",
      "pt": "Vença 50 partidas valendo rating na bola 8.",
      "es": "Gana 50 partidas con rating metiendo la 8."
    },
    "medal": "silver"
  },
  "eight_100": {
    "name": {
      "en": "Closer",
      "pt": "Finalizador",
      "es": "Rematador"
    },
    "description": {
      "en": "Win 100 rated games on the 8-ball.",
      "pt": "Vença 100 partidas valendo rating na bola 8.",
      "es": "Gana 100 partidas con rating metiendo la 8."
    },
    "medal": "gold"
  },
  "eight_250": {
    "name": {
      "en": "Executioner",
      "pt": "Carrasco",
      "es": "Verdugo"
    },
    "description": {
      "en": "Win 250 rated games on the 8-ball.",
      "pt": "Vença 250 partidas valendo rating na bola 8.",
      "es": "Gana 250 partidas con rating metiendo la 8."
    },
    "medal": "diamond"
  },
  "eight_500": {
    "name": {
      "en": "The last word",
      "pt": "A última palavra",
      "es": "La última palabra"
    },
    "description": {
      "en": "Win 500 rated games on the 8-ball.",
      "pt": "Vença 500 partidas valendo rating na bola 8.",
      "es": "Gana 500 partidas con rating con la bola 8."
    },
    "medal": "diamond"
  },
  "league_amateur_1": {
    "name": {
      "en": "Amateur I",
      "pt": "Amador I",
      "es": "Aficionado I"
    },
    "description": {
      "en": "Reach the Amateur I league.",
      "pt": "Chegue à liga Amador I.",
      "es": "Alcanza la liga Aficionado I."
    },
    "medal": "bronze"
  },
  "league_amateur_2": {
    "name": {
      "en": "Amateur II",
      "pt": "Amador II",
      "es": "Aficionado II"
    },
    "description": {
      "en": "Reach the Amateur II league.",
      "pt": "Chegue à liga Amador II.",
      "es": "Alcanza la liga Aficionado II."
    },
    "medal": "bronze"
  },
  "league_skilled_1": {
    "name": {
      "en": "Skilled I",
      "pt": "Habilidoso I",
      "es": "Hábil I"
    },
    "description": {
      "en": "Reach the Skilled I league.",
      "pt": "Chegue à liga Habilidoso I.",
      "es": "Alcanza la liga Hábil I."
    },
    "medal": "silver"
  },
  "league_skilled_2": {
    "name": {
      "en": "Skilled II",
      "pt": "Habilidoso II",
      "es": "Hábil II"
    },
    "description": {
      "en": "Reach the Skilled II league.",
      "pt": "Chegue à liga Habilidoso II.",
      "es": "Alcanza la liga Hábil II."
    },
    "medal": "silver"
  },
  "league_professional_1": {
    "name": {
      "en": "Professional I",
      "pt": "Profissional I",
      "es": "Profesional I"
    },
    "description": {
      "en": "Reach the Professional I league.",
      "pt": "Chegue à liga Profissional I.",
      "es": "Alcanza la liga Profesional I."
    },
    "medal": "gold"
  },
  "league_professional_2": {
    "name": {
      "en": "Professional II",
      "pt": "Profissional II",
      "es": "Profesional II"
    },
    "description": {
      "en": "Reach the Professional II league.",
      "pt": "Chegue à liga Profissional II.",
      "es": "Alcanza la liga Profesional II."
    },
    "medal": "gold"
  },
  "league_master_1": {
    "name": {
      "en": "Master I",
      "pt": "Mestre I",
      "es": "Maestro I"
    },
    "description": {
      "en": "Reach the Master I league.",
      "pt": "Chegue à liga Mestre I.",
      "es": "Alcanza la liga Maestro I."
    },
    "medal": "diamond"
  },
  "league_master_2": {
    "name": {
      "en": "Master II",
      "pt": "Mestre II",
      "es": "Maestro II"
    },
    "description": {
      "en": "Reach the Master II league.",
      "pt": "Chegue à liga Mestre II.",
      "es": "Alcanza la liga Maestro II."
    },
    "medal": "diamond"
  },
  "league_grandmaster_1": {
    "name": {
      "en": "Grandmaster I",
      "pt": "Grão-Mestre I",
      "es": "Gran maestro I"
    },
    "description": {
      "en": "Reach the Grandmaster I league.",
      "pt": "Chegue à liga Grão-Mestre I.",
      "es": "Alcanza la liga Gran maestro I."
    },
    "medal": "diamond"
  },
  "league_grandmaster_2": {
    "name": {
      "en": "Grandmaster II",
      "pt": "Grão-Mestre II",
      "es": "Gran maestro II"
    },
    "description": {
      "en": "Reach the Grandmaster II league.",
      "pt": "Chegue à liga Grão-Mestre II.",
      "es": "Alcanza la liga Gran maestro II."
    },
    "medal": "diamond"
  },
  "league_legend": {
    "name": {
      "en": "Legend",
      "pt": "Lenda",
      "es": "Leyenda"
    },
    "description": {
      "en": "Reach the Legend league.",
      "pt": "Chegue à liga Lenda.",
      "es": "Alcanza la liga Leyenda."
    },
    "medal": "ruby"
  },
  "rating_1300": {
    "name": {
      "en": "Skilled",
      "pt": "Habilidoso",
      "es": "Hábil"
    },
    "description": {
      "en": "Reach a rating of 1300.",
      "pt": "Alcance 1300 de rating.",
      "es": "Alcanza un rating de 1300."
    },
    "medal": "bronze",
    "retired": true
  },
  "rating_1500": {
    "name": {
      "en": "Expert",
      "pt": "Experiente",
      "es": "Experto"
    },
    "description": {
      "en": "Reach a rating of 1500.",
      "pt": "Alcance 1500 de rating.",
      "es": "Alcanza un rating de 1500."
    },
    "medal": "silver",
    "retired": true
  },
  "rating_1700": {
    "name": {
      "en": "Master",
      "pt": "Mestre",
      "es": "Maestro"
    },
    "description": {
      "en": "Reach a rating of 1700.",
      "pt": "Alcance 1700 de rating.",
      "es": "Alcanza un rating de 1700."
    },
    "medal": "gold",
    "retired": true
  },
  "rating_1900": {
    "name": {
      "en": "Grandmaster",
      "pt": "Grão-mestre",
      "es": "Gran maestro"
    },
    "description": {
      "en": "Reach a rating of 1900.",
      "pt": "Alcance 1900 de rating.",
      "es": "Alcanza un rating de 1900."
    },
    "medal": "diamond",
    "retired": true
  },
  "rating_2100": {
    "name": {
      "en": "Legend",
      "pt": "Lenda",
      "es": "Leyenda"
    },
    "description": {
      "en": "Reach a rating of 2100.",
      "pt": "Alcance 2100 de rating.",
      "es": "Alcanza un rating de 2100."
    },
    "medal": "ruby",
    "retired": true
  },
  "streak_5": {
    "name": {
      "en": "Hot hand",
      "pt": "Mão quente",
      "es": "Racha caliente"
    },
    "description": {
      "en": "Win 5 rated games in a row.",
      "pt": "Vença 5 partidas valendo rating seguidas.",
      "es": "Gana 5 partidas con rating seguidas."
    },
    "medal": "bronze"
  },
  "streak_10": {
    "name": {
      "en": "On fire",
      "pt": "Pegando fogo",
      "es": "En llamas"
    },
    "description": {
      "en": "Win 10 rated games in a row.",
      "pt": "Vença 10 partidas valendo rating seguidas.",
      "es": "Gana 10 partidas con rating seguidas."
    },
    "medal": "silver"
  },
  "streak_15": {
    "name": {
      "en": "Unbeatable",
      "pt": "Imbatível",
      "es": "Invencible"
    },
    "description": {
      "en": "Win 15 rated games in a row.",
      "pt": "Vença 15 partidas valendo rating seguidas.",
      "es": "Gana 15 partidas con rating seguidas."
    },
    "medal": "gold"
  },
  "streak_30": {
    "name": {
      "en": "Untouchable",
      "pt": "Intocável",
      "es": "Intocable"
    },
    "description": {
      "en": "Win 30 rated games in a row.",
      "pt": "Vença 30 partidas valendo rating seguidas.",
      "es": "Gana 30 partidas con rating seguidas."
    },
    "medal": "ruby"
  },
  "runout_1": {
    "name": {
      "en": "Break and run",
      "pt": "Saída e limpeza",
      "es": "Saque y limpia"
    },
    "description": {
      "en": "Win a rated game from the break without your opponent getting a shot.",
      "pt": "Vença valendo rating desde a saída sem o adversário dar uma tacada.",
      "es": "Gana una partida con rating desde el saque sin que tu rival tire."
    },
    "medal": "silver"
  },
  "runout_5": {
    "name": {
      "en": "Clinical",
      "pt": "Clínico",
      "es": "Clínico"
    },
    "description": {
      "en": "Break and run 5 times.",
      "pt": "Faça 5 vezes a saída e limpe a mesa.",
      "es": "Saca y limpia la mesa 5 veces."
    },
    "medal": "diamond"
  },
  "runout_10": {
    "name": {
      "en": "Table runner",
      "pt": "Limpa-mesa",
      "es": "Limpiamesas"
    },
    "description": {
      "en": "Break and run 10 times.",
      "pt": "Faça 10 vezes a saída e limpe a mesa.",
      "es": "Saca y limpia la mesa 10 veces."
    },
    "medal": "ruby"
  },
  "shutout_1": {
    "name": {
      "en": "Shutout",
      "pt": "Capote",
      "es": "Capote"
    },
    "description": {
      "en": "Win a rated game before your opponent sinks a ball of their group.",
      "pt": "Vença valendo rating sem o adversário fazer nem uma bola.",
      "es": "Gana una partida con rating antes de que tu rival meta una bola de su grupo."
    },
    "medal": "bronze"
  },
  "shutout_10": {
    "name": {
      "en": "Whitewash",
      "pt": "Atropelo",
      "es": "Paliza"
    },
    "description": {
      "en": "Win 10 rated shutouts.",
      "pt": "Vença 10 partidas valendo rating sem o adversário encaçapar nenhuma bola.",
      "es": "Gana 10 capotes con rating."
    },
    "medal": "gold"
  },
  "shutout_25": {
    "name": {
      "en": "Iron curtain",
      "pt": "Cortina de ferro",
      "es": "Telón de acero"
    },
    "description": {
      "en": "Win 25 rated shutouts.",
      "pt": "Vença 25 partidas valendo rating sem o adversário encaçapar nenhuma bola.",
      "es": "Gana 25 capotes con rating."
    },
    "medal": "diamond"
  },
  "casual_25": {
    "name": {
      "en": "Just for fun",
      "pt": "Só pela diversão",
      "es": "Solo por diversión"
    },
    "description": {
      "en": "Play 25 casual games.",
      "pt": "Jogue 25 partidas amistosas.",
      "es": "Juega 25 partidas amistosas."
    },
    "medal": "bronze"
  },
  "friend_1": {
    "name": {
      "en": "Good company",
      "pt": "Boa companhia",
      "es": "Buena compañía"
    },
    "description": {
      "en": "Make a friend.",
      "pt": "Faça um amigo.",
      "es": "Haz un amigo."
    },
    "medal": "bronze"
  },
  "friend_10": {
    "name": {
      "en": "Popular",
      "pt": "Popular",
      "es": "Popular"
    },
    "description": {
      "en": "Have 10 friends.",
      "pt": "Tenha 10 amigos.",
      "es": "Ten 10 amigos."
    },
    "medal": "bronze"
  },
  "tournament_play": {
    "name": {
      "en": "Competitor",
      "pt": "Competidor",
      "es": "Competidor"
    },
    "description": {
      "en": "Play in a tournament.",
      "pt": "Jogue um torneio.",
      "es": "Juega un torneo."
    },
    "medal": "bronze"
  },
  "tournament_win": {
    "name": {
      "en": "Champion",
      "pt": "Campeão",
      "es": "Campeón"
    },
    "description": {
      "en": "Win a tournament.",
      "pt": "Vença um torneio.",
      "es": "Gana un torneo."
    },
    "medal": "gold"
  },
  "tournament_win_5": {
    "name": {
      "en": "Dynasty",
      "pt": "Dinastia",
      "es": "Dinastía"
    },
    "description": {
      "en": "Win 5 tournaments.",
      "pt": "Vença 5 torneios.",
      "es": "Gana 5 torneos."
    },
    "medal": "diamond"
  },
  "tournament_win_10": {
    "name": {
      "en": "Empire",
      "pt": "Império",
      "es": "Imperio"
    },
    "description": {
      "en": "Win 10 tournaments.",
      "pt": "Vença 10 torneios.",
      "es": "Gana 10 torneos."
    },
    "medal": "ruby"
  },
  "golden_break": {
    "name": {
      "en": "Golden break",
      "pt": "Saída de ouro",
      "es": "Saque de oro"
    },
    "description": {
      "en": "Win a rated game by sinking only the 8-ball on the break.",
      "pt": "Vença valendo rating encaçapando só a bola 8 na saída.",
      "es": "Gana una partida con rating metiendo solo la bola 8 en el saque."
    },
    "medal": "ruby"
  },
  "veteran_30": {
    "name": {
      "en": "Familiar face",
      "pt": "Rosto conhecido",
      "es": "Cara conocida"
    },
    "description": {
      "en": "Have an account for 30 days.",
      "pt": "Tenha uma conta há 30 dias.",
      "es": "Ten una cuenta desde hace 30 días."
    },
    "medal": "bronze"
  },
  "veteran_180": {
    "name": {
      "en": "Half a year",
      "pt": "Meio ano de casa",
      "es": "Medio año"
    },
    "description": {
      "en": "Have an account for six months.",
      "pt": "Tenha uma conta há seis meses.",
      "es": "Ten una cuenta desde hace seis meses."
    },
    "medal": "bronze"
  },
  "veteran_365": {
    "name": {
      "en": "First anniversary",
      "pt": "Primeiro aniversário",
      "es": "Primer aniversario"
    },
    "description": {
      "en": "Have an account for a year.",
      "pt": "Tenha uma conta há um ano.",
      "es": "Ten una cuenta desde hace un año."
    },
    "medal": "silver"
  },
  "veteran_730": {
    "name": {
      "en": "Second anniversary",
      "pt": "Segundo aniversário",
      "es": "Segundo aniversario"
    },
    "description": {
      "en": "Have an account for two years.",
      "pt": "Tenha uma conta há dois anos.",
      "es": "Ten una cuenta desde hace dos años."
    },
    "medal": "silver"
  },
  "veteran_1095": {
    "name": {
      "en": "Third anniversary",
      "pt": "Terceiro aniversário",
      "es": "Tercer aniversario"
    },
    "description": {
      "en": "Have an account for three years.",
      "pt": "Tenha uma conta há três anos.",
      "es": "Ten una cuenta desde hace tres años."
    },
    "medal": "silver"
  },
  "veteran_1825": {
    "name": {
      "en": "Five years at the table",
      "pt": "Cinco anos de mesa",
      "es": "Cinco años en la mesa"
    },
    "description": {
      "en": "Have an account for five years.",
      "pt": "Tenha uma conta há cinco anos.",
      "es": "Ten una cuenta desde hace cinco años."
    },
    "medal": "silver"
  },
  "level_5": {
    "name": {
      "en": "Level 5",
      "pt": "Nível 5",
      "es": "Nivel 5"
    },
    "description": {
      "en": "Reach level 5.",
      "pt": "Chegue ao nível 5.",
      "es": "Llega al nivel 5."
    },
    "medal": "bronze"
  },
  "level_10": {
    "name": {
      "en": "Level 10",
      "pt": "Nível 10",
      "es": "Nivel 10"
    },
    "description": {
      "en": "Reach level 10.",
      "pt": "Chegue ao nível 10.",
      "es": "Llega al nivel 10."
    },
    "medal": "silver"
  },
  "level_15": {
    "name": {
      "en": "Level 15",
      "pt": "Nível 15",
      "es": "Nivel 15"
    },
    "description": {
      "en": "Reach level 15.",
      "pt": "Chegue ao nível 15.",
      "es": "Llega al nivel 15."
    },
    "medal": "silver"
  },
  "level_20": {
    "name": {
      "en": "Level 20",
      "pt": "Nível 20",
      "es": "Nivel 20"
    },
    "description": {
      "en": "Reach level 20.",
      "pt": "Chegue ao nível 20.",
      "es": "Llega al nivel 20."
    },
    "medal": "gold"
  },
  "level_30": {
    "name": {
      "en": "Level 30",
      "pt": "Nível 30",
      "es": "Nivel 30"
    },
    "description": {
      "en": "Reach level 30.",
      "pt": "Chegue ao nível 30.",
      "es": "Llega al nivel 30."
    },
    "medal": "gold"
  },
  "level_40": {
    "name": {
      "en": "Level 40",
      "pt": "Nível 40",
      "es": "Nivel 40"
    },
    "description": {
      "en": "Reach level 40.",
      "pt": "Chegue ao nível 40.",
      "es": "Llega al nivel 40."
    },
    "medal": "diamond"
  },
  "level_50": {
    "name": {
      "en": "Level 50",
      "pt": "Nível 50",
      "es": "Nivel 50"
    },
    "description": {
      "en": "Reach level 50.",
      "pt": "Chegue ao nível 50.",
      "es": "Llega al nivel 50."
    },
    "medal": "ruby"
  },
  "ladder_champion": {
    "name": {
      "en": "Champion of the tour",
      "pt": "Campeão do circuito",
      "es": "Campeón del circuito"
    },
    "description": {
      "en": "Beat all fifteen opponents of the computer tour.",
      "pt": "Vença os quinze adversários do circuito contra o computador.",
      "es": "Vence a los quince rivales del circuito contra la computadora."
    },
    "medal": "diamond"
  },
  "event_halloween": {
    "name": {
      "en": "Haunted table",
      "pt": "Mesa assombrada",
      "es": "Mesa embrujada"
    },
    "description": {
      "en": "Win a rated game during Halloween (Oct 24 – Nov 2).",
      "pt": "Vença uma partida valendo rating no Halloween (24/out – 2/nov).",
      "es": "Gana una partida con rating en Halloween (24 oct – 2 nov)."
    },
    "medal": "bronze"
  },
  "event_winter": {
    "name": {
      "en": "Winter league",
      "pt": "Liga de fim de ano",
      "es": "Liga de invierno"
    },
    "description": {
      "en": "Win a rated game over the holidays (Dec 15 – Jan 6).",
      "pt": "Vença uma partida valendo rating nas festas (15/dez – 6/jan).",
      "es": "Gana una partida con rating en las fiestas (15 dic – 6 ene)."
    },
    "medal": "bronze"
  },
  "event_new_year": {
    "name": {
      "en": "Fireworks",
      "pt": "Fogos de artifício",
      "es": "Fuegos artificiales"
    },
    "description": {
      "en": "Win a rated game at the turn of the year (Dec 31 – Jan 1).",
      "pt": "Vença uma partida valendo rating na virada do ano (31/dez – 1/jan).",
      "es": "Gana una partida con rating en el cambio de año (31 dic – 1 ene)."
    },
    "medal": "silver"
  },
  "event_carnival": {
    "name": {
      "en": "Carnival",
      "pt": "Carnaval",
      "es": "Carnaval"
    },
    "description": {
      "en": "Win a rated game in Carnival season (Feb 1 – Mar 10).",
      "pt": "Vença uma partida valendo rating na época do Carnaval (1/fev – 10/mar).",
      "es": "Gana una partida con rating en época de Carnaval (1 feb – 10 mar)."
    },
    "medal": "bronze"
  },
  "event_festa_junina": {
    "name": {
      "en": "June festival",
      "pt": "Festa junina",
      "es": "Fiestas de junio"
    },
    "description": {
      "en": "Win a rated game during the June festivals (Jun 1 – Jun 30).",
      "pt": "Vença uma partida valendo rating durante as festas juninas (1/jun – 30/jun).",
      "es": "Gana una partida con rating durante las fiestas de junio (1 jun – 30 jun)."
    },
    "medal": "bronze"
  }
};
