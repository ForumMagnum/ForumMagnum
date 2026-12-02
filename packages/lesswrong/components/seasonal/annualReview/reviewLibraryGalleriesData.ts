import type { LibraryExhibit } from './reviewLibraryArt';

type Point = [number, number];
export type GalleryPlaque = [Point, Point, Point, Point];

interface GalleryExhibit extends Pick<LibraryExhibit, 'href' | 'title' | 'byline' | 'object' | 'category'> {
  selection?: string
  center: Point
  size: Point
}

export interface ReviewGallery {
  year: number | 'basement'
  width: number
  height: number
  plaque: GalleryPlaque
  ink: 'dark' | 'light'
  exhibits: GalleryExhibit[]
}

export const reviewGalleries: ReviewGallery[] = [
  {
    year: 2027, width: 1774, height: 887, ink: "dark",
    plaque: [[1399,486],[1632,486],[1632,585],[1399,585]],
    exhibits: [],
  },
  {
    year: 2026, width: 1774, height: 887, ink: "dark",
    plaque: [[1197,315],[1397,302],[1397,397],[1197,410]],
    exhibits: [],
  },
  {
    year: 2025, width: 1774, height: 887, ink: "dark",
    plaque: [[1215,335],[1386,335],[1386,421],[1215,421]],
    exhibits: [],
  },
  {
    year: 2024, width: 1774, height: 887, ink: "dark",
    plaque: [[1397,306],[1601,306],[1601,397],[1397,397]],
    exhibits: [
      {
        title: "Believing In", byline: "AnnaSalamon",
        href: "/posts/duvzdffTzL3dWJcxn", category: "rationality",
        object: "A working bakery",
        center: [253,386], size: [299,186],
      },
      {
        title: "Reliable Sources: The Story of David Gerard", byline: "TracingWoodgrains",
        href: "/posts/3XNinGkqrHn93dwhY", category: "modeling",
        object: "The chained encyclopedia",
        center: [246,592], size: [322,235],
      },
      {
        title: "Overview of strong human intelligence amplification methods", byline: "TsviBT",
        href: "/posts/jTiSWHKAtnyA723LE", category: "optimization",
        object: "A neuron under glass",
        center: [973,448], size: [137,184],
      },
      {
        title: "What Goes Without Saying", byline: "sarahconstantin",
        href: "/posts/sAcPTiN86fAMSA599", category: "practical",
        object: "The joiner’s two chairs",
        center: [707,528], size: [297,204],
      },
      {
        title: "On green", byline: "Joe Carlsmith",
        href: "/posts/gvNnE6Th594kfdB3z", category: "ai strategy",
        object: "The living tree",
        center: [672,268], size: [506,437],
      },
      {
        title: "Alignment Faking in Large Language Models", byline: "ryan_greenblatt, evhub, Carson Denison, Benjamin Wright, Fabien Roger, Monte M, Sam Marks, Johannes Treutlein, Sam Bowman, Buck",
        href: "/posts/njAZwT8nkHnjipJku", category: "ai safety",
        object: "The automaton’s mask",
        center: [1206,401], size: [169,304],
      },
      {
        title: "Repeal the Jones Act of 1920", byline: "Zvi",
        href: "/posts/dnH2hauqRbu3GspA2", category: "companion",
        object: "The freighter in the lock",
        center: [816,745], size: [428,133],
      },
    ],
  },
  {
    year: 2023, width: 1774, height: 887, ink: "dark",
    plaque: [[1379,359],[1548,359],[1548,455],[1379,455]],
    exhibits: [
      {
        title: "Please don't throw your mind away", byline: "TsviBT",
        href: "/posts/RryyWNmJNnLowbhfC", category: "rationality",
        object: "A paper glider",
        center: [206,548], size: [233,95],
      },
      {
        title: "Social Dark Matter", byline: "Duncan Sabien (Inactive)",
        href: "/posts/KpMNqA5BiCRozCwM3", category: "modeling",
        object: "The dark star chart",
        center: [832,226], size: [239,226],
      },
      {
        title: "Focus on the places where you feel shocked everyone's dropping the ball", byline: "So8res",
        href: "/posts/Zp6wG5eQFLGWwcG6j", category: "optimization",
        object: "The juggler’s falling balls",
        center: [583,530], size: [115,271],
      },
      {
        title: "How to have Polygenically Screened Children", byline: "GeneSmith",
        href: "/posts/yT22RcWrxZcXyGjsA", category: "practical",
        object: "The microscope",
        center: [415,628], size: [169,359],
      },
      {
        title: "Pausing AI Developments Isn't Enough. We Need to Shut it All Down", byline: "Eliezer Yudkowsky",
        href: "/posts/oM9pEezyCb4dCsuKq", category: "ai strategy",
        object: "The open switch",
        center: [1246,344], size: [84,115],
      },
      {
        title: "AI Control: Improving Safety Despite Intentional Subversion", byline: "Buck, Fabien Roger, ryan_greenblatt, Kshitij Sachan",
        href: "/posts/d9FJHawgkiMSPjagR", category: "ai safety",
        object: "The mechanical fox",
        center: [789,532], size: [215,135],
      },
      {
        title: "SolidGoldMagikarp (plus, prompt generation)", byline: "Jessica Rumbelow, mwatkins",
        href: "/posts/aPeJE8bSo6rAFoLqg", category: "companion",
        object: "The gilded carp",
        center: [1142,585], size: [89,146],
      },
    ],
  },
  {
    year: 2022, width: 1774, height: 887, ink: "dark",
    plaque: [[1308,310],[1484,310],[1484,384],[1308,384]],
    exhibits: [
      {
        title: "You Are Not Measuring What You Think You Are Measuring", byline: "johnswentworth",
        href: "/posts/9kNxhKWvixtKW5anS", category: "rationality",
        object: "The crooked calipers",
        center: [284,625], size: [262,246],
      },
      {
        title: "Introduction to abstract entropy", byline: "Alex_Altair",
        href: "/posts/REA49tL5jsh69X3aM", category: "modeling",
        object: "The spilling hourglass",
        center: [643,674], size: [255,153],
      },
      {
        title: "Nonprofit Boards are Weird", byline: "HoldenKarnofsky",
        href: "/posts/nSjavaKcBrtNktzGa", category: "optimization",
        object: "The empty boardroom",
        center: [353,326], size: [233,160],
      },
      {
        title: "Staring into the abyss as a core life skill", byline: "benkuhn",
        href: "/posts/vzfz4AS6wbooaTeQk", category: "practical",
        object: "The reading well",
        center: [809,472], size: [395,193],
      },
      {
        title: "MIRI announces new \"Death With Dignity\" strategy", byline: "Eliezer Yudkowsky",
        href: "/posts/j9Q8bRmwCgXRYAgcJ", category: "ai strategy",
        object: "The storm lantern",
        center: [938,605], size: [86,153],
      },
      {
        title: "AGI Ruin: A List of Lethalities", byline: "Eliezer Yudkowsky",
        href: "/posts/uMQ3cqWDPHhjtiesc", category: "ai safety",
        object: "The falling dominoes",
        center: [1286,594], size: [435,330],
      },
      {
        title: "Toni Kurz and the Insanity of Climbing Mountains", byline: "GeneSmith",
        href: "/posts/J3wemDGtsy5gzD3xa", category: "companion",
        object: "The climber on the wall",
        center: [789,204], size: [95,182],
      },
    ],
  },
  {
    year: 2021, width: 1774, height: 887, ink: "dark",
    plaque: [[910,346],[1084,336],[1084,430],[912,445]],
    exhibits: [
      {
        title: "Strong Evidence is Common", byline: "Mark Xu",
        href: "/posts/JD7fwtRQ27yc8NoqS", category: "rationality",
        object: "The scarlet envelope",
        center: [240,745], size: [156,102],
      },
      {
        title: "Science in a High-Dimensional World", byline: "johnswentworth",
        href: "/posts/4XRjPocTprL4L8tmB", category: "modeling",
        object: "The crystal’s shadows",
        center: [704,637], size: [204,190],
      },
      {
        title: "This Can't Go On", byline: "HoldenKarnofsky",
        href: "/posts/5FZxhdi6hZp8QwK7k", category: "optimization",
        object: "The rising curve",
        center: [496,306], size: [50,296],
      },
      {
        title: "“PR” is corrosive; “reputation” is not.", byline: "AnnaSalamon",
        href: "/posts/SWxnP5LZeJzuT3ccd", category: "practical",
        object: "The two mirrors",
        center: [712,376], size: [224,176],
      },
      {
        title: "Fun with +12 OOMs of Compute", byline: "Daniel Kokotajlo",
        href: "/posts/rzqACeBGycZtqCfaX", category: "ai strategy",
        object: "The tower of beads",
        center: [396,356], size: [90,276],
      },
      {
        title: "ARC's first technical report: Eliciting Latent Knowledge", byline: "paulfchristiano, Mark Xu, Ajeya Cotra",
        href: "/posts/qHCDysDnvhteW7kRd", category: "ai safety",
        object: "The diamond in the vault",
        center: [1460,609], size: [72,82],
      },
      {
        title: "There’s no such thing as a tree (phylogenetically)", byline: "eukaryote",
        href: "/posts/fRwdkop6tyhi3d22L", category: "companion",
        object: "The three trees",
        center: [222,416], size: [244,206],
      },
    ],
  },
  {
    year: 2020, width: 1774, height: 887, ink: "dark",
    plaque: [[928,336],[1082,326],[1082,418],[928,430]],
    exhibits: [
      {
        title: "Seeing the Smoke", byline: "Jacob Falkovich",
        href: "/posts/5okDRahtDewnWfFmz", category: "rationality",
        object: "Smoke under the door",
        center: [152,420], size: [86,86],
      },
      {
        title: "What Money Cannot Buy", byline: "johnswentworth",
        href: "/posts/YABJKJ3v97k9sbxwg", category: "modeling",
        object: "The artisan’s lathe",
        center: [422,491], size: [294,112],
      },
      {
        title: "When Money Is Abundant, Knowledge Is The Real Wealth", byline: "johnswentworth",
        href: "/posts/wEebEiPpEwjYvnyqq", category: "optimization",
        object: "The luminous atlas",
        center: [240,711], size: [244,108],
      },
      {
        title: "microCOVID.org: A tool to estimate COVID risk from common activities", byline: "catherio",
        href: "/posts/krarE7WFijAtHf3hm", category: "practical",
        object: "The risk dial",
        center: [798,246], size: [128,164],
      },
      {
        title: "Draft report on AI timelines", byline: "Ajeya Cotra",
        href: "/posts/KrJfoZzpSDpnrv9va", category: "ai strategy",
        object: "The biological clock",
        center: [1246,392], size: [164,188],
      },
      {
        title: "An overview of 11 proposals for building safe advanced AI", byline: "evhub",
        href: "/posts/fRsjBseRuvRhMPPE5", category: "ai safety",
        object: "The fan of blueprints",
        center: [792,695], size: [448,140],
      },
      {
        title: "Most Prisoner's Dilemmas are Stag Hunts; Most Stag Hunts are Schelling Problems", byline: "abramdemski",
        href: "/posts/KkwtLtroaNToWs2H6", category: "companion",
        object: "The stag beneath the arch",
        center: [370,314], size: [102,116],
      },
    ],
  },
  {
    year: 2019, width: 1774, height: 887, ink: "dark",
    plaque: [[964,322],[1112,310],[1112,404],[964,416]],
    exhibits: [
      {
        title: "Heads I Win, Tails?—Never Heard of Her; Or, Selective Reporting and the Tragedy of the Green Rationalists", byline: "Zack_M_Davis",
        href: "/posts/DoPo4PDjgSySquHX8", category: "rationality",
        object: "The green coin",
        center: [164,717], size: [98,98],
      },
      {
        title: "Book Review: The Secret Of Our Success", byline: "Scott Alexander",
        href: "/posts/Zm7WAJMTaFvuh2Wc7", category: "modeling",
        object: "The manioc press",
        center: [1044,665], size: [190,226],
      },
      {
        title: "Being the (Pareto) Best in the World", byline: "johnswentworth",
        href: "/posts/XvN2QQpKTuEzgkZHY", category: "optimization",
        object: "The stepped mountain",
        center: [624,619], size: [304,130],
      },
      {
        title: "You Get About Five Words", byline: "Raemon",
        href: "/posts/4ZvJab25tDebB8FGE", category: "practical",
        object: "The signal flags",
        center: [562,202], size: [446,86],
      },
      {
        title: "What failure looks like", byline: "paulfchristiano",
        href: "/posts/HBxe6wdjxK239zajf", category: "ai strategy",
        object: "The paperwork machine",
        center: [346,440], size: [274,204],
      },
      {
        title: "Risks from Learned Optimization: Introduction", byline: "evhub, Chris van Merwijk, Vlad Mikulik, Joar Skalse, Scott Garrabrant",
        href: "/posts/FkgsxrGf3QxhfLWHG", category: "ai safety",
        object: "A gear inside a gear",
        center: [760,376], size: [256,242],
      },
      {
        title: "The Schelling Choice is \"Rabbit\", not \"Stag\"", byline: "Raemon",
        href: "/posts/zp5AEENssb8ZDnoZR", category: "companion",
        object: "The white rabbit",
        center: [1262,723], size: [80,100],
      },
    ],
  },
  {
    year: 2018, width: 1774, height: 887, ink: "dark",
    plaque: [[928,346],[1116,338],[1116,438],[928,447]],
    exhibits: [
      {
        title: "Local Validity as a Key to Sanity and Civilization", byline: "Eliezer Yudkowsky",
        href: "/posts/WQFioaudEH8R7fyhm", category: "rationality",
        object: "The proof stones",
        center: [292,573], size: [226,96],
      },
      {
        title: "Anti-social Punishment", byline: "Martin Sustrik",
        href: "/posts/X5RyaEDHNq5qutSHK", category: "modeling",
        object: "The grain and scales",
        center: [370,418], size: [176,136],
      },
      {
        title: "The Tails Coming Apart As Metaphor For Life", byline: "Scott Alexander",
        href: "/posts/asmZvCPHcB4SkSCMW", category: "optimization",
        object: "The separating cords",
        center: [1584,751], size: [224,88],
      },
      {
        title: "The Loudest Alarm Is Probably False", byline: "orthonormal",
        href: "/posts/B2CfMNfay2P8f2yyc", category: "practical",
        object: "The bell and the bird",
        center: [710,278], size: [194,206],
      },
      {
        title: "Arguments about fast takeoff", byline: "paulfchristiano",
        href: "/posts/AfGmsjGPXN97kNp57", category: "ai strategy",
        object: "The two launch tracks",
        center: [1142,525], size: [280,134],
      },
      {
        title: "Embedded Agents", byline: "abramdemski, Scott Garrabrant",
        href: "/posts/p7x32SEt43ZMC9r7r", category: "ai safety",
        object: "The cartographer on the map",
        center: [406,735], size: [328,134],
      },
      {
        title: "The Rocket Alignment Problem", byline: "Eliezer Yudkowsky",
        href: "/posts/Gg9a4y8reWKtLe3Tn", category: "companion",
        object: "The rocket on its stand",
        center: [852,561], size: [56,248],
      },
    ],
  },
  {
    year: 2017, width: 1774, height: 887, ink: "dark",
    plaque: [[920,372],[1078,364],[1078,457],[920,467]],
    exhibits: [
      {
        title: "Slack", byline: "Zvi",
        href: "/posts/yLLkWMDbC9ZNKbjDG", category: "archive",
        object: "A loose bight of rope",
        selection: "Highest karma of 2017 · 326 karma",
        center: [294,533], size: [268,64],
      },
      {
        title: "Hero Licensing", byline: "Eliezer Yudkowsky",
        href: "/posts/dhj9dhiwhq3DX6W8z", category: "archive",
        object: "The unclaimed traveling cloak",
        selection: "Second-highest karma of 2017 · 278 karma",
        center: [718,463], size: [70,178],
      },
    ],
  },
  {
    year: 2016, width: 1774, height: 887, ink: "dark",
    plaque: [[912,370],[1074,360],[1074,449],[912,461]],
    exhibits: [
      {
        title: "The correct response to uncertainty is *not* half-speed", byline: "AnnaSalamon",
        href: "/posts/FMkQtPvzsriQAow5q", category: "archive",
        object: "The engine-room telegraph",
        selection: "Highest karma of 2016 · 314 karma",
        center: [718,432], size: [208,260],
      },
      {
        title: "Fact Posts: How and Why", byline: "sarahconstantin",
        href: "/posts/Sdx6A6yLByRRs8iLY", category: "archive",
        object: "The fact cabinet",
        selection: "Second-highest karma of 2016 · 279 karma",
        center: [1248,465], size: [216,276],
      },
    ],
  },
  {
    year: 2015, width: 1774, height: 887, ink: "dark",
    plaque: [[940,354],[1122,336],[1120,428],[940,442]],
    exhibits: [
      {
        title: "Preface", byline: "Eliezer Yudkowsky",
        href: "/posts/uXn3LyA8eNqpvdoZw", category: "archive",
        object: "The opening leaf",
        selection: "Highest karma of 2015 · 984 karma",
        center: [362,603], size: [340,212],
      },
      {
        title: "Biases: An Introduction", byline: "Rob Bensinger",
        href: "/posts/ptxnyfLWqRZ98wnYi", category: "archive",
        object: "The biased lens",
        selection: "Second-highest karma of 2015 · 368 karma",
        center: [818,569], size: [150,120],
      },
    ],
  },
  {
    year: 2014, width: 1024, height: 512, ink: "dark",
    plaque: [[664,182],[755,166],[755,224],[665,236]],
    exhibits: [
      {
        title: "Why the tails come apart", byline: "Thrasymachus",
        href: "/posts/dC7mP5nSwvpL65Qu5", category: "archive",
        object: "The diverging tails",
        selection: "Highest karma of 2014 · 361 karma",
        center: [196,309], size: [185,198],
      },
      {
        title: "Tell Culture", byline: "LoganStrohl",
        href: "/posts/rEBXN3x6kXgD4pLxs", category: "archive",
        object: "The speaking horns",
        selection: "Second-highest karma of 2014 · 303 karma",
        center: [500,272], size: [277,121],
      },
    ],
  },
  {
    year: 2013, width: 1024, height: 512, ink: "dark",
    plaque: [[672,140],[773,124],[773,187],[672,201]],
    exhibits: [
      {
        title: "Privileging the Question", byline: "Qiaochu_Yuan",
        href: "/posts/6vcxuRHzeM99jYcYd", category: "archive",
        object: "The question under the lamp",
        selection: "Highest karma of 2013 · 235 karma",
        center: [194,292], size: [82,137],
      },
      {
        title: "On learning difficult things", byline: "So8res",
        href: "/posts/w5F4w8tNZc6LcBKRP", category: "archive",
        object: "The textbook stair",
        selection: "Second-highest karma of 2013 · 233 karma",
        center: [508,252], size: [257,259],
      },
    ],
  },
  {
    year: 2012, width: 1024, height: 512, ink: "dark",
    plaque: [[675,114],[775,98],[775,162],[675,176]],
    exhibits: [
      {
        title: "Schelling fences on slippery slopes", byline: "Scott Alexander",
        href: "/posts/Kbm6QnJv9dgWsPHQP", category: "archive",
        object: "The hillside fence",
        selection: "Highest karma of 2012 · 706 karma",
        center: [260,314], size: [412,202],
      },
      {
        title: "The noncentral fallacy - the worst argument in the world?", byline: "Scott Alexander",
        href: "/posts/yCWPkLi8wJvewPbEp", category: "archive",
        object: "The misfiled placard",
        selection: "Second-highest karma of 2012 · 461 karma",
        center: [544,250], size: [114,152],
      },
    ],
  },
  {
    year: 2011, width: 1024, height: 512, ink: "dark",
    plaque: [[623,204],[733,193],[733,244],[623,255]],
    exhibits: [
      {
        title: "The Best Textbooks on Every Subject", byline: "lukeprog",
        href: "/posts/xg3hXCYQPJkwHyik2", category: "archive",
        object: "The chosen textbooks",
        selection: "Highest karma of 2011 · 822 karma",
        center: [214,350], size: [358,144],
      },
      {
        title: "Working hurts less than procrastinating, we fear the twinge of starting", byline: "Eliezer Yudkowsky",
        href: "/posts/9o3QBg2xJXcRCxGjS", category: "archive",
        object: "The first pen stroke",
        selection: "Second-highest karma of 2011 · 395 karma",
        center: [544,341], size: [211,142],
      },
    ],
  },
  {
    year: 2010, width: 1024, height: 512, ink: "dark",
    plaque: [[640,157],[762,146],[762,208],[640,217]],
    exhibits: [
      {
        title: "Eight Short Studies On Excuses", byline: "Scott Alexander",
        href: "/posts/gFMH3Cqw4XxwL69iy", category: "archive",
        object: "Eight excuses on the desk",
        selection: "Highest karma of 2010 · 951 karma",
        center: [182,359], size: [283,152],
      },
      {
        title: "Humans are not automatically strategic", byline: "AnnaSalamon",
        href: "/posts/PBRWb2Em5SNeWYwwB", category: "archive",
        object: "The strategic chessboard",
        selection: "Second-highest karma of 2010 · 719 karma",
        center: [518,326], size: [300,215],
      },
    ],
  },
  {
    year: 2009, width: 1024, height: 512, ink: "dark",
    plaque: [[641,137],[750,130],[750,184],[641,191]],
    exhibits: [
      {
        title: "Reason as memetic immune disorder", byline: "PhilGoetz",
        href: "/posts/aHaqgTNnFzD7NGLMx", category: "archive",
        object: "The filter for ideas",
        selection: "Highest karma of 2009 · 575 karma",
        center: [155,262], size: [196,271],
      },
      {
        title: "What Do We Mean By \"Rationality\"?", byline: "Eliezer Yudkowsky",
        href: "/posts/RcZCwxFiZzE6X7nsv", category: "archive",
        object: "The map and compass",
        selection: "Second-highest karma of 2009 · 468 karma",
        center: [497,290], size: [408,153],
      },
    ],
  },
  {
    year: 2008, width: 1024, height: 540, ink: "dark",
    plaque: [[655,209],[753,196],[753,256],[655,269]],
    exhibits: [
      {
        title: "That Alien Message", byline: "Eliezer Yudkowsky",
        href: "/posts/5wMcKNAwB6X4mp9og", category: "archive",
        object: "The alien message",
        selection: "Highest karma of 2008 · 454 karma",
        center: [209,377], size: [309,306],
      },
      {
        title: "The Fallacy of Gray", byline: "Eliezer Yudkowsky",
        href: "/posts/dLJv2CoRCgeC2mPgj", category: "archive",
        object: "Two shades of gray",
        selection: "Second-highest karma of 2008 · 346 karma",
        center: [521,378], size: [202,131],
      },
    ],
  },
  {
    year: 2007, width: 1024, height: 492, ink: "dark",
    plaque: [[666,152],[754,139],[754,204],[665,215]],
    exhibits: [
      {
        title: "Making Beliefs Pay Rent (in Anticipated Experiences)", byline: "Eliezer Yudkowsky",
        href: "/posts/a7n8GdKiAZRX86T5A", category: "archive",
        object: "The prediction ledger",
        selection: "Highest karma of 2007 · 608 karma",
        center: [239,345], size: [287,153],
      },
      {
        title: "The Lens That Sees Its Flaws", byline: "Eliezer Yudkowsky",
        href: "/posts/46qnWRSR7L2eyNbMA", category: "archive",
        object: "The cracked lens",
        selection: "Second-highest karma of 2007 · 548 karma",
        center: [505,254], size: [200,195],
      },
    ],
  },
  {
    year: 2006, width: 1024, height: 504, ink: "dark",
    plaque: [[673,160],[766,149],[767,213],[673,226]],
    exhibits: [
      {
        title: "Twelve Virtues of Rationality", byline: "Eliezer Yudkowsky",
        href: "/posts/7ZqGiPHTpiDMwqMN2", category: "archive",
        object: "The wheel of twelve virtues",
        selection: "Highest karma of 2006 · 470 karma",
        center: [144,311], size: [200,238],
      },
      {
        title: "A Fable of Science and Politics", byline: "Eliezer Yudkowsky",
        href: "/posts/6hfGNLf4Hg5DXqJCF", category: "archive",
        object: "The sky hatch",
        selection: "Second-highest karma of 2006 · 404 karma",
        center: [486,292], size: [248,317],
      },
    ],
  },
  {
    year: "basement", width: 1774, height: 887, ink: "dark",
    plaque: [[1125,361],[1310,357],[1311,451],[1125,458]],
    exhibits: [
      {
        title: "A Step Farther Out", byline: "Jerry Pournelle",
        href: "https://www.baen.com/a-step-farther-out.html", category: "foundation",
        object: "The orbital works",
        center: [250,351], size: [228,246],
      },
      {
        title: "Language in Thought and Action", byline: "S. I. Hayakawa",
        href: "https://books.google.com/books/about/Language_in_Thought_and_Action.html?id=GYNqAAAAMAAJ", category: "foundation",
        object: "The map and the valley",
        center: [723,406], size: [277,174],
      },
      {
        title: "True Names and Other Dangers", byline: "Vernor Vinge",
        href: "https://openlibrary.org/books/OL7661152M/True_Names...and_Other_Dangers", category: "foundation",
        object: "Page forty-seven",
        center: [964,344], size: [122,218],
      },
      {
        title: "Judgment Under Uncertainty: Heuristics and Biases", byline: "Daniel Kahneman, Paul Slovic and Amos Tversky (editors)",
        href: "https://www.cambridge.org/core/books/judgment-under-uncertainty/6F9E814794E08EC43D426E480A4B412C", category: "foundation",
        object: "The anchoring wheel",
        center: [298,654], size: [261,203],
      },
      {
        title: "Probability Theory: The Logic of Science", byline: "E. T. Jaynes",
        href: "https://www.cambridge.org/core/books/probability-theory/9CA08E224FF30123304E6D8935CF1A99", category: "foundation",
        object: "The probability urn",
        center: [707,671], size: [278,256],
      },
    ],
  },
];
