#!/bin/bash
# OUT=folder : fetches the pictures for the clip (official artwork and type logos from PokeAPI/sprites, cards from TCGdex, packs from PocketDecks and TCGplayer). They stay in OUT, nothing of it goes into the repo as a file
set -e; mkdir -p "$OUT/art"; cd "$OUT/art"; P=https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork
{ for i in 1 3 4 6 7 9 25 26 94 129 130 133 143 145 149 150 151 195 248 257 282 302 384 385 393 445 448 495 571 612 635 644 646 658 700 718 722 778 810 887 906 1007; do echo "$P/$i.png $i.png"; done
for i in $(seq 18); do echo "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/types/generation-ix/scarlet-violet/small/$i.png t$i.png"; done
for c in 199 173 205; do echo "https://assets.tcgdex.net/en/sv/sv03.5/$c/high.png c$c.png"; done; echo "https://assets.tcgdex.net/en/sv/sv08.5/161/high.png c161.png"
echo "https://raw.githubusercontent.com/PocketDecks/pokemon-tcg-pocket-cards/refs/heads/main/images/webp/packs/a1-pikachu.webp pocket.webp"; echo "https://tcgplayer-cdn.tcgplayer.com/product/504467_in_1000x1000.jpg pack.jpg"; } | while read -r u f; do [ -s "$f" ] || echo "$u $f"; done | xargs -r -P 8 -L1 sh -c 'curl -sf -o "$1" "$0"'
