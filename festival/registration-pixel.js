/* Uses existing Meta base code. Never includes names, contacts, coupon IDs, proof or order ID in event data. */
(() => {
 if(document.body.dataset.registrationPage!=='true')return;
 function once(kind,detail){
  if(typeof window.fbq!=='function'||!detail||!detail.orderId)return;
  const key='festival_pixel_'+kind+'_'+detail.orderId;
  try{if(sessionStorage.getItem(key)==='sent')return;}catch(_){}
  const ids=Array.isArray(detail.products)?detail.products.filter(x=>Object.prototype.hasOwnProperty.call(window.FESTIVAL_PROGRAMS||{},x)):[];
  const contents=ids.map(id=>({id,quantity:Math.max(1,Math.min(6,Number(detail.quantities?.[id])||1))}));
  const params={content_category:'CANTOPOP FEST 2026',content_ids:ids,contents,num_items:contents.reduce((n,x)=>n+x.quantity,0),currency:'HKD'};
  if(Number.isFinite(Number(detail.amount))&&Number(detail.amount)>0)params.value=Number(detail.amount);
  try{if(kind==='checkout')window.fbq('track','InitiateCheckout',params);else window.fbq('trackCustom','FestivalRegistrationSubmitted',params);try{sessionStorage.setItem(key,'sent')}catch(_){}}catch(_){}
 }
 window.addEventListener('festival:hold',e=>once('checkout',e.detail));
 window.addEventListener('festival:complete',e=>once('submitted',e.detail));
})();
