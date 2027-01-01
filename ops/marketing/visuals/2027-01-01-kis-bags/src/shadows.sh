cd /tmp/claude-0/s/083722314910/scratchpad/bag; sed 's/threads = 4/threads = 1/' room.py > room1.py
for k in none side_0 side_1 tote_0 tote_1 pack_0 pack_1 mini_0 mini_1; do echo $k; done | xargs -P 4 -I{} sh -c '../bv/bin/python room1.py 1000 48 {} > look/rs_{}.log 2>&1'
../bv/bin/python room.py 3000 30 > look/room.log 2>&1
