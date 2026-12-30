cd <work folder>; P="../bv/bin/python -W ignore"
one(){ for i in 0 1 2 3; do $P make.py $1 $2 $3 $i 4 > mk_$i.log 2>&1 & done; wait; grep -h Error mk_*.log; }
enc(){ E="-c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart"; V="scale=out_color_matrix=bt709:out_range=tv"
 ffmpeg -v error -y -framerate 30 -i $1/%04d.jpg -i out/$2.wav -vf $V $E -shortest out/$2-clean.mp4; ffmpeg -v error -y -framerate 30 -i $1/%04d.jpg -i out/$2.wav -i out/cap_$2.png -filter_complex "[0][2]overlay,$V" $E -shortest out/$2.mp4; }
one fr/house3 house out/vh; one fr/perfume3 night,x out/vp; enc out/vh house; enc out/vp perfume; ls -la out/*.mp4; echo FIN
