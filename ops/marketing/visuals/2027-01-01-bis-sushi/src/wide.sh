cd /tmp/claude-0/s/083722314910/scratchpad/sushi
for k in rsalmon rsweet; do for r in 0 1 2; do for e in a b; do echo piece_${k}_${r}_$e; done; done; done | xargs -P4 -n1 sh -c 'CYT=1 SPP=24 ../bv/bin/python parts.py $0 > look/x_$0.log 2>&1'
../bv/bin/python conv.py > look/conv.log 2>&1
