import type { ReviewWinnerCategory } from '@/lib/reviewUtils';

type OriginalLibraryView = 'birdseye' | 'isometric' | 'elevation';
export type LibraryView = OriginalLibraryView | 'perspective';
export type MuralPositions = Record<OriginalLibraryView, [number, number]>;

export interface LibraryExhibit {
  title: string
  byline: string
  category: ReviewWinnerCategory | 'companion' | 'sequences' | 'archive' | 'foundation'
  object: string
  href: string
  position: MuralPositions
}

export interface ReviewLibraryStorey {
  year: number | 'basement'
  inscription: MuralPositions | null
  exhibits: LibraryExhibit[]
}

export const muralWidth = 864;
export const perspectiveStripHeights = [1418, 2048, 2048, 2048, 2048, 2048, 2048, 1534];
export const perspectiveCrownFloorHeight = 480;
export const perspectiveGalleryFloorHeight = 690;
export const perspectiveInscriptions = new Map<number | 'basement', [number, number]>([
  [2027, [642, 388]], [2026, [626, 795]], [2025, [650, 1283]],
]);

export function muralPoint(positions: MuralPositions, view: LibraryView): [number, number] {
  if (view !== 'perspective') return positions[view];
  const [x, y] = positions.birdseye;
  const crownReduction = 3 * (perspectiveGalleryFloorHeight - perspectiveCrownFloorHeight);
  return [x, y - crownReduction];
}

export const muralHeights: Record<LibraryView, number> = {
  birdseye: 15870,
  perspective: perspectiveStripHeights.reduce((total, height) => total + height, 0),
  isometric: 15609,
  elevation: 5113,
};

