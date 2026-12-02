import type { ReviewWinnerCategory } from '@/lib/reviewUtils';

export interface LibraryExhibit {
  title: string
  byline: string
  category: ReviewWinnerCategory | 'companion' | 'sequences' | 'archive' | 'foundation'
  object: string
  href: string
}

/** How the library game names an exhibit: its post id, or a book's title. */
export function exhibitKey(exhibit: LibraryExhibit): string {
  return /^\/posts\/([^/?#]+)/.exec(exhibit.href)?.[1] ?? exhibit.title;
}

export interface ReviewLibraryStorey {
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
      },
      {
        title: "Reliable Sources: The Story of David Gerard",
        byline: "TracingWoodgrains", category: "modeling",
        object: "The chained encyclopedia", href: "/posts/3XNinGkqrHn93dwhY",
      },
      {
        title: "Overview of strong human intelligence amplification methods",
        byline: "TsviBT", category: "optimization",
        object: "A neuron under glass", href: "/posts/jTiSWHKAtnyA723LE",
      },
      {
        title: "What Goes Without Saying",
        byline: "sarahconstantin", category: "practical",
        object: "The joiner’s two chairs", href: "/posts/sAcPTiN86fAMSA599",
      },
      {
        title: "On green",
        byline: "Joe Carlsmith", category: "ai strategy",
        object: "The living tree", href: "/posts/gvNnE6Th594kfdB3z",
      },
      {
        title: "Alignment Faking in Large Language Models",
        byline: "ryan_greenblatt, evhub, Carson Denison, Benjamin Wright, Fabien Roger, Monte M, Sam Marks, Johannes Treutlein, Sam Bowman, and Buck", category: "ai safety",
        object: "The automaton’s mask", href: "/posts/njAZwT8nkHnjipJku",
      },
      {
        title: "Repeal the Jones Act of 1920",
        byline: "Zvi", category: "companion",
        object: "The freighter in the lock", href: "/posts/dnH2hauqRbu3GspA2",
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
      },
      {
        title: "Social Dark Matter",
        byline: "Duncan Sabien (Inactive)", category: "modeling",
        object: "The dark star chart", href: "/posts/KpMNqA5BiCRozCwM3",
      },
      {
        title: "Focus on the places where you feel shocked everyone's dropping the ball",
        byline: "So8res", category: "optimization",
        object: "The juggler’s falling balls", href: "/posts/Zp6wG5eQFLGWwcG6j",
      },
      {
        title: "How to have Polygenically Screened Children",
        byline: "GeneSmith", category: "practical",
        object: "The microscope", href: "/posts/yT22RcWrxZcXyGjsA",
      },
      {
        title: "Pausing AI Developments Isn't Enough. We Need to Shut it All Down",
        byline: "Eliezer Yudkowsky", category: "ai strategy",
        object: "The open switch", href: "/posts/oM9pEezyCb4dCsuKq",
      },
      {
        title: "AI Control: Improving Safety Despite Intentional Subversion",
        byline: "Buck, Fabien Roger, ryan_greenblatt, and Kshitij Sachan", category: "ai safety",
        object: "The mechanical fox", href: "/posts/d9FJHawgkiMSPjagR",
      },
      {
        title: "SolidGoldMagikarp (plus, prompt generation)",
        byline: "Jessica Rumbelow and mwatkins", category: "companion",
        object: "The gilded carp", href: "/posts/aPeJE8bSo6rAFoLqg",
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
      },
      {
        title: "Introduction to abstract entropy",
        byline: "Alex_Altair", category: "modeling",
        object: "The spilling hourglass", href: "/posts/REA49tL5jsh69X3aM",
      },
      {
        title: "Nonprofit Boards are Weird",
        byline: "HoldenKarnofsky", category: "optimization",
        object: "The empty boardroom", href: "/posts/nSjavaKcBrtNktzGa",
      },
      {
        title: "Staring into the abyss as a core life skill",
        byline: "benkuhn", category: "practical",
        object: "The reading well", href: "/posts/vzfz4AS6wbooaTeQk",
      },
      {
        title: "MIRI announces new \"Death With Dignity\" strategy",
        byline: "Eliezer Yudkowsky", category: "ai strategy",
        object: "The storm lantern", href: "/posts/j9Q8bRmwCgXRYAgcJ",
      },
      {
        title: "AGI Ruin: A List of Lethalities",
        byline: "Eliezer Yudkowsky", category: "ai safety",
        object: "The falling dominoes", href: "/posts/uMQ3cqWDPHhjtiesc",
      },
      {
        title: "Toni Kurz and the Insanity of Climbing Mountains",
        byline: "GeneSmith", category: "companion",
        object: "The climber on the wall", href: "/posts/J3wemDGtsy5gzD3xa",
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
      },
      {
        title: "Science in a High-Dimensional World",
        byline: "johnswentworth", category: "modeling",
        object: "The crystal’s shadows", href: "/posts/4XRjPocTprL4L8tmB",
      },
      {
        title: "This Can't Go On",
        byline: "HoldenKarnofsky", category: "optimization",
        object: "The rising curve", href: "/posts/5FZxhdi6hZp8QwK7k",
      },
      {
        title: "“PR” is corrosive; “reputation” is not.",
        byline: "AnnaSalamon", category: "practical",
        object: "The two mirrors", href: "/posts/SWxnP5LZeJzuT3ccd",
      },
      {
        title: "Fun with +12 OOMs of Compute",
        byline: "Daniel Kokotajlo", category: "ai strategy",
        object: "The tower of beads", href: "/posts/rzqACeBGycZtqCfaX",
      },
      {
        title: "ARC's first technical report: Eliciting Latent Knowledge",
        byline: "paulfchristiano, Mark Xu, and Ajeya Cotra", category: "ai safety",
        object: "The diamond in the vault", href: "/posts/qHCDysDnvhteW7kRd",
      },
      {
        title: "There’s no such thing as a tree (phylogenetically)",
        byline: "eukaryote", category: "companion",
        object: "The three trees", href: "/posts/fRwdkop6tyhi3d22L",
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
      },
      {
        title: "What Money Cannot Buy",
        byline: "johnswentworth", category: "modeling",
        object: "The artisan’s lathe", href: "/posts/YABJKJ3v97k9sbxwg",
      },
      {
        title: "When Money Is Abundant, Knowledge Is The Real Wealth",
        byline: "johnswentworth", category: "optimization",
        object: "The luminous atlas", href: "/posts/wEebEiPpEwjYvnyqq",
      },
      {
        title: "microCOVID.org: A tool to estimate COVID risk from common activities",
        byline: "catherio", category: "practical",
        object: "The risk dial", href: "/posts/krarE7WFijAtHf3hm",
      },
      {
        title: "Draft report on AI timelines",
        byline: "Ajeya Cotra", category: "ai strategy",
        object: "The biological clock", href: "/posts/KrJfoZzpSDpnrv9va",
      },
      {
        title: "An overview of 11 proposals for building safe advanced AI",
        byline: "evhub", category: "ai safety",
        object: "The fan of blueprints", href: "/posts/fRsjBseRuvRhMPPE5",
      },
      {
        title: "Most Prisoner's Dilemmas are Stag Hunts; Most Stag Hunts are Schelling Problems",
        byline: "abramdemski", category: "companion",
        object: "The stag beneath the arch", href: "/posts/KkwtLtroaNToWs2H6",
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
      },
      {
        title: "Book Review: The Secret Of Our Success",
        byline: "Scott Alexander", category: "modeling",
        object: "The manioc press", href: "/posts/Zm7WAJMTaFvuh2Wc7",
      },
      {
        title: "Being the (Pareto) Best in the World",
        byline: "johnswentworth", category: "optimization",
        object: "The stepped mountain", href: "/posts/XvN2QQpKTuEzgkZHY",
      },
      {
        title: "You Get About Five Words",
        byline: "Raemon", category: "practical",
        object: "The signal flags", href: "/posts/4ZvJab25tDebB8FGE",
      },
      {
        title: "What failure looks like",
        byline: "paulfchristiano", category: "ai strategy",
        object: "The paperwork machine", href: "/posts/HBxe6wdjxK239zajf",
      },
      {
        title: "Risks from Learned Optimization: Introduction",
        byline: "evhub, Chris van Merwijk, Vlad Mikulik, Joar Skalse, and Scott Garrabrant", category: "ai safety",
        object: "A gear inside a gear", href: "/posts/FkgsxrGf3QxhfLWHG",
      },
      {
        title: "The Schelling Choice is \"Rabbit\", not \"Stag\"",
        byline: "Raemon", category: "companion",
        object: "The white rabbit", href: "/posts/zp5AEENssb8ZDnoZR",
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
      },
      {
        title: "Anti-social Punishment",
        byline: "Martin Sustrik", category: "modeling",
        object: "The grain and scales", href: "/posts/X5RyaEDHNq5qutSHK",
      },
      {
        title: "The Tails Coming Apart As Metaphor For Life",
        byline: "Scott Alexander", category: "optimization",
        object: "The separating cords", href: "/posts/asmZvCPHcB4SkSCMW",
      },
      {
        title: "The Loudest Alarm Is Probably False",
        byline: "orthonormal", category: "practical",
        object: "The bell and the bird", href: "/posts/B2CfMNfay2P8f2yyc",
      },
      {
        title: "Arguments about fast takeoff",
        byline: "paulfchristiano", category: "ai strategy",
        object: "The two launch tracks", href: "/posts/AfGmsjGPXN97kNp57",
      },
      {
        title: "Embedded Agents",
        byline: "abramdemski and Scott Garrabrant", category: "ai safety",
        object: "The cartographer on the map", href: "/posts/p7x32SEt43ZMC9r7r",
      },
      {
        title: "The Rocket Alignment Problem",
        byline: "Eliezer Yudkowsky", category: "companion",
        object: "The rocket on its stand", href: "/posts/Gg9a4y8reWKtLe3Tn",
      },
    ],
  },
  {
    year: 2017,
    exhibits: [
      {
        title: "Slack",
        byline: "Zvi", category: "archive",
        object: "A loose loop in a rope", href: "/posts/yLLkWMDbC9ZNKbjDG",
      },
      {
        title: "Goodhart Taxonomy",
        byline: "Scott Garrabrant", category: "archive",
        object: "A distorted archery target", href: "/posts/EbFABnst8LsidYs5Y",
      },
    ],
  },
  {
    year: 2016,
    exhibits: [
      {
        title: "The correct response to uncertainty is *not* half-speed",
        byline: "AnnaSalamon", category: "archive",
        object: "A ship’s engine telegraph at full speed", href: "/posts/FMkQtPvzsriQAow5q",
      },
      {
        title: "Fact Posts: How and Why",
        byline: "sarahconstantin", category: "archive",
        object: "An open specimen cabinet", href: "/posts/Sdx6A6yLByRRs8iLY",
      },
    ],
  },
  {
    year: 2015,
    exhibits: [
      {
        title: "The Importance of Sidekicks",
        byline: "Swimmer963", category: "archive",
        object: "Two travelers sharing one lantern", href: "/posts/BfBF6T6HA82zBxPrv",
      },
      {
        title: "A Year of Spaced Repetition Software in the Classroom",
        byline: "tanagrabeast", category: "archive",
        object: "A wooden box of flashcards", href: "/posts/Ww2dxwWpSfkQB4NZb",
      },
    ],
  },
  {
    year: 2014,
    exhibits: [
      {
        title: "Why the tails come apart",
        byline: "Thrasymachus", category: "archive",
        object: "Two diverging bell-curve wires", href: "/posts/dC7mP5nSwvpL65Qu5",
      },
      {
        title: "Meditations On Moloch",
        byline: "Scott Alexander", category: "archive",
        object: "A horned bronze idol", href: "/posts/TxcRbCYHaeL59aY7E",
      },
    ],
  },
  {
    year: 2013,
    exhibits: [
      {
        title: "Privileging the Question",
        byline: "Qiaochu_Yuan", category: "archive",
        object: "A question mark on a pedestal", href: "/posts/6vcxuRHzeM99jYcYd",
      },
      {
        title: "On learning difficult things",
        byline: "So8res", category: "archive",
        object: "A climbing wall of numbered holds", href: "/posts/w5F4w8tNZc6LcBKRP",
      },
    ],
  },
  {
    year: 2012,
    exhibits: [
      {
        title: "Schelling fences on slippery slopes",
        byline: "Scott Alexander", category: "archive",
        object: "A little fence on a sloping hillside", href: "/posts/Kbm6QnJv9dgWsPHQP",
      },
      {
        title: "Checklist of Rationality Habits",
        byline: "AnnaSalamon", category: "archive",
        object: "A marked checklist on a lectern", href: "/posts/ttGbpJQ8shBi8hDhh",
      },
    ],
  },
  {
    year: 2011,
    exhibits: [
      {
        title: "The Neglected Virtue of Scholarship",
        byline: "lukeprog", category: "archive",
        object: "A ladder against reference shelves", href: "/posts/64FdKLwmea8MCLWkE",
      },
      {
        title: "The Blue-Minimizing Robot",
        byline: "Scott Alexander", category: "archive",
        object: "A robot sweeping blue tiles", href: "/posts/hQHuXuRGZxxWXaPgg",
      },
    ],
  },
  {
    year: 2010,
    exhibits: [
      {
        title: "Humans are not automatically strategic",
        byline: "AnnaSalamon", category: "archive",
        object: "A half-played chessboard", href: "/posts/PBRWb2Em5SNeWYwwB",
      },
      {
        title: "Ugh fields",
        byline: "Roko", category: "archive",
        object: "A sealed letter ringed by thorns", href: "/posts/EFQ3F6kmt4WHXRqik",
      },
    ],
  },
  {
    year: 2009,
    exhibits: [
      {
        title: "Generalizing From One Example",
        byline: "Scott Alexander", category: "archive",
        object: "One red marble in a jar", href: "/posts/baTWMegR42PAsH9qJ",
      },
      {
        title: "Beware Trivial Inconveniences",
        byline: "Scott Alexander", category: "archive",
        object: "A tiny gate across a path", href: "/posts/reitXJgJXFzKpdKyd",
      },
    ],
  },
  {
    year: 2008,
    exhibits: [
      {
        title: "That Alien Message",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "An engraved alien message disk", href: "/posts/5wMcKNAwB6X4mp9og",
      },
      {
        title: "Taboo Your Words",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "A word tile in a cage", href: "/posts/WBdvyyHLdxZSAMmoz",
      },
    ],
  },
  {
    year: 2007,
    exhibits: [
      {
        title: "Making Beliefs Pay Rent (in Anticipated Experiences)",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "A prediction ledger beside a coin", href: "/posts/a7n8GdKiAZRX86T5A",
      },
      {
        title: "The Lens That Sees Its Flaws",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "An inspecting lens with a crack", href: "/posts/46qnWRSR7L2eyNbMA",
      },
    ],
  },
  {
    year: 2006,
    exhibits: [
      {
        title: "The Martial Art of Rationality",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "A martial artist’s practice dummy", href: "/posts/teaxCFgtmCQ3E9fy8",
      },
      {
        title: "A Fable of Science and Politics",
        byline: "Eliezer Yudkowsky", category: "sequences",
        object: "Two disputants under a prism", href: "/posts/6hfGNLf4Hg5DXqJCF",
      },
    ],
  },
  {
    year: 'basement',
    exhibits: [
      {
        title: "A Step Farther Out",
        byline: "Jerry Pournelle", category: "foundation",
        object: "The asteroid tug", href: "https://www.baen.com/a-step-farther-out.html",
      },
      {
        title: "Language in Thought and Action",
        byline: "S. I. Hayakawa", category: "foundation",
        object: "The map and the valley", href: "https://books.google.com/books?id=GYNqAAAAMAAJ",
      },
      {
        title: "True Names and Other Dangers",
        byline: "Vernor Vinge", category: "foundation",
        object: "The road beyond the book", href: "https://openlibrary.org/books/OL7661152M/True_Names...and_Other_Dangers",
      },
      {
        title: "Judgment Under Uncertainty: Heuristics and Biases",
        byline: "Daniel Kahneman, Paul Slovic, and Amos Tversky (eds.)", category: "foundation",
        object: "The anchoring wheel", href: "https://www.cambridge.org/core/books/judgment-under-uncertainty/6F9E814794E08EC43D426E480A4B412C",
      },
      {
        title: "Probability Theory: The Logic of Science",
        byline: "E. T. Jaynes", category: "foundation",
        object: "The probability urn", href: "https://www.cambridge.org/core/books/probability-theory/9CA08E224FF30123304E6D8935CF1A99",
      },
    ],
  },
];
