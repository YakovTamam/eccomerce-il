# every picture still missing; finished ones are skipped, so it can be started again at any time
P="../bv/bin/python -W ignore"; log(){ grep --line-buffered "FR\|rror\|line"; }
do_(){ # room var suffix cams spp scale
  m=0; for c in ${4//,/ }; do for f in wide tall; do [ "new/$1_$c$3_${f}_z_a.exr" -nt start ] || m=1; done; done; [ $m = 0 ] && return
  VAR=$2 SUF=$3 $P $1.py both $4 $5 $6 2>&1 | log; }
[ -f start ] || touch -d "13:50" start
do_ dining 11 "" dchair,pend 44 .84
do_ dining 21 -2 pend 44 .84
for v in 42 53 61 22 33 12 13 41 43 51 52 62 63 21 23 31 32; do do_ dining $v -$v dtable,dchair 44 .84; do_ dining $v -$v main 28 1; done
do_ bedroom 1 "" main 28 1; do_ bedroom 1 "" bed,bench,seachair 44 .84
for v in 5 4 2 3; do do_ bedroom $v -$v main 28 1; do_ bedroom $v -$v bed,bench,globes,seachair 44 .84; done
[ -f m11 ] || { VAR=11 $P dining.py both main 28 1 masks 2>&1 | log; VAR=11 $P dining.py both dtable 44 .84 masks 2>&1 | log; touch m11; }
echo ALL
