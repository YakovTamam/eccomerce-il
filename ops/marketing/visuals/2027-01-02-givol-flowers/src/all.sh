cd "$(dirname "$0")"; mkdir -p look out
P=python3; export CYT=2
(SPP=20 $P stage.py stems rose peony tulip anemone; [ -f out/stage.png ] || SPP=40 $P stage.py base) > look/r_1.log 2>&1 &
(SPP=24 $P stage.py rest; SPP=20 $P stage.py stems chamo delph euca; SPP=20 $P stage.py paper kraft white blush) > look/r_2.log 2>&1 &
wait
export CYT=4; for k in low carmel shabat shuk darom; do f=out/up_$k.png; [ $k = low ] && f=out/home_low.png; [ -f $f ] || SPP=40 $P home.py $k >> look/r_3.log 2>&1; done
touch all.done
