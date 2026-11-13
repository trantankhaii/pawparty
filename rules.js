(function(root,factory){
 const rules=factory();
 if(typeof module==='object'&&module.exports)module.exports=rules;
 else root.TLMN=rules;
})(typeof window==='object'?window:globalThis,()=>{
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
 function choices(hand,table,opening=false){
  if(!Array.isArray(hand)||hand.length>13||new Set(hand).size!==hand.length||hand.some(c=>!Number.isInteger(c)||c<0||c>51))return [];
  const groups=Array.from({length:13},()=>[]),bit=new Map(hand.map((c,i)=>[c,2**i]));
  for(const card of hand)groups[rank(card)].push(card);
  const all=[];
  function add(cards){
   if(opening&&!cards.includes(0))return;
   const p=classify(cards);
   if(beats(p,table))all.push({p,mask:cards.reduce((m,c)=>m+bit.get(c),0)});
  }
  // Enumerate only valid shapes instead of every subset of the hand.
  const pairs=groups.map(group=>{
   const result=[];
   for(let mask=1;mask<2**group.length;mask++){
    const cards=group.filter((_,i)=>mask&(1<<i));add(cards);
    if(cards.length===2)result.push(cards);
   }
   return result;
  });
  function product(options,index,cards){
   if(index===options.length){add(cards);return;}
   for(const part of options[index])product(options,index+1,cards.concat(part));
  }
  for(let start=0;start<12;start++){
   for(let end=start;end<12&&groups[end].length;end++){
    if(end-start>=2)product(groups.slice(start,end+1).map(g=>g.map(c=>[c])),0,[]);
   }
   for(const length of [3,4]){
    if(start+length>12)continue;
    const run=pairs.slice(start,start+length);
    if(run.every(p=>p.length))product(run,0,[]);
   }
  }
  // Preserve legacy stable ordering, including ties and unsorted hands.
  all.sort((a,b)=>(table?(a.p.high-b.p.high||b.p.n-a.p.n):(b.p.n-a.p.n||a.p.high-b.p.high))||a.mask-b.mask);
  return all.map(x=>x.p);
 }
 function instant(hand){const counts=Array.from({length:13},(_,r)=>hand.filter(c=>rank(c)===r).length);if(counts[12]===4)return'Tứ quý heo';if(counts.every(x=>x===1))return'Sảnh rồng';if(counts.reduce((s,n)=>s+Math.floor(n/2),0)>=6)return'Sáu đôi';for(let r=0;r<=7;r++)if(counts.slice(r,r+5).every(n=>n>=2))return'Năm đôi thông';return null;}
 const names={single:'Lẻ',pair:'Đôi',triple:'Sám cô',quad:'Tứ quý',straight:'Sảnh',pairs3:'Ba đôi thông',pairs4:'Bốn đôi thông'};
 const ruleset=Object.freeze({id:'pawparty-legacy-v1',players:4,cardsPerPlayer:13,firstOpener:'three-spades',rematchOpener:'previous-winner',pass:'whole-trick',fourPairsOutOfTurn:true,finish:'first-empty-hand',instantTie:'lowest-seat',penalties:false});
 return {classify,beats,choices,instant,names,ruleset};
});

