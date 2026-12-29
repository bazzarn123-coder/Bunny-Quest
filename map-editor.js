(() => {
'use strict';
const KEY='bazworld-overworld-coordinates-v3-world-map';
const MAP_W=1193,MAP_H=9544;
const __mapEditorDiag=window.__bazMapDiag=window.__bazMapDiag||{tapSeq:0};
function markerDiagnostic(action,marker,reason){if(!marker)return;marker.dataset.mapDiagId=marker.dataset.mapDiagId||('editor-level-'+marker.dataset.mapIndex+'-'+Date.now());window.__bazMapDiag.record({kind:'map-editor-marker-'+action,listenerSource:'map-editor',markerId:marker.dataset.mapDiagId,levelIndex:marker.dataset.mapIndex,reason,disabled:!!marker.disabled,ariaDisabled:marker.getAttribute('aria-disabled'),pointerEvents:getComputedStyle(marker).pointerEvents,stack:new Error().stack});}
const defaults=[[620.36,9448.56],[835.1,9257.68],[363.87,9066.8],[829.14,8875.92],[399.66,8226.93],[835.1,8036.05],[369.83,7845.17],[763.52,7654.29],[381.76,7005.3],[596.5,6814.42],[843.45,6623.54],[899.52,6432.66],[456.92,5802.75],[806.47,5611.87],[372.22,5420.99],[769.49,5230.11],[484.36,4581.12],[820.78,4390.24],[376.99,4199.36],[694.33,4008.48],[381.76,3388.12],[769.49,3197.24],[368.64,3006.36],[759.94,2815.48],[699.1,2223.75],[675.24,2004.24],[391.3,1813.36],[675.24,1574.76],[423.52,1154.82],[843.45,983.03],[410.39,763.52],[736.08,591.73]];
const worldDefaults=[[238,8614],[238,7398],[238,6182],[238,4966],[238,3750],[238,2534],[238,1318],[596,191]];
let saved=null,scene=null,markers=[],worldPins=[],stars=[],selected=null,drag=null,editing=false,controls=null;
try{saved=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
function cloneDefaults(){return{levels:defaults.map(p=>p.slice()),worlds:worldDefaults.map(p=>p.slice())};}
function validPoint(p){return Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]);}
function layout(){const d=cloneDefaults();if(saved&&Array.isArray(saved.levels))saved.levels.forEach((p,i)=>{if(i<32&&validPoint(p))d.levels[i]=[Math.max(0,Math.min(MAP_W,p[0])),Math.max(0,Math.min(MAP_H,p[1]))];});if(saved&&Array.isArray(saved.worlds))saved.worlds.forEach((p,i)=>{if(i<8&&validPoint(p))d.worlds[i]=[Math.max(0,Math.min(MAP_W,p[0])),Math.max(0,Math.min(MAP_H,p[1]))];});return d;}
let coords=layout();
function setPosition(el,p){el.style.left=(p[0]/MAP_W*100)+'%';el.style.top=(p[1]/MAP_H*100)+'%';if(el.classList?.contains('map-level-marker'))markerDiagnostic('positioned',el,'setPosition called from '+(new Error().stack.split('\n')[2]||'unknown'));}
function pointFromEvent(e){const r=scene.getBoundingClientRect();return[Math.max(0,Math.min(MAP_W,(e.clientX-r.left)/r.width*MAP_W)),Math.max(0,Math.min(MAP_H,(e.clientY-r.top)/r.height*MAP_H))];}
function ensureControls(){
 if(controls)return;
 controls=document.createElement('div');controls.className='map-editor-controls';
 controls.innerHTML='<button type="button" id="map-edit-toggle">EDIT MAP</button><label>X <input id="map-edit-x" type="number" min="0" max="1193" step="1"></label><label>Y <input id="map-edit-y" type="number" min="0" max="9544" step="1"></label><button type="button" id="map-edit-save">SAVE</button><button type="button" id="map-edit-export">EXPORT COORDINATES</button><span class="map-editor-status" id="map-edit-status">Map positions are unchanged. Select EDIT MAP to move world and level pins.</span>';
 const panel=document.querySelector('#map-screen .map-panel');const close=document.querySelector('#map-close');panel.insertBefore(controls,close);
 controls.querySelector('#map-edit-toggle').addEventListener('click',toggle);
 controls.querySelector('#map-edit-save').addEventListener('click',save);
 controls.querySelector('#map-edit-export').addEventListener('click',exportData);
 controls.querySelector('#map-edit-x').addEventListener('change',()=>numericMove(0));
 controls.querySelector('#map-edit-y').addEventListener('change',()=>numericMove(1));
}
function status(s){const el=controls?.querySelector('#map-edit-status');if(el)el.textContent=s;}
function decorate(detail){
 scene=detail.scene;ensureControls();markers=[];scene.__bazMapCoordinates=coords.levels;window.__bazMapDiag.record({kind:'map-editor-rerender',listenerSource:'map-editor',markerCount:0,reason:'coordinate hit testing; level buttons are absent outside edit mode',stack:new Error().stack});
 scene.querySelectorAll('.map-completion-star,.map-ready-ring').forEach(s=>s.remove());
 stars=[];(scene.__levelAvailability||[]).forEach((available,i)=>{
  if(!available)return;
  const star=document.createElement('span');
  if(scene.__levelCompleted?.[i]){star.className='map-completion-star';star.textContent='★';}
  else{star.className='map-ready-ring';}
  star.setAttribute('aria-label',scene.__levelCompleted?.[i]?'Level '+(i+1)+' completed':'Level '+(i+1)+' ready to play');setPosition(star,coords.levels[i]);scene.appendChild(star);stars[i]=star;
 });
 worldPins.forEach(p=>p.remove());worldPins=[];
 coords.worlds.forEach((p,i)=>{const pin=document.createElement('button');pin.type='button';pin.className='map-world-marker';pin.textContent='WORLD '+(i+1);pin.dataset.worldIndex=String(i);pin.setAttribute('aria-label','World '+(i+1)+' map coordinate');setPosition(pin,p);pin.addEventListener('pointerdown',startDrag);pin.addEventListener('click',()=>select({type:'world',index:i,el:pin}));scene.appendChild(pin);worldPins.push(pin);});
 markers.forEach(m=>{markerDiagnostic('rebound',m,'decorate: add map-editor pointerdown and click listeners');m.addEventListener('pointerdown',startDrag);m.addEventListener('click',()=>{window.__bazMapDiag.record({kind:'map-editor-marker-click-handler',tapSeq:__mapEditorDiag.lastTapSeq??__mapEditorDiag.tapSeq,listenerSource:'map-editor',markerId:m.dataset.mapDiagId,levelIndex:m.dataset.mapIndex,editing,disabled:m.disabled,ariaDisabled:m.getAttribute('aria-disabled'),pointerEvents:getComputedStyle(m).pointerEvents});if(editing)select({type:'level',index:Number(m.dataset.mapIndex),el:m});});});
 applyMode();
}
function select(item){if(!editing)return;if(selected?.el)selected.el.classList.remove('map-editor-selected');selected=item;item.el.classList.add('map-editor-selected');const p=item.type==='level'?coords.levels[item.index]:coords.worlds[item.index];controls.querySelector('#map-edit-x').value=Math.round(p[0]);controls.querySelector('#map-edit-y').value=Math.round(p[1]);status((item.type==='world'?'World '+(item.index+1):'Level '+(item.index+1))+' selected · drag the pin or edit X/Y.');}
function startDrag(e){if(!editing)return;e.preventDefault();const el=e.currentTarget,type=el.classList.contains('map-world-marker')?'world':'level',index=Number(type==='world'?el.dataset.worldIndex:el.dataset.mapIndex);select({type,index,el});drag={pointerId:e.pointerId};el.setPointerCapture?.(e.pointerId);}
scene?.addEventListener('pointermove',()=>{});
function moveDrag(e){if(!editing||!drag||drag.pointerId!==e.pointerId||!selected)return;const p=pointFromEvent(e),arr=selected.type==='level'?coords.levels:coords.worlds;arr[selected.index]=p;setPosition(selected.el,p);if(selected.type==='level'&&stars[selected.index])setPosition(stars[selected.index],p);controls.querySelector('#map-edit-x').value=Math.round(p[0]);controls.querySelector('#map-edit-y').value=Math.round(p[1]);}
function endDrag(e){if(drag&&drag.pointerId===e.pointerId)drag=null;}
function numericMove(axis){if(!editing||!selected)return;const input=controls.querySelector(axis===0?'#map-edit-x':'#map-edit-y'),p=selected.type==='level'?coords.levels[selected.index]:coords.worlds[selected.index];p[axis]=Math.max(0,Math.min(axis===0?MAP_W:MAP_H,Number(input.value)||0));setPosition(selected.el,p);if(selected.type==='level'&&stars[selected.index])setPosition(stars[selected.index],p);status('Coordinate updated. Press SAVE to keep it.');}
function applyMode(){if(!scene)return;scene.classList.toggle('map-editing',editing);worldPins.forEach(p=>{p.hidden=!editing;});if(editing&&markers.length===0){markers=coords.levels.map((p,i)=>{const pin=document.createElement('button');pin.type='button';pin.className='map-editor-pin';pin.dataset.mapIndex=String(i);pin.setAttribute('aria-label','Edit level '+(i+1)+' position');pin.style.left=(p[0]/MAP_W*100)+'%';pin.style.top=(p[1]/MAP_H*100)+'%';pin.addEventListener('pointerdown',startDrag);scene.appendChild(pin);return pin;});}else if(!editing&&markers.length){markers.forEach(pin=>pin.remove());markers=[];}markers.forEach(m=>{m.hidden=false;m.disabled=false;m.style.pointerEvents='auto';});const b=controls?.querySelector('#map-edit-toggle');if(b){b.textContent=editing?'DONE EDITING':'EDIT MAP';b.classList.toggle('active',editing);}if(!editing&&selected?.el)selected.el.classList.remove('map-editor-selected');if(!editing){selected=null;drag=null;}}
function toggle(){editing=!editing;window.__bazMapEditing=editing;applyMode();status(editing?'Drag any level marker or WORLD pin. Use X/Y for exact coordinates.':'Map editing closed. Save before leaving if you changed positions.');}
function save(){try{localStorage.setItem(KEY,JSON.stringify(coords));saved=JSON.parse(JSON.stringify(coords));status('Saved all 40 map positions in this browser.');}catch(e){status('Could not save map coordinates in browser storage.');}}
function exportData(){const text=JSON.stringify({mapWidth:MAP_W,mapHeight:MAP_H,worlds:coords.worlds,levels:coords.levels},null,2);const area=document.createElement('textarea');area.value=text;area.style.cssText='width:100%;min-height:160px;margin-top:6px;font:11px monospace';controls.appendChild(area);area.focus();area.select();status('Coordinates exported below. Copy the JSON to make these positions part of the game source.');}
window.addEventListener('bazworld-map-rendered',e=>{decorate(e.detail);});
const existingScene=document.querySelector('#level-grid .map-grand-scene');
if(existingScene){const points=Array.from(existingScene.querySelectorAll('.map-level-marker')).map(m=>[parseFloat(m.style.left)*MAP_W/100,parseFloat(m.style.top)*MAP_H/100]);decorate({scene:existingScene,markerPoints:points});}
window.addEventListener('pointermove',moveDrag);window.addEventListener('pointerup',endDrag);window.addEventListener('pointercancel',endDrag);
})();