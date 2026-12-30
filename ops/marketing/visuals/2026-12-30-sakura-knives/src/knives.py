# The five knives, in the order of the blossom's life. Millimetres; x from the heel to the tip, y up to the back.
import numpy as np
from scipy.interpolate import PchipInterpolator as PC,CubicSpline as CS
P=16; Y0,Y1=-30,27
K={
 "tsubomi":dict(kanji="蕾",L=140,sp=CS([-16,0,40,80,110,128,140],[13.6,13.6,13.0,11.2,7.8,4.3,.6]),ed=CS([-16,0,30,65,95,120,134,140],[-14.5,-14.5,-14.3,-13.4,-11.2,-6.6,-2.3,.6]),T=(2.4,1.9,1.6,1.1,.5),style="pear",font=6.4,cx=11.5,cy=3.2,h=.86,wood="magnolia",ferrule="horn",ring=None,rot=19,seed=21,petals=6),
 "hanami":dict(kanji="花見",L=172,sp=CS([-16,0,60,105,135,155,166,172],[21,21,20.4,18.2,13.4,6.2,-1.0,-7.5]),ed=CS([-16,0,40,85,125,152,166,172],[-26,-26,-25.8,-24.8,-21.8,-16.6,-11.6,-7.5]),T=(3.0,2.3,1.9,1.4,.6),style="drops",font=8.2,cx=16.5,cy=1.6,h=.97,wood="maple",ferrule="blond",ring=None,rot=13,seed=34,petals=16),
 "mankai":dict(kanji="満開",L=241.4,sp=CS([-16,0,60,120,170,205,226,241.5],[22.2,22.2,21.8,20.0,16.2,11.3,6.6,1.4]),ed=CS([-16,0,40,90,140,180,210,230,241.5],[-27,-27,-26.8,-25.4,-21.4,-15.3,-8.4,-2.9,1.4]),T=(3.4,2.6,2.0,1.45,.55),style="fold",font=8.4,cx=16.5,cy=1.2,h=1.,wood="cherry",ferrule="horn",ring="copper",rot=15,seed=5,petals=26),
 "yozakura":dict(kanji="夜桜",L=168,sp=PC([-16,0,80,140,155,162,166,168],[23,23,22.8,22.2,20.6,17.6,13.2,8.0]),ed=PC([-16,0,60,120,150,161,166,168],[-27,-27,-26.8,-25.6,-23.6,-21.8,-19.4,-15.5]),T=(3.0,2.4,2.1,1.8,1.3),style="black",font=8.4,cx=16.5,cy=5.2,h=.98,wood="ebony",ferrule="horn",ring="silver",rot=10,seed=47,petals=13),
 "hanafubuki":dict(kanji="花吹雪",L=270,sp=CS([-16,0,90,170,220,250,270],[15.5,15.5,15.2,14.2,12.2,8.6,2.0]),ed=CS([-16,0,60,130,190,230,255,270],[-18,-18,-17.9,-16.9,-13.6,-8.7,-3.6,2.0]),T=(4.0,3.3,2.9,2.3,.8),style="mirror",font=7.6,cx=15.5,cy=6.2,h=.96,wood="rosewood",ferrule="bone",ring=None,rot=14,seed=60,petals=62),
}
NAMES=list(K)
for k in K.values(): k["X0"],k["X1"]=-16,int(k["L"]+4)
