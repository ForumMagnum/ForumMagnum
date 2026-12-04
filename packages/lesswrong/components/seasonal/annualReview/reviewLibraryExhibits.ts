import type { ReviewWinnerCategory } from '@/lib/reviewUtils';
import type { PaintedBounds } from './watercolorCourtsPainting';

export interface LibraryExhibit {
  title: string
  byline: string
  category?: ReviewWinnerCategory
  object: string
  href: string
  paintedAt: PaintedBounds[]
}

interface ReviewLibraryStorey {
  year: number | 'basement'
  exhibits: LibraryExhibit[]
}

export const libraryFloors: ReviewLibraryStorey[] = [
  {
    year: 2027,
    exhibits: [],
  },
  {
    year: 2026,
    exhibits: [],
  },
  {
    year: 2025,
    exhibits: [],
  },
  {
    year: 2024,
    exhibits: [
      {
        title: "Believing In",
        byline: "AnnaSalamon", category: "rationality",
        object: "A working bakery", href: "/posts/duvzdffTzL3dWJcxn",
        paintedAt: [[244, 1048, 111, 123]],
      },
      {
        title: "Reliable Sources: The Story of David Gerard",
        byline: "TracingWoodgrains", category: "modeling",
        object: "The chained encyclopedia", href: "/posts/3XNinGkqrHn93dwhY",
        paintedAt: [[391, 1076, 87, 69]],
      },
      {
        title: "Overview of strong human intelligence amplification methods",
        byline: "TsviBT", category: "optimization",
        object: "A neuron under glass", href: "/posts/jTiSWHKAtnyA723LE",
        paintedAt: [[558, 1046, 86, 118]],
      },
      {
        title: "What Goes Without Saying",
        byline: "sarahconstantin", category: "practical",
        object: "The joiner’s two chairs", href: "/posts/sAcPTiN86fAMSA599",
        paintedAt: [[677, 1069, 86, 74]],
      },
      {
        title: "On green",
        byline: "Joe Carlsmith", category: "ai strategy",
        object: "The living tree", href: "/posts/gvNnE6Th594kfdB3z",
        paintedAt: [[353, 1239, 189, 160]],
      },
      {
        title: "Alignment Faking in Large Language Models",
        byline: "ryan_greenblatt, evhub, Carson Denison, Benjamin Wright, Fabien Roger, Monte M, Sam Marks, Johannes Treutlein, Sam Bowman, and Buck", category: "ai safety",
        object: "The automaton’s mask", href: "/posts/njAZwT8nkHnjipJku",
        paintedAt: [[562, 1253, 70, 107]],
      },
      {
        title: "Repeal the Jones Act of 1920",
        byline: "Zvi",
        object: "The freighter in the lock", href: "/posts/dnH2hauqRbu3GspA2",
        paintedAt: [[858, 1102, 77, 77]],
      },
    ],
  },
  {
    year: 2023,
    exhibits: [
      {
        title: "Please don't throw your mind away",
        byline: "TsviBT", category: "rationality",
        object: "A paper glider", href: "/posts/RryyWNmJNnLowbhfC",
        paintedAt: [[199, 1452, 107, 62]],
      },
      {
        title: "Social Dark Matter",
        byline: "Duncan Sabien (Inactive)", category: "modeling",
        object: "The dark star chart", href: "/posts/KpMNqA5BiCRozCwM3",
        paintedAt: [[364, 1447, 114, 118]],
      },
      {
        title: "Focus on the places where you feel shocked everyone's dropping the ball",
        byline: "So8res", category: "optimization",
        object: "The juggler’s falling balls", href: "/posts/Zp6wG5eQFLGWwcG6j",
        paintedAt: [[553, 1466, 72, 128]],
      },
      {
        title: "How to have Polygenically Screened Children",
        byline: "GeneSmith", category: "practical",
        object: "The microscope", href: "/posts/yT22RcWrxZcXyGjsA",
        paintedAt: [[262, 1513, 59, 96]],
      },
      {
        title: "Pausing AI Developments Isn't Enough. We Need to Shut it All Down",
        byline: "Eliezer Yudkowsky", category: "ai strategy",
        object: "The open switch", href: "/posts/oM9pEezyCb4dCsuKq",
        paintedAt: [[412, 1590, 128, 97]],
      },
      {
        title: "AI Control: Improving Safety Despite Intentional Subversion",
        byline: "Buck, Fabien Roger, ryan_greenblatt, and Kshitij Sachan", category: "ai safety",
        object: "The mechanical fox", href: "/posts/d9FJHawgkiMSPjagR",
        paintedAt: [[589, 1551, 202, 103]],
      },
      {
        title: "SolidGoldMagikarp (plus, prompt generation)",
        byline: "Jessica Rumbelow and mwatkins",
        object: "The gilded carp", href: "/posts/aPeJE8bSo6rAFoLqg",
        paintedAt: [[781, 1513, 118, 104]],
      },
    ],
  },
  {
    year: 2022,
    exhibits: [
      {
        title: "You Are Not Measuring What You Think You Are Measuring",
        byline: "johnswentworth", category: "rationality",
        object: "The crooked calipers", href: "/posts/9kNxhKWvixtKW5anS",
        paintedAt: [[273, 1791, 57, 56]],
      },
      {
        title: "Introduction to abstract entropy",
        byline: "Alex_Altair", category: "modeling",
        object: "The spilling hourglass", href: "/posts/REA49tL5jsh69X3aM",
        paintedAt: [[184, 1826, 52, 75]],
      },
      {
        title: "Nonprofit Boards are Weird",
        byline: "HoldenKarnofsky", category: "optimization",
        object: "The empty boardroom", href: "/posts/nSjavaKcBrtNktzGa",
        paintedAt: [[553, 1767, 139, 67]],
      },
      {
        title: "Staring into the abyss as a core life skill",
        byline: "benkuhn", category: "practical",
        object: "The reading well", href: "/posts/vzfz4AS6wbooaTeQk",
        paintedAt: [[525, 1820, 202, 69]],
      },
      {
        title: "MIRI announces new \"Death With Dignity\" strategy",
        byline: "Eliezer Yudkowsky", category: "ai strategy",
        object: "The storm lantern", href: "/posts/j9Q8bRmwCgXRYAgcJ",
        paintedAt: [[387, 1830, 52, 71]],
      },
      {
        title: "AGI Ruin: A List of Lethalities",
        byline: "Eliezer Yudkowsky", category: "ai safety",
        object: "The falling dominoes", href: "/posts/uMQ3cqWDPHhjtiesc",
        paintedAt: [[596, 1858, 79, 55]],
      },
      {
        title: "Toni Kurz and the Insanity of Climbing Mountains",
        byline: "GeneSmith",
        object: "The climber on the wall", href: "/posts/J3wemDGtsy5gzD3xa",
        paintedAt: [[802, 1743, 52, 86]],
      },
    ],
  },
  {
    year: 2021,
    exhibits: [
      {
        title: "Strong Evidence is Common",
        byline: "Mark Xu", category: "rationality",
        object: "The scarlet envelope", href: "/posts/JD7fwtRQ27yc8NoqS",
        paintedAt: [[276, 2059, 71, 50]],
      },
      {
        title: "Science in a High-Dimensional World",
        byline: "johnswentworth", category: "modeling",
        object: "The crystal’s shadows", href: "/posts/4XRjPocTprL4L8tmB",
        paintedAt: [[419, 2061, 52, 59]],
      },
      {
        title: "This Can't Go On",
        byline: "HoldenKarnofsky", category: "optimization",
        object: "The rising curve", href: "/posts/5FZxhdi6hZp8QwK7k",
        paintedAt: [[524, 2041, 64, 71]],
      },
      {
        title: "“PR” is corrosive; “reputation” is not.",
        byline: "AnnaSalamon", category: "practical",
        object: "The two mirrors", href: "/posts/SWxnP5LZeJzuT3ccd",
        paintedAt: [[160, 1987, 64, 114], [865, 1994, 52, 88]],
      },
      {
        title: "Fun with +12 OOMs of Compute",
        byline: "Daniel Kokotajlo", category: "ai strategy",
        object: "The tower of beads", href: "/posts/rzqACeBGycZtqCfaX",
        paintedAt: [[606, 2033, 61, 108]],
      },
      {
        title: "ARC's first technical report: Eliciting Latent Knowledge",
        byline: "paulfchristiano, Mark Xu, and Ajeya Cotra", category: "ai safety",
        object: "The diamond in the vault", href: "/posts/qHCDysDnvhteW7kRd",
        paintedAt: [[309, 2000, 52, 50]],
      },
      {
        title: "There’s no such thing as a tree (phylogenetically)",
        byline: "eukaryote",
        object: "The three trees", href: "/posts/fRwdkop6tyhi3d22L",
        paintedAt: [[734, 1977, 225, 125]],
      },
    ],
  },
  {
    year: 2020,
    exhibits: [
      {
        title: "Seeing the Smoke",
        byline: "Jacob Falkovich", category: "rationality",
        object: "Smoke under the door", href: "/posts/5okDRahtDewnWfFmz",
        paintedAt: [[129, 2327, 87, 131]],
      },
      {
        title: "What Money Cannot Buy",
        byline: "johnswentworth", category: "modeling",
        object: "The artisan’s lathe", href: "/posts/YABJKJ3v97k9sbxwg",
        paintedAt: [[289, 2315, 132, 85]],
      },
      {
        title: "When Money Is Abundant, Knowledge Is The Real Wealth",
        byline: "johnswentworth", category: "optimization",
        object: "The luminous atlas", href: "/posts/wEebEiPpEwjYvnyqq",
        paintedAt: [[414, 2289, 121, 60]],
      },
      {
        title: "microCOVID.org: A tool to estimate COVID risk from common activities",
        byline: "catherio", category: "practical",
        object: "The risk dial", href: "/posts/krarE7WFijAtHf3hm",
        paintedAt: [[572, 2247, 58, 50]],
      },
      {
        title: "Draft report on AI timelines",
        byline: "Ajeya Cotra", category: "ai strategy",
        object: "The biological clock", href: "/posts/KrJfoZzpSDpnrv9va",
        paintedAt: [[477, 2250, 72, 78]],
      },
      {
        title: "An overview of 11 proposals for building safe advanced AI",
        byline: "evhub", category: "ai safety",
        object: "The fan of blueprints", href: "/posts/fRsjBseRuvRhMPPE5",
        paintedAt: [[590, 2348, 104, 50]],
      },
      {
        title: "Most Prisoner's Dilemmas are Stag Hunts; Most Stag Hunts are Schelling Problems",
        byline: "abramdemski",
        object: "The stag beneath the arch", href: "/posts/KkwtLtroaNToWs2H6",
        paintedAt: [[788, 2232, 75, 104]],
      },
    ],
  },
  {
    year: 2019,
    exhibits: [
      {
        title: "Heads I Win, Tails?—Never Heard of Her; Or, Selective Reporting and the Tragedy of the Green Rationalists",
        byline: "Zack_M_Davis", category: "rationality",
        object: "The green coin", href: "/posts/DoPo4PDjgSySquHX8",
        paintedAt: [[218, 2581, 62, 66]],
      },
      {
        title: "Book Review: The Secret Of Our Success",
        byline: "Scott Alexander", category: "modeling",
        object: "The manioc press", href: "/posts/Zm7WAJMTaFvuh2Wc7",
        paintedAt: [[392, 2584, 94, 123]],
      },
      {
        title: "Being the (Pareto) Best in the World",
        byline: "johnswentworth", category: "optimization",
        object: "The stepped mountain", href: "/posts/XvN2QQpKTuEzgkZHY",
        paintedAt: [[575, 2523, 115, 54]],
      },
      {
        title: "You Get About Five Words",
        byline: "Raemon", category: "practical",
        object: "The signal flags", href: "/posts/4ZvJab25tDebB8FGE",
        paintedAt: [[249, 2492, 192, 78]],
      },
      {
        title: "What failure looks like",
        byline: "paulfchristiano", category: "ai strategy",
        object: "The paperwork machine", href: "/posts/HBxe6wdjxK239zajf",
        paintedAt: [[520, 2599, 98, 95]],
      },
      {
        title: "Risks from Learned Optimization: Introduction",
        byline: "evhub, Chris van Merwijk, Vlad Mikulik, Joar Skalse, and Scott Garrabrant", category: "ai safety",
        object: "A gear inside a gear", href: "/posts/FkgsxrGf3QxhfLWHG",
        paintedAt: [[646, 2597, 87, 91]],
      },
      {
        title: "The Schelling Choice is \"Rabbit\", not \"Stag\"",
        byline: "Raemon",
        object: "The white rabbit", href: "/posts/zp5AEENssb8ZDnoZR",
        paintedAt: [[782, 2656, 52, 50]],
      },
    ],
  },
  {
    year: 2018,
    exhibits: [
      {
        title: "Local Validity as a Key to Sanity and Civilization",
        byline: "Eliezer Yudkowsky", category: "rationality",
        object: "The proof stones", href: "/posts/WQFioaudEH8R7fyhm",
        paintedAt: [[198, 2836, 124, 63]],
      },
      {
        title: "Anti-social Punishment",
        byline: "Martin Sustrik", category: "modeling",
        object: "The grain and scales", href: "/posts/X5RyaEDHNq5qutSHK",
        paintedAt: [[327, 2838, 116, 102]],
      },
      {
        title: "The Tails Coming Apart As Metaphor For Life",
        byline: "Scott Alexander", category: "optimization",
        object: "The separating cords", href: "/posts/asmZvCPHcB4SkSCMW",
        paintedAt: [[586, 2825, 107, 63]],
      },
      {
        title: "The Loudest Alarm Is Probably False",
        byline: "orthonormal", category: "practical",
        object: "The bell and the bird", href: "/posts/B2CfMNfay2P8f2yyc",
        paintedAt: [[641, 2745, 80, 104]],
      },
      {
        title: "Arguments about fast takeoff",
        byline: "paulfchristiano", category: "ai strategy",
        object: "The two launch tracks", href: "/posts/AfGmsjGPXN97kNp57",
        paintedAt: [[669, 2849, 105, 95]],
      },
      {
        title: "Embedded Agents",
        byline: "abramdemski and Scott Garrabrant", category: "ai safety",
        object: "The cartographer on the map", href: "/posts/p7x32SEt43ZMC9r7r",
        paintedAt: [[477, 2868, 157, 96]],
      },
      {
        title: "The Rocket Alignment Problem",
        byline: "Eliezer Yudkowsky",
        object: "The rocket on its stand", href: "/posts/Gg9a4y8reWKtLe3Tn",
        paintedAt: [[768, 2788, 60, 108]],
      },
    ],
  },
  {
    year: 2017,
    exhibits: [
      {
        title: "Slack",
        byline: "Zvi",
        object: "A loose loop in a rope", href: "/posts/yLLkWMDbC9ZNKbjDG",
        paintedAt: [[206, 263, 130, 46]],
      },
      {
        title: "Goodhart Taxonomy",
        byline: "Scott Garrabrant",
        object: "A distorted archery target", href: "/posts/EbFABnst8LsidYs5Y",
        paintedAt: [[422, 235, 45, 66]],
      },
    ],
  },
  {
    year: 2016,
    exhibits: [
      {
        title: "The correct response to uncertainty is *not* half-speed",
        byline: "AnnaSalamon",
        object: "A ship’s engine telegraph at full speed", href: "/posts/FMkQtPvzsriQAow5q",
        paintedAt: [[143, 403, 66, 100]],
      },
      {
        title: "Fact Posts: How and Why",
        byline: "sarahconstantin",
        object: "An open specimen cabinet", href: "/posts/Sdx6A6yLByRRs8iLY",
        paintedAt: [[435, 393, 135, 113]],
      },
    ],
  },
  {
    year: 2015,
    exhibits: [
      {
        title: "The Importance of Sidekicks",
        byline: "Swimmer963",
        object: "Two travelers sharing one lantern", href: "/posts/BfBF6T6HA82zBxPrv",
        paintedAt: [[144, 559, 125, 106]],
      },
      {
        title: "A Year of Spaced Repetition Software in the Classroom",
        byline: "tanagrabeast",
        object: "A wooden box of flashcards", href: "/posts/Ww2dxwWpSfkQB4NZb",
        paintedAt: [[411, 585, 104, 68]],
      },
    ],
  },
  {
    year: 2014,
    exhibits: [
      {
        title: "Why the tails come apart",
        byline: "Thrasymachus",
        object: "Two diverging bell-curve wires", href: "/posts/dC7mP5nSwvpL65Qu5",
        paintedAt: [[196, 727, 102, 54]],
      },
      {
        title: "Meditations On Moloch",
        byline: "Scott Alexander",
        object: "A horned bronze idol", href: "/posts/TxcRbCYHaeL59aY7E",
        paintedAt: [[477, 703, 46, 67]],
      },
    ],
  },
  {
    year: 2013,
    exhibits: [
      {
        title: "Privileging the Question",
        byline: "Qiaochu_Yuan",
        object: "A question mark on a pedestal", href: "/posts/6vcxuRHzeM99jYcYd",
        paintedAt: [[123, 839, 42, 61]],
      },
      {
        title: "On learning difficult things",
        byline: "So8res",
        object: "A climbing wall of numbered holds", href: "/posts/w5F4w8tNZc6LcBKRP",
        paintedAt: [[485, 839, 65, 109]],
      },
    ],
  },
  {
    year: 2012,
    exhibits: [
      {
        title: "Schelling fences on slippery slopes",
        byline: "Scott Alexander",
        object: "A little fence on a sloping hillside", href: "/posts/Kbm6QnJv9dgWsPHQP",
        paintedAt: [[172, 980, 111, 70]],
      },
      {
        title: "Checklist of Rationality Habits",
        byline: "AnnaSalamon",
        object: "A marked checklist on a lectern", href: "/posts/ttGbpJQ8shBi8hDhh",
        paintedAt: [[430, 983, 60, 65]],
      },
    ],
  },
  {
    year: 2011,
    exhibits: [
      {
        title: "The Neglected Virtue of Scholarship",
        byline: "lukeprog",
        object: "A ladder against reference shelves", href: "/posts/64FdKLwmea8MCLWkE",
        paintedAt: [[113, 1106, 53, 115]],
      },
      {
        title: "The Blue-Minimizing Robot",
        byline: "Scott Alexander",
        object: "A robot sweeping blue tiles", href: "/posts/hQHuXuRGZxxWXaPgg",
        paintedAt: [[417, 1128, 56, 59]],
      },
    ],
  },
  {
    year: 2010,
    exhibits: [
      {
        title: "Humans are not automatically strategic",
        byline: "AnnaSalamon",
        object: "A half-played chessboard", href: "/posts/PBRWb2Em5SNeWYwwB",
        paintedAt: [[137, 1340, 100, 35]],
      },
      {
        title: "Ugh fields",
        byline: "Roko",
        object: "A sealed letter ringed by thorns", href: "/posts/EFQ3F6kmt4WHXRqik",
        paintedAt: [[395, 1325, 75, 85]],
      },
    ],
  },
  {
    year: 2009,
    exhibits: [
      {
        title: "Generalizing From One Example",
        byline: "Scott Alexander",
        object: "One red marble in a jar", href: "/posts/baTWMegR42PAsH9qJ",
        paintedAt: [[175, 1467, 46, 68]],
      },
      {
        title: "Beware Trivial Inconveniences",
        byline: "Scott Alexander",
        object: "A tiny gate across a path", href: "/posts/reitXJgJXFzKpdKyd",
        paintedAt: [[395, 1473, 100, 77]],
      },
    ],
  },
  {
    year: 2008,
    exhibits: [
      {
        title: "That Alien Message",
        byline: "Eliezer Yudkowsky",
        object: "An engraved alien message disk", href: "/posts/5wMcKNAwB6X4mp9og",
        paintedAt: [[158, 1645, 78, 90]],
      },
      {
        title: "Taboo Your Words",
        byline: "Eliezer Yudkowsky",
        object: "A word tile in a cage", href: "/posts/WBdvyyHLdxZSAMmoz",
        paintedAt: [[356, 1654, 63, 65]],
      },
    ],
  },
  {
    year: 2007,
    exhibits: [
      {
        title: "Making Beliefs Pay Rent (in Anticipated Experiences)",
        byline: "Eliezer Yudkowsky",
        object: "A prediction ledger beside a coin", href: "/posts/a7n8GdKiAZRX86T5A",
        paintedAt: [[124, 1820, 112, 59]],
      },
      {
        title: "The Lens That Sees Its Flaws",
        byline: "Eliezer Yudkowsky",
        object: "An inspecting lens with a crack", href: "/posts/46qnWRSR7L2eyNbMA",
        paintedAt: [[399, 1815, 71, 79]],
      },
    ],
  },
  {
    year: 2006,
    exhibits: [
      {
        title: "The Martial Art of Rationality",
        byline: "Eliezer Yudkowsky",
        object: "A martial artist’s practice dummy", href: "/posts/teaxCFgtmCQ3E9fy8",
        paintedAt: [[136, 1958, 54, 80]],
      },
      {
        title: "A Fable of Science and Politics",
        byline: "Eliezer Yudkowsky",
        object: "Two disputants under a prism", href: "/posts/6hfGNLf4Hg5DXqJCF",
        paintedAt: [[343, 1944, 84, 103]],
      },
    ],
  },
  {
    year: 'basement',
    exhibits: [
      {
        title: "A Step Farther Out",
        byline: "Jerry Pournelle",
        object: "The asteroid tug", href: "https://www.baen.com/a-step-farther-out.html",
        paintedAt: [[91, 2138, 69, 50]],
      },
      {
        title: "Language in Thought and Action",
        byline: "S. I. Hayakawa",
        object: "The map and the valley", href: "https://books.google.com/books?id=GYNqAAAAMAAJ",
        paintedAt: [[170, 2145, 104, 68]],
      },
      {
        title: "True Names and Other Dangers",
        byline: "Vernor Vinge",
        object: "The road beyond the book", href: "https://openlibrary.org/books/OL7661152M/True_Names...and_Other_Dangers",
        paintedAt: [[359, 2144, 103, 63]],
      },
      {
        title: "Judgment Under Uncertainty: Heuristics and Biases",
        byline: "Daniel Kahneman, Paul Slovic, and Amos Tversky (eds.)",
        object: "The anchoring wheel", href: "https://www.cambridge.org/core/books/judgment-under-uncertainty/6F9E814794E08EC43D426E480A4B412C",
        paintedAt: [[261, 2135, 63, 67]],
      },
      {
        title: "Probability Theory: The Logic of Science",
        byline: "E. T. Jaynes",
        object: "The probability urn", href: "https://www.cambridge.org/core/books/probability-theory/9CA08E224FF30123304E6D8935CF1A99",
        paintedAt: [[451, 2141, 53, 58]],
      },
    ],
  },
];
