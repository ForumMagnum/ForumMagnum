import type { PublishedReviewYear, ReviewWinnerCategory } from '@/lib/reviewUtils';

interface LibraryExhibit {
  category: ReviewWinnerCategory | 'companion'
  postId: string
  title: string
  object: string
  elevation: [number, number]
  overhead: [number, number]
}

export interface ReviewLibraryStorey {
  year: PublishedReviewYear
  exhibits: LibraryExhibit[]
}

export const libraryFloors: ReviewLibraryStorey[] = [
  {year: 2024, exhibits: [
    {
      category: "rationality", postId: "duvzdffTzL3dWJcxn",
      title: "Believing In",
      object: "A working bakery", elevation: [22, 31], overhead: [23, 24],
    },
    {
      category: "modeling", postId: "3XNinGkqrHn93dwhY",
      title: "Reliable Sources: The Story of David Gerard",
      object: "The chained encyclopedia", elevation: [43, 32], overhead: [44, 23],
    },
    {
      category: "optimization", postId: "jTiSWHKAtnyA723LE",
      title: "Overview of strong human intelligence amplification methods",
      object: "A neuron under glass", elevation: [67, 29], overhead: [65, 24],
    },
    {
      category: "practical", postId: "sAcPTiN86fAMSA599",
      title: "What Goes Without Saying",
      object: "The joiner’s two chairs", elevation: [21, 71], overhead: [22, 66],
    },
    {
      category: "ai strategy", postId: "gvNnE6Th594kfdB3z",
      title: "On green",
      object: "The living tree", elevation: [43, 68], overhead: [42, 61],
    },
    {
      category: "ai safety", postId: "njAZwT8nkHnjipJku",
      title: "Alignment Faking in Large Language Models",
      object: "The automaton’s mask", elevation: [67, 72], overhead: [66, 65],
    },
    {
      category: "companion", postId: "dnH2hauqRbu3GspA2",
      title: "Repeal the Jones Act of 1920",
      object: "The freighter in the lock", elevation: [91, 57], overhead: [89, 45],
    },
  ]},
  {year: 2023, exhibits: [
    {
      category: "rationality", postId: "RryyWNmJNnLowbhfC",
      title: "Please don't throw your mind away",
      object: "A paper glider", elevation: [20, 31], overhead: [23, 19],
    },
    {
      category: "modeling", postId: "KpMNqA5BiCRozCwM3",
      title: "Social Dark Matter",
      object: "The dark star chart", elevation: [43, 31], overhead: [43, 17],
    },
    {
      category: "optimization", postId: "Zp6wG5eQFLGWwcG6j",
      title: "Focus on the places where you feel shocked everyone's dropping the ball",
      object: "The juggler’s falling balls", elevation: [65, 34], overhead: [67, 20],
    },
    {
      category: "practical", postId: "yT22RcWrxZcXyGjsA",
      title: "How to have Polygenically Screened Children",
      object: "The microscope", elevation: [19, 74], overhead: [24, 69],
    },
    {
      category: "ai strategy", postId: "oM9pEezyCb4dCsuKq",
      title: "Pausing AI Developments Isn't Enough. We Need to Shut it All Down",
      object: "The open switch", elevation: [47, 74], overhead: [46, 72],
    },
    {
      category: "ai safety", postId: "d9FJHawgkiMSPjagR",
      title: "AI Control: Improving Safety Despite Intentional Subversion",
      object: "The mechanical fox", elevation: [68, 74], overhead: [70, 69],
    },
    {
      category: "companion", postId: "aPeJE8bSo6rAFoLqg",
      title: "SolidGoldMagikarp (plus, prompt generation)",
      object: "The gilded carp", elevation: [91, 44], overhead: [91, 36],
    },
  ]},
  {year: 2022, exhibits: [
    {
      category: "rationality", postId: "9kNxhKWvixtKW5anS",
      title: "You Are Not Measuring What You Think You Are Measuring",
      object: "The crooked calipers", elevation: [20, 32], overhead: [24, 26],
    },
    {
      category: "modeling", postId: "REA49tL5jsh69X3aM",
      title: "Introduction to abstract entropy",
      object: "The spilling hourglass", elevation: [43, 29], overhead: [44, 23],
    },
    {
      category: "optimization", postId: "nSjavaKcBrtNktzGa",
      title: "Nonprofit Boards are Weird",
      object: "The empty boardroom", elevation: [65, 31], overhead: [65, 24],
    },
    {
      category: "practical", postId: "vzfz4AS6wbooaTeQk",
      title: "Staring into the abyss as a core life skill",
      object: "The reading well", elevation: [20, 77], overhead: [24, 69],
    },
    {
      category: "ai strategy", postId: "j9Q8bRmwCgXRYAgcJ",
      title: "MIRI announces new \"Death With Dignity\" strategy",
      object: "The storm lantern", elevation: [43, 76], overhead: [44, 67],
    },
    {
      category: "ai safety", postId: "uMQ3cqWDPHhjtiesc",
      title: "AGI Ruin: A List of Lethalities",
      object: "The falling dominoes", elevation: [65, 77], overhead: [65, 69],
    },
    {
      category: "companion", postId: "J3wemDGtsy5gzD3xa",
      title: "Toni Kurz and the Insanity of Climbing Mountains",
      object: "The climber on the wall", elevation: [89, 49], overhead: [87, 45],
    },
  ]},
  {year: 2021, exhibits: [
    {
      category: "rationality", postId: "JD7fwtRQ27yc8NoqS",
      title: "Strong Evidence is Common",
      object: "The scarlet envelope", elevation: [20, 32], overhead: [22, 24],
    },
    {
      category: "modeling", postId: "4XRjPocTprL4L8tmB",
      title: "Science in a High-Dimensional World",
      object: "The crystal’s shadows", elevation: [43, 32], overhead: [44, 24],
    },
    {
      category: "optimization", postId: "5FZxhdi6hZp8QwK7k",
      title: "This Can't Go On",
      object: "The rising curve", elevation: [66, 33], overhead: [67, 27],
    },
    {
      category: "practical", postId: "SWxnP5LZeJzuT3ccd",
      title: "“PR” is corrosive; “reputation” is not.",
      object: "The two mirrors", elevation: [20, 73], overhead: [22, 69],
    },
    {
      category: "ai strategy", postId: "rzqACeBGycZtqCfaX",
      title: "Fun with +12 OOMs of Compute",
      object: "The tower of beads", elevation: [43, 73], overhead: [45, 65],
    },
    {
      category: "ai safety", postId: "qHCDysDnvhteW7kRd",
      title: "ARC's first technical report: Eliciting Latent Knowledge",
      object: "The diamond in the vault", elevation: [65, 72], overhead: [65, 69],
    },
    {
      category: "companion", postId: "fRwdkop6tyhi3d22L",
      title: "There’s no such thing as a tree (phylogenetically)",
      object: "The three trees", elevation: [90, 54], overhead: [88, 49],
    },
  ]},
  {year: 2020, exhibits: [
    {
      category: "rationality", postId: "5okDRahtDewnWfFmz",
      title: "Seeing the Smoke",
      object: "Smoke under the door", elevation: [19, 27], overhead: [17, 17],
    },
    {
      category: "modeling", postId: "YABJKJ3v97k9sbxwg",
      title: "What Money Cannot Buy",
      object: "The artisan’s lathe", elevation: [41, 36], overhead: [40, 25],
    },
    {
      category: "optimization", postId: "wEebEiPpEwjYvnyqq",
      title: "When Money Is Abundant, Knowledge Is The Real Wealth",
      object: "The luminous atlas", elevation: [64, 35], overhead: [64, 24],
    },
    {
      category: "practical", postId: "krarE7WFijAtHf3hm",
      title: "microCOVID.org: A tool to estimate COVID risk from common activities",
      object: "The risk dial", elevation: [18, 70], overhead: [18, 58],
    },
    {
      category: "ai strategy", postId: "KrJfoZzpSDpnrv9va",
      title: "Draft report on AI timelines",
      object: "The biological clock", elevation: [42, 72], overhead: [42, 54],
    },
    {
      category: "ai safety", postId: "fRsjBseRuvRhMPPE5",
      title: "An overview of 11 proposals for building safe advanced AI",
      object: "The fan of blueprints", elevation: [69, 73], overhead: [69, 55],
    },
    {
      category: "companion", postId: "KkwtLtroaNToWs2H6",
      title: "Most Prisoner's Dilemmas are Stag Hunts; Most Stag Hunts are Schelling Problems",
      object: "The stag beneath the arch", elevation: [91, 40], overhead: [91, 24],
    },
  ]},
  {year: 2019, exhibits: [
    {
      category: "rationality", postId: "DoPo4PDjgSySquHX8",
      title: "Heads I Win, Tails?—Never Heard of Her; Or, Selective Reporting and the Tragedy of the Green Rationalists",
      object: "The green coin", elevation: [20, 27], overhead: [21, 21],
    },
    {
      category: "modeling", postId: "Zm7WAJMTaFvuh2Wc7",
      title: "Book Review: The Secret Of Our Success",
      object: "The manioc press", elevation: [43, 32], overhead: [45, 23],
    },
    {
      category: "optimization", postId: "XvN2QQpKTuEzgkZHY",
      title: "Being the (Pareto) Best in the World",
      object: "The stepped mountain", elevation: [66, 30], overhead: [69, 24],
    },
    {
      category: "practical", postId: "4ZvJab25tDebB8FGE",
      title: "You Get About Five Words",
      object: "The signal flags", elevation: [20, 61], overhead: [23, 60],
    },
    {
      category: "ai strategy", postId: "HBxe6wdjxK239zajf",
      title: "What failure looks like",
      object: "The paperwork machine", elevation: [44, 65], overhead: [47, 56],
    },
    {
      category: "ai safety", postId: "FkgsxrGf3QxhfLWHG",
      title: "Risks from Learned Optimization: Introduction",
      object: "A gear inside a gear", elevation: [66, 66], overhead: [69, 57],
    },
    {
      category: "companion", postId: "zp5AEENssb8ZDnoZR",
      title: "The Schelling Choice is \"Rabbit\", not \"Stag\"",
      object: "The white rabbit", elevation: [90, 46], overhead: [89, 37],
    },
  ]},
  {year: 2018, exhibits: [
    {
      category: "rationality", postId: "WQFioaudEH8R7fyhm",
      title: "Local Validity as a Key to Sanity and Civilization",
      object: "The proof stones", elevation: [19, 38], overhead: [24, 28],
    },
    {
      category: "modeling", postId: "X5RyaEDHNq5qutSHK",
      title: "Anti-social Punishment",
      object: "The grain and scales", elevation: [44, 37], overhead: [47, 23],
    },
    {
      category: "optimization", postId: "asmZvCPHcB4SkSCMW",
      title: "The Tails Coming Apart As Metaphor For Life",
      object: "The separating cords", elevation: [70, 37], overhead: [70, 23],
    },
    {
      category: "practical", postId: "B2CfMNfay2P8f2yyc",
      title: "The Loudest Alarm Is Probably False",
      object: "The bell and the bird", elevation: [21, 65], overhead: [29, 49],
    },
    {
      category: "ai strategy", postId: "AfGmsjGPXN97kNp57",
      title: "Arguments about fast takeoff",
      object: "The two launch tracks", elevation: [43, 66], overhead: [49, 53],
    },
    {
      category: "ai safety", postId: "p7x32SEt43ZMC9r7r",
      title: "Embedded Agents",
      object: "The cartographer on the map", elevation: [70, 68], overhead: [71, 53],
    },
    {
      category: "companion", postId: "Gg9a4y8reWKtLe3Tn",
      title: "The Rocket Alignment Problem",
      object: "The rocket on its stand", elevation: [90, 45], overhead: [89, 32],
    },
  ]},
];