export const libraryFloors: ReviewLibraryStorey[] = [
  {
    year: 2027,
    inscription: { birdseye: [642, 465], isometric: [754, 262], elevation: [766, 180] },
    exhibits: [],
  },
  {
    year: 2026,
    inscription: { birdseye: [611, 1155], isometric: [733, 952], elevation: [753, 351] },
    exhibits: [],
  },
  {
    year: 2025,
    inscription: { birdseye: [650, 1845], isometric: [637, 1642], elevation: [511, 501] },
    exhibits: [],
  },
  {
    year: 2024,
    inscription: { birdseye: [622, 2535], isometric: [666, 2332], elevation: [587, 1339] },
    exhibits: [
      {
        title: "Believing In",
        byline: "AnnaSalamon", category: "rationality",
        object: "A working bakery", href: "/posts/duvzdffTzL3dWJcxn",
        position: { birdseye: [216, 2286], isometric: [251, 2198], elevation: [281, 1417] },
      },
      {
        title: "Reliable Sources: The Story of David Gerard",
        byline: "TracingWoodgrains", category: "modeling",
        object: "The chained encyclopedia", href: "/posts/3XNinGkqrHn93dwhY",
        position: { birdseye: [462, 2295], isometric: [391, 2180], elevation: [398, 1403] },
      },
      {
        title: "Overview of strong human intelligence amplification methods",
        byline: "TsviBT", category: "optimization",
        object: "A neuron under glass", href: "/posts/jTiSWHKAtnyA723LE",
        position: { birdseye: [626, 2323], isometric: [509, 2147], elevation: [488, 1404] },
      },
      {
        title: "What Goes Without Saying",
        byline: "sarahconstantin", category: "practical",
        object: "The joiner’s two chairs", href: "/posts/sAcPTiN86fAMSA599",
        position: { birdseye: [698, 2402], isometric: [604, 2192], elevation: [616, 1424] },
      },
      {
        title: "On green",
        byline: "Joe Carlsmith", category: "ai strategy",
        object: "The living tree", href: "/posts/gvNnE6Th594kfdB3z",
        position: { birdseye: [353, 2410], isometric: [391, 2294], elevation: [446, 1487] },
      },
      {
        title: "Alignment Faking in Large Language Models",
        byline: "ryan_greenblatt, evhub, Carson Denison, Benjamin Wright, Fabien Roger, Monte M, Sam Marks, Johannes Treutlein, Sam Bowman, and Buck", category: "ai safety",
        object: "The automaton’s mask", href: "/posts/njAZwT8nkHnjipJku",
        position: { birdseye: [745, 2504], isometric: [566, 2262], elevation: [592, 1494] },
      },
      {
        title: "Repeal the Jones Act of 1920",
        byline: "Zvi", category: "companion",
        object: "The freighter in the lock", href: "/posts/dnH2hauqRbu3GspA2",
        position: { birdseye: [556, 2595], isometric: [753, 2228], elevation: [775, 1447] },
      },
    ],
  },
  {
    year: 2023,
    inscription: { birdseye: [556, 3225], isometric: [742, 3022], elevation: [589, 1543] },
    exhibits: [
      {
        title: "Please don't throw your mind away",
        byline: "TsviBT", category: "rationality",
        object: "A paper glider", href: "/posts/RryyWNmJNnLowbhfC",
        position: { birdseye: [310, 3015], isometric: [293, 2937], elevation: [286, 1584] },
      },
      {
        title: "Social Dark Matter",
        byline: "Duncan Sabien (Inactive)", category: "modeling",
        object: "The dark star chart", href: "/posts/KpMNqA5BiCRozCwM3",
        position: { birdseye: [444, 3047], isometric: [398, 2944], elevation: [405, 1590] },
      },
      {
        title: "Focus on the places where you feel shocked everyone's dropping the ball",
        byline: "So8res", category: "optimization",
        object: "The juggler’s falling balls", href: "/posts/Zp6wG5eQFLGWwcG6j",
        position: { birdseye: [597, 3058], isometric: [490, 2943], elevation: [481, 1597] },
      },
      {
        title: "How to have Polygenically Screened Children",
        byline: "GeneSmith", category: "practical",
        object: "The microscope", href: "/posts/yT22RcWrxZcXyGjsA",
        position: { birdseye: [751, 3095], isometric: [276, 3003], elevation: [588, 1598] },
      },
      {
        title: "Pausing AI Developments Isn't Enough. We Need to Shut it All Down",
        byline: "Eliezer Yudkowsky", category: "ai strategy",
        object: "The open switch", href: "/posts/oM9pEezyCb4dCsuKq",
        position: { birdseye: [258, 3145], isometric: [404, 3018], elevation: [520, 1613] },
      },
      {
        title: "AI Control: Improving Safety Despite Intentional Subversion",
        byline: "Buck, Fabien Roger, ryan_greenblatt, and Kshitij Sachan", category: "ai safety",
        object: "The mechanical fox", href: "/posts/d9FJHawgkiMSPjagR",
        position: { birdseye: [442, 3142], isometric: [565, 3000], elevation: [689, 1603] },
      },
      {
        title: "SolidGoldMagikarp (plus, prompt generation)",
        byline: "Jessica Rumbelow and mwatkins", category: "companion",
        object: "The gilded carp", href: "/posts/aPeJE8bSo6rAFoLqg",
        position: { birdseye: [706, 3237], isometric: [684, 2931], elevation: [789, 1592] },
      },
    ],
  },
  {
    year: 2022,
    inscription: { birdseye: [622, 3915], isometric: [743, 3712], elevation: [585, 1649] },
    exhibits: [
      {
        title: "You Are Not Measuring What You Think You Are Measuring",
        byline: "johnswentworth", category: "rationality",
        object: "The crooked calipers", href: "/posts/9kNxhKWvixtKW5anS",
        position: { birdseye: [775, 3750], isometric: [287, 3632], elevation: [304, 1699] },
      },
      {
        title: "Introduction to abstract entropy",
        byline: "Alex_Altair", category: "modeling",
        object: "The spilling hourglass", href: "/posts/REA49tL5jsh69X3aM",
        position: { birdseye: [610, 3708], isometric: [384, 3625], elevation: [386, 1695] },
      },
      {
        title: "Nonprofit Boards are Weird",
        byline: "HoldenKarnofsky", category: "optimization",
        object: "The empty boardroom", href: "/posts/nSjavaKcBrtNktzGa",
        position: { birdseye: [415, 3724], isometric: [531, 3626], elevation: [481, 1711] },
      },
      {
        title: "Staring into the abyss as a core life skill",
        byline: "benkuhn", category: "practical",
        object: "The reading well", href: "/posts/vzfz4AS6wbooaTeQk",
        position: { birdseye: [525, 3836], isometric: [315, 3694], elevation: [568, 1714] },
      },
      {
        title: "MIRI announces new \"Death With Dignity\" strategy",
        byline: "Eliezer Yudkowsky", category: "ai strategy",
        object: "The storm lantern", href: "/posts/j9Q8bRmwCgXRYAgcJ",
        position: { birdseye: [753, 3838], isometric: [445, 3682], elevation: [621, 1705] },
      },
      {
        title: "AGI Ruin: A List of Lethalities",
        byline: "Eliezer Yudkowsky", category: "ai safety",
        object: "The falling dominoes", href: "/posts/uMQ3cqWDPHhjtiesc",
        position: { birdseye: [763, 3986], isometric: [599, 3690], elevation: [687, 1710] },
      },
      {
        title: "Toni Kurz and the Insanity of Climbing Mountains",
        byline: "GeneSmith", category: "companion",
        object: "The climber on the wall", href: "/posts/J3wemDGtsy5gzD3xa",
        position: { birdseye: [198, 3754], isometric: [732, 3619], elevation: [791, 1689] },
      },
    ],
  },
  {
    year: 2021,
    inscription: { birdseye: [576, 4605], isometric: [743, 4402], elevation: [560, 1759] },
    exhibits: [
      {
        title: "Strong Evidence is Common",
        byline: "Mark Xu", category: "rationality",
        object: "The scarlet envelope", href: "/posts/JD7fwtRQ27yc8NoqS",
        position: { birdseye: [276, 4703], isometric: [288, 4289], elevation: [317, 1800] },
      },
      {
        title: "Science in a High-Dimensional World",
        byline: "johnswentworth", category: "modeling",
        object: "The crystal’s shadows", href: "/posts/4XRjPocTprL4L8tmB",
        position: { birdseye: [698, 4585], isometric: [414, 4286], elevation: [440, 1792] },
      },
      {
        title: "This Can't Go On",
        byline: "HoldenKarnofsky", category: "optimization",
        object: "The rising curve", href: "/posts/5FZxhdi6hZp8QwK7k",
        position: { birdseye: [766, 4438], isometric: [549, 4297], elevation: [589, 1801] },
      },
      {
        title: "“PR” is corrosive; “reputation” is not.",
        byline: "AnnaSalamon", category: "practical",
        object: "The two mirrors", href: "/posts/SWxnP5LZeJzuT3ccd",
        position: { birdseye: [266, 4389], isometric: [315, 4356], elevation: [349, 1869] },
      },
      {
        title: "Fun with +12 OOMs of Compute",
        byline: "Daniel Kokotajlo", category: "ai strategy",
        object: "The tower of beads", href: "/posts/rzqACeBGycZtqCfaX",
        position: { birdseye: [624, 4399], isometric: [458, 4354], elevation: [462, 1866] },
      },
      {
        title: "ARC's first technical report: Eliciting Latent Knowledge",
        byline: "paulfchristiano, Mark Xu, and Ajeya Cotra", category: "ai safety",
        object: "The diamond in the vault", href: "/posts/qHCDysDnvhteW7kRd",
        position: { birdseye: [779, 4326], isometric: [574, 4357], elevation: [589, 1871] },
      },
      {
        title: "There’s no such thing as a tree (phylogenetically)",
        byline: "eukaryote", category: "companion",
        object: "The three trees", href: "/posts/fRwdkop6tyhi3d22L",
        position: { birdseye: [452, 4351], isometric: [710, 4319], elevation: [751, 1832] },
      },
    ],
  },
  {
    year: 2020,
    inscription: { birdseye: [641, 5295], isometric: [740, 5092], elevation: [583, 1919] },
    exhibits: [
      {
        title: "Seeing the Smoke",
        byline: "Jacob Falkovich", category: "rationality",
        object: "Smoke under the door", href: "/posts/5okDRahtDewnWfFmz",
        position: { birdseye: [662, 5059], isometric: [269, 5000], elevation: [334, 1945] },
      },
      {
        title: "What Money Cannot Buy",
        byline: "johnswentworth", category: "modeling",
        object: "The artisan’s lathe", href: "/posts/YABJKJ3v97k9sbxwg",
        position: { birdseye: [262, 5173], isometric: [442, 4990], elevation: [490, 1973] },
      },
      {
        title: "When Money Is Abundant, Knowledge Is The Real Wealth",
        byline: "johnswentworth", category: "optimization",
        object: "The luminous atlas", href: "/posts/wEebEiPpEwjYvnyqq",
        position: { birdseye: [351, 5090], isometric: [602, 4985], elevation: [658, 1966] },
      },
      {
        title: "microCOVID.org: A tool to estimate COVID risk from common activities",
        byline: "catherio", category: "practical",
        object: "The risk dial", href: "/posts/krarE7WFijAtHf3hm",
        position: { birdseye: [720, 5134], isometric: [356, 5039], elevation: [311, 2023] },
      },
      {
        title: "Draft report on AI timelines",
        byline: "Ajeya Cotra", category: "ai strategy",
        object: "The biological clock", href: "/posts/KrJfoZzpSDpnrv9va",
        position: { birdseye: [577, 5105], isometric: [476, 5050], elevation: [410, 2027] },
      },
      {
        title: "An overview of 11 proposals for building safe advanced AI",
        byline: "evhub", category: "ai safety",
        object: "The fan of blueprints", href: "/posts/fRsjBseRuvRhMPPE5",
        position: { birdseye: [736, 5224], isometric: [617, 5050], elevation: [566, 2021] },
      },
      {
        title: "Most Prisoner's Dilemmas are Stag Hunts; Most Stag Hunts are Schelling Problems",
        byline: "abramdemski", category: "companion",
        object: "The stag beneath the arch", href: "/posts/KkwtLtroaNToWs2H6",
        position: { birdseye: [247, 5332], isometric: [745, 5024], elevation: [787, 1995] },
      },
    ],
  },
  {
    year: 2019,
    inscription: { birdseye: [558, 5985], isometric: [730, 5782], elevation: [573, 2066] },
    exhibits: [
      {
        title: "Heads I Win, Tails?—Never Heard of Her; Or, Selective Reporting and the Tragedy of the Green Rationalists",
        byline: "Zack_M_Davis", category: "rationality",
        object: "The green coin", href: "/posts/DoPo4PDjgSySquHX8",
        position: { birdseye: [617, 6035], isometric: [292, 5672], elevation: [303, 2097] },
      },
      {
        title: "Book Review: The Secret Of Our Success",
        byline: "Scott Alexander", category: "modeling",
        object: "The manioc press", href: "/posts/Zm7WAJMTaFvuh2Wc7",
        position: { birdseye: [300, 5903], isometric: [429, 5675], elevation: [462, 2101] },
      },
      {
        title: "Being the (Pareto) Best in the World",
        byline: "johnswentworth", category: "optimization",
        object: "The stepped mountain", href: "/posts/XvN2QQpKTuEzgkZHY",
        position: { birdseye: [272, 5786], isometric: [598, 5673], elevation: [634, 2104] },
      },
      {
        title: "You Get About Five Words",
        byline: "Raemon", category: "practical",
        object: "The signal flags", href: "/posts/4ZvJab25tDebB8FGE",
        position: { birdseye: [602, 5789], isometric: [322, 5743], elevation: [320, 2173] },
      },
      {
        title: "What failure looks like",
        byline: "paulfchristiano", category: "ai strategy",
        object: "The paperwork machine", href: "/posts/HBxe6wdjxK239zajf",
        position: { birdseye: [655, 5892], isometric: [476, 5740], elevation: [459, 2178] },
      },
      {
        title: "Risks from Learned Optimization: Introduction",
        byline: "evhub, Chris van Merwijk, Vlad Mikulik, Joar Skalse, and Scott Garrabrant", category: "ai safety",
        object: "A gear inside a gear", href: "/posts/FkgsxrGf3QxhfLWHG",
        position: { birdseye: [456, 5897], isometric: [655, 5740], elevation: [628, 2175] },
      },
      {
        title: "The Schelling Choice is \"Rabbit\", not \"Stag\"",
        byline: "Raemon", category: "companion",
        object: "The white rabbit", href: "/posts/zp5AEENssb8ZDnoZR",
        position: { birdseye: [350, 5991], isometric: [754, 5718], elevation: [793, 2136] },
      },
    ],
  },
  {
    year: 2018,
    inscription: { birdseye: [647, 6675], isometric: [438, 6472], elevation: [564, 2220] },
    exhibits: [
      {
        title: "Local Validity as a Key to Sanity and Civilization",
        byline: "Eliezer Yudkowsky", category: "rationality",
        object: "The proof stones", href: "/posts/WQFioaudEH8R7fyhm",
        position: { birdseye: [297, 6450], isometric: [290, 6332], elevation: [234, 2319] },
      },
      {
        title: "Anti-social Punishment",
        byline: "Martin Sustrik", category: "modeling",
        object: "The grain and scales", href: "/posts/X5RyaEDHNq5qutSHK",
        position: { birdseye: [431, 6430], isometric: [447, 6334], elevation: [484, 2267] },
      },
      {
        title: "The Tails Coming Apart As Metaphor For Life",
        byline: "Scott Alexander", category: "optimization",
        object: "The separating cords", href: "/posts/asmZvCPHcB4SkSCMW",
        position: { birdseye: [560, 6466], isometric: [603, 6340], elevation: [607, 2266] },
      },
      {
        title: "The Loudest Alarm Is Probably False",
        byline: "orthonormal", category: "practical",
        object: "The bell and the bird", href: "/posts/B2CfMNfay2P8f2yyc",
        position: { birdseye: [753, 6493], isometric: [315, 6413], elevation: [320, 2289] },
      },
      {
        title: "Arguments about fast takeoff",
        byline: "paulfchristiano", category: "ai strategy",
        object: "The two launch tracks", href: "/posts/AfGmsjGPXN97kNp57",
        position: { birdseye: [370, 6634], isometric: [438, 6406], elevation: [417, 2310] },
      },
      {
        title: "Embedded Agents",
        byline: "abramdemski and Scott Garrabrant", category: "ai safety",
        object: "The cartographer on the map", href: "/posts/p7x32SEt43ZMC9r7r",
        position: { birdseye: [545, 6609], isometric: [579, 6402], elevation: [623, 2315] },
      },
      {
        title: "The Rocket Alignment Problem",
        byline: "Eliezer Yudkowsky", category: "companion",
        object: "The rocket on its stand", href: "/posts/Gg9a4y8reWKtLe3Tn",
        position: { birdseye: [668, 6567], isometric: [734, 6365], elevation: [770, 2280] },
      },
    ],
  },
  {
    year: 2017,
    inscription: { birdseye: [585, 7365], isometric: [600, 7162], elevation: [608, 2476] },
    exhibits: [
      {
        title: "Slack",
        byline: "Zvi", category: "archive",
        object: "A loose loop in a rope", href: "/posts/yLLkWMDbC9ZNKbjDG",
        position: { birdseye: [615, 7213], isometric: [442, 7162], elevation: [476, 2546] },
      },
      {
        title: "Goodhart Taxonomy",
        byline: "Scott Garrabrant", category: "archive",
        object: "A distorted archery target", href: "/posts/EbFABnst8LsidYs5Y",
        position: { birdseye: [378, 7163], isometric: [736, 7138], elevation: [736, 2536] },
      },
    ],
  },
  {
    year: 2016,
    inscription: { birdseye: [611, 8055], isometric: [602, 7852], elevation: [608, 2626] },
    exhibits: [
      {
        title: "The correct response to uncertainty is *not* half-speed",
        byline: "AnnaSalamon", category: "archive",
        object: "A ship’s engine telegraph at full speed", href: "/posts/FMkQtPvzsriQAow5q",
        position: { birdseye: [571, 7888], isometric: [440, 7808], elevation: [460, 2696] },
      },
      {
        title: "Fact Posts: How and Why",
        byline: "sarahconstantin", category: "archive",
        object: "An open specimen cabinet", href: "/posts/Sdx6A6yLByRRs8iLY",
        position: { birdseye: [735, 7928], isometric: [736, 7826], elevation: [724, 2706] },
      },
    ],
  },
  {
    year: 2015,
    inscription: { birdseye: [590, 8745], isometric: [600, 8542], elevation: [608, 2794] },
    exhibits: [
      {
        title: "The Importance of Sidekicks",
        byline: "Swimmer963", category: "archive",
        object: "Two travelers sharing one lantern", href: "/posts/BfBF6T6HA82zBxPrv",
        position: { birdseye: [640, 8612], isometric: [440, 8526], elevation: [470, 2872] },
      },
      {
        title: "A Year of Spaced Repetition Software in the Classroom",
        byline: "tanagrabeast", category: "archive",
        object: "A wooden box of flashcards", href: "/posts/Ww2dxwWpSfkQB4NZb",
        position: { birdseye: [758, 8720], isometric: [734, 8526], elevation: [734, 2878] },
      },
    ],
  },
  {
    year: 2014,
    inscription: { birdseye: [601, 9435], isometric: [598, 9232], elevation: [608, 2950] },
    exhibits: [
      {
        title: "Why the tails come apart",
        byline: "Thrasymachus", category: "archive",
        object: "Two diverging bell-curve wires", href: "/posts/dC7mP5nSwvpL65Qu5",
        position: { birdseye: [470, 9237], isometric: [442, 9220], elevation: [470, 3026] },
      },
      {
        title: "Meditations On Moloch",
        byline: "Scott Alexander", category: "archive",
        object: "A horned bronze idol", href: "/posts/TxcRbCYHaeL59aY7E",
        position: { birdseye: [765, 9241], isometric: [736, 9210], elevation: [734, 3014] },
      },
    ],
  },
  {
    year: 2013,
    inscription: { birdseye: [640, 10125], isometric: [600, 9922], elevation: [608, 3112] },
    exhibits: [
      {
        title: "Privileging the Question",
        byline: "Qiaochu_Yuan", category: "archive",
        object: "A question mark on a pedestal", href: "/posts/6vcxuRHzeM99jYcYd",
        position: { birdseye: [346, 9903], isometric: [440, 9878], elevation: [462, 3174] },
      },
      {
        title: "On learning difficult things",
        byline: "So8res", category: "archive",
        object: "A climbing wall of numbered holds", href: "/posts/w5F4w8tNZc6LcBKRP",
        position: { birdseye: [650, 9927], isometric: [736, 9876], elevation: [730, 3182] },
      },
    ],
  },
  {
    year: 2012,
    inscription: { birdseye: [583, 10815], isometric: [602, 10612], elevation: [608, 3278] },
    exhibits: [
      {
        title: "Schelling fences on slippery slopes",
        byline: "Scott Alexander", category: "archive",
        object: "A little fence on a sloping hillside", href: "/posts/Kbm6QnJv9dgWsPHQP",
        position: { birdseye: [654, 10587], isometric: [440, 10594], elevation: [460, 3346] },
      },
      {
        title: "Checklist of Rationality Habits",
        byline: "AnnaSalamon", category: "archive",
        object: "A marked checklist on a lectern", href: "/posts/ttGbpJQ8shBi8hDhh",
        position: { birdseye: [383, 10623], isometric: [732, 10568], elevation: [724, 3340] },
      },
    ],
  },
  {
    year: 2011,
    inscription: { birdseye: [661, 11505], isometric: [602, 11302], elevation: [608, 3438] },
    exhibits: [
      {
        title: "The Neglected Virtue of Scholarship",
        byline: "lukeprog", category: "archive",
        object: "A ladder against reference shelves", href: "/posts/64FdKLwmea8MCLWkE",
        position: { birdseye: [758, 11325], isometric: [438, 11272], elevation: [456, 3504] },
      },
      {
        title: "The Blue-Minimizing Robot",
        byline: "Scott Alexander", category: "archive",
        object: "A robot sweeping blue tiles", href: "/posts/hQHuXuRGZxxWXaPgg",
        position: { birdseye: [346, 11569], isometric: [740, 11260], elevation: [716, 3508] },
      },
    ],
  },
  {
    year: 2010,
    inscription: { birdseye: [618, 12195], isometric: [602, 11992], elevation: [604, 3598] },
    exhibits: [
      {
        title: "Humans are not automatically strategic",
        byline: "AnnaSalamon", category: "archive",
        object: "A half-played chessboard", href: "/posts/PBRWb2Em5SNeWYwwB",
        position: { birdseye: [728, 12117], isometric: [442, 11968], elevation: [464, 3668] },
      },
      {
        title: "Ugh fields",
        byline: "Roko", category: "archive",
        object: "A sealed letter ringed by thorns", href: "/posts/EFQ3F6kmt4WHXRqik",
        position: { birdseye: [733, 12213], isometric: [740, 11972], elevation: [732, 3670] },
      },
    ],
  },
  {
    year: 2009,
    inscription: { birdseye: [599, 12885], isometric: [600, 12682], elevation: [602, 3748] },
    exhibits: [
      {
        title: "Generalizing From One Example",
        byline: "Scott Alexander", category: "archive",
        object: "One red marble in a jar", href: "/posts/baTWMegR42PAsH9qJ",
        position: { birdseye: [716, 12823], isometric: [434, 12656], elevation: [458, 3814] },
      },
      {
        title: "Beware Trivial Inconveniences",
        byline: "Scott Alexander", category: "archive",
        object: "A tiny gate across a path", href: "/posts/reitXJgJXFzKpdKyd",
        position: { birdseye: [530, 12810], isometric: [728, 12676], elevation: [730, 3828] },
      },
    ],
  },
  {
    year: 2008,
    inscription: { birdseye: [659, 13575], isometric: [600, 13372], elevation: [602, 3896] },
    exhibits: [
      {
        title: "That Alien Message",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "An engraved alien message disk", href: "/posts/5wMcKNAwB6X4mp9og",
        position: { birdseye: [597, 13413], isometric: [430, 13344], elevation: [452, 3962] },
      },
      {
        title: "Taboo Your Words",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "A word tile in a cage", href: "/posts/WBdvyyHLdxZSAMmoz",
        position: { birdseye: [751, 13447], isometric: [738, 13346], elevation: [722, 3968] },
      },
    ],
  },
  {
    year: 2007,
    inscription: { birdseye: [626, 14265], isometric: [598, 14062], elevation: [602, 4052] },
    exhibits: [
      {
        title: "Making Beliefs Pay Rent (in Anticipated Experiences)",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "A prediction ledger beside a coin", href: "/posts/a7n8GdKiAZRX86T5A",
        position: { birdseye: [712, 14200], isometric: [428, 14034], elevation: [460, 4110] },
      },
      {
        title: "The Lens That Sees Its Flaws",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "An inspecting lens with a crack", href: "/posts/46qnWRSR7L2eyNbMA",
        position: { birdseye: [781, 14266], isometric: [732, 14032], elevation: [722, 4100] },
      },
    ],
  },
  {
    year: 2006,
    inscription: { birdseye: [613, 14955], isometric: [580, 14752], elevation: [598, 4196] },
    exhibits: [
      {
        title: "The Martial Art of Rationality",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "A martial artist’s practice dummy", href: "/posts/teaxCFgtmCQ3E9fy8",
        position: { birdseye: [321, 14804], isometric: [428, 14708], elevation: [456, 4274] },
      },
      {
        title: "A Fable of Science and Politics",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "Two disputants under a prism", href: "/posts/6hfGNLf4Hg5DXqJCF",
        position: { birdseye: [691, 14862], isometric: [724, 14706], elevation: [718, 4276] },
      },
    ],
  },
  {
    year: 'basement',
    inscription: null,
    exhibits: [
      {
        title: "A Step Farther Out",
        byline: "Jerry Pournelle", category: "foundation",
        object: "The asteroid tug", href: "https://www.baen.com/a-step-farther-out.html",
        position: { birdseye: [318, 15495], isometric: [481, 15199], elevation: [446, 4674] },
      },
      {
        title: "Language in Thought and Action",
        byline: "S. I. Hayakawa", category: "foundation",
        object: "The map and the valley", href: "https://books.google.com/books?id=GYNqAAAAMAAJ",
        position: { birdseye: [454, 15514], isometric: [671, 15211], elevation: [705, 4683] },
      },
      {
        title: "True Names and Other Dangers",
        byline: "Vernor Vinge", category: "foundation",
        object: "The road beyond the book", href: "https://openlibrary.org/books/OL7661152M/True_Names...and_Other_Dangers",
        position: { birdseye: [733, 15501], isometric: [357, 15347], elevation: [414, 4807] },
      },
      {
        title: "Judgment Under Uncertainty: Heuristics and Biases",
        byline: "Daniel Kahneman, Paul Slovic, and Amos Tversky (eds.)", category: "foundation",
        object: "The anchoring wheel", href: "https://www.cambridge.org/core/books/judgment-under-uncertainty/6F9E814794E08EC43D426E480A4B412C",
        position: { birdseye: [336, 15649], isometric: [551, 15336], elevation: [608, 4796] },
      },
      {
        title: "Probability Theory: The Logic of Science",
        byline: "E. T. Jaynes", category: "foundation",
        object: "The probability urn", href: "https://www.cambridge.org/core/books/probability-theory/9CA08E224FF30123304E6D8935CF1A99",
        position: { birdseye: [696, 15621], isometric: [691, 15333], elevation: [768, 4800] },
      },
    ],
  },
];
