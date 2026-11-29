function reaches(b,f,t){
 const v=b[f];if(!v||f===t)return false;
 const [x,y]=f.split(',').map(Number),[X,Y]=t.split(',').map(Number),dx=X-x,dy=Y-y,d=dy*(v.s?-1:1),a=Math.abs(dx),z=Math.abs(dy);
 let slide=false,ok=false;
 switch(v.p){
 case 'P':ok=!dx&&d===-1;break;
 case 'L':slide=!dx&&d<0;break;
 case 'N':ok=a===1&&d===-2;break;
 case 'S':ok=(a<=1&&d===-1)||(a===1&&d===1);break;
 case 'G':case '+P':case '+L':case '+N':case '+S':ok=(a<=1&&d===-1)||(a===1&&!d)||(!a&&d===1);break;
 case 'K':ok=a<=1&&z<=1;break;
 case '+B':ok=a+z===1;
 case 'B':slide=a===z;break;
 case '+R':ok=a===1&&z===1;
 case 'R':slide=!dx||!dy;break;
 }
 if(ok)return true;if(!slide)return false;
 for(let i=1;i<Math.max(a,z);i++)if(b[(x+i*Math.sign(dx))+','+(y+i*Math.sign(dy))])return false;
 return true;
}
function checked(b,s){const king=Object.keys(b).find(k=>b[k]?.s===s&&b[k].p==='K');return !king||Object.keys(b).some(k=>b[k]&&b[k].s!==s&&reaches(b,k,king))}
function move(b,h,s,f,t,promote=false){
 if(!/^[1-9],[1-9]$/.test(t))throw Error('移動先が不正');
 const target=b[t],v=f.startsWith('*')?{p:f.slice(1),s}:b[f],drop=f.startsWith('*');
 if(!v||v.s!==s||target?.s===s||target?.p==='K')throw Error('移動できません');
 const y=Number(t[2]),last=s?9:1,dead=(v.p==='P'||v.p==='L')&&y===last||v.p==='N'&&Math.abs(y-last)<=1;
 const zone=n=>s?n>=7:n<=3;
 if(drop){if(target||!h[v.p]||!['P','L','N','S','G','B','R'].includes(v.p)||dead||promote)throw Error('駒打ちが不正');if(v.p==='P'&&Object.keys(b).some(k=>k[0]===t[0]&&b[k]?.s===s&&b[k].p==='P'))throw Error('二歩です')}
 else {if(!reaches(b,f,t))throw Error('駒の利きがありません');if(promote&&(!['P','L','N','S','B','R'].includes(v.p)||!(zone(Number(f[2]))||zone(y))))throw Error('成れません');if(dead&&!promote)throw Error('成りが必要です')}
 const next={...b};if(!drop)delete next[f];next[t]={p:promote?'+'+v.p:v.p,s};if(checked(next,s))throw Error('自玉が王手になります');return next;
}
module.exports={reaches,checked,move};
