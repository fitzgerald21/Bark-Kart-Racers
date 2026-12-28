import base64,os
b=lambda p:base64.b64encode(open('node_modules/@fontsource/'+p,'rb').read()).decode()
ff=[('Chango',400,'normal','chango/files/chango-latin-400-normal.woff2'),('Kanit',600,'normal','kanit/files/kanit-latin-600-normal.woff2'),('Kanit',800,'italic','kanit/files/kanit-latin-800-italic.woff2')]
css='\n'.join(f"@font-face{{font-family:{n};font-weight:{w};font-style:{s};src:url(data:font/woff2;base64,{b(p)}) format('woff2')}}" for n,w,s,p in ff)
js='\n'.join(open('src/'+f).read() for f in ['01-core.js','02-geo.js','02b-look.js','03-track.js','05-dogs.js','04-world.js','04b-nature.js','06-fx.js','07-items.js','08-race.js','08k-kitchen.js','08n-dream.js','08p-isle.js','09-audio.js','10-main.js','10b-pads.js','11-ui.js'])

h=open('src/page.html').read().replace('/*FONTS*/',css).replace('/*GAME*/',js)
open('index.html','w').write(h)
import shutil; shutil.copy('node_modules/three/build/three.module.min.js','three.module.min.js'); print(len(h)//1024,'KB')
