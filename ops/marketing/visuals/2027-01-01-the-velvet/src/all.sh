cd /tmp/claude-0/s/083722314910/scratchpad/jewel; rm -f out/?_*.png
printf '%s\n' d_ring r_ring g_ring p_ring d_ear r_ear g_ear p_ear d_neck r_neck g_neck p_neck d_brac r_brac g_brac p_brac | xargs -P 4 -I{} sh -c '../bv/bin/python turn.py {} 680 20 > look/{}.log 2>&1'
