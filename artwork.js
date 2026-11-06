(function artworkModule(){
'use strict';
const colors={hide_card:['#476b58','#b5e28e'],secret_swap:['#45599b','#b3c6ff'],peek_cards:['#427f9a','#9bece6'],boxing:['#ac5146','#ffc66b'],water_gun:['#257f9c','#a4fff4'],do_thanh:['#684ea3','#ffdf79']};
const rect=(x,y,w,h,r,fill,stroke='none',sw=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const star=(x,y,c)=>`<path d="M${x} ${y-15}l5 10 10 5 -10 5 -5 10 -5 -10 -10 -5 10 -5Z" fill="${c}"/>`;
function base(w,h,bg,light,inner){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="${bg}"/><stop offset="1" stop-color="#111928"/></linearGradient><radialGradient id="g"><stop stop-color="${light}" stop-opacity=".6"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient></defs>${rect(0,0,w,h,20,'url(#b)')}${rect(8,8,w-16,h-16,13,'none',light,2)}<circle cx="${w/2}" cy="${h*.4}" r="${w*.6}" fill="url(#g)"/>${star(33,49,light)}${star(w-39,h-75,light)}${inner}</svg>`}
const card=(x,y,rotation,c='#ad4761')=>`<g transform="translate(${x} ${y}) rotate(${rotation})">${rect(0,0,90,126,10,'#fff5df','#fefefe',4)}<text x="12" y="30" font-size="28" fill="${c}" font-weight="900">A</text><text x="43" y="93" font-size="52" fill="${c}">♥</text></g>`;
const skillDraw={
hide_card:()=>`${card(105,76,-17)}<path d="M68 238Q47 185 87 171L123 154Q140 161 142 187L163 162Q193 163 196 194L187 237Q132 280 88 250Z" fill="#efd4a9" stroke="#9c7957" stroke-width="7"/>`,
secret_swap:()=>`${card(40,101,-23,'#477ea8')}${card(134,82,18)}<path d="M65 71Q133 20 208 71L192 47M208 71L185 85" fill="none" stroke="#a8f8e8" stroke-width="12" stroke-linecap="round"/><path d="M207 252Q142 296 61 232L75 258M61 232L88 226" fill="none" stroke="#ffdc94" stroke-width="12"/>`,
peek_cards:()=>`${card(95,87,5)}<path d="M25 169Q130 54 235 169Q130 284 25 169Z" fill="#d5f5e9" stroke="#7be5df" stroke-width="8"/><circle cx="130" cy="169" r="51" fill="#4085ac"/><circle cx="130" cy="169" r="26" fill="#142f48"/><circle cx="112" cy="147" r="11" fill="#fff"/>`,
boxing:()=>`<path d="M78 243Q42 209 51 161Q34 92 78 82Q112 56 134 80Q180 58 202 99Q232 122 212 178L184 231L161 258L87 264Z" fill="#dc6253" stroke="#75353e" stroke-width="10"/><path d="M70 145L197 141M110 104L114 145M149 96L151 143" fill="none" stroke="#ffa887" stroke-width="8"/>${star(223,77,'#fff08e')}`,
water_gun:()=>`<path d="M40 178L82 128H189L211 153L186 185H130L111 242L66 240L69 188Z" fill="#45baca" stroke="#1a586e" stroke-width="11"/><path d="M177 144H230" stroke="#ffe1a2" stroke-width="22"/><circle cx="103" cy="164" r="18" fill="#ffe19a"/><path d="M231 177Q254 137 253 181Q250 201 231 198Q221 189 231 177" fill="#80eafa"/><path d="M207 219Q223 195 231 217Q228 244 207 238Z" fill="#80eafa"/>`,
do_thanh:()=>`${card(84,94,-10,'#8759be')}<circle cx="131" cy="152" r="99" fill="none" stroke="#ffe0a1" stroke-width="6" stroke-dasharray="9 13"/>${star(49,94,'#ffd977')}${star(207,108,'#ffdc8a')}${star(185,253,'#e6bcff')}`
};
function uri(svg){return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}
function skill(item){const id=typeof item==='string'?item:item?.id||'hide_card';const p=colors[id]||colors.hide_card;return uri(base(260,310,p[0],p[1],(skillDraw[id]||skillDraw.hide_card)()))}
const outfits=['gamer_hoodie','office_worker','bear_pajamas','beach_holiday','street_racer','western_cowboy','street_fighter','forest_hunter','pirate_captain','fire_mage','neon_guard','shadow_agent','alchemist','space_pilot','dark_noble','royal_knight','hacker_neon','robot_gentleman','hologram_idol','casino_boss'];
function skin(item){
 const id=item?.id||'gamer_hoodie';const i=Math.max(0,outfits.indexOf(id)),bg=item?.color||'#567f6e';
 const fur=['#eab68c','#c4a184','#efb8c8','#e6dbc5'][i%4],acc=['#ffe1a7','#b1f0e4','#ffe0f0','#c5d9ff'][i%4];
 const ear=i%4===3?`<ellipse cx="106" cy="82" rx="20" ry="54" fill="${fur}"/><ellipse cx="216" cy="82" rx="20" ry="54" fill="${fur}"/>`:`<ellipse cx="106" cy="117" rx="28" ry="34" fill="${fur}"/><ellipse cx="213" cy="117" rx="28" ry="34" fill="${fur}"/>`;
 const kind=(item?.accessory||'hoodie');
 let hat='';
 if(/hat|cap|tricorn|crown/.test(kind))hat=`<ellipse cx="160" cy="107" rx="89" ry="15" fill="${acc}"/><path d="M107 104L115 55Q155 28 206 54L215 104Z" fill="${bg}" stroke="${acc}" stroke-width="6"/>`;
 else if(/helmet|visor|glasses|goggles/.test(kind))hat=`<path d="M85 153Q161 123 237 153L233 190Q160 208 89 190Z" fill="#26364d" stroke="${acc}" stroke-width="7"/><path d="M112 169L209 150" stroke="#8deef2" stroke-width="5"/>`;
 else if(/hood|collar/.test(kind))hat=`<path d="M77 185Q68 55 160 50Q259 52 244 185L229 166Q221 96 159 91Q96 91 92 175Z" fill="${bg}" stroke="${acc}" stroke-width="7"/>`;
 else if(kind==='headphones')hat=`<path d="M98 171Q87 64 161 65Q239 64 225 170" fill="none" stroke="#263948" stroke-width="18"/><rect x="77" y="146" width="34" height="58" rx="12" fill="${acc}"/><rect x="213" y="146" width="34" height="58" rx="12" fill="${acc}"/>`;
 else if(kind==='top_hat')hat=`<ellipse cx="160" cy="105" rx="84" ry="16" fill="#243a46"/><rect x="120" y="36" width="80" height="68" rx="8" fill="#243a46" stroke="${acc}" stroke-width="6"/>`;
 const portrait=`<path d="M45 388Q37 275 110 253L160 267L210 253Q277 268 279 388" fill="${bg}" stroke="${acc}" stroke-width="8"/><path d="M141 264L160 296L180 264L169 362L151 362Z" fill="#edf2dd"/><ellipse cx="160" cy="175" rx="83" ry="91" fill="${fur}" stroke="#83674f" stroke-width="5"/>${ear}<ellipse cx="128" cy="174" rx="16" ry="22" fill="#fff"/><ellipse cx="192" cy="174" rx="16" ry="22" fill="#fff"/><ellipse cx="128" cy="176" rx="8" ry="12" fill="#25363c"/><ellipse cx="192" cy="176" rx="8" ry="12" fill="#25363c"/><ellipse cx="160" cy="213" rx="32" ry="21" fill="${acc}"/><ellipse cx="160" cy="204" rx="11" ry="8" fill="#3d3d40"/>${hat}<path d="M92 348H228" stroke="${acc}" stroke-width="6" opacity=".65"/>`;
 return uri(base(320,390,bg,acc,portrait));
}
window.PawArtwork={skill,skin};
})();