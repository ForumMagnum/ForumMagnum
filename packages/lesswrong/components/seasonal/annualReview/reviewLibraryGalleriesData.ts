import type { LibraryExhibit } from './reviewLibraryArt';

export type GalleryPoint = [number, number];
export type GalleryPlaque = [GalleryPoint, GalleryPoint, GalleryPoint, GalleryPoint];

interface GalleryExhibit extends Pick<LibraryExhibit, 'href' | 'title' | 'byline' | 'object' | 'category'> {
  selection?: string
  center: GalleryPoint
  size: GalleryPoint
}

export interface ReviewGallery {
  year: number | 'basement'
  top: number
  bottom: number
  upperEdge?: GalleryPoint[]
  plaque: GalleryPlaque
  ink: 'dark' | 'light'
  exhibits: GalleryExhibit[]
}

export interface GalleryPanel {
  id: 'upper' | 'middle' | 'lower'
  width: number
  height: number
  floors: ReviewGallery[]
}

export const galleryPanels: GalleryPanel[] = [
  {
    id: "upper", width: 1024, height: 4596,
    floors: [
      {
        year: 2027, top: 0, bottom: 440, ink: "dark",
        plaque: [[844,324],[932,324],[932,382],[844,382]],
        upperEdge: [[0,0],[1024,0]],
        exhibits: [],
      },
      {
        year: 2026, top: 440, bottom: 938, ink: "dark",
        plaque: [[540,672],[624,672],[624,726],[540,726]],
        upperEdge: [[0,440],[1024,440]],
        exhibits: [],
      },
      {
        year: 2025, top: 938, bottom: 1332, ink: "dark",
        plaque: [[550,1102],[624,1102],[624,1150],[550,1150]],
        upperEdge: [[0,938],[1024,938]],
        exhibits: [],
      },
      {
        year: 2024, top: 1332, bottom: 1850, ink: "dark",
        plaque: [[578,1416],[662,1416],[662,1436],[578,1436]],
        upperEdge: [[0,1332],[1024,1332]],
        exhibits: [
          {
            title: "Believing In", byline: "AnnaSalamon",
            href: "/posts/duvzdffTzL3dWJcxn", category: "rationality",
            object: "A working bakery",
            center: [126,1604], size: [116,130],
          },
          {
            title: "Reliable Sources: The Story of David Gerard", byline: "TracingWoodgrains",
            href: "/posts/3XNinGkqrHn93dwhY", category: "modeling",
            object: "The chained encyclopedia",
            center: [130,1738], size: [94,98],
          },
          {
            title: "Overview of strong human intelligence amplification methods", byline: "TsviBT",
            href: "/posts/jTiSWHKAtnyA723LE", category: "optimization",
            object: "A neuron under glass",
            center: [320,1636], size: [88,156],
          },
          {
            title: "What Goes Without Saying", byline: "sarahconstantin",
            href: "/posts/sAcPTiN86fAMSA599", category: "practical",
            object: "The joiner’s two chairs",
            center: [400,1756], size: [130,118],
          },
          {
            title: "On green", byline: "Joe Carlsmith",
            href: "/posts/gvNnE6Th594kfdB3z", category: "ai strategy",
            object: "The living tree",
            center: [544,1539], size: [198,184],
          },
          {
            title: "Alignment Faking in Large Language Models", byline: "ryan_greenblatt, evhub, Carson Denison, Benjamin Wright, Fabien Roger, Monte M, Sam Marks, Johannes Treutlein, Sam Bowman, Buck",
            href: "/posts/njAZwT8nkHnjipJku", category: "ai safety",
            object: "The automaton’s mask",
            center: [640,1706], size: [98,152],
          },
          {
            title: "Repeal the Jones Act of 1920", byline: "Zvi",
            href: "/posts/dnH2hauqRbu3GspA2", category: "companion",
            object: "The freighter in the lock",
            center: [902,1614], size: [72,104],
          },
        ],
      },
      {
        year: 2023, top: 1850, bottom: 2270, ink: "dark",
        plaque: [[548,2014],[628,2014],[628,2066],[548,2066]],
        upperEdge: [[0,1850],[1024,1850]],
        exhibits: [
          {
            title: "Please don't throw your mind away", byline: "TsviBT",
            href: "/posts/RryyWNmJNnLowbhfC", category: "rationality",
            object: "A paper glider",
            center: [138,2028], size: [86,72],
          },
          {
            title: "Social Dark Matter", byline: "Duncan Sabien (Inactive)",
            href: "/posts/KpMNqA5BiCRozCwM3", category: "modeling",
            object: "The dark star chart",
            center: [250,1990], size: [148,148],
          },
          {
            title: "Focus on the places where you feel shocked everyone's dropping the ball", byline: "So8res",
            href: "/posts/Zp6wG5eQFLGWwcG6j", category: "optimization",
            object: "The juggler’s falling balls",
            center: [250,2134], size: [144,102],
          },
          {
            title: "How to have Polygenically Screened Children", byline: "GeneSmith",
            href: "/posts/yT22RcWrxZcXyGjsA", category: "practical",
            object: "The microscope",
            center: [408,2064], size: [66,134],
          },
          {
            title: "Pausing AI Developments Isn't Enough. We Need to Shut it All Down", byline: "Eliezer Yudkowsky",
            href: "/posts/oM9pEezyCb4dCsuKq", category: "ai strategy",
            object: "The open switch",
            center: [490,2040], size: [68,132],
          },
          {
            title: "AI Control: Improving Safety Despite Intentional Subversion", byline: "Buck, Fabien Roger, ryan_greenblatt, Kshitij Sachan",
            href: "/posts/d9FJHawgkiMSPjagR", category: "ai safety",
            object: "The mechanical fox",
            center: [734,2064], size: [114,126],
          },
          {
            title: "SolidGoldMagikarp (plus, prompt generation)", byline: "Jessica Rumbelow, mwatkins",
            href: "/posts/aPeJE8bSo6rAFoLqg", category: "companion",
            object: "The gilded carp",
            center: [916,2092], size: [64,62],
          },
        ],
      },
      {
        year: 2022, top: 2270, bottom: 2758, ink: "dark",
        plaque: [[560,2482],[638,2482],[638,2530],[560,2530]],
        upperEdge: [[0,2270],[1024,2270]],
        exhibits: [
          {
            title: "You Are Not Measuring What You Think You Are Measuring", byline: "johnswentworth",
            href: "/posts/9kNxhKWvixtKW5anS", category: "rationality",
            object: "The crooked calipers",
            center: [116,2552], size: [118,210],
          },
          {
            title: "Introduction to abstract entropy", byline: "Alex_Altair",
            href: "/posts/REA49tL5jsh69X3aM", category: "modeling",
            object: "The spilling hourglass",
            center: [256,2622], size: [92,104],
          },
          {
            title: "Nonprofit Boards are Weird", byline: "HoldenKarnofsky",
            href: "/posts/nSjavaKcBrtNktzGa", category: "optimization",
            object: "The empty boardroom",
            center: [416,2584], size: [174,122],
          },
          {
            title: "Staring into the abyss as a core life skill", byline: "benkuhn",
            href: "/posts/vzfz4AS6wbooaTeQk", category: "practical",
            object: "The reading well",
            center: [442,2688], size: [142,76],
          },
          {
            title: "MIRI announces new \"Death With Dignity\" strategy", byline: "Eliezer Yudkowsky",
            href: "/posts/j9Q8bRmwCgXRYAgcJ", category: "ai strategy",
            object: "The storm lantern",
            center: [690,2576], size: [58,132],
          },
          {
            title: "AGI Ruin: A List of Lethalities", byline: "Eliezer Yudkowsky",
            href: "/posts/uMQ3cqWDPHhjtiesc", category: "ai safety",
            object: "The falling dominoes",
            center: [758,2630], size: [90,96],
          },
          {
            title: "Toni Kurz and the Insanity of Climbing Mountains", byline: "GeneSmith",
            href: "/posts/J3wemDGtsy5gzD3xa", category: "companion",
            object: "The climber on the wall",
            center: [868,2380], size: [64,84],
          },
        ],
      },
      {
        year: 2021, top: 2758, bottom: 3174, ink: "light",
        plaque: [[580,2820],[666,2820],[666,2838],[580,2838]],
        upperEdge: [[0,2758],[1024,2758]],
        exhibits: [
          {
            title: "Strong Evidence is Common", byline: "Mark Xu",
            href: "/posts/JD7fwtRQ27yc8NoqS", category: "rationality",
            object: "The scarlet envelope",
            center: [80,3058], size: [90,150],
          },
          {
            title: "Science in a High-Dimensional World", byline: "johnswentworth",
            href: "/posts/4XRjPocTprL4L8tmB", category: "modeling",
            object: "The crystal’s shadows",
            center: [174,3038], size: [84,130],
          },
          {
            title: "This Can't Go On", byline: "HoldenKarnofsky",
            href: "/posts/5FZxhdi6hZp8QwK7k", category: "optimization",
            object: "The rising curve",
            center: [262,2970], size: [106,292],
          },
          {
            title: "“PR” is corrosive; “reputation” is not.", byline: "AnnaSalamon",
            href: "/posts/SWxnP5LZeJzuT3ccd", category: "practical",
            object: "The two mirrors",
            center: [402,2982], size: [156,256],
          },
          {
            title: "Fun with +12 OOMs of Compute", byline: "Daniel Kokotajlo",
            href: "/posts/rzqACeBGycZtqCfaX", category: "ai strategy",
            object: "The tower of beads",
            center: [538,3010], size: [98,224],
          },
          {
            title: "ARC's first technical report: Eliciting Latent Knowledge", byline: "paulfchristiano, Mark Xu, Ajeya Cotra",
            href: "/posts/qHCDysDnvhteW7kRd", category: "ai safety",
            object: "The diamond in the vault",
            center: [678,3018], size: [96,194],
          },
          {
            title: "There’s no such thing as a tree (phylogenetically)", byline: "eukaryote",
            href: "/posts/fRwdkop6tyhi3d22L", category: "companion",
            object: "The three trees",
            center: [868,2958], size: [224,300],
          },
        ],
      },
      {
        year: 2020, top: 3174, bottom: 3650, ink: "dark",
        plaque: [[770,3614],[852,3614],[852,3642],[770,3642]],
        upperEdge: [[0,3174],[1024,3174]],
        exhibits: [
          {
            title: "Seeing the Smoke", byline: "Jacob Falkovich",
            href: "/posts/5okDRahtDewnWfFmz", category: "rationality",
            object: "Smoke under the door",
            center: [110,3522], size: [60,126],
          },
          {
            title: "What Money Cannot Buy", byline: "johnswentworth",
            href: "/posts/YABJKJ3v97k9sbxwg", category: "modeling",
            object: "The artisan’s lathe",
            center: [234,3496], size: [144,154],
          },
          {
            title: "When Money Is Abundant, Knowledge Is The Real Wealth", byline: "johnswentworth",
            href: "/posts/wEebEiPpEwjYvnyqq", category: "optimization",
            object: "The luminous atlas",
            center: [378,3508], size: [108,110],
          },
          {
            title: "microCOVID.org: A tool to estimate COVID risk from common activities", byline: "catherio",
            href: "/posts/krarE7WFijAtHf3hm", category: "practical",
            object: "The risk dial",
            center: [444,3354], size: [116,146],
          },
          {
            title: "Draft report on AI timelines", byline: "Ajeya Cotra",
            href: "/posts/KrJfoZzpSDpnrv9va", category: "ai strategy",
            object: "The biological clock",
            center: [602,3430], size: [128,204],
          },
          {
            title: "An overview of 11 proposals for building safe advanced AI", byline: "evhub",
            href: "/posts/fRsjBseRuvRhMPPE5", category: "ai safety",
            object: "The fan of blueprints",
            center: [710,3506], size: [126,82],
          },
          {
            title: "Most Prisoner's Dilemmas are Stag Hunts; Most Stag Hunts are Schelling Problems", byline: "abramdemski",
            href: "/posts/KkwtLtroaNToWs2H6", category: "companion",
            object: "The stag beneath the arch",
            center: [898,3426], size: [88,138],
          },
        ],
      },
      {
        year: 2019, top: 3650, bottom: 4102, ink: "dark",
        plaque: [[770,4060],[852,4060],[852,4092],[770,4092]],
        upperEdge: [[0,3650],[1024,3650]],
        exhibits: [
          {
            title: "Heads I Win, Tails?—Never Heard of Her; Or, Selective Reporting and the Tragedy of the Green Rationalists", byline: "Zack_M_Davis",
            href: "/posts/DoPo4PDjgSySquHX8", category: "rationality",
            object: "The green coin",
            center: [120,3918], size: [120,86],
          },
          {
            title: "Book Review: The Secret Of Our Success", byline: "Scott Alexander",
            href: "/posts/Zm7WAJMTaFvuh2Wc7", category: "modeling",
            object: "The manioc press",
            center: [258,3888], size: [130,262],
          },
          {
            title: "Being the (Pareto) Best in the World", byline: "johnswentworth",
            href: "/posts/XvN2QQpKTuEzgkZHY", category: "optimization",
            object: "The stepped mountain",
            center: [428,3908], size: [140,184],
          },
          {
            title: "You Get About Five Words", byline: "Raemon",
            href: "/posts/4ZvJab25tDebB8FGE", category: "practical",
            object: "The signal flags",
            center: [458,3746], size: [202,58],
          },
          {
            title: "What failure looks like", byline: "paulfchristiano",
            href: "/posts/HBxe6wdjxK239zajf", category: "ai strategy",
            object: "The paperwork machine",
            center: [582,3912], size: [138,210],
          },
          {
            title: "Risks from Learned Optimization: Introduction", byline: "evhub, Chris van Merwijk, Vlad Mikulik, Joar Skalse, Scott Garrabrant",
            href: "/posts/FkgsxrGf3QxhfLWHG", category: "ai safety",
            object: "A gear inside a gear",
            center: [746,3930], size: [128,148],
          },
          {
            title: "The Schelling Choice is \"Rabbit\", not \"Stag\"", byline: "Raemon",
            href: "/posts/zp5AEENssb8ZDnoZR", category: "companion",
            object: "The white rabbit",
            center: [900,3956], size: [68,96],
          },
        ],
      },
      {
        year: 2018, top: 4102, bottom: 4596, ink: "dark",
        plaque: [[770,4418],[854,4418],[854,4450],[770,4450]],
        upperEdge: [[0,4102],[1024,4102]],
        exhibits: [
          {
            title: "Local Validity as a Key to Sanity and Civilization", byline: "Eliezer Yudkowsky",
            href: "/posts/WQFioaudEH8R7fyhm", category: "rationality",
            object: "The proof stones",
            center: [116,4292], size: [124,176],
          },
          {
            title: "Anti-social Punishment", byline: "Martin Sustrik",
            href: "/posts/X5RyaEDHNq5qutSHK", category: "modeling",
            object: "The grain and scales",
            center: [256,4240], size: [116,160],
          },
          {
            title: "The Tails Coming Apart As Metaphor For Life", byline: "Scott Alexander",
            href: "/posts/asmZvCPHcB4SkSCMW", category: "optimization",
            object: "The separating cords",
            center: [298,4382], size: [142,80],
          },
          {
            title: "The Loudest Alarm Is Probably False", byline: "orthonormal",
            href: "/posts/B2CfMNfay2P8f2yyc", category: "practical",
            object: "The bell and the bird",
            center: [440,4272], size: [124,270],
          },
          {
            title: "Arguments about fast takeoff", byline: "paulfchristiano",
            href: "/posts/AfGmsjGPXN97kNp57", category: "ai strategy",
            object: "The two launch tracks",
            center: [554,4332], size: [140,196],
          },
          {
            title: "Embedded Agents", byline: "abramdemski, Scott Garrabrant",
            href: "/posts/p7x32SEt43ZMC9r7r", category: "ai safety",
            object: "The cartographer on the map",
            center: [728,4336], size: [188,154],
          },
          {
            title: "The Rocket Alignment Problem", byline: "Eliezer Yudkowsky",
            href: "/posts/Gg9a4y8reWKtLe3Tn", category: "companion",
            object: "The rocket on its stand",
            center: [890,4258], size: [78,222],
          },
        ],
      },
    ],
  },
  {
    id: "middle", width: 724, height: 2172,
    floors: [
      {
        year: 2017, top: 0, bottom: 342, ink: "dark",
        plaque: [[404,99],[486,97],[486,142],[403,144]],
        exhibits: [
          {
            title: "Slack", byline: "Zvi",
            href: "/posts/yLLkWMDbC9ZNKbjDG", category: "archive",
            object: "A loose bight of rope",
            selection: "Highest karma of 2017 · 326 karma",
            center: [111,226], size: [133,65],
          },
          {
            title: "Hero Licensing", byline: "Eliezer Yudkowsky",
            href: "/posts/dhj9dhiwhq3DX6W8z", category: "archive",
            object: "The unclaimed traveling cloak",
            selection: "Second-highest karma of 2017 · 278 karma",
            center: [315,180], size: [50,118],
          },
        ],
      },
      {
        year: 2016, top: 342, bottom: 653, ink: "dark",
        plaque: [[404,415],[485,414],[485,457],[404,460]],
        upperEdge: [[0,349],[362,342],[724,336]],
        exhibits: [
          {
            title: "The correct response to uncertainty is *not* half-speed", byline: "AnnaSalamon",
            href: "/posts/FMkQtPvzsriQAow5q", category: "archive",
            object: "The engine-room telegraph",
            selection: "Highest karma of 2016 · 314 karma",
            center: [111,500], size: [100,124],
          },
          {
            title: "Fact Posts: How and Why", byline: "sarahconstantin",
            href: "/posts/Sdx6A6yLByRRs8iLY", category: "archive",
            object: "The fact cabinet",
            selection: "Second-highest karma of 2016 · 279 karma",
            center: [311,528], size: [107,106],
          },
        ],
      },
      {
        year: 2015, top: 653, bottom: 965, ink: "dark",
        plaque: [[403,725],[485,724],[485,768],[403,771]],
        upperEdge: [[0,663],[362,653],[724,647]],
        exhibits: [
          {
            title: "Preface", byline: "Eliezer Yudkowsky",
            href: "/posts/uXn3LyA8eNqpvdoZw", category: "archive",
            object: "The opening leaf",
            selection: "Highest karma of 2015 · 984 karma",
            center: [110,815], size: [165,96],
          },
          {
            title: "Biases: An Introduction", byline: "Rob Bensinger",
            href: "/posts/ptxnyfLWqRZ98wnYi", category: "archive",
            object: "The biased lens",
            selection: "Second-highest karma of 2015 · 368 karma",
            center: [323,820], size: [108,97],
          },
        ],
      },
      {
        year: 2014, top: 965, bottom: 1276, ink: "dark",
        plaque: [[403,1037],[485,1036],[485,1080],[403,1083]],
        upperEdge: [[0,976],[362,965],[724,958]],
        exhibits: [
          {
            title: "Why the tails come apart", byline: "Thrasymachus",
            href: "/posts/dC7mP5nSwvpL65Qu5", category: "archive",
            object: "The diverging tails",
            selection: "Highest karma of 2014 · 361 karma",
            center: [95,1120], size: [124,111],
          },
          {
            title: "Tell Culture", byline: "LoganStrohl",
            href: "/posts/rEBXN3x6kXgD4pLxs", category: "archive",
            object: "The speaking horns",
            selection: "Second-highest karma of 2014 · 303 karma",
            center: [335,1127], size: [128,67],
          },
        ],
      },
      {
        year: 2013, top: 1276, bottom: 1588, ink: "dark",
        plaque: [[403,1349],[485,1348],[485,1392],[404,1395]],
        upperEdge: [[0,1288],[362,1276],[724,1271]],
        exhibits: [
          {
            title: "Privileging the Question", byline: "Qiaochu_Yuan",
            href: "/posts/6vcxuRHzeM99jYcYd", category: "archive",
            object: "The question under the lamp",
            selection: "Highest karma of 2013 · 235 karma",
            center: [129,1456], size: [81,115],
          },
          {
            title: "On learning difficult things", byline: "So8res",
            href: "/posts/w5F4w8tNZc6LcBKRP", category: "archive",
            object: "The textbook stair",
            selection: "Second-highest karma of 2013 · 233 karma",
            center: [316,1446], size: [136,135],
          },
        ],
      },
      {
        year: 2012, top: 1588, bottom: 1898, ink: "dark",
        plaque: [[404,1663],[485,1662],[486,1706],[404,1709]],
        upperEdge: [[0,1597],[362,1588],[724,1581]],
        exhibits: [
          {
            title: "Schelling fences on slippery slopes", byline: "Scott Alexander",
            href: "/posts/Kbm6QnJv9dgWsPHQP", category: "archive",
            object: "The hillside fence",
            selection: "Highest karma of 2012 · 706 karma",
            center: [112,1741], size: [143,125],
          },
          {
            title: "The noncentral fallacy - the worst argument in the world?", byline: "Scott Alexander",
            href: "/posts/yCWPkLi8wJvewPbEp", category: "archive",
            object: "The misfiled placard",
            selection: "Second-highest karma of 2012 · 461 karma",
            center: [326,1698], size: [106,93],
          },
        ],
      },
      {
        year: 2011, top: 1898, bottom: 2172, ink: "dark",
        plaque: [[404,1967],[485,1967],[486,2010],[404,2013]],
        upperEdge: [[0,1908],[362,1898],[724,1892]],
        exhibits: [
          {
            title: "The Best Textbooks on Every Subject", byline: "lukeprog",
            href: "/posts/xg3hXCYQPJkwHyik2", category: "archive",
            object: "The chosen textbooks",
            selection: "Highest karma of 2011 · 822 karma",
            center: [107,2047], size: [160,111],
          },
          {
            title: "Working hurts less than procrastinating, we fear the twinge of starting", byline: "Eliezer Yudkowsky",
            href: "/posts/9o3QBg2xJXcRCxGjS", category: "archive",
            object: "The first pen stroke",
            selection: "Second-highest karma of 2011 · 395 karma",
            center: [330,2025], size: [96,116],
          },
        ],
      },
    ],
  },
  {
    id: "lower", width: 748, height: 2103,
    floors: [
      {
        year: 2010, top: 0, bottom: 397, ink: "dark",
        plaque: [[421,128],[510,124],[511,161],[421,164]],
        upperEdge: [[0,0],[748,0]],
        exhibits: [
          {
            title: "Eight Short Studies On Excuses", byline: "Scott Alexander",
            href: "/posts/gFMH3Cqw4XxwL69iy", category: "archive",
            object: "Eight excuses on the desk",
            selection: "Highest karma of 2010 · 951 karma",
            center: [121,319], size: [225,113],
          },
          {
            title: "Humans are not automatically strategic", byline: "AnnaSalamon",
            href: "/posts/PBRWb2Em5SNeWYwwB", category: "archive",
            object: "The strategic chessboard",
            selection: "Second-highest karma of 2010 · 719 karma",
            center: [371,296], size: [166,150],
          },
        ],
      },
      {
        year: 2009, top: 397, bottom: 725, ink: "dark",
        plaque: [[421,446],[513,443],[514,480],[421,480]],
        upperEdge: [[0,402],[145,401],[414,396],[515,370],[748,370]],
        exhibits: [
          {
            title: "Reason as memetic immune disorder", byline: "PhilGoetz",
            href: "/posts/aHaqgTNnFzD7NGLMx", category: "archive",
            object: "The filter for ideas",
            selection: "Highest karma of 2009 · 575 karma",
            center: [108,616], size: [148,182],
          },
          {
            title: "What Do We Mean By \"Rationality\"?", byline: "Eliezer Yudkowsky",
            href: "/posts/RcZCwxFiZzE6X7nsv", category: "archive",
            object: "The map and compass",
            selection: "Second-highest karma of 2009 · 468 karma",
            center: [325,657], size: [280,109],
          },
        ],
      },
      {
        year: 2008, top: 725, bottom: 1042, ink: "dark",
        plaque: [[422,776],[515,775],[515,814],[422,814]],
        upperEdge: [[0,726],[417,725],[515,700],[748,700]],
        exhibits: [
          {
            title: "That Alien Message", byline: "Eliezer Yudkowsky",
            href: "/posts/5wMcKNAwB6X4mp9og", category: "archive",
            object: "The alien message",
            selection: "Highest karma of 2008 · 454 karma",
            center: [129,935], size: [218,173],
          },
          {
            title: "The Fallacy of Gray", byline: "Eliezer Yudkowsky",
            href: "/posts/dLJv2CoRCgeC2mPgj", category: "archive",
            object: "Two shades of gray",
            selection: "Second-highest karma of 2008 · 346 karma",
            center: [335,907], size: [151,104],
          },
        ],
      },
      {
        year: 2007, top: 1042, bottom: 1332, ink: "dark",
        plaque: [[422,1093],[515,1091],[515,1128],[422,1128]],
        upperEdge: [[0,1045],[421,1042],[515,1025],[748,1025]],
        exhibits: [
          {
            title: "Making Beliefs Pay Rent (in Anticipated Experiences)", byline: "Eliezer Yudkowsky",
            href: "/posts/a7n8GdKiAZRX86T5A", category: "archive",
            object: "The prediction ledger",
            selection: "Highest karma of 2007 · 608 karma",
            center: [144,1262], size: [221,65],
          },
          {
            title: "The Lens That Sees Its Flaws", byline: "Eliezer Yudkowsky",
            href: "/posts/46qnWRSR7L2eyNbMA", category: "archive",
            object: "The cracked lens",
            selection: "Second-highest karma of 2007 · 548 karma",
            center: [346,1194], size: [148,181],
          },
        ],
      },
      {
        year: 2006, top: 1332, bottom: 1624, ink: "dark",
        plaque: [[439,1387],[524,1387],[523,1421],[439,1421]],
        upperEdge: [[0,1334],[440,1330],[515,1321],[748,1321]],
        exhibits: [
          {
            title: "Twelve Virtues of Rationality", byline: "Eliezer Yudkowsky",
            href: "/posts/7ZqGiPHTpiDMwqMN2", category: "archive",
            object: "The wheel of twelve virtues",
            selection: "Highest karma of 2006 · 470 karma",
            center: [105,1480], size: [179,182],
          },
          {
            title: "A Fable of Science and Politics", byline: "Eliezer Yudkowsky",
            href: "/posts/6hfGNLf4Hg5DXqJCF", category: "archive",
            object: "The sky hatch",
            selection: "Second-highest karma of 2006 · 404 karma",
            center: [350,1491], size: [153,133],
          },
        ],
      },
      {
        year: "basement", top: 1624, bottom: 2103, ink: "dark",
        plaque: [[605,1859],[686,1859],[686,1890],[605,1890]],
        upperEdge: [[0,1626],[437,1621],[515,1613],[748,1613]],
        exhibits: [
          {
            title: "A Step Farther Out", byline: "Jerry Pournelle",
            href: "https://www.baen.com/a-step-farther-out.html", category: "foundation",
            object: "The orbital works",
            center: [111,1712], size: [146,80],
          },
          {
            title: "Language in Thought and Action", byline: "S. I. Hayakawa",
            href: "https://books.google.com/books/about/Language_in_Thought_and_Action.html?id=GYNqAAAAMAAJ", category: "foundation",
            object: "The map and the valley",
            center: [319,1784], size: [165,112],
          },
          {
            title: "True Names and Other Dangers", byline: "Vernor Vinge",
            href: "https://openlibrary.org/books/OL7661152M/True_Names...and_Other_Dangers", category: "foundation",
            object: "Page forty-seven",
            center: [473,1765], size: [70,125],
          },
          {
            title: "Judgment Under Uncertainty: Heuristics and Biases", byline: "Daniel Kahneman, Paul Slovic and Amos Tversky (editors)",
            href: "https://www.cambridge.org/core/books/judgment-under-uncertainty/6F9E814794E08EC43D426E480A4B412C", category: "foundation",
            object: "The anchoring wheel",
            center: [125,1889], size: [162,113],
          },
          {
            title: "Probability Theory: The Logic of Science", byline: "E. T. Jaynes",
            href: "https://www.cambridge.org/core/books/probability-theory/9CA08E224FF30123304E6D8935CF1A99", category: "foundation",
            object: "The probability urn",
            center: [366,1893], size: [80,111],
          },
        ],
      },
    ],
  },
];
