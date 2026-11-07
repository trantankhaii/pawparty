
(() => {
'use strict';
const button=document.getElementById('rewardAd');
const notice=document.getElementById('rewardAdNotice');
if(!button||!notice)return;
let loaded=false,locked=false,armed=null,adTimer=null,restoreMusic=false;
const tell=message=>{notice.textContent=message};
function reset(){
 clearTimeout(adTimer);locked=false;armed=null;
 button.disabled=false;button.textContent='Xem quảng cáo · +1.000 xu';
}
async function claim(ticket){
 try{
  const result=await window.PawOnlineAuth.request('ads/claim',{ticket});
  document.getElementById('coins').textContent=result.coins.toLocaleString('vi-VN');
  tell('Đã cộng 1.000 xu.');
 }catch(error){tell(error.message)}
 finally{reset()}
}
button.onclick=async()=>{
 if(armed){
  const show=armed;armed=null;button.disabled=true;tell('');show();return;
 }
 if(!loaded||locked)return;
 locked=true;button.disabled=true;tell('Đang tìm quảng cáo…');
 try{
  await window.PawOnlineAuth.ensure();
  const {ticket}=await window.PawOnlineAuth.request('ads/begin',{});
  let viewed=false;
  adTimer=setTimeout(()=>{if(!viewed){reset();tell('Hiện chưa có quảng cáo.')}},20000);
  window.adBreak({
   type:'reward',name:'pawparty-coins',
   beforeReward(show){
    clearTimeout(adTimer);armed=show;button.disabled=false;button.textContent='Xem ngay · +1.000 xu';
    tell('Xem hết quảng cáo để nhận xu. Bạn có thể bỏ qua và tiếp tục chơi.');
    adTimer=setTimeout(reset,90000);
   },
   beforeAd(){clearTimeout(adTimer);restoreMusic=!!window.PawAudio?.musicEnabled?.();if(restoreMusic)window.PawAudio.setMusic(false)},
   afterAd(){if(restoreMusic){restoreMusic=false;window.PawAudio?.setMusic?.(true)}},
   adViewed(){viewed=true;clearTimeout(adTimer);void claim(ticket)},
   adDismissed(){tell('Đã bỏ qua quảng cáo.');reset()},
   adBreakDone(){if(!viewed&&locked&&!armed){tell('Hiện chưa có quảng cáo.');reset()}}
  });
 }catch(error){tell(error.message);reset()}
};
fetch('/api/ads/config',{cache:'no-store'}).then(response=>response.json()).then(config=>{
 if(!config.enabled||!/^ca-pub-\d{16}$/.test(config.client))return;
 window.adsbygoogle=window.adsbygoogle||[];
 window.adBreak=window.adConfig=options=>window.adsbygoogle.push(options);
 const script=document.createElement('script');
 script.async=true;script.crossOrigin='anonymous';script.dataset.adClient=config.client;script.dataset.adFrequencyHint='60s';
 script.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+config.client;
 script.onload=()=>{
  loaded=true;button.hidden=false;
  window.adConfig({preloadAdBreaks:'on'});
 };
 document.head.append(script);
}).catch(()=>{});
})();

