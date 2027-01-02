cd "$(dirname "$0")"; mkdir -p look out
P=python3; unset SC; export CYT=2
(SPP=28 $P stage.py parts; SPP=28 $P stage.py low; [ -f out/up_shdera.png ] || SPP=40 $P home.py shdera; [ -f out/up_namal.png ] || SPP=40 $P home.py namal) > look/r_1.log 2>&1 &
([ -f out/home_low.png ] || SPP=40 $P home.py low; SPP=40 $P stage.py sh; [ -f out/stage.png ] || SPP=40 $P stage.py base; [ -f out/up_pardes.png ] || SPP=40 $P home.py pardes; [ -f out/up_maslul.png ] || SPP=40 $P home.py maslul) > look/r_2.log 2>&1 &
wait; touch all.done
