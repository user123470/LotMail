# Gabungkan jadi satu file HTML untuk dibuka langsung di HP.
import re
read=lambda p: open('public/'+p,encoding='utf-8').read()
h=read('index.html')
h=h.replace('<link rel="stylesheet" href="css/style.css">', '<style>'+read('css/style.css')+'</style>')
h=re.sub(r'<script src="([^"]+)"></script>', lambda m:'<script>\n'+read(m[1])+'\n</script>', h)
open('tempmail-satu-file.html','w',encoding='utf-8').write(h)
