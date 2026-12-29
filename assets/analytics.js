;(() => {
  'use strict';
  const id = 'G-L0PZSQJP5N';
  const host = 'ateam1316-cpu.github.io';
  if (!location.pathname.startsWith('/south-island-guide/'))return;
  if (!/^G-[A-Z0-9]+$/.test(id) || location.hostname !== host || window.top !== window.self) return;
  const room = false;
  const en = document.documentElement.lang.startsWith('en');
  const route = document.querySelector('link[rel=canonical]') ? new URL(document.querySelector('link[rel=canonical]').href).pathname : location.pathname;
  const slug = route.slice(1).replace(/^en-|-en$/g,'');
  const tool = room ? (slug === 'en' || !slug ? 'furniture' : slug) : slug;
  const enabled = tool && !/^(index|privacy|terms)$|-hub$/.test(tool);
  const key = 'south-island-analytics-consent-v1';
  const tr = (zh,english) => en ? english : zh;
  const box = document.createElement('aside');
  box.id='usage-choice';box.style.cssText='box-sizing:border-box;max-width:960px;margin:12px auto;padding:8px 12px;text-align:center;line-height:1.5;font:14px/1.6 system-ui;color:#223445;background:#f1f5f8;border-radius:10px';
  const button = (txt,fn) => {
    const el=document.createElement('button');
    el.type='button';
    el.style.cssText='display:inline-block;width:auto;min-height:40px;margin:4px;padding:7px 12px;border:1px solid #93aabc;border-radius:8px;color:#164061;background:white;font:inherit';
    el.textContent=txt;
    el.onclick=fn;
    box.append(el);
  };
  let choice, active=false, used=false;
  try { choice=localStorage.getItem(key); } catch {return;}
  const blocked = navigator.globalPrivacyControl || navigator.doNotTrack==='1';
  const tag = function(){window.dataLayer.push(arguments)};
  function start(){
    if(active || blocked || choice!=='yes')return;
    active=true;
    window.dataLayer=window.dataLayer||[];
    tag('consent','default',{ad_storage:'denied',ad_personalization:'denied',ad_user_data:'denied',analytics_storage:'granted'});
    tag('js',new Date());
    tag('config',id,{send_page_view:true,allow_google_signals:false,allow_ad_personalization_signals:false,
      cookie_prefix:'south_island',cookie_path:'/south-island-guide/',cookie_domain:'none',cookie_expires:15552000,page_location:location.origin+route,
      page_referrer:'',page_title:document.querySelector('meta[property="og:title"]')?.content || slug || host});
    const script=document.createElement('script');
    script.async=true;script.referrerPolicy='no-referrer';
    script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.append(script);
  }
  function stop(){
    active=false;
    window['ga-disable-'+id]=true;
    for(const c of document.cookie.split(';')){
      const n=c.trim().split('=')[0];
      if(/^south_island_ga($|_)/.test(n))document.cookie=n+'=; Max-Age=0; Path=/south-island-guide/; Secure';
    }
  }
  window.addEventListener('storage',e=>{if((e.key===key||!e.key)&&e.newValue!=='yes'){stop();choice='no';render()}});
  function choose(value){
    try{localStorage.setItem(key,value)}catch{return}
    choice=value;
    if(value==='yes'){window['ga-disable-'+id]=false;start()}else {stop();if(window.dataLayer){location.reload();return}}
    render();
  }
  function render(expand=false){
    box.replaceChildren();
    if(!expand && choice){
      document.body.append(box);
      button(tr('使用統計設定','Analytics settings')+' · '+(choice==='yes'?tr('開啟','On'):tr('關閉','Off')),()=>render(true));
      return;
    }
    (document.querySelector('main')||document.body).prepend(box);
    box.append(tr('允許 Google Analytics 以 Cookie 統計瀏覽、回訪與操作嗎？不傳送表單內容。拒絕不影響功能，可在頁尾變更。','Allow Google Analytics cookies to count views, repeat visits and tool use? No form values. Optional. Change anytime at the bottom.'));
    const link=document.createElement('a');
    link.href='https://policies.google.com/technologies/partner-sites';link.target='_blank';link.rel='noopener noreferrer';
    link.textContent=tr(' Google 資料說明',' Google privacy');
    const policy=document.createElement('a');policy.href='/south-island-guide/'+(en?'en/':'')+'about/';policy.textContent=tr(' 網站隱私政策',' Site privacy');box.append(policy);
    box.append(link,document.createElement('br'));
    button(tr('拒絕','Decline'),()=>choose('no'));
    button(tr('允許','Allow'),()=>choose('yes'));
    if(expand)box.scrollIntoView({block:'center'});
  }
  if(blocked){stop();return;}
  const allowed=new Set(['place_select','map_interaction','itinerary_add','itinerary_reorder','compare_select','filter_change']);
  window.natureAnalytics=(name,params={})=>{
    if(!active||choice!=='yes'||!allowed.has(name))return;
    const safe={site_id:'south_island',content_language:en?'en':'zh'};
    if(typeof params.place_id==='string'&&/^[an]\d{2,3}$|^f\d{2}$/.test(params.place_id))safe.place_id=params.place_id;
    if(typeof params.interaction==='string'&&/^[a-z_-]{1,30}$/.test(params.interaction))safe.interaction=params.interaction;
    tag('event',name,{...safe,send_to:id});
  };
  render();start();
})();
