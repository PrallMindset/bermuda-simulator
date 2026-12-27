// Each original design appears once. Use the high-resolution version for repeated sticker art.
export const artworks=[
 ['flowers',335,596,0x9c163a,'d0343f7325'],
 ['violet',772,748,0x372467,'5e31602f60'],
 ['love',772,760,0x108575,'8286ac3c29'],
 ['duo',656,676,0xe62027,'af972d11dd'],
 ['rs212',676,297,0xdb1b16,'7ca52b7b29'],
 ['teeth',508,676,0x37aba4,'b6913300a3'],
 ['pastel',509,676,0xed96ea,'77d553d9ed'],
 ['royals',772,772,0x0e80d2,'17fbd205b8'],
 ['bird',482,676,0xffe121,'47d83168c8'],
 ['fists',567,676,0xf8ac80,'9b0b31e7cb'],
 ['ghosts',177,226,0xa0c9ff,'f03f9f7ea2'],
 ['cat',170,213,0xf89b04,'0c2bcc4125'],
 ['heart',625,676,0x28252d,'0629500af2'],
 ['blue',519,676,0x514af6,'555241df7b'],
 ['crew',542,676,0x78f649,'294fab53aa'],
 ['halo',474,676,0xfcfaf7,'59f333ef57']
].map(([id,width,height,color,version])=>({
 id,width,height,color,src:new URL('./reno/'+id+'.webp?v='+version,import.meta.url).href
}));
