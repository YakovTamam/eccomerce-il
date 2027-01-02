cd "$(dirname "$0")"; mkdir -p look out
P=python3; unset SC; export CYT=2
(SPP=30 $P stage.py parts; SPP=24 $P stage.py open dark tops; for k in laila bustan; do [ -f out/up_$k.png ] || SPP=36 $P home.py $k; done) > look/r_1.log 2>&1 &
([ -f out/home_low.png ] || SPP=40 $P home.py low; [ -f out/stage.png ] || SPP=40 $P stage.py base; SPP=24 $P stage.py open milk white; for k in shkia kafe; do [ -f out/up_$k.png ] || SPP=36 $P home.py $k; done) > look/r_2.log 2>&1 &
wait; touch all.done
