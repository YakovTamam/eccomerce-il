rm -f rec/wide/*; for k in 0 1 2 3; do node rec.cjs $((k*120)) $((k*120+120)) & done; wait; echo ALL
