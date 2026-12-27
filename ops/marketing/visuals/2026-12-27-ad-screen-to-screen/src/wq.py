import cv2,numpy as np
s=open('comp.py').read();exec(s[s.index('def quad'):s.index('Q=[quad')])
Q=np.array([quad(cv2.imread(f'wv/wake/{i:04d}.jpg'))[0] for i in range(1,122)]);d=np.abs(Q-np.median(Q,0)).max((1,2));print('max drift px',d.max().round(2),'median',np.median(Q,0).round(1).tolist())
k=np.array([1,2,3,4,3,2,1])/16;P=np.pad(Q,((3,3),(0,0),(0,0)),mode='edge');np.save('wq.npy',np.array([(P[i:i+7]*k[:,None,None]).sum(0) for i in range(121)],np.float32))
