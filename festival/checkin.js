(()=>{'use strict';
 const $=s=>document.querySelector(s),login=$('#login'),scanner=$('#scanner'),event=$('#event'),video=$('#video'),canvas=$('#canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 let auth='',stream=null,running=false,blocked=false,busy=false,pending=null,lastFrame=0;
 function message(t){$('#message').textContent=t;}
 function result(state,title,detail){$('#result').dataset.state=state;$('#result-title').textContent=title;$('#result-detail').textContent=detail||'';}
 function controls(){event.disabled=blocked||busy;$('#photo').disabled=blocked||busy||!event.value;$('#manual').disabled=blocked||busy||!event.value;$('#start').disabled=blocked||busy||!event.value;$('#logout').disabled=busy;$('#retry').disabled=busy;}
 async function api(data){
  const endpoint=window.FESTIVAL_CONFIG?.endpoint;if(!endpoint||!/^https:\/\/script.google.com\/macros\/s\/[^/]+\/exec$/.test(endpoint))throw Error('驗票連線未設定，請聯絡負責人。');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),40000);
  try{const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(data),signal:controller.signal,credentials:'omit',cache:'no-store',redirect:'follow'});if(!response.ok)throw Error('驗票服務暫時未能連線。');const r=await response.json();if(!r||typeof r.ok!=='boolean')throw Error('驗票服務回應不完整。');return r;}finally{clearTimeout(timer);}
 }
 function stop(){running=false;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;$('#stop').hidden=true;$('#camera-hint').textContent='相機已關閉。';}
 function uuid(){if(window.crypto?.randomUUID)return crypto.randomUUID();const b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);}
 async function verify(raw){
  if(busy||blocked)return;if(!event.value){message('請先選擇場次。');return;}
  blocked=true;stop();pending={action:'admissionScan',auth,event:event.value,qr:String(raw).trim(),requestId:uuid()};await sendPending();
 }
 async function sendPending(){
  if(!pending||busy)return;busy=true;controls();$('#next').hidden=true;$('#retry').hidden=true;result('WAIT','核對中，請稍候','暫時不可放行。');
  try{
   const r=await api(pending);if(!['ACCEPTED','ALREADY','INVALID','TEST','WRONG_EVENT','UNCONFIRMED'].includes(r.code)){throw Error(r.message||'未能確認驗票結果。');}
   const green=r.ok===true&&r.code==='ACCEPTED';const title=green?'✓ 准予入場':r.code==='ALREADY'?'✕ 已入場':r.code==='WRONG_EVENT'?'✕ 場次不符':r.code==='TEST'?'✕ 測試票':'✕ 不可入場';
   result(r.code,title,[r.message,r.participant?'姓名：'+r.participant:'',r.ticketId?'票號：'+r.ticketId:'',r.eventName?'場次：'+r.eventName:'',r.checkedInHKT?'入場時間（香港）：'+r.checkedInHKT:''].filter(Boolean).join('\n'));
   if(green&&navigator.vibrate)navigator.vibrate(120);pending=null;$('#next').hidden=false;$('#result').focus();
  }catch(e){result('ERROR','未能確認，暫勿放行','連線或登入可能中斷。請重查剛才一票；不要直接當作驗票成功。'+(e.name==='AbortError'?'':String(e.message||'')));$('#retry').hidden=false;$('#next').hidden=false;}
  finally{busy=false;controls();}
 }
 function decode(image,w,h){const scale=Math.min(1,1280/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));ctx.drawImage(image,0,0,canvas.width,canvas.height);const data=ctx.getImageData(0,0,canvas.width,canvas.height);return window.jsQR(data.data,data.width,data.height,{inversionAttempts:'attemptBoth'});}
 function frame(now){if(!running)return;if(now-lastFrame>300&&video.readyState>=2&&!busy&&!blocked){lastFrame=now;try{const code=decode(video,video.videoWidth,video.videoHeight);if(code){verify(code.data);return;}}catch(e){message('未能讀取相機影像，可改用拍攝QR圖片。');stop();return;}}requestAnimationFrame(frame);}
 async function start(){if(blocked||busy||!event.value)return;try{if(!navigator.mediaDevices?.getUserMedia)throw Error('此瀏覽器未能開啟相機。');stop();stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});video.srcObject=stream;await video.play();running=true;$('#stop').hidden=false;$('#camera-hint').textContent='將整個 QR 放入畫面，掃到即驗票。';requestAnimationFrame(frame);}catch(e){stop();message('未能開啟相機，請允許相機權限，或使用下方「拍攝或選取QR圖片」。');}}
 login.addEventListener('submit',async e=>{e.preventDefault();const button=login.querySelector('button');button.disabled=true;message('登入中…');try{const r=await api({action:'admissionLogin',username:login.elements.username.value,key:login.elements.key.value});if(!r.ok)throw Error(r.message);auth=r.login.token;login.elements.key.value='';$('#staff-name').textContent='職員：'+r.login.username;event.replaceChildren(new Option('請先選場次',''));for(const item of r.events)event.add(new Option(item.date+' · '+item.time+' · '+item.name,item.sku));login.hidden=true;scanner.hidden=false;message('登入成功，請選擇入場場次。');controls();}catch(e){message(e.message||'登入未完成。');}finally{button.disabled=false;}});
 $('#logout').addEventListener('click',async()=>{if(busy)return;stop();const token=auth;auth='';blocked=false;pending=null;scanner.hidden=true;login.hidden=false;login.reset();result('','尚未驗票','');try{await api({action:'admissionLogout',auth:token});}catch(e){}message('已登出。');});
 event.addEventListener('change',()=>{stop();message(event.value?'目前場次：'+event.selectedOptions[0].textContent:'請選擇場次。');controls();});
 $('#start').addEventListener('click',start);$('#stop').addEventListener('click',stop);$('#retry').addEventListener('click',sendPending);
 $('#next').addEventListener('click',()=>{if(busy)return;pending=null;blocked=false;$('#next').hidden=true;$('#retry').hidden=true;$('#qr-text').value='';$('#photo').value='';result('','尚未驗票','');controls();start();});
 $('#manual').addEventListener('click',()=>verify($('#qr-text').value));
 $('#photo').addEventListener('change',async e=>{const file=e.target.files[0];if(!file||busy||blocked)return;if(!event.value){message('請先選場次。');return;}stop();if(file.size>15*1024*1024){message('圖片太大，請選15MB以下圖片。');return;}const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const code=decode(img,img.naturalWidth,img.naturalHeight);if(code)await verify(code.data);else message('未讀到QR，請拍清楚整個QR再試。');}catch(e){message('未能讀取圖片，請改用JPG或PNG。');}finally{URL.revokeObjectURL(url);e.target.value='';}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);controls();
})();
