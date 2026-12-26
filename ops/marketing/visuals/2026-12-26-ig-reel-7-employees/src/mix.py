import subprocess
T=32.4
V=[('v1.mp3',.05),('v2.mp3',3.65),('v3.mp3',11.45),('v4.mp3',17.25),('v5.mp3',21.65),('v6.mp3',28.5)]
F=[('click.wav',x,.5) for x in (3.6,5.2,7.35,9.4,11.4,12.78,14.8)]+[('click.wav',3.65+i*.09,.12) for i in range(13)]+[('pop.wav',x,.14) for x in (24.1,24.75,25.4,25.9)]+[('ding.wav',x,.2) for x in (20.75,27.65)]
inp=[];fl=[]
for i,(f,t) in enumerate(V): inp+=['-i',f];fl.append(f'[{i}]aresample=48000,aformat=channel_layouts=stereo,highpass=f=70,adelay={int(t*1000)}:all=1[v{i}]')
n=len(V);fl.append(''.join(f'[v{i}]' for i in range(n))+f'amix={n}:normalize=0,acompressor=threshold=-18dB:ratio=2.5:attack=8:release=120:makeup=1.5,apad=whole_dur={T},asplit[vo][key]')
inp+=['-i','v7.mp3'];fl.append(f'[{n}]aresample=48000,aformat=channel_layouts=stereo,volume=0.5,atrim=0:{T},afade=t=out:st={T-1.2}:d=1.2[m];[m][key]sidechaincompress=threshold=0.03:ratio=5:attack=30:release=350[md]')
for j,(f,t,g) in enumerate(F): inp+=['-i',f];fl.append(f'[{n+1+j}]aformat=channel_layouts=stereo,volume={g},adelay={int(t*1000)}:all=1[f{j}]')
fl.append('[vo][md]'+''.join(f'[f{j}]' for j in range(len(F)))+f'amix={2+len(F)}:normalize=0,atrim=0:{T},loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fl),'-map','[o]','mix.wav'],check=True)
