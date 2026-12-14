// Mindunguis 2.2 | Guerras Tribales ES | Para revisión de Soporte
// Ejecutar manualmente en la confirmación. Solo lectura. Sin almacenamiento.
// Una consulta GET a la ficha del destino por clic en "Ver órdenes".
// No selecciona botones del juego ni modifica o envía órdenes.
(function mindunguis(){
  'use strict';
  const page = document.querySelector('#content_value');
  const server = document.querySelector('#serverTime');
  const rows = [...(page?.querySelectorAll('tr') || [])];
  const field = label => rows.find(r => label.test(r.cells[0]?.textContent.trim() || ''))?.cells[1];
  const arrival = field(/^Llegada\s*:?$/i);
  const target = field(/^Destino\s*:?$/i);
  const coords = target?.textContent.match(/\d{1,3}\|\d{1,3}/)?.[0];
  const villageLink = target?.querySelector('a[href*="screen=info_village"]');
  const id = (villageLink && new URL(villageLink.href).searchParams.get('id')) ||
    target?.querySelector('[data-id]')?.dataset.id ||
    page?.querySelector('input[name="target"]')?.value;
  if (!arrival || !server || !coords) {
    alert('No se reconoce la confirmación de ataque, el destino o el reloj del servidor.');
    return;
  }
  document.getElementById('mindunguis2')?.remove();
  const host = document.createElement('div');
  host.id = 'mindunguis2';
  arrival.append(host);
  const box = host.attachShadow({mode:'open'});
  box.innerHTML = `
  <style>
  *{box-sizing:border-box}
  section{margin:5px 0;width:376px;display:grid;grid-template-columns:134px 1fr;
    color:#432b13;background:#fff3d4;border:1px solid #b39257;font:12px Arial,sans-serif;text-align:left}
  aside{padding:9px 8px;border-right:1px solid #cdb37b;align-self:stretch;display:flex;flex-direction:column;justify-content:center}
  small{font:bold 10px Arial;letter-spacing:1px;color:#79532b}
  time{font:bold 15px monospace;white-space:nowrap;display:block;margin:2px 0 4px}
  strong{font:bold 32px monospace;color:#a33c06}
  em{font:12px monospace}
  i{display:block;height:5px;background:#d6c6a9;overflow:hidden;border-radius:2px}
  u{display:block;background:#e67b13;height:100%;transform-origin:left;transform:scaleX(0)}
  article{min-width:0;padding:6px 8px}
  header,div{display:flex;align-items:center;justify-content:space-between;gap:4px}
  header{font-weight:bold;padding-bottom:4px}
  button{font:bold 11px Arial;background:#70451f;color:white;border:1px solid #4d3016;border-radius:3px;padding:3px 6px;cursor:pointer}
  main{max-height:102px;overflow:auto}
  div{border-top:1px solid #e6d3ac;padding:3px 0}
  span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  b{font:12px monospace;white-space:nowrap}
  footer{color:#785529;font:11px Arial;line-height:1.3}
  </style>
  <section><aside><small>TU IMPACTO</small>
  <time><span>--:--:</span><strong>--</strong><em></em></time><i><u></u></i><small style="margin-top:7px">SI ENVÍAS AHORA</small><output style="font:12px Arial;color:#793208;margin-top:3px"></output></aside>
  <article><header><label></label><button type="button">Ver órdenes</button></header>
  <main></main><footer>Consulta tus ataques y los compartidos al mismo pueblo.</footer></article></section>`;
  const get = s => box.querySelector(s);
  get('label').textContent = 'Impactos · '+coords;
  const hhmm=get('time span'), sec=get('strong'), ms=get('em'), fill=get('u');
  const list=get('main'), note=get('footer'), button=get('button');
  const impact=get('output');
  function seconds(text){
    const m=text?.match(/(\d+):(\d\d):(\d\d)/);
    return m ? +m[1]*3600 + +m[2]*60 + +m[3] : NaN;
  }
  function display(n){
    if (!Number.isFinite(n)) return '—';
    const day=Math.floor(n/86400);
    return (day===1?'Mañ. ':day>1?'+'+day+'d ':'')+
      [Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':');
  }
  const trip=seconds(field(/^Duración\s*:?$/i)?.textContent);
  let orders=[], last=-1, prev='', edge=0;
  function tick(t){
    if (!host.isConnected) return;
    const native=Array.from(arrival.childNodes).filter(node=>node!==host).map(node=>node.textContent).join(' ');
    const match=native.match(/(\d{1,2}:\d{2}:\d{2})/);
    const total=seconds(server.textContent)+trip;
    const value=match ? match[1] : display(total).slice(-8);
    if (value!==prev) {
      if(prev) edge=t;
      prev=value;
      const date=native.match(/\d{1,2}\/\d{1,2}/)?.[0];
      impact.textContent=/mañana/i.test(native)?'Mañana':date || (/hoy/i.test(native)?'Hoy':
        total>=172800?'En '+Math.floor(total/86400)+' días':total>=86400?'Mañana':Number.isFinite(total)?'Hoy':'');
      hhmm.textContent=value==='—'?'--:--:':value.slice(0,-2);
      sec.textContent=value==='—'?'--':value.slice(-2);
    }
    let stamp;
    try { stamp=Number(window.Timing?.getCurrentServerTime?.()); } catch {}
    const timed=Number.isFinite(stamp) && stamp>1e11;
    const part=timed ? Math.floor(stamp%1000) : edge ? Math.min(999,Math.floor(t-edge)) : 0;
    ms.title='Fracción estimada del segundo de llegada';
    ms.textContent=timed && value!=='—' ? '.'+String(part).padStart(3,'0') : '';
    fill.style.transform='scaleX('+(part/1000)+')';
    if (Math.floor(t/250)!==last) {
      last=Math.floor(t/250);
      for(const o of orders){
        const n=Math.max(0,Math.ceil((o.end-t)/1000));
        o.clock.textContent=n ? o.when : 'Vencida';
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  function readOrders(doc){
    const unique=new Set(), found=[];
    for (const r of doc.querySelectorAll('#content_value tr')){
      const icon=r.querySelector('img[src*="/command/attack"],img[src*="/command/snob"],[data-command-type="attack"],img[src*="/unit/att.png"]');
      if(!icon || icon.closest('tr')!==r || r.closest('[hidden],.hidden') ||
         r.querySelector('img[src*="/command/return"],img[src*="/command/support"]')) continue;
      const timer=r.querySelector('.timer,[data-endtime],[data-end-time]');
      const text=(timer||r.cells[r.cells.length-1])?.textContent.trim() || '';
      const duration=text.match(/^(\d+):([0-5]\d):([0-5]\d)$/);
      const epoch=Number(timer?.dataset.endtime||timer?.dataset.endTime);
      const now=Number(window.Timing?.getCurrentServerTime?.());
      const left=epoch>1e9 && now>1e11 ? (epoch<1e11?epoch*1000:epoch)-now :
        duration ? (+duration[1]*3600 + +duration[2]*60 + +duration[3])*1000 : 0;
      if (!(left>0)) continue;
      const link=r.querySelector('a[href*="screen=info_command"]');
      const key=link && new URL(link.getAttribute('href'),location.href).searchParams.get('id');
      if(key && unique.has(key)) continue;
      if(key) unique.add(key);
      const player=r.querySelector('a[href*="screen=info_player"]')?.textContent.trim();
      const mine=player ? player===window.game_data?.player?.name : !!r.querySelector('.rename-icon,.quickedit[data-id]');
      const origin=r.querySelector('a[href*="screen=info_village"]')?.textContent.match(/\d+\|\d+/)?.[0];
      const name=(mine?'Tú':player||'Sin identificar')+(origin && origin!==coords?' · '+origin:'');
      const arrivalCell=Array.from(r.cells).find(c=>c!==r.cells[r.cells.length-1] && !c.contains(timer) && !c.contains(icon) && /\d{1,2}:\d\d:\d\d/.test(c.textContent));
      const raw=arrivalCell?.textContent.trim()||'';
      const clock=raw.match(/\d{1,2}:\d\d:\d\d(?:[.:]\d{3})?/);
      const when=clock ? (/mañana/i.test(raw)?'Mañ. ':raw.match(/\d{1,2}\/\d{1,2}/)?.[0]?.concat(' ')||'')+clock[0] :
        '≈'+display(seconds(server.textContent)+Math.round(left/1000));
      found.push({name,mine,when,end:performance.now()+left});
    }
    return found.sort((a,b)=>a.end-b.end);
  }
  button.onclick=async ()=>{
    if(!/^\d+$/.test(id||'')){note.textContent='No se reconoce el identificador del destino.';return;}
    button.disabled=true;
    note.textContent='Consultando la ficha…';
    try {
      const url=new URL('/game.php',location.origin);
      url.searchParams.set('screen','info_village');
      url.searchParams.set('id',id);
      const village=new URLSearchParams(location.search).get('village');
      if(village) url.searchParams.set('village',village);
      const response=await fetch(url,{mode:'same-origin',redirect:'error'});
      if(!response.ok) throw Error();
      const doc=new DOMParser().parseFromString(await response.text(),'text/html');
      if(!doc.querySelector('#content_value')?.textContent.includes(coords)) throw Error();
      orders=readOrders(doc);
      list.replaceChildren();
      for(const o of orders){
        const line=document.createElement('div'), label=document.createElement('span');
        label.textContent=label.title=o.name;
        label.style.color=o.mine?'#146443':'#28537d';
        o.clock=document.createElement('b');
        line.append(label,o.clock);
        list.append(line);
      }
      note.textContent=orders.length?'Hora de impacto · '+orders.length+' visibles · ≈ estimada':'Sin ataques reconocidos en la ficha.';
      button.textContent='Actualizar';
    } catch { note.textContent='No se pudo verificar la ficha. Lista sin actualizar.'; }
    finally {button.disabled=false;}
  };
})();
