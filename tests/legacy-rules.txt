window.TLMN=(()=>{
 const rank=c=>Math.floor(c/4);
 function classify(input){if(!Array.isArray(input)||!input.length||new Set(input).size!==input.length||input.some(c=>!Number.isInteger(c)||c<0||c>51))return null;
 const cards=[...input].sort((a,b)=>a-b),n=cards.length,rs=cards.map(rank),unique=[...new Set(rs)],counts=unique.map(r=>rs.filter(x=>x===r).length),sequence=unique.every((r,i)=>!i||r===unique[i-1]+1),high=cards[n-1];let type;
 if(n===1)type='single';else if(unique.length===1&&n<=4)type=['','','pair','triple','quad'][n];else if(n>=3&&unique.length===n&&sequence&&rs[n-1]<12)type='straight';else if(n>=6&&n<=8&&n%2===0&&counts.every(x=>x===2)&&sequence&&unique.at(-1)<12)type=n===6?'pairs3':'pairs4';else return null;
 return {type,cards,n,high,rank:rank(high)};}
 function beats(a,b){if(!a)return false;if(!b)return true;if(a.type===b.type&&a.n===b.n)return a.high>b.high;
 const heo=b.rank===12;
 if(a.type==='pairs3')return b.type==='single'&&heo;
 if(a.type==='quad')return (heo&&['single','pair'].includes(b.type))||b.type==='pairs3';
 if(a.type==='pairs4')return (heo&&['single','pair'].includes(b.type))||['quad','pairs3'].includes(b.type);
 return false;}
 function choices(hand,table,opening=false){const all=[];for(let mask=1;mask<(1<<hand.length);mask++){const c=hand.filter((_,i)=>mask&(1<<i));if(opening&&!c.includes(0))continue;const p=classify(c);if(beats(p,table))all.push(p)}return all.sort((a,b)=>table?(a.high-b.high||b.n-a.n):(b.n-a.n||a.high-b.high));}
 function instant(hand){const counts=Array.from({length:13},(_,r)=>hand.filter(c=>rank(c)===r).length);if(counts[12]===4)return'Tứ quý heo';if(counts.every(x=>x===1))return'Sảnh rồng';if(counts.reduce((s,n)=>s+Math.floor(n/2),0)>=6)return'Sáu đôi';for(let r=0;r<=7;r++)if(counts.slice(r,r+5).every(n=>n>=2))return'Năm đôi thông';return null;}
 const names={single:'Lẻ',pair:'Đôi',triple:'Sám cô',quad:'Tứ quý',straight:'Sảnh',pairs3:'Ba đôi thông',pairs4:'Bốn đôi thông'};
 return {classify,beats,choices,instant,names};
})();
