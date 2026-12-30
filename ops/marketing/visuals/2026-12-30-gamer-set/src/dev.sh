# dev.sh name border samples pal box zoom : quick look at one part
cd <work folder>; BORDER=$2 LAY=out/$1 ../bv/bin/python -W ignore room.py $3 ${K:-1} > out/$1.log 2>&1; grep -E "Error|BUILD|ROOM" out/$1.log; ../bv/bin/python -W ignore crop.py out/$1 out/full2 $4 $5 out/$1.jpg $6 2>&1 | grep -i error | grep -v fit
