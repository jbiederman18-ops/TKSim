import json
M=dict(b='athletic',s='tan',l='blue',x='smile',j='normal',h='short',hc='brown',e='brown',g='singlet',c1='blue',c2='gold')
F=dict(b='fit',s='fair',l='pink',x='smile',j='normal',h='pony',hc='red',e='green',g='top',c1='purple',c2='gold',lc='rose')
o=[]
for n,g,k in(('m','M',M),('f','F',F)):
    for p in('flex','salute','crossed','hips'):o.append([f'{n}_{p}',{'g':g},dict(k,o=p)])
    o.append([f'{n}_down',{'g':g},dict(k,o='down')])
json.dump(o,open('eight.json','w'))
