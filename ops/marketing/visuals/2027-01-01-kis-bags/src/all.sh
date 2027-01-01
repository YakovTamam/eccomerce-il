cd /tmp/claude-0/s/083722314910/scratchpad/bag
(echo phone wallet keys glasses camera pouch book bottle phones umbrella laptop laptop2 | tr ' ' '\n'; for b in mini side tote pack; do for i in 11 0 1,2 3,4 5,6 7,8 9,10; do echo "$b $i"; done; done) | CYT=1 OMP_NUM_THREADS=1 xargs -P 4 -I{} sh -c '../bv/bin/python shoot.py {} > "look/s_{}.log" 2>&1'
touch all.done
