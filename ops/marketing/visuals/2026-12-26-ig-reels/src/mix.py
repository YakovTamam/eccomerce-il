import subprocess
V=[('v1.mp3',.15),('v2.mp3',3.45),('r31.mp3',12.4),('v4.mp3',15.4),('r51.mp3',21.5),('v6.mp3',27.45)]
F=[('click.wav',x,.35) for x in (1.55,1.8,2.05,2.3,28.25,28.6,28.95,29.3)]+[('pop.wav',x,.16) for x in (6.55,8.2,8.95,9.65,23.0,24.2)]+[('ding.wav',x,.2) for x in (13.1,26.4)]
inp=[];fl=[]
for i,(f,t) in enumerate(V): inp+=['-i',f];fl.append(f'[{i}]aresample=48000,aformat=channel_layouts=stereo,highpass=f=70,adelay={int(t*1000)}:all=1[v{i}]')
n=len(V);fl.append(''.join(f'[v{i}]' for i in range(n))+f'amix={n}:normalize=0,acompressor=threshold=-18dB:ratio=2.5:attack=8:release=120:makeup=1.5,apad=whole_dur=36.6,asplit[vo][key]')
inp+=['-i','v7.mp3'];fl.append(f'[{n}]aresample=48000,aformat=channel_layouts=stereo,atempo=0.94,volume=0.5,atrim=0:36.6,afade=t=out:st=35.6:d=1[m];[m][key]sidechaincompress=threshold=0.03:ratio=5:attack=30:release=350[md]')
for j,(f,t,g) in enumerate(F): inp+=['-i',f];fl.append(f'[{n+1+j}]aformat=channel_layouts=stereo,volume={g},adelay={int(t*1000)}:all=1[f{j}]')
fl.append('[vo][md]'+''.join(f'[f{j}]' for j in range(len(F)))+f'amix={2+len(F)}:normalize=0,atrim=0:36.6,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fl),'-map','[o]','mix.wav'],check=True)
