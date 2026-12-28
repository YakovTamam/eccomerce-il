cd /tmp/claude-0/s/083722314910/scratchpad/cars; mkdir -p glb
one(){ RES=${RES:-.6} timeout 170 ../bv/bin/python export.py $1 2>&1 | grep -E "^TRIS|Error:|NO HIT|OUTSIDE"; (cd ../bolide/v && npx gltf-transform optimize ../../cars/glb/$1.raw.glb ../../cars/glb/$1.glb --compress meshopt --simplify false --palette false >/dev/null 2>&1); ls -la glb/$1.glb | awk '{print $5,$9}'; }
export -f one; printf '%s\n' $1 | xargs -P 3 -I{} bash -c 'one {}'
