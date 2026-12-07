#!/usr/bin/env python3
"""Compact the CMU Pronouncing Dictionary for the extension.

Usage: python3 scripts/build_dict.py path/to/cmudict.dict data/cmudict.txt

Output: one "word CODE" line per word (first pronunciation only). Each
consonant is one character; each vowel is one character + stress digit.
The code table must match CODE in src/engine.js.
"""
import re
import sys

CODE = {
    "B": "b", "CH": "c", "D": "d", "DH": "D", "F": "f", "G": "g", "HH": "h",
    "JH": "j", "K": "k", "L": "l", "M": "m", "N": "n", "NG": "N", "P": "p",
    "R": "r", "S": "s", "SH": "S", "T": "t", "TH": "T", "V": "v", "W": "w",
    "Y": "y", "Z": "z", "ZH": "Z",
    "AA": "A", "AE": "@", "AH": "^", "AO": "O", "AW": "W", "AY": "Y",
    "EH": "E", "ER": "R", "EY": "e", "IH": "I", "IY": "i", "OW": "o",
    "OY": "Q", "UH": "U", "UW": "u",
}

WORD = re.compile(r"[a-z]+(?:'[a-z]+)*")
PHONE = re.compile(r"([A-Z]+)([012]?)")


def main(src, dst):
    out = []
    with open(src, encoding="utf-8") as f:
        for line in f:
            line = line.split("#")[0].strip()
            if not line:
                continue
            word, *phones = line.split()
            if not WORD.fullmatch(word):
                continue  # skips alternates like "read(2)" and odd entries
            enc = []
            for p in phones:
                base, stress = PHONE.fullmatch(p).groups()
                enc.append(CODE[base] + stress)
            out.append(word + " " + "".join(enc))
    with open(dst, "w", encoding="utf-8") as f:
        f.write("\n".join(out) + "\n")
    print(f"wrote {len(out)} words to {dst}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
