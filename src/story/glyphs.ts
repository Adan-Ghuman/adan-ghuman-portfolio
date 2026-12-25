/** LED letters, seven rows high, read left to right and top to bottom. */
const GLYPHS: Record<string, string> = {
  "M": "10001110111010110101100011000110001",
  ".": "0000001",
  "A": "01110100011000111111100011000110001",
  "d": "00001000010110110011100011001101101",
  "a": "00000000000111000001011111000101111",
  "n": "00000000001011011001100011000110001",
  "G": "01110100011000010111100011000101111",
  "h": "10000100001011011001100011000110001",
  "H": "10001100011000111111100011000110001",
  "e": "00000000000111010001111111000001110",
  "l": "110010010010010010111",
  "o": "00000000000111010001100011000101110",
  "u": "00000000001000110001100011001101101",
  "m": "00000000001101010101101011010110101",
};
const ROWS = 7;
const WORD_GAP = 3;

export interface DotWord {
  columns: number;
  rows: number;
  dots: [number, number][];
}

/** The lit dots of a word written in the LED letters. */
export const ledWord = (text: string): DotWord => {
  const dots: [number, number][] = [];
  let x = 0;
  for (const letter of text) {
    if (letter === " ") {
      x += WORD_GAP;
      continue;
    }
    const bits = GLYPHS[letter];
    if (!bits) throw new Error(`No LED glyph for "${letter}"`);
    const width = bits.length / ROWS;
    [...bits].forEach((bit, i) => {
      if (bit === "1") dots.push([x + (i % width), Math.floor(i / width)]);
    });
    x += width + 1;
  }
  return { columns: x - 1, rows: ROWS, dots };
};

/** The same word with four dots for every one, to match the finer Urdu lettering. */
const doubled = ({ columns, rows, dots }: DotWord): DotWord => ({
  columns: columns * 2,
  rows: rows * 2,
  dots: dots.flatMap(([x, y]) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]): [number, number] => [x * 2 + u, y * 2 + v])),
});

const fromRows = (rows: string[]): DotWord => ({
  columns: rows[0].length,
  rows: rows.length,
  dots: rows.flatMap((row, y) => [...row].flatMap((c, x): [number, number][] => (c === "#" ? [[x, y]] : []))),
});

/** "Salam" in Urdu script. */
const SALAM = [
  "...................#...................",
  "...........##.....##...................",
  "...........###....##...................",
  "...........####...##...................",
  "...........####...##...................",
  "............####..##...................",
  "...###........##..##...................",
  "..####.........##.##......#...........#",
  ".######.........#.##......#......#...##",
  "....###.........#.###.....#.....##...##",
  ".....###........##.###...###....###..##",
  ".#######.......###..###################",
  "########......###...###################",
  "##....#....#####......##...####.....###",
  "#......................................",
  "##.....................................",
  "##.....................................",
  ".#.....................................",
  ".#.....................................",
  ".#.....................................",
  ".#.....................................",
];

export const greetings: { language: string; word: DotWord }[] = [
  { language: "Urdu", word: fromRows(SALAM) },
  { language: "English", word: doubled(ledWord("Hello")) },
  { language: "German", word: doubled(ledWord("Hallo")) },
];
