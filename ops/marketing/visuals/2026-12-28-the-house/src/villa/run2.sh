P="../bv/bin/python -W ignore"; log(){ grep --line-buffered "FR\|rror\|line"; }
for r in salon dining bedroom library; do $P $r.py both main 56 1 2>&1 | log; done
$P salon.py both sofa,chair,table,lamp 44 .84 2>&1 | log
$P dining.py both dtable,dchair,pend,wine 44 .84 2>&1 | log
$P bedroom.py both bed,bench,globes,seachair 44 .84 2>&1 | log
$P library.py both lounge,shelf,drum 44 .84 2>&1 | log
echo ALL
