cd /tmp/claude-0/s/083722314910/scratchpad/plant
printf '%s\n' "monstera cactus" "empty" "ficus lily" "olive pothos" "sans zz" | xargs -P 4 -I{} sh -c 'n=$(echo {} | cut -d" " -f1); CYT=1 OMP_NUM_THREADS=1 ../bv/bin/python shoot.py {} > look/s_$n.log 2>&1'
CYT=4 ../bv/bin/python card.py .8 64 monstera sans ficus pothos zz lily cactus olive > look/cards.log 2>&1
touch all.done
