cd /tmp/claude-0/s/083722314910/scratchpad/bread; P=../bv/bin/python; rm -f final.done; while pgrep -f "board.py rb" >/dev/null; do sleep 2; done
LOD=2 $P oven.py ro 1600 28 0 0 > ro/h.log 2>&1
for d in 0 1 2; do LOD=2 $P oven.py ro 1600 28 $d 40 > ro/f$d.log 2>&1; done
for d in 0 1 2; do LOD=2 $P oven.py ro 1280 18 $d 1:40 > ro/$d.log 2>&1; done
for x in "0 1" "0 2" "1 1" "1 2" "1 3" "1 4" "1 5" "1 6" "2 1" "2 2" "2 3" "2 4" "2 5" "2 6" "2 7" "2 8" "2 9"; do set -- $x; LOD=2 $P oven.py ro 1600 24 $1 40 $2 > ro/t.log 2>&1; done
echo X > final.done
