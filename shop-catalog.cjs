'use strict';
// Catalog v9: server is authoritative for prices, rank and gameplay permissions.
// Every outfit is procedurally renderable; external GLB assets are not required.
const SKILLS=[
 {id:'hide_card',name:'Giấu bài',rank:'D',price:0,description:'Giấu (loại) một lá trên tay mình khỏi ván.',kind:'discard_self',cooldownTurns:3,maxUsesPerMatch:2,icon:'🫳',starter:true},
 {id:'secret_swap',name:'Đổi lén',rank:'C',price:1500,description:'Đổi một lá với lá ngẫu nhiên trên tay đối thủ.',kind:'swap_random',cooldownTurns:5,maxUsesPerMatch:1,icon:'🔄'},
 {id:'peek_cards',name:'Nhìn trộm',rank:'B',price:4000,description:'Xem ngẫu nhiên 3 lá của đối thủ.',kind:'peek_three',cooldownTurns:4,maxUsesPerMatch:2,icon:'👁'},
 {id:'boxing',name:'Đấm bốc',rank:'A',price:10000,description:'Choáng! Đối thủ buộc bỏ lượt tiếp theo.',kind:'force_pass',cooldownTurns:3,maxUsesPerMatch:2,icon:'🥊'},
 {id:'water_gun',name:'Súng nước',rank:'A',price:12000,description:'Bắn mất một lá ngẫu nhiên của đối thủ (không được xóa lá cuối).',kind:'remove_random',cooldownTurns:3,maxUsesPerMatch:2,icon:'💦'},
 {id:'do_thanh',name:'Đỗ Thánh',rank:'S',price:60000,description:'Chọn 1 lá và tráo lấy lá mong muốn từ tay đối thủ, giữ nguyên 52 lá.',kind:'transform_swap',cooldownTurns:0,maxUsesPerMatch:1,icon:'✨'}
];
const OUTFITS=[
 ['gamer_hoodie','Gamer Hoodie','D',0,'casual','#527bc8','headphones'],
 ['office_worker','Dân Văn Phòng','D',800,'office','#667985','tie'],
 ['bear_pajamas','Pijama Gấu','C',1500,'comedy','#ddb68f','sleep_cap'],
 ['beach_holiday','Du Lịch Biển','C',1800,'summer','#e7b061','straw_hat'],
 ['street_racer','Tay Đua Tốc Độ','B',5500,'racing','#d84e49','racing_helmet'],
 ['western_cowboy','Cao Bồi Miền Tây','B',6000,'western','#b67842','cowboy_hat'],
 ['street_fighter','Võ Sĩ Đường Phố','B',6000,'action','#aa4744','boxing_wraps'],
 ['forest_hunter','Thợ Săn Rừng','B',6500,'adventure','#4f885d','forest_hood'],
 ['pirate_captain','Thuyền Trưởng Hải Tặc','B',7000,'pirate','#88513d','tricorn_hat'],
 ['fire_mage','Pháp Sư Hỏa Diệm','A',11000,'fantasy','#d94938','wizard_hat'],
 ['neon_guard','Cảnh Vệ Neon','A',11500,'scifi','#4e7fa9','tech_visor'],
 ['shadow_agent','Đặc Vụ Đêm','A',12000,'spy','#292f3e','sunglasses'],
 ['alchemist','Nhà Giả Kim','A',13000,'alchemy','#b79555','alchemy_goggles'],
 ['space_pilot','Phi Công Vũ Trụ','A',14000,'space','#c8e2e7','space_helmet'],
 ['dark_noble','Quý Tộc Bóng Đêm','S',20000,'gothic','#61446e','high_collar'],
 ['royal_knight','Hiệp Sĩ Hoàng Gia','S',22000,'knight','#d4b55f','knight_helmet'],
 ['hacker_neon','Hacker Neon','S',24000,'cyberpunk','#36d9c4','visor'],
 ['robot_gentleman','Robot Quý Ông','S',25000,'robot','#98b8c9','top_hat'],
 ['hologram_idol','Idol Hologram','S',28000,'music','#b783e8','holo_crown'],
 ['casino_boss','Ông Trùm Sòng Bài','S',30000,'casino','#165d48','gold_chain']
];
const SKINS=OUTFITS.map(([id,name,rank,price,style,color,accessory])=>({id,name,rank,price,style,color,accessory,compatibleSpecies:['cat','dog','pig','rabbit']}));
const SLOT_PRICES={2:2000,3:8000,4:20000,5:50000};
const skillById=new Map(SKILLS.map(s=>[s.id,s]));
const skinById=new Map(SKINS.map(s=>[s.id,s]));
function findItem(type,id){return type==='skill'?skillById.get(id):type==='skin'?skinById.get(id):null}
function publicCatalog(){return {version:9,currency:'coins',skills:SKILLS,skins:SKINS,slotPrices:SLOT_PRICES}}
if(skillById.size!==SKILLS.length||skinById.size!==SKINS.length)throw Error('Duplicate catalog IDs');
module.exports={SKILLS,SKINS,SLOT_PRICES,findItem,publicCatalog,skillById,skinById};
