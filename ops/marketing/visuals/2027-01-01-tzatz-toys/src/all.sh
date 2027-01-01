cd "$(dirname "$0")"; mkdir -p look
SPP=40 python3 home.py low > look/r_low.log 2>&1
SPP=40 python3 home.py up > look/r_up.log 2>&1
SPP=40 python3 stage.py base > look/r_base.log 2>&1
for k in bear robot rabbit whale elephant; do SPP=14 python3 stage.py $k gift > look/r_$k.log 2>&1; SPP=14 python3 stage.py $k 0 47 >> look/r_$k.log 2>&1; python3 tint.py ${k}_gift $(for f in $(seq -w 0 47); do echo ${k}_$f; done) > look/t_$k.log 2>&1; rm -f raw/${k}_*.png raw/${k}_*.exr; done; touch all.done
