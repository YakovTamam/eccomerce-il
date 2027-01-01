cd /tmp/claude-0/s/083722314910/scratchpad/sushi
CYT=4 SPP=22 ../bv/bin/python parts.py world10 world15 dishes chop_a chop_b > look/r0.log 2>&1
for k in salmon tuna yellow egg roe rsalmon rtuna rcuke ravo rsweet; do for r in 0 1 2; do printf "piece_${k}_$r under_${k}_$r "; done; echo; done | xargs -P4 -I{} sh -c 'CYT=1 SPP=24 ../bv/bin/python parts.py {} > look/r_$(echo {} | cut -d_ -f2).log 2>&1'
touch all.done
