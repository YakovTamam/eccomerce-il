# sh shots.sh name w h view js ... ; reads lines from stdin: name|w|h|view|js
tr '\n' '\0' | xargs -0 -P2 -I{} bash -c 'IFS="|" read -r n w h v j <<< "$1"; timeout 55 node shot.cjs ../look/n_$n.png $w $h "$v" "$j" 2600' _ {}
