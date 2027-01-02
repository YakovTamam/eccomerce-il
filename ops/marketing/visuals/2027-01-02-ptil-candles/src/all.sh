cd "$(dirname "$0")"; mkdir -p look out
python3 room.py mask; SPP=110 python3 room.py light dusk,taper,tall,short,jar,bowl,lantern,niche > look/r.log 2>&1
