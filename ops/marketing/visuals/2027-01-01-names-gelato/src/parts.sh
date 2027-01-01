cd /tmp/claude-0/s/083722314910/scratchpad/ice
while [ ! -f balls.done ]; do sleep 5; done
export CYT=1 OMP_NUM_THREADS=1
cat <<'L' | xargs -P 4 -L1 sh -c 'f=$0; shift 0; ../bv/bin/python $f "$@" > look/q_$(echo "$@" | tr " " _).log 2>&1'
parts.py 1 64 cone cupb cupf
parts.py 1 64 sauce nuts
parts.py 1 64 sprinkles wafer
tub.py 1 48 tub2 rim2 tub4 rim4
room.py .6 90 room_cone
room.py .6 90 room_cup
room.py .6 90 room_tub2
room.py .6 90 room_tub4
tub.py 1 48 lane_straw lane_pist
tub.py 1 48 lane_choco lane_vanil
tub.py 1 48 lane_lemon lane_mango
tub.py 1 48 lane_coff lane_cookie
room.py 1 40 block drop_straw drop_pist drop_choco drop_vanil drop_lemon drop_mango drop_coff drop_cookie
room.py 1 40 pool_straw pool_pist pool_choco pool_vanil pool_lemon pool_mango pool_coff pool_cookie
L
touch parts.done
