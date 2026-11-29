/* Real registration links; retains campaign attribution without putting form data in URLs. */
(() => {
 const keys=['utm_source','utm_medium','utm_campaign','utm_term','utm_content','fbclid','campaign_id','adset_id','ad_id'];
 const current=new URLSearchParams(location.search);if(keys.some(k=>k!=='fbclid'&&current.has(k)))keys.forEach(k=>{try{sessionStorage.removeItem('festival_'+k)}catch(_){}});
 keys.forEach(k=>{if(current.has(k))try{sessionStorage.setItem('festival_'+k,current.get(k).slice(0,300))}catch(_){}});
 function url(ticket){const dest=new URL('/festival/register.html',location.origin);if(ticket)dest.searchParams.set('ticket',ticket);keys.forEach(k=>{let value=current.get(k);if(!value)try{value=sessionStorage.getItem('festival_'+k)}catch(_){}if(value)dest.searchParams.set(k,value)});return dest.href;}
 document.querySelectorAll('[data-entry]').forEach(a=>{a.href=url(a.dataset.entry||'');});
 if(['#order-box','#purchase'].includes(location.hash))location.replace(url(''));
})();

