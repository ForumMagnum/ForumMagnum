import type { PaintedFloor } from './watercolorCourtsPainting';

export const watercolorCourtFoundations = {
  width: 983,
  height: 4271,
  floors: [
    {
      year: 2017, upperEdge: Array<number>(10).fill(0), inscription: [829, 320, 81, 49],
      exhibits: [[404, 459, 220, 63], [729, 432, 83, 119]],
    },
    {
      year: 2016, upperEdge: Array<number>(10).fill(508), inscription: [889, 559, 79, 45],
      exhibits: [[160, 681, 128, 197], [793, 668, 276, 224]],
    },
    {
      year: 2015, upperEdge: Array<number>(10).fill(796), inscription: [808, 873, 79, 44],
      exhibits: [[194, 985, 239, 197], [722, 1007, 158, 109]],
    },
    {
      year: 2014, upperEdge: Array<number>(10).fill(1131), inscription: [493, 1171, 85, 37],
      exhibits: [[263, 1316, 191, 131], [881, 1279, 67, 108]],
    },
    {
      year: 2013, upperEdge: Array<number>(10).fill(1410), inscription: [537, 1439, 79, 35],
      exhibits: [[169, 1584, 49, 122], [827, 1546, 112, 244]],
    },
    {
      year: 2012, upperEdge: Array<number>(10).fill(1698), inscription: [508, 1721, 76, 32],
      exhibits: [[292, 1862, 168, 106], [680, 1877, 79, 96]],
    },
    {
      year: 2011, upperEdge: Array<number>(10).fill(1964), inscription: [531, 1996, 83, 37],
      exhibits: [[203, 2124, 83, 268], [707, 2214, 83, 102]],
    },
    {
      year: 2010, upperEdge: Array<number>(10).fill(2296), inscription: [897, 2364, 76, 45],
      exhibits: [[197, 2620, 240, 57], [702, 2539, 141, 134]],
    },
    {
      year: 2009, upperEdge: Array<number>(10).fill(2650), inscription: [894, 2697, 85, 42],
      exhibits: [[322, 2828, 86, 111], [685, 2887, 162, 115]],
    },
    {
      year: 2008, upperEdge: Array<number>(10).fill(2973), inscription: [896, 3033, 81, 42],
      exhibits: [[318, 3235, 120, 168], [737, 3255, 94, 123]],
    },
    {
      year: 2007, upperEdge: Array<number>(10).fill(3351), inscription: [882, 3424, 79, 46],
      exhibits: [[221, 3566, 193, 87], [745, 3547, 86, 120]],
    },
    {
      year: 2006, upperEdge: Array<number>(10).fill(3663), inscription: [827, 3717, 81, 42],
      exhibits: [[250, 3844, 98, 137], [636, 3829, 134, 158]],
    },
    {
      year: 'basement', upperEdge: Array<number>(10).fill(3944), inscription: null,
      exhibits: [[325, 4044, 157, 72], [673, 4056, 193, 74], [220, 4161, 199, 97], [476, 4115, 86, 116], [754, 4124, 85, 104]],
    },
  ],
} satisfies { width: number, height: number, floors: PaintedFloor[] };
