cd /tmp/claude-0/s/083722314910/scratchpad/ice
for k in cone tub4; do CYT=2 ../bv/bin/python shop.py 1540 48 $k mask > look/m_$k.log 2>&1 & done; wait
CYT=2 ../bv/bin/python shop.py 1540 48 tub2 mask > look/m_tub2.log 2>&1
for k in cone cup tub2 tub4; do CYT=4 ../bv/bin/python shop.py 3080 64 $k > look/f_$k.log 2>&1; echo $k $(date +%T); done
