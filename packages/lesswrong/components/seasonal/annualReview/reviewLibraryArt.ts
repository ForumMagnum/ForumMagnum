import type { ReviewWinnerCategory } from '@/lib/reviewUtils';

export type LibraryView = 'birdseye' | 'isometric' | 'elevation';
export type MuralPositions = Record<LibraryView, [number, number]>;

export interface LibraryExhibit {
  title: string
  byline: string
  category: ReviewWinnerCategory | 'companion' | 'archive' | 'foundation'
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
export const muralHeights: Record<LibraryView, number> = {
  birdseye: 5123,
  isometric: 5173,
  elevation: 5113,
};

export const libraryFloors: ReviewLibraryStorey[] = [
  {
    year: 2027,
    inscription: { birdseye: [758, 194], isometric: [754, 262], elevation: [766, 180] },
    exhibits: [],
  },
  {
    year: 2026,
    inscription: { birdseye: [663, 345], isometric: [733, 390], elevation: [753, 351] },
    exhibits: [],
  },
  {
    year: 2025,
    inscription: { birdseye: [547, 729], isometric: [637, 704], elevation: [511, 501] },
    exhibits: [],
  },
  {
    year: 2024,
    inscription: { birdseye: [535, 1375], isometric: [666, 1352], elevation: [587, 1339] },
    exhibits: [
      {
        title: "Believing In",
        byline: "AnnaSalamon", category: "rationality",
        object: "A working bakery", href: "/posts/duvzdffTzL3dWJcxn",
        position: { birdseye: [305, 1238], isometric: [251, 1218], elevation: [281, 1417] },
      },
      {
        title: "Reliable Sources: The Story of David Gerard",
        byline: "TracingWoodgrains", category: "modeling",
        object: "The chained encyclopedia", href: "/posts/3XNinGkqrHn93dwhY",
        position: { birdseye: [413, 1208], isometric: [391, 1200], elevation: [398, 1403] },
      },
      {
        title: "Overview of strong human intelligence amplification methods",
        byline: "TsviBT", category: "optimization",
        object: "A neuron under glass", href: "/posts/jTiSWHKAtnyA723LE",
        position: { birdseye: [524, 1207], isometric: [509, 1167], elevation: [488, 1404] },
      },
      {
        title: "What Goes Without Saying",
        byline: "sarahconstantin", category: "practical",
        object: "The joiner’s two chairs", href: "/posts/sAcPTiN86fAMSA599",
        position: { birdseye: [623, 1224], isometric: [604, 1212], elevation: [616, 1424] },
      },
      {
        title: "On green",
        byline: "Joe Carlsmith", category: "ai strategy",
        object: "The living tree", href: "/posts/gvNnE6Th594kfdB3z",
        position: { birdseye: [392, 1331], isometric: [391, 1314], elevation: [446, 1487] },
      },
      {
        title: "Alignment Faking in Large Language Models",
        byline: "ryan_greenblatt, evhub, Carson Denison, Benjamin Wright, Fabien Roger, Monte M, Sam Marks, Johannes Treutlein, Sam Bowman, and Buck", category: "ai safety",
        object: "The automaton’s mask", href: "/posts/njAZwT8nkHnjipJku",
        position: { birdseye: [597, 1305], isometric: [566, 1282], elevation: [592, 1494] },
      },
      {
        title: "Repeal the Jones Act of 1920",
        byline: "Zvi", category: "companion",
        object: "The freighter in the lock", href: "/posts/dnH2hauqRbu3GspA2",
        position: { birdseye: [776, 1281], isometric: [753, 1248], elevation: [775, 1447] },
      },
    ],
  },
  {
    year: 2023,
    inscription: { birdseye: [509, 1559], isometric: [742, 1552], elevation: [589, 1543] },
    exhibits: [
      {
        title: "Please don't throw your mind away",
        byline: "TsviBT", category: "rationality",
        object: "A paper glider", href: "/posts/RryyWNmJNnLowbhfC",
        position: { birdseye: [293, 1478], isometric: [293, 1467], elevation: [286, 1584] },
      },
      {
        title: "Social Dark Matter",
        byline: "Duncan Sabien (Inactive)", category: "modeling",
        object: "The dark star chart", href: "/posts/KpMNqA5BiCRozCwM3",
        position: { birdseye: [419, 1475], isometric: [398, 1474], elevation: [405, 1590] },
      },
      {
        title: "Focus on the places where you feel shocked everyone's dropping the ball",
        byline: "So8res", category: "optimization",
        object: "The juggler’s falling balls", href: "/posts/Zp6wG5eQFLGWwcG6j",
        position: { birdseye: [518, 1486], isometric: [490, 1473], elevation: [481, 1597] },
      },
      {
        title: "How to have Polygenically Screened Children",
        byline: "GeneSmith", category: "practical",
        object: "The microscope", href: "/posts/yT22RcWrxZcXyGjsA",
        position: { birdseye: [281, 1532], isometric: [276, 1533], elevation: [588, 1598] },
      },
      {
        title: "Pausing AI Developments Isn't Enough. We Need to Shut it All Down",
        byline: "Eliezer Yudkowsky", category: "ai strategy",
        object: "The open switch", href: "/posts/oM9pEezyCb4dCsuKq",
        position: { birdseye: [423, 1538], isometric: [404, 1548], elevation: [520, 1613] },
      },
      {
        title: "AI Control: Improving Safety Despite Intentional Subversion",
        byline: "Buck, Fabien Roger, ryan_greenblatt, and Kshitij Sachan", category: "ai safety",
        object: "The mechanical fox", href: "/posts/d9FJHawgkiMSPjagR",
        position: { birdseye: [603, 1528], isometric: [565, 1530], elevation: [689, 1603] },
      },
      {
        title: "SolidGoldMagikarp (plus, prompt generation)",
        byline: "Jessica Rumbelow and mwatkins", category: "companion",
        object: "The gilded carp", href: "/posts/aPeJE8bSo6rAFoLqg",
        position: { birdseye: [730, 1466], isometric: [684, 1461], elevation: [789, 1592] },
      },
    ],
  },
  {
    year: 2022,
    inscription: { birdseye: [502, 1755], isometric: [743, 1743], elevation: [585, 1649] },
    exhibits: [
      {
        title: "You Are Not Measuring What You Think You Are Measuring",
        byline: "johnswentworth", category: "rationality",
        object: "The crooked calipers", href: "/posts/9kNxhKWvixtKW5anS",
        position: { birdseye: [275, 1656], isometric: [287, 1663], elevation: [304, 1699] },
      },
      {
        title: "Introduction to abstract entropy",
        byline: "Alex_Altair", category: "modeling",
        object: "The spilling hourglass", href: "/posts/REA49tL5jsh69X3aM",
        position: { birdseye: [398, 1654], isometric: [384, 1656], elevation: [386, 1695] },
      },
      {
        title: "Nonprofit Boards are Weird",
        byline: "HoldenKarnofsky", category: "optimization",
        object: "The empty boardroom", href: "/posts/nSjavaKcBrtNktzGa",
        position: { birdseye: [533, 1658], isometric: [531, 1657], elevation: [481, 1711] },
      },
      {
        title: "Staring into the abyss as a core life skill",
        byline: "benkuhn", category: "practical",
        object: "The reading well", href: "/posts/vzfz4AS6wbooaTeQk",
        position: { birdseye: [325, 1721], isometric: [315, 1725], elevation: [568, 1714] },
      },
      {
        title: "MIRI announces new \"Death With Dignity\" strategy",
        byline: "Eliezer Yudkowsky", category: "ai strategy",
        object: "The storm lantern", href: "/posts/j9Q8bRmwCgXRYAgcJ",
        position: { birdseye: [454, 1702], isometric: [445, 1713], elevation: [621, 1705] },
      },
      {
        title: "AGI Ruin: A List of Lethalities",
        byline: "Eliezer Yudkowsky", category: "ai safety",
        object: "The falling dominoes", href: "/posts/uMQ3cqWDPHhjtiesc",
        position: { birdseye: [610, 1717], isometric: [599, 1721], elevation: [687, 1710] },
      },
      {
        title: "Toni Kurz and the Insanity of Climbing Mountains",
        byline: "GeneSmith", category: "companion",
        object: "The climber on the wall", href: "/posts/J3wemDGtsy5gzD3xa",
        position: { birdseye: [729, 1659], isometric: [732, 1650], elevation: [791, 1689] },
      },
    ],
  },
  {
    year: 2021,
    inscription: { birdseye: [500, 1929], isometric: [743, 1933], elevation: [560, 1759] },
    exhibits: [
      {
        title: "Strong Evidence is Common",
        byline: "Mark Xu", category: "rationality",
        object: "The scarlet envelope", href: "/posts/JD7fwtRQ27yc8NoqS",
        position: { birdseye: [280, 1819], isometric: [288, 1820], elevation: [317, 1800] },
      },
      {
        title: "Science in a High-Dimensional World",
        byline: "johnswentworth", category: "modeling",
        object: "The crystal’s shadows", href: "/posts/4XRjPocTprL4L8tmB",
        position: { birdseye: [398, 1823], isometric: [414, 1817], elevation: [440, 1792] },
      },
      {
        title: "This Can't Go On",
        byline: "HoldenKarnofsky", category: "optimization",
        object: "The rising curve", href: "/posts/5FZxhdi6hZp8QwK7k",
        position: { birdseye: [560, 1823], isometric: [549, 1828], elevation: [589, 1801] },
      },
      {
        title: "“PR” is corrosive; “reputation” is not.",
        byline: "AnnaSalamon", category: "practical",
        object: "The two mirrors", href: "/posts/SWxnP5LZeJzuT3ccd",
        position: { birdseye: [314, 1879], isometric: [315, 1887], elevation: [349, 1869] },
      },
      {
        title: "Fun with +12 OOMs of Compute",
        byline: "Daniel Kokotajlo", category: "ai strategy",
        object: "The tower of beads", href: "/posts/rzqACeBGycZtqCfaX",
        position: { birdseye: [465, 1877], isometric: [458, 1885], elevation: [462, 1866] },
      },
      {
        title: "ARC's first technical report: Eliciting Latent Knowledge",
        byline: "paulfchristiano, Mark Xu, and Ajeya Cotra", category: "ai safety",
        object: "The diamond in the vault", href: "/posts/qHCDysDnvhteW7kRd",
        position: { birdseye: [583, 1882], isometric: [574, 1888], elevation: [589, 1871] },
      },
      {
        title: "There’s no such thing as a tree (phylogenetically)",
        byline: "eukaryote", category: "companion",
        object: "The three trees", href: "/posts/fRwdkop6tyhi3d22L",
        position: { birdseye: [733, 1844], isometric: [710, 1850], elevation: [751, 1832] },
      },
    ],
  },
  {
    year: 2020,
    inscription: { birdseye: [524, 2079], isometric: [740, 2106], elevation: [583, 1919] },
    exhibits: [
      {
        title: "Seeing the Smoke",
        byline: "Jacob Falkovich", category: "rationality",
        object: "Smoke under the door", href: "/posts/5okDRahtDewnWfFmz",
        position: { birdseye: [242, 2009], isometric: [269, 2014], elevation: [334, 1945] },
      },
      {
        title: "What Money Cannot Buy",
        byline: "johnswentworth", category: "modeling",
        object: "The artisan’s lathe", href: "/posts/YABJKJ3v97k9sbxwg",
        position: { birdseye: [421, 1990], isometric: [442, 2004], elevation: [490, 1973] },
      },
      {
        title: "When Money Is Abundant, Knowledge Is The Real Wealth",
        byline: "johnswentworth", category: "optimization",
        object: "The luminous atlas", href: "/posts/wEebEiPpEwjYvnyqq",
        position: { birdseye: [596, 1995], isometric: [602, 1999], elevation: [658, 1966] },
      },
      {
        title: "microCOVID.org: A tool to estimate COVID risk from common activities",
        byline: "catherio", category: "practical",
        object: "The risk dial", href: "/posts/krarE7WFijAtHf3hm",
        position: { birdseye: [316, 2046], isometric: [356, 2053], elevation: [311, 2023] },
      },
      {
        title: "Draft report on AI timelines",
        byline: "Ajeya Cotra", category: "ai strategy",
        object: "The biological clock", href: "/posts/KrJfoZzpSDpnrv9va",
        position: { birdseye: [446, 2051], isometric: [476, 2064], elevation: [410, 2027] },
      },
      {
        title: "An overview of 11 proposals for building safe advanced AI",
        byline: "evhub", category: "ai safety",
        object: "The fan of blueprints", href: "/posts/fRsjBseRuvRhMPPE5",
        position: { birdseye: [602, 2052], isometric: [617, 2064], elevation: [566, 2021] },
      },
      {
        title: "Most Prisoner's Dilemmas are Stag Hunts; Most Stag Hunts are Schelling Problems",
        byline: "abramdemski", category: "companion",
        object: "The stag beneath the arch", href: "/posts/KkwtLtroaNToWs2H6",
        position: { birdseye: [750, 2020], isometric: [745, 2038], elevation: [787, 1995] },
      },
    ],
  },
  {
    year: 2019,
    inscription: { birdseye: [531, 2197], isometric: [730, 2261], elevation: [573, 2066] },
    exhibits: [
      {
        title: "Heads I Win, Tails?—Never Heard of Her; Or, Selective Reporting and the Tragedy of the Green Rationalists",
        byline: "Zack_M_Davis", category: "rationality",
        object: "The green coin", href: "/posts/DoPo4PDjgSySquHX8",
        position: { birdseye: [269, 2138], isometric: [292, 2151], elevation: [303, 2097] },
      },
      {
        title: "Book Review: The Secret Of Our Success",
        byline: "Scott Alexander", category: "modeling",
        object: "The manioc press", href: "/posts/Zm7WAJMTaFvuh2Wc7",
        position: { birdseye: [419, 2135], isometric: [429, 2154], elevation: [462, 2101] },
      },
      {
        title: "Being the (Pareto) Best in the World",
        byline: "johnswentworth", category: "optimization",
        object: "The stepped mountain", href: "/posts/XvN2QQpKTuEzgkZHY",
        position: { birdseye: [626, 2137], isometric: [598, 2152], elevation: [634, 2104] },
      },
      {
        title: "You Get About Five Words",
        byline: "Raemon", category: "practical",
        object: "The signal flags", href: "/posts/4ZvJab25tDebB8FGE",
        position: { birdseye: [304, 2198], isometric: [322, 2222], elevation: [320, 2173] },
      },
      {
        title: "What failure looks like",
        byline: "paulfchristiano", category: "ai strategy",
        object: "The paperwork machine", href: "/posts/HBxe6wdjxK239zajf",
        position: { birdseye: [441, 2204], isometric: [476, 2219], elevation: [459, 2178] },
      },
      {
        title: "Risks from Learned Optimization: Introduction",
        byline: "evhub, Chris van Merwijk, Vlad Mikulik, Joar Skalse, and Scott Garrabrant", category: "ai safety",
        object: "A gear inside a gear", href: "/posts/FkgsxrGf3QxhfLWHG",
        position: { birdseye: [634, 2204], isometric: [655, 2219], elevation: [628, 2175] },
      },
      {
        title: "The Schelling Choice is \"Rabbit\", not \"Stag\"",
        byline: "Raemon", category: "companion",
        object: "The white rabbit", href: "/posts/zp5AEENssb8ZDnoZR",
        position: { birdseye: [759, 2194], isometric: [763, 2197], elevation: [793, 2136] },
      },
    ],
  },
  {
    year: 2018,
    inscription: { birdseye: [500, 2381], isometric: [442, 2448], elevation: [564, 2220] },
    exhibits: [
      {
        title: "Local Validity as a Key to Sanity and Civilization",
        byline: "Eliezer Yudkowsky", category: "rationality",
        object: "The proof stones", href: "/posts/WQFioaudEH8R7fyhm",
        position: { birdseye: [268, 2284], isometric: [294, 2297], elevation: [234, 2319] },
      },
      {
        title: "Anti-social Punishment",
        byline: "Martin Sustrik", category: "modeling",
        object: "The grain and scales", href: "/posts/X5RyaEDHNq5qutSHK",
        position: { birdseye: [419, 2276], isometric: [447, 2304], elevation: [484, 2267] },
      },
      {
        title: "The Tails Coming Apart As Metaphor For Life",
        byline: "Scott Alexander", category: "optimization",
        object: "The separating cords", href: "/posts/asmZvCPHcB4SkSCMW",
        position: { birdseye: [586, 2284], isometric: [611, 2305], elevation: [607, 2266] },
      },
      {
        title: "The Loudest Alarm Is Probably False",
        byline: "orthonormal", category: "practical",
        object: "The bell and the bird", href: "/posts/B2CfMNfay2P8f2yyc",
        position: { birdseye: [300, 2353], isometric: [315, 2367], elevation: [320, 2289] },
      },
      {
        title: "Arguments about fast takeoff",
        byline: "paulfchristiano", category: "ai strategy",
        object: "The two launch tracks", href: "/posts/AfGmsjGPXN97kNp57",
        position: { birdseye: [428, 2350], isometric: [436, 2373], elevation: [417, 2310] },
      },
      {
        title: "Embedded Agents",
        byline: "abramdemski and Scott Garrabrant", category: "ai safety",
        object: "The cartographer on the map", href: "/posts/p7x32SEt43ZMC9r7r",
        position: { birdseye: [595, 2341], isometric: [587, 2371], elevation: [623, 2315] },
      },
      {
        title: "The Rocket Alignment Problem",
        byline: "Eliezer Yudkowsky", category: "companion",
        object: "The rocket on its stand", href: "/posts/Gg9a4y8reWKtLe3Tn",
        position: { birdseye: [748, 2310], isometric: [767, 2340], elevation: [770, 2280] },
      },
    ],
  },
  {
    year: 2017,
    inscription: { birdseye: [558, 2592], isometric: [600, 2618], elevation: [608, 2476] },
    exhibits: [
      {
        title: "Slack",
        byline: "Zvi", category: "archive",
        object: "A loose loop in a rope", href: "/posts/yLLkWMDbC9ZNKbjDG",
        position: { birdseye: [448, 2568], isometric: [442, 2618], elevation: [476, 2546] },
      },
      {
        title: "Goodhart Taxonomy",
        byline: "Scott Garrabrant", category: "archive",
        object: "A distorted archery target", href: "/posts/EbFABnst8LsidYs5Y",
        position: { birdseye: [686, 2550], isometric: [736, 2594], elevation: [736, 2536] },
      },
    ],
  },
  {
    year: 2016,
    inscription: { birdseye: [534, 2748], isometric: [602, 2768], elevation: [608, 2626] },
    exhibits: [
      {
        title: "The correct response to uncertainty is *not* half-speed",
        byline: "AnnaSalamon", category: "archive",
        object: "A ship’s engine telegraph at full speed", href: "/posts/FMkQtPvzsriQAow5q",
        position: { birdseye: [434, 2694], isometric: [440, 2724], elevation: [460, 2696] },
      },
      {
        title: "Fact Posts: How and Why",
        byline: "sarahconstantin", category: "archive",
        object: "An open specimen cabinet", href: "/posts/Sdx6A6yLByRRs8iLY",
        position: { birdseye: [682, 2698], isometric: [736, 2742], elevation: [724, 2706] },
      },
    ],
  },
  {
    year: 2015,
    inscription: { birdseye: [552, 2898], isometric: [600, 2916], elevation: [608, 2794] },
    exhibits: [
      {
        title: "The Importance of Sidekicks",
        byline: "Swimmer963", category: "archive",
        object: "Two travelers sharing one lantern", href: "/posts/BfBF6T6HA82zBxPrv",
        position: { birdseye: [438, 2864], isometric: [440, 2900], elevation: [470, 2872] },
      },
      {
        title: "A Year of Spaced Repetition Software in the Classroom",
        byline: "tanagrabeast", category: "archive",
        object: "A wooden box of flashcards", href: "/posts/Ww2dxwWpSfkQB4NZb",
        position: { birdseye: [684, 2862], isometric: [734, 2900], elevation: [734, 2878] },
      },
    ],
  },
  {
    year: 2014,
    inscription: { birdseye: [562, 3048], isometric: [598, 3068], elevation: [608, 2950] },
    exhibits: [
      {
        title: "Why the tails come apart",
        byline: "Thrasymachus", category: "archive",
        object: "Two diverging bell-curve wires", href: "/posts/dC7mP5nSwvpL65Qu5",
        position: { birdseye: [438, 3020], isometric: [442, 3056], elevation: [470, 3026] },
      },
      {
        title: "Meditations On Moloch",
        byline: "Scott Alexander", category: "archive",
        object: "A horned bronze idol", href: "/posts/TxcRbCYHaeL59aY7E",
        position: { birdseye: [692, 3006], isometric: [736, 3046], elevation: [734, 3014] },
      },
    ],
  },
  {
    year: 2013,
    inscription: { birdseye: [532, 3200], isometric: [600, 3230], elevation: [608, 3112] },
    exhibits: [
      {
        title: "Privileging the Question",
        byline: "Qiaochu_Yuan", category: "archive",
        object: "A question mark on a pedestal", href: "/posts/6vcxuRHzeM99jYcYd",
        position: { birdseye: [416, 3164], isometric: [440, 3186], elevation: [462, 3174] },
      },
      {
        title: "On learning difficult things",
        byline: "So8res", category: "archive",
        object: "A climbing wall of numbered holds", href: "/posts/w5F4w8tNZc6LcBKRP",
        position: { birdseye: [696, 3158], isometric: [736, 3184], elevation: [730, 3182] },
      },
    ],
  },
  {
    year: 2012,
    inscription: { birdseye: [552, 3360], isometric: [602, 3386], elevation: [608, 3278] },
    exhibits: [
      {
        title: "Schelling fences on slippery slopes",
        byline: "Scott Alexander", category: "archive",
        object: "A little fence on a sloping hillside", href: "/posts/Kbm6QnJv9dgWsPHQP",
        position: { birdseye: [430, 3326], isometric: [440, 3368], elevation: [460, 3346] },
      },
      {
        title: "Checklist of Rationality Habits",
        byline: "AnnaSalamon", category: "archive",
        object: "A marked checklist on a lectern", href: "/posts/ttGbpJQ8shBi8hDhh",
        position: { birdseye: [690, 3300], isometric: [732, 3342], elevation: [724, 3340] },
      },
    ],
  },
  {
    year: 2011,
    inscription: { birdseye: [546, 3518], isometric: [602, 3540], elevation: [608, 3438] },
    exhibits: [
      {
        title: "The Neglected Virtue of Scholarship",
        byline: "lukeprog", category: "archive",
        object: "A ladder against reference shelves", href: "/posts/64FdKLwmea8MCLWkE",
        position: { birdseye: [432, 3472], isometric: [438, 3510], elevation: [456, 3504] },
      },
      {
        title: "The Blue-Minimizing Robot",
        byline: "Scott Alexander", category: "archive",
        object: "A robot sweeping blue tiles", href: "/posts/hQHuXuRGZxxWXaPgg",
        position: { birdseye: [702, 3476], isometric: [740, 3498], elevation: [716, 3508] },
      },
    ],
  },
  {
    year: 2010,
    inscription: { birdseye: [550, 3672], isometric: [602, 3700], elevation: [604, 3598] },
    exhibits: [
      {
        title: "Humans are not automatically strategic",
        byline: "AnnaSalamon", category: "archive",
        object: "A half-played chessboard", href: "/posts/PBRWb2Em5SNeWYwwB",
        position: { birdseye: [430, 3644], isometric: [442, 3676], elevation: [464, 3668] },
      },
      {
        title: "Ugh fields",
        byline: "Roko", category: "archive",
        object: "A sealed letter ringed by thorns", href: "/posts/EFQ3F6kmt4WHXRqik",
        position: { birdseye: [694, 3640], isometric: [740, 3680], elevation: [732, 3670] },
      },
    ],
  },
  {
    year: 2009,
    inscription: { birdseye: [546, 3824], isometric: [600, 3850], elevation: [602, 3748] },
    exhibits: [
      {
        title: "Generalizing From One Example",
        byline: "Scott Alexander", category: "archive",
        object: "One red marble in a jar", href: "/posts/baTWMegR42PAsH9qJ",
        position: { birdseye: [426, 3790], isometric: [434, 3824], elevation: [458, 3814] },
      },
      {
        title: "Beware Trivial Inconveniences",
        byline: "Scott Alexander", category: "archive",
        object: "A tiny gate across a path", href: "/posts/reitXJgJXFzKpdKyd",
        position: { birdseye: [670, 3790], isometric: [728, 3844], elevation: [730, 3828] },
      },
    ],
  },
  {
    year: 2008,
    inscription: { birdseye: [548, 3974], isometric: [600, 4000], elevation: [602, 3896] },
    exhibits: [
      {
        title: "That Alien Message",
        byline: "Eliezer Yudkowsky", category: "archive",
        object: "An engraved alien message disk", href: "/posts/5wMcKNAwB6X4mp9og",
        position: { birdseye: [422, 3936], isometric: [430, 3972], elevation: [452, 3962] },
      },
      {
        title: "Taboo Your Words",
        byline: "Eliezer Yudkowsky", category: "archive",
        object: "A word tile in a cage", href: "/posts/WBdvyyHLdxZSAMmoz",
        position: { birdseye: [686, 3942], isometric: [738, 3974], elevation: [722, 3968] },
      },
    ],
  },
  {
    year: 2007,
    inscription: { birdseye: [566, 4112], isometric: [598, 4140], elevation: [602, 4052] },
    exhibits: [
      {
        title: "Making Beliefs Pay Rent (in Anticipated Experiences)",
        byline: "Eliezer Yudkowsky", category: "archive",
        object: "A prediction ledger beside a coin", href: "/posts/a7n8GdKiAZRX86T5A",
        position: { birdseye: [426, 4076], isometric: [428, 4112], elevation: [460, 4110] },
      },
      {
        title: "The Lens That Sees Its Flaws",
        byline: "Eliezer Yudkowsky", category: "archive",
        object: "An inspecting lens with a crack", href: "/posts/46qnWRSR7L2eyNbMA",
        position: { birdseye: [688, 4064], isometric: [732, 4110], elevation: [722, 4100] },
      },
    ],
  },
  {
    year: 2006,
    inscription: { birdseye: [526, 4276], isometric: [580, 4316], elevation: [598, 4196] },
    exhibits: [
      {
        title: "The Martial Art of Rationality",
        byline: "Eliezer Yudkowsky", category: "archive",
        object: "A martial artist’s practice dummy", href: "/posts/teaxCFgtmCQ3E9fy8",
        position: { birdseye: [406, 4230], isometric: [428, 4272], elevation: [456, 4274] },
      },
      {
        title: "A Fable of Science and Politics",
        byline: "Eliezer Yudkowsky", category: "archive",
        object: "Two disputants under a prism", href: "/posts/6hfGNLf4Hg5DXqJCF",
        position: { birdseye: [684, 4230], isometric: [724, 4270], elevation: [718, 4276] },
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
        position: { birdseye: [410, 4574], isometric: [481, 4763], elevation: [446, 4674] },
      },
      {
        title: "Language in Thought and Action",
        byline: "S. I. Hayakawa", category: "foundation",
        object: "The map and the valley", href: "https://books.google.com/books?id=GYNqAAAAMAAJ",
        position: { birdseye: [565, 4568], isometric: [671, 4775], elevation: [705, 4683] },
      },
      {
        title: "True Names and Other Dangers",
        byline: "Vernor Vinge", category: "foundation",
        object: "The road beyond the book", href: "https://openlibrary.org/books/OL7661152M/True_Names...and_Other_Dangers",
        position: { birdseye: [735, 4582], isometric: [357, 4911], elevation: [414, 4807] },
      },
      {
        title: "Judgment Under Uncertainty: Heuristics and Biases",
        byline: "Daniel Kahneman, Paul Slovic, and Amos Tversky (eds.)", category: "foundation",
        object: "The anchoring wheel", href: "https://www.cambridge.org/core/books/judgment-under-uncertainty/6F9E814794E08EC43D426E480A4B412C",
        position: { birdseye: [462, 4696], isometric: [551, 4900], elevation: [608, 4796] },
      },
      {
        title: "Probability Theory: The Logic of Science",
        byline: "E. T. Jaynes", category: "foundation",
        object: "The probability urn", href: "https://www.cambridge.org/core/books/probability-theory/9CA08E224FF30123304E6D8935CF1A99",
        position: { birdseye: [668, 4702], isometric: [691, 4897], elevation: [768, 4800] },
      },
    ],
  },
];
