cd /tmp/claude-0/s/083722314910/scratchpad/ice
for f in straw pist choco vanil lemon mango coff cookie; do echo $f 0:24:2; echo $f 1:24:2; done | xargs -P 4 -L1 sh -c 'CYT=1 OMP_NUM_THREADS=1 ../bv/bin/python balls.py $0 $1 .85 24 > look/ball_$0_${1%%:*}.log 2>&1'
touch balls.done
