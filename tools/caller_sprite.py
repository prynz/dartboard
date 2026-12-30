# Fügt die geschnittenen Zahlen (cuts.json: Zahl -> [Datei, Start, Ende]) zu caller/numbers.mp3 und numbers.js zusammen.
import json,subprocess,numpy as np
P='/tmp/claude-0/s/288474627288/scratchpad/hl/cuts.json'; O='/home/user/dartboard/prototype/caller/'; SR=24000
m=json.load(open(P)); src={}; out=[np.zeros(SR//5,np.float32)]; pos=SR//5; N={}
for k in sorted(m,key=int):
    f,a,b=m[k]
    if f not in src: src[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ar',str(SR),'-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32)
    x=src[f][int(a*SR):int(b*SR)].copy(); n=int(k)
    fr=np.array([np.sqrt((x[i:i+1200]**2).mean()) for i in range(0,len(x)-1200,600)]); rms=np.sqrt((fr[fr>fr.max()*.1]**2).mean())
    x*=10**((-16.5 if n<100 else -15 if n<140 else -14)/20)/rms
    x=np.tanh(x*.9)/.9 if abs(x).max()>.95 else x   # Spitzen weich begrenzen
    e=SR//100; x[:e]*=np.linspace(0,1,e); x[-3*e:]*=np.linspace(1,0,3*e)
    N[k]=[round(pos/SR-.03,3),round(len(x)/SR+.08,3)]     # Reserve: Browser schneiden den MP3-Vorlauf verschieden ab
    pad=np.zeros(int(SR*.2),np.float32); out+=[x.astype(np.float32),pad]; pos+=len(x)+len(pad)
y=np.concatenate(out); p=subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','56k',O+'numbers.mp3'],input=np.clip(y,-1,1).tobytes(),check=True)
open(O+'numbers.js','w').write('// Erzeugt: Zahl -> [Start, Länge] in Sekunden in numbers.mp3. Fehlende Zahlen sind mit drei Darts nicht möglich oder haben eigene Aufnahmen.\nexport const NUM = '+json.dumps(N,separators=(',',':')).replace('],','],\n  ',0)+';\n')
print(len(N),'Zahlen',round(len(y)/SR),'s Spitze',round(float(abs(y).max()),2)); subprocess.run(['ls','-la',O+'numbers.mp3',O+'numbers.js'])
