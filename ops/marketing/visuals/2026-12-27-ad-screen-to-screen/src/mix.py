import subprocess
T=27.4
V=[('a1.mp3',.1),('a2.mp3',2.75),('b3.mp3',6.4),('v4.wav',11.5),('b5.mp3',16.5),('a6.mp3',21.24)]
F=[('shutter.wav',.6,.32),('night.wav',0,.05),('whoosh.wav',10.55,.2),('whoosh.wav',15.6,.14),('ding.wav',8.35,.2),('ding.wav',16.95,.2),('../reel/click.wav',15.72,.4)]+[('../reel/pop.wav',x,.14) for x in (12.55,13.25,13.75,14.55,25.5)]
inp=[];fl=[]
for i,(f,t) in enumerate(V): inp+=['-i',f];fl.append(f'[{i}]aresample=48000,aformat=channel_layouts=stereo,highpass=f=70,adelay={int(t*1000)}:all=1[v{i}]')
n=len(V);fl.append(''.join(f'[v{i}]' for i in range(n))+f'amix={n}:normalize=0,acompressor=threshold=-18dB:ratio=2.5:attack=8:release=120:makeup=1.5,apad=whole_dur={T},asplit[vo][key]')
# music: beat enters with the customer (11.5); jump on the beat at 21.5 so the final chord closes the film
inp+=['-i','a7.mp3'];fl.append(f'[{n}]aresample=48000,aformat=channel_layouts=stereo,asplit[p][q];[p]atrim=1.0:22.52,asetpts=PTS-STARTPTS[p1];[q]atrim=39.98:46.5,asetpts=PTS-STARTPTS[q1];[p1][q1]acrossfade=d=0.04,volume=0.5,atrim=0:{T},afade=t=out:st={T-.9}:d=0.9[m];[m][key]sidechaincompress=threshold=0.03:ratio=5:attack=30:release=350[md]')
for j,(f,t,g) in enumerate(F): inp+=['-i',f];fl.append(f'[{n+1+j}]aresample=48000,aformat=channel_layouts=stereo,volume={g}'+(',atrim=0:11.4,afade=t=out:st=10.6:d=0.8' if 'night' in f else '')+f',adelay={int(t*1000)}:all=1[f{j}]')
fl.append('[vo][md]'+''.join(f'[f{j}]' for j in range(len(F)))+f'amix={2+len(F)}:normalize=0,atrim=0:{T},loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[o]')
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(fl),'-map','[o]','mix.wav'],check=True)
