cd /tmp/claude-0/s/083722314910/scratchpad/jewel; rm -f out/base_* out/empty_* out/lid_*
{ for s in d r g p; do echo "base $s 1500 36"; echo "empty $s 1500 24"; done; for s in d r g p; do echo "lid $s 1200 14 0 1 2 3 4 5 6 7 8"; echo "lid $s 1200 14 9 10 11 12 13 14 15 16 17"; done; } | xargs -P 4 -L1 ../bv/bin/python box.py > look/all2.log 2>&1
