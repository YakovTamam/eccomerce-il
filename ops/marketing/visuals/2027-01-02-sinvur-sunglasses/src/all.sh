cd "$(dirname "$0")"; mkdir -p look out
P=python3; unset SC; export CYT=2; go() { [ -f out/$1 ] || $P "${@:2}"; }
(SPP=36 $P stage.py parts; SPP=40 go near_stage.png stage.py base) > look/r_1.log 2>&1 &
(SPP=90 go far.png far.py out/far.png; SPP=70 go pol.png far.py out/pol.png pol; for k in low tzohar gal migdal dvash; do SPP=40 go near_$k.png home.py $k; $P compose.py $k; done) > look/r_2.log 2>&1 &
wait; touch all.done
