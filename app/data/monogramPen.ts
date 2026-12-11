import type { PenData } from "~/components/Pen";

// Pen strokes for the couple's monogram: a script S with an R set below and
// to the right of it, overlapping (Monogram.tsx; the same layout as the tab
// icon). The two letters are separate pieces because they cross: each is
// uncovered by its own strokes only. These are the strokes of the same two
// capitals in heroPen.ts, moved into place. See `PenData` in Pen.tsx for the
// units and layout of this data.
const BOX = { width: 240, height: 200 };

export const monogramS: PenData = {
  names: "S",
  ...BOX,
  text: [["S",0,95.93,100]],
  strokes: [
    ["M25 133l1-13 3-12",4.1,26,0],
    ["M29 108l5-13 6-8 9-11 14-9",5.9,55,0],
    ["M63 67l24-14",4.3,28,0],
    ["M87 53l2-1 2 1 1-5",9.6,9,0],
    ["M92 48l3 0 1-1 8-6",9.6,15,0],
    ["M104 41l6-5 4-8 1-3 0-3 0-3-2-2-2-1-3 0-3 1-3 2",5.9,39,0],
    ["M102 19l-2 3-2 3-3 6-2 8-4 38",10.1,61,0],
    ["M89 77l-4 10-3 7-4 5-6 5",10.3,33,0],
    ["M72 104l-5 3-5 2-5 2",6.1,17,0],
    ["M57 111l-7 0-6 0-10-2-4-2-1-1",5.9,29,0],
    ["M29 106l-4-3-5-7-3-6-1-5 0-3 1-8 3-8",8,45,0],
    ["M20 66l4-6 6-5 8-4",7.1,23,0],
    ["M38 51l5-2 4 0 5 1 6 2 5 3 3 4",4.8,32,0],
  ],
};

export const monogramR: PenData = {
  names: "R",
  ...BOX,
  text: [["R",23.85,175.93,100]],
  strokes: [
    ["M201 95l-5-2-5-1-5 0-6 0-5 2-6 2",4.5,33,0],
    ["M169 96l-9 6-8 7",6.8,22,0],
    ["M152 109l-9 11-24 37",10.4,58,0],
    ["M119 157l-9 11-5 5-5 5-6 4-6 4",10.7,43,0],
    ["M88 186l-8 2-10 1",6.4,18,0],
    ["M70 189l-11-2-7-3-6-4",5.7,26,0],
    ["M46 180l-4-4-2-3-3-8-1-9 2-9 1-4 3-5",8.1,46,0],
    ["M42 138l7-6 5-4 3-1 8-2 2 1 1-2 2 1",7.7,33,0],
    ["M70 125l7 2 5 2 2 2 3 3 2 5",4.6,24,0],
    ["M122 123l-2 5-2 3-5 8-4 4-4 2-9 4-8 1",4.3,47,83],
    ["M88 150l-8-2-4-2-2-2-3-2-2-4-1-5",6.8,28,0],
    ["M68 133l-1-6 2-7 3-5 7-9 6-4 8-6",7.7,48,0],
    ["M93 96l8-3 9-2 13-2 7 0 15 2",5.9,52,0],
    ["M145 91l7 3 6 3",4.7,14,0],
    ["M158 97l5 4 3 4 2 4",8,17,0],
    ["M168 109l2 6 0 5-2 7-3 4-2 2-6 5",10.1,34,0],
    ["M157 138l-10 3-9 0-1 1 0 1 4 2 2 2 3 5",6.4,35,0],
    ["M146 152l1 9-1 5-3 10 0 6 1 5 1 2 2 2 4 0",10.6,44,0],
  ],
};
