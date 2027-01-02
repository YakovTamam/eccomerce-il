cd "$(dirname "$0")"; mkdir -p look out
P=python3; unset SC; go() { [ -f out/$1 ] || $P "${@:2}"; }
SC=.6 SPP=80 CYT=4 go far.exr far.py out/far.exr > look/r_0.log 2>&1; export CYT=2
(SPP=36 $P stage.py parts; SPP=48 go stage.png stage.py base) > look/r_1.log 2>&1 &
(for k in low odishn zarkor hadran hatzot; do SPP=48 $P home.py $k; done) > look/r_2.log 2>&1 &
wait; touch all.done
