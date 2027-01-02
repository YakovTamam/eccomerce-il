cd "$(dirname "$0")"; mkdir -p look out
P=python3
[ -f out/home_low.png ] || SPP=32 $P home.py low > look/r_low.log 2>&1
[ -f out/up_moon.png ] || SPP=32 $P home.py up > look/r_up.log 2>&1
[ -f out/stage.png ] || SPP=32 $P stage.py base > look/r_base.log 2>&1
for k in light forest rain train moon; do SPP=20 $P stage.py $k gift > look/r_$k.log 2>&1; SPP=20 $P stage.py $k ded >> look/r_$k.log 2>&1; SPP=14 $P stage.py $k 0 51 >> look/r_$k.log 2>&1; done
touch all.done
