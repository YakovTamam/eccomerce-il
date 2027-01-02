cd "$(dirname "$0")"; mkdir -p look out
P=python3; $P names.py; for k in 0 1 2 3; do [ -f out/r$k.exr ] || PPD=30 SPP=72 $P rooms.py $k $PWD/out/r$k.exr; done; KX=.55 $P pano.py r
export CYT=2
($P bottle.py frames 0 360 10; $P bottle.py caps 0 180 5) > look/r_1.log 2>&1 &
($P bottle.py frames 5 360 10; $P bottle.py caps 180 360 5) > look/r_2.log 2>&1 &
wait; touch all.done
