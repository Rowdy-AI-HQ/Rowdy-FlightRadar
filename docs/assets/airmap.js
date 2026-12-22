// Rowdy AirMap features (original Rowdy AI design).
// Detail panel, trail/route, worldwide zoom, airport panel, settings,
// playback date/time, bookmarks (Pensacola), search, nearest ATC.
(function(){
"use strict";
var api=window.ROWDY_RADAR&&window.ROWDY_RADAR._api; if(!api) return;
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function hav(a,b,c,d){var R=6371,p=Math.PI/180,x=Math.sin((c-a)*p/2),y=Math.sin((d-b)*p/2),h=x*x+Math.cos(a*p)*Math.cos(c*p)*y*y;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)));}
function fmt(n){return n==null||isNaN(n)?"—":Math.round(n).toLocaleString("en-US");}
var css=document.createElement("style");
css.textContent=[
".am-actions{position:sticky;bottom:0;display:grid;grid-template-columns:repeat(5,1fr);gap:6px;padding:10px 0 4px;background:linear-gradient(transparent,#fff 30%)}",
".am-actions button{border:0;border-radius:14px;padding:10px 2px;background:#0b1d33;color:#fff;font-weight:700;font-size:13px;cursor:pointer}",
".am-actions button span{display:block;font-size:18px}",
".am-actions button.on{background:#ffb400;color:#17202b}",
".am-progress{margin:8px 0 2px;font-size:13px;color:#445}",
".am-atc{display:flex;gap:8px;align-items:center;margin:10px 0;padding:10px;border-radius:14px;background:#eef4ff}",
".am-atc button{border:0;border-radius:999px;padding:9px 14px;background:#0b63ce;color:#fff;font-weight:800;cursor:pointer}",
".am-tool label{display:block;margin:12px 0 4px;font-weight:700}",
".am-tool select,.am-tool input[type=datetime-local],.am-tool input[type=search]{width:100%;padding:10px;border-radius:10px;border:1px solid #ccd;font:inherit;box-sizing:border-box}",
".am-tool input[type=range]{width:100%}",
".am-row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}",
".am-row button{border:0;border-radius:999px;padding:8px 12px;background:#0b1d33;color:#fff;font-weight:700;cursor:pointer}",
".am-row button.on{background:#ffb400;color:#17202b}",
".am-list{list-style:none;padding:0;margin:8px 0}.am-list li{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #e6eaf0}",
".am-list button{border:0;border-radius:999px;padding:6px 10px;background:#0b1d33;color:#fff;font-weight:700;cursor:pointer}",
".am-tabs{display:flex;gap:6px;flex-wrap:wrap}.am-tabs button{border:0;border-radius:999px;padding:7px 10px;background:#e8eef7;font-weight:700;cursor:pointer}.am-tabs button.on{background:#ffb400}",
".am-bookmark{position:absolute;left:12px;bottom:96px;z-index:6;border:0;border-radius:999px;padding:9px 13px;background:rgba(11,29,51,.92);color:#fff;font-weight:800;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.35)}"
].join("\n");
document.head.appendChild(css);
var AIRPORTS=[
["PNS","Pensacola, FL",30.473,-87.187],["ATL","Atlanta, GA",33.64,-84.43],["DFW","Dallas/Fort Worth, TX",32.9,-97.04],["ORD","Chicago, IL",41.97,-87.91],["DEN","Denver, CO",39.86,-104.67],["LAX","Los Angeles, CA",33.94,-118.41],["JFK","New York, NY",40.64,-73.78],["MIA","Miami, FL",25.79,-80.29],["SFO","San Francisco, CA",37.62,-122.38],["SEA","Seattle, WA",47.45,-122.31],["BOS","Boston, MA",42.36,-71.01],["IAH","Houston, TX",29.99,-95.34],["PHX","Phoenix, AZ",33.44,-112.07],["LAS","Las Vegas, NV",36.08,-115.15],["MCO","Orlando, FL",28.55,-81.31],["CLT","Charlotte, NC",35.21,-80.94],["EWR","Newark, NJ",40.69,-74.17],["MSP","Minneapolis, MN",44.88,-93.22],["DTW","Detroit, MI",42.21,-83.35],["SLC","Salt Lake City, UT",40.79,-111.98],["YYZ","Toronto, Canada",43.68,-79.63],["MEX","Mexico City, Mexico",19.44,-99.07],["GRU","Sao Paulo, Brazil",-23.44,-46.47],["EZE","Buenos Aires, Argentina",-34.82,-58.54],["LHR","London, UK",51.47,-0.45],["CDG","Paris, France",49.01,2.55],["FRA","Frankfurt, Germany",50.03,8.56],["MAD","Madrid, Spain",40.47,-3.57],["AMS","Amsterdam, Netherlands",52.31,4.76],["IST","Istanbul, Turkiye",41.28,28.75],["CAI","Cairo, Egypt",30.12,31.41],["LOS","Lagos, Nigeria",6.58,3.32],["NBO","Nairobi, Kenya",-1.32,36.93],["JNB","Johannesburg, South Africa",-26.14,28.24],["DXB","Dubai, UAE",25.25,55.36],["DEL","Delhi, India",28.57,77.1],["BOM","Mumbai, India",19.09,72.87],["BKK","Bangkok, Thailand",13.69,100.75],["SIN","Singapore",1.36,103.99],["HKG","Hong Kong",22.31,113.91],["PVG","Shanghai, China",31.14,121.81],["ICN","Seoul, South Korea",37.46,126.44],["HND","Tokyo, Japan",35.55,139.78],["SYD","Sydney, Australia",-33.95,151.18],["MEL","Melbourne, Australia",-37.67,144.84],["BNE","Brisbane, Australia",-27.38,153.12],["AKL","Auckland, New Zealand",-37.01,174.79],["PER","Perth, Australia",-31.94,115.97]];
function nearestAirport(lat,lon){var best=null,bd=1e18;AIRPORTS.forEach(function(a){var d=hav(lat,lon,a[2],a[3]);if(d<bd){bd=d;best=a;}});return {code:best[0],city:best[1],lat:best[2],lon:best[3],km:bd};}
var settings={mapType:"satellite",labels:true,brightness:100,night:"auto"};
try{Object.assign(settings,JSON.parse(localStorage.getItem("rowdy-airmap-settings")||"{}"));}catch(e){}
function saveSettings(){try{localStorage.setItem("rowdy-airmap-settings",JSON.stringify(settings));}catch(e){}}
var followId=null,is3d=false,routeCoords={},groundFlights=[],snapshots=[],playbackTimer=null;
function isNight(){if(settings.night==="night")return true;if(settings.night==="day")return false;var h=new Date().getHours();return h<6||h>=19;}
function applySettings(){
  var canvas=$(".maplibregl-canvas");
  if(canvas)canvas.style.filter="brightness("+(settings.brightness*(isNight()?0.72:1))+"%)"+(isNight()?" saturate(85%)":"");
  var map=api.map;
  if(map&&map.getStyle){try{map.getStyle().layers.forEach(function(l){if(l.type==="symbol")map.setLayoutProperty(l.id,"visibility",settings.labels?"visible":"none");});}catch(e){}}
  saveSettings();
}
function mapStyle(type){
  var tiles={satellite:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],streets:["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],dark:["https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png","https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"],light:["https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png","https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png"]};
  var layers=[{id:"base",type:"raster",source:"base"}];
  var sources={base:{type:"raster",tiles:tiles[type]||tiles.satellite,tileSize:256,attribution:type==="satellite"?"Esri, Maxar, Earthstar Geographics":"OpenStreetMap contributors, CARTO"}};
  if(type==="satellite"&&settings.labels){sources.labels={type:"raster",tiles:["https://a.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}.png"],tileSize:256};layers.push({id:"labels",type:"raster",source:"labels"});}
  return {version:8,sources:sources,layers:layers};
}
function setMapType(type){settings.mapType=type;var map=api.map;if(map&&map.setStyle){map.setStyle(mapStyle(type));map.once("style.load",function(){drawTrail();applySettings();});}applySettings();}
// Worldwide: one proxy query for all continent centers; worker dedupes by hex.
api.setLoadLive(function(orig){
  var proxy=((window.ROWDY_CONFIG||{}).ADSB_PROXY||(window.ROWDY_CONFIG||{}).adsbProxy||"https://rowdy-adsb.areturns13.workers.dev");
  if(!proxy)return orig();
  var url=proxy+"/v2/world?dist=250&centers="+encodeURIComponent(api.centers.map(function(c){return c.join(",");}).join(";"));
  return api.fetchJson(url).then(function(data){var seen={};var n=api.parseAdsb(data,seen);if(n>0){api.sourceName="worldwide proxy · "+api.centers.length+" centers · deduped by hex";return n;}return orig();}).catch(function(){return orig();});
});
// Render: keep ground planes for airport panel, show viewport planes first.
api.setRender(function(orig){
  var all=api.flights||[];
  groundFlights=all.filter(function(f){return f.ground||f.altFt===0;});
  var map=api.map,b=null;try{b=map&&map.getBounds&&map.getBounds();}catch(e){}
  var shown=all.filter(function(f){return !(f.ground||f.altFt===0)||f.id===api.selectedId;});
  if(b)shown.sort(function(x,y){var xi=b.contains([x.lon,x.lat])?0:1,yi=b.contains([y.lon,y.lat])?0:1;return xi-yi;});
  api.flights=shown;try{orig();}finally{api.flights=all;}
  if(followId&&api.selectedId===followId&&map){var f=api.flightById()[followId];if(f)map.jumpTo({center:[f.lon,f.lat]});}
  drawTrail();
});
function greatCircle(a,b,n){var pts=[],p=Math.PI/180;for(var i=0;i<=n;i++){var t=i/n;var lat=a[1]+(b[1]-a[1])*t;var lon=a[0]+(b[0]-a[0])*t;pts.push([lon,lat+Math.sin(t*Math.PI)*Math.min(8,Math.abs(b[0]-a[0])*0.08)*(b[1]>=a[1]?1:-1)*0]);}return pts;}
function drawTrail(){
  var map=api.map;if(!map||!map.getSource||(map.isStyleLoaded&&!map.isStyleLoaded()))return;
  var id=api.selectedId,f=id&&api.flightById()[id];
  var flown=[],remain=[];
  if(f){var trail=(api.trails[id]||[]).slice();var rc=routeCoords[id];
    if(rc&&rc.o)flown=greatCircle(rc.o,[f.lon,f.lat],24);
    trail.forEach(function(p){flown.push(p);});flown.push([f.lon,f.lat]);
    if(rc&&rc.d)remain=greatCircle([f.lon,f.lat],rc.d,24);
  }
  var data={type:"FeatureCollection",features:[
    {type:"Feature",properties:{kind:"flown"},geometry:{type:"LineString",coordinates:flown.length>1?flown:[]}},
    {type:"Feature",properties:{kind:"remain"},geometry:{type:"LineString",coordinates:remain.length>1?remain:[]}}]};
  if(map.getSource("trail")){map.getSource("trail").setData(data);}
  else{map.addSource("trail",{type:"geojson",data:data});
    map.addLayer({id:"trail-casing",type:"line",source:"trail",filter:["==",["get","kind"],"flown"],paint:{"line-color":"#ffffff","line-width":6,"line-opacity":0.85}});
    map.addLayer({id:"trail",type:"line",source:"trail",filter:["==",["get","kind"],"flown"],paint:{"line-color":"#ffb400","line-width":4,"line-opacity":0.98}});
    map.addLayer({id:"route-remain",type:"line",source:"trail",filter:["==",["get","kind"],"remain"],paint:{"line-color":"#35c4ff","line-width":3,"line-dasharray":[2,2],"line-opacity":0.95}});}
}
api.setDrawTrail(drawTrail);
var atcWin=null,atcMuted=false;
try{atcMuted=localStorage.getItem("rowdy-airmap-atc-muted")==="1";}catch(e){}
function atcUrl(ap){var icao=ap.code.length===3?"K"+ap.code:ap.code;return "https://www.liveatc.net/search/?icao="+icao;}
function playAtc(ap,btn){
  if(atcWin&&!atcWin.closed){atcWin.close();atcWin=null;if(btn)btn.textContent="▶ ATC "+ap.code;return;}
  try{atcWin=window.open(atcUrl(ap),"rowdy-atc","width=520,height=640");}catch(e){atcWin=null;} if(!atcWin){try{atcWin=window.open(atcUrl(ap),"_blank");}catch(e){}}
  if(btn)btn.textContent=atcWin?"⏸ Pause ATC":"▶ Open LiveATC";
}
function updateProgress(f){
  var el=$(".am-progress");if(!el||!f)return;var rc=routeCoords[f.id];
  if(!rc||!rc.o||!rc.d){el.innerHTML="Route progress updates when route data loads. Amber line = flown trail, blue dashed = remaining route.";return;}
  var flown=hav(rc.o[1],rc.o[0],f.lat,f.lon),remain=hav(f.lat,f.lon,rc.d[1],rc.d[0]),total=flown+remain,pct=total?Math.round(flown/total*100):0;
  var eta=f.speedKt>50?Math.round(remain/1.852/f.speedKt*60):null;
  el.innerHTML="<b>"+pct+"% flown</b> · "+fmt(flown)+" km flown · "+fmt(remain)+" km to go"+(eta?" · ~"+eta+" min at current speed":"");
  var detail=api.detailEl();$$("*",detail).forEach(function(n){if(n.style&&/%$/.test(n.style.width||""))n.style.width=pct+"%";});
}
function enhanceDetail(f){
  var detail=api.detailEl();if(!detail||!f)return;
  if($(".am-actions",detail))return;
  var ap=nearestAirport(f.lat,f.lon);
  var prog=document.createElement("div");prog.className="am-progress";prog.textContent="Loading route progress…";
  var atc=document.createElement("div");atc.className="am-atc";
  atc.innerHTML="<button type=button data-am-atc>▶ ATC "+esc(ap.code)+"</button><div><b>Nearest ATC: "+esc(ap.code)+"</b> "+esc(ap.city)+" · "+fmt(ap.km)+" km<br><a href=\""+atcUrl(ap)+"\" target=_blank rel=noopener>LiveATC link-out</a> <span>(embedding is restricted by LiveATC terms, so audio plays on their page)</span></div>";
  var more=document.createElement("div");more.className="am-more";more.hidden=true;
  more.innerHTML="<p><b>Aircraft:</b> "+esc(f.aircraft||f.type||"—")+" · <b>Registration:</b> "+esc(f.reg||"—")+"<br><b>Callsign:</b> "+esc(f.callsign||f.id)+" · <b>Altitude:</b> "+fmt(f.altFt)+" ft · <b>Speed:</b> "+fmt(f.speedKt)+" kt<br><b>Heading:</b> "+fmt(f.heading)+"° · <b>Position:</b> "+Number(f.lat).toFixed(3)+", "+Number(f.lon).toFixed(3)+"<br>Trail: amber line is the flown route estimate plus live positions seen by Rowdy AirMap; blue dashed line is the remaining route.</p>";
  var bar=document.createElement("div");bar.className="am-actions";
  bar.innerHTML="<button type=button data-am=\"3d\"><span>🧊</span>3D</button><button type=button data-am=\"route\"><span>🧭</span>Route</button><button type=button data-am=\"more\"><span>•••</span>More</button><button type=button data-am=\"follow\"><span>◎</span>Follow</button><button type=button data-am=\"share\"><span>↗</span>Share</button>";
  detail.appendChild(prog);detail.appendChild(atc);detail.appendChild(more);detail.appendChild(bar);
  var atcBtn=$("[data-am-atc]",atc);
  atcBtn.addEventListener("click",function(){playAtc(ap,atcBtn);});
  if(!atcMuted)playAtc(ap,atcBtn);
  bar.addEventListener("click",function(ev){
    var btn=ev.target.closest("[data-am]");if(!btn)return;var act=btn.getAttribute("data-am"),map=api.map;
    if(act==="3d"&&map){is3d=!is3d;btn.classList.toggle("on",is3d);map.easeTo({pitch:is3d?58:0,bearing:is3d?(f.heading||0):0,center:[f.lon,f.lat],zoom:Math.max(map.getZoom(),5),duration:900});}
    if(act==="route"&&map){var rc=routeCoords[f.id];if(rc&&rc.o&&rc.d&&window.maplibregl){var b=new maplibregl.LngLatBounds();[rc.o,rc.d,[f.lon,f.lat]].forEach(function(p){b.extend(p);});map.fitBounds(b,{padding:70,duration:900});}else map.flyTo({center:[f.lon,f.lat],zoom:5});drawTrail();}
    if(act==="more"){more.hidden=!more.hidden;btn.classList.toggle("on",!more.hidden);}
    if(act==="follow"){followId=followId===f.id?null:f.id;btn.classList.toggle("on",!!followId);btn.innerHTML="<span>◎</span>"+(followId?"Following":"Follow");if(followId&&map)map.flyTo({center:[f.lon,f.lat],zoom:Math.max(map.getZoom(),6)});}
    if(act==="share"){var url=location.origin+location.pathname+"?flight="+encodeURIComponent(f.callsign||f.id);var done=function(){btn.innerHTML="<span>✓</span>Copied";};if(navigator.share)navigator.share({title:"Rowdy AirMap "+(f.callsign||f.id),url:url}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(url).then(done);else prompt("Copy flight link",url);}
  });
  if(api.enrich){Promise.resolve(api.enrich(f)).then(function(info){
    var r=info&&(info.flightroute||info.route||info);var o=r&&(r.origin||r.from),d=r&&(r.destination||r.to);
    function coord(a){if(!a)return null;var lat=a.latitude!=null?a.latitude:a.lat,lon=a.longitude!=null?a.longitude:a.lon;return lat==null||lon==null?null:[Number(lon),Number(lat)];}
    if(o||d)routeCoords[f.id]={o:coord(o),d:coord(d)};
    if(f.reg){fetch("https://api.planespotters.net/pub/photos/reg/"+encodeURIComponent(f.reg)).then(function(r){return r.json();}).then(function(d){var ph=d&&d.photos&&d.photos[0];var img=detail.querySelector("img");if(ph&&img&&(!img.src||img.naturalWidth===0)){img.src=ph.thumbnail_large?ph.thumbnail_large.src:ph.thumbnail.src;img.alt=(f.callsign||f.id)+" photo via Planespotters";}}).catch(function(){});} updateProgress(f);drawTrail();
  }).catch(function(){});}
  if(f.reg){fetch("https://api.planespotters.net/pub/photos/reg/"+encodeURIComponent(f.reg)).then(function(r){return r.json();}).then(function(d){var ph=d&&d.photos&&d.photos[0];var img=detail.querySelector("img");if(ph&&img&&(!img.src||img.naturalWidth===0)){img.src=ph.thumbnail_large?ph.thumbnail_large.src:ph.thumbnail.src;img.alt=(f.callsign||f.id)+" photo via Planespotters";}}).catch(function(){});} updateProgress(f);drawTrail();
}
api.setSelect(function(orig,id,pan){var r=orig(id,pan);var f=api.flightById()[id];if(f)setTimeout(function(){enhanceDetail(f);},0);return r;});
function showTool(title,html){var p=$("[data-tool-panel]");if(!p)return null;p.hidden=false;p.innerHTML="<div class=am-tool><h3>"+esc(title)+"</h3>"+html+"</div>";return p;}
function flyTo(lat,lon,zoom){var map=api.map;if(map)map.flyTo({center:[lon,lat],zoom:zoom||9,duration:1100});}
function settingsPanel(){
  var p=showTool("⚙️ Settings","<label>Map type</label><select id=am-maptype>"+["satellite","streets","dark","light"].map(function(t){return "<option "+(settings.mapType===t?"selected":"")+">"+t+"</option>";}).join("")+"</select>"+
  "<label><input type=checkbox id=am-labels "+(settings.labels?"checked":"")+"> Map labels</label>"+
  "<label>Brightness <span id=am-bval>"+settings.brightness+"%</span></label><input type=range id=am-bright min=40 max=140 value="+settings.brightness+">"+
  "<label>Day / night</label><select id=am-night>"+["auto","day","night"].map(function(t){return "<option "+(settings.night===t?"selected":"")+">"+t+"</option>";}).join("")+"</select>"+
  "<label><input type=checkbox id=am-atc-auto "+(atcMuted?"":"checked")+"> Play nearest ATC when I click an airplane</label>"+
  "<div class=am-row><button id=am-world>🌍 Worldwide view</button><button id=am-pns>⭐ Pensacola</button></div><p>Settings save on this device. Desktop app uses the same settings.</p>");
  if(!p)return;
  $("#am-maptype",p).addEventListener("change",function(e){setMapType(e.target.value);});
  $("#am-labels",p).addEventListener("change",function(e){settings.labels=e.target.checked;if(settings.mapType==="satellite")setMapType("satellite");else applySettings();});
  $("#am-bright",p).addEventListener("input",function(e){settings.brightness=Number(e.target.value);$("#am-bval",p).textContent=settings.brightness+"%";applySettings();});
  $("#am-night",p).addEventListener("change",function(e){settings.night=e.target.value;applySettings();});
  $("#am-atc-auto",p).addEventListener("change",function(e){atcMuted=!e.target.checked;try{localStorage.setItem("rowdy-airmap-atc-muted",atcMuted?"1":"0");}catch(err){}});
  $("#am-world",p).addEventListener("click",function(){flyTo(24,12,2.1);});
  $("#am-pns",p).addEventListener("click",function(){flyTo(30.473,-87.187,10);});
}
function recordSnapshot(){var all=api.flights||[];if(!all.length)return;snapshots.push({at:Date.now(),flights:all.slice(0,2500).map(function(f){return {id:f.id,callsign:f.callsign,lat:f.lat,lon:f.lon,altFt:f.altFt,speedKt:f.speedKt,heading:f.heading,reg:f.reg,aircraft:f.aircraft||f.type,ground:!!f.ground};})});if(snapshots.length>180)snapshots.shift();try{localStorage.setItem("rowdy-airmap-last-snapshot",JSON.stringify(snapshots[snapshots.length-1]));}catch(e){}}
setInterval(recordSnapshot,20000);
function playbackPanel(){
  var now=new Date();now.setMinutes(now.getMinutes()-now.getTimezoneOffset());
  var p=showTool("⏯️ Playback","<label>Date & time</label><input type=datetime-local id=am-when value=\""+now.toISOString().slice(0,16)+"\">"+
  "<label>Speed</label><select id=am-speed><option value=1>1×</option><option value=4>4×</option><option value=16>16×</option></select>"+
  "<div class=am-row><button id=am-play>▶ Play</button><button id=am-pause>⏸ Pause</button><button id=am-live>● Back to live</button></div>"+
  "<p id=am-pb-note>Playback uses snapshots Rowdy AirMap records on this device every 20 seconds ("+snapshots.length+" saved this session). Pick a date/time, then Play.</p>");
  if(!p)return;
  $("#am-play",p).addEventListener("click",function(){
    if(!snapshots.length){$("#am-pb-note",p).textContent="No snapshots yet — leave AirMap open for 20 seconds, or go back to live.";return;}
    var target=new Date($("#am-when",p).value).getTime();var idx=0,bd=1e18;
    snapshots.forEach(function(s,i){var d=Math.abs(s.at-target);if(d<bd){bd=d;idx=i;}});
    api.setPlaying(false);clearInterval(playbackTimer);
    var step=function(){if(idx>=snapshots.length){clearInterval(playbackTimer);return;}api.flights=snapshots[idx].flights;api.render();$("#am-pb-note",p).textContent="Playing "+new Date(snapshots[idx].at).toLocaleString()+" · "+snapshots[idx].flights.length+" planes";idx++;};
    step();playbackTimer=setInterval(step,1000/Number($("#am-speed",p).value));
  });
  $("#am-pause",p).addEventListener("click",function(){clearInterval(playbackTimer);});
  $("#am-live",p).addEventListener("click",function(){clearInterval(playbackTimer);api.setPlaying(true);api.load();});
}
function flightRow(f,ap){return "<li><span><b>"+esc(f.callsign||f.id)+"</b> "+esc(f.aircraft||f.type||"")+" "+esc(f.reg||"")+"<br>"+fmt(f.altFt)+" ft · "+fmt(f.speedKt)+" kt · "+fmt(hav(ap[2],ap[3],f.lat,f.lon))+" km</span><button data-fly=\""+esc(f.id)+"\">View</button></li>";}
function airportPanel(code,tab){
  code=code||"PNS";tab=tab||"departures";
  var ap=AIRPORTS.filter(function(a){return a[0]===code;})[0]||AIRPORTS[0];
  var near=(api.flights||[]).filter(function(f){return hav(ap[2],ap[3],f.lat,f.lon)<160;});
  var ground=near.filter(function(f){return f.ground||f.altFt===0;});
  var air=near.filter(function(f){return !(f.ground||f.altFt===0);});
  function vr(f){return f.verticalRate||f.vrate||f.baroRate||0;}
  var deps=air.filter(function(f){return vr(f)>250||f.altFt<9000;}).sort(function(a,b){return hav(ap[2],ap[3],a.lat,a.lon)-hav(ap[2],ap[3],b.lat,b.lon);});
  var arrs=air.filter(function(f){return vr(f)<-250;}).sort(function(a,b){return hav(ap[2],ap[3],a.lat,a.lon)-hav(ap[2],ap[3],b.lat,b.lon);});
  var tabs=[["departures","Departures ("+deps.length+")"],["arrivals","Arrivals ("+arrs.length+")"],["ground","On ground ("+ground.length+")"],["weather","Weather"]];
  var body="";
  if(tab==="weather")body="<p id=am-wx>Loading weather…</p>";
  else{var list=tab==="arrivals"?arrs:tab==="ground"?ground:deps;body=list.length?"<ul class=am-list>"+list.slice(0,40).map(function(f){return flightRow(f,ap);}).join("")+"</ul>":"<p>No live planes in this list near "+esc(ap[0])+" right now. Ground list needs ADS-B ground reports in range.</p>";}
  var p=showTool("🛫 Airport — "+ap[0],"<label>Airport</label><select id=am-airport>"+AIRPORTS.map(function(a){return "<option value="+a[0]+(a[0]===code?" selected":"")+">"+a[0]+" — "+esc(a[1])+"</option>";}).join("")+"</select>"+
  "<div class=am-row><button id=am-ap-fly>Fly to "+ap[0]+"</button><button id=am-ap-atc>🎧 ATC "+ap[0]+"</button></div>"+
  "<div class=am-tabs>"+tabs.map(function(t){return "<button data-tab="+t[0]+(t[0]===tab?' class=on':'')+">"+t[1]+"</button>";}).join("")+"</div>"+body+
  "<p>Departures/arrivals are inferred from live ADS-B position, altitude and climb/descent near the airport — not an official schedule.</p>");
  if(!p)return;
  $("#am-airport",p).addEventListener("change",function(e){airportPanel(e.target.value,tab);});
  $("#am-ap-fly",p).addEventListener("click",function(){flyTo(ap[2],ap[3],10);});
  $("#am-ap-atc",p).addEventListener("click",function(e){playAtc({code:ap[0]},e.target);});
  $$("[data-tab]",p).forEach(function(b){b.addEventListener("click",function(){airportPanel(code,b.getAttribute("data-tab"));});});
  $$("[data-fly]",p).forEach(function(b){b.addEventListener("click",function(){api.select(b.getAttribute("data-fly"),true);});});
  if(tab==="weather"){fetch("https://api.open-meteo.com/v1/forecast?latitude="+ap[2]+"&longitude="+ap[3]+"&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code&wind_speed_unit=kn&temperature_unit=fahrenheit").then(function(r){return r.json();}).then(function(d){var c=d.current||{};var el=$("#am-wx",p);if(el)el.innerHTML="<b>"+esc(ap[0])+" weather now:</b> "+fmt(c.temperature_2m)+"°F · humidity "+fmt(c.relative_humidity_2m)+"% · wind "+fmt(c.wind_speed_10m)+" kt from "+fmt(c.wind_direction_10m)+"°<br>Source: Open-Meteo. Check official METAR/TAF before flying.";}).catch(function(){var el=$("#am-wx",p);if(el)el.textContent="Weather unavailable right now.";});}
}
function getBookmarks(){try{return JSON.parse(localStorage.getItem("rowdy-airmap-bookmarks"))||null;}catch(e){return null;}}
function bookmarksPanel(){
  var marks=getBookmarks()||[{name:"⭐ Pensacola (PNS)",lat:30.473,lon:-87.187,zoom:10},{name:"🌍 Worldwide",lat:24,lon:12,zoom:2.1},{name:"🇺🇸 United States",lat:39.5,lon:-98.35,zoom:4},{name:"🇬🇧 London (LHR)",lat:51.47,lon:-0.45,zoom:9},{name:"🇦🇺 Sydney (SYD)",lat:-33.95,lon:151.18,zoom:9}];
  var p=showTool("⭐ Bookmarks","<ul class=am-list>"+marks.map(function(m,i){return "<li><span>"+esc(m.name)+"</span><span><button data-go="+i+">Go</button> <button data-del="+i+">✕</button></span></li>";}).join("")+"</ul>"+
  "<div class=am-row><button id=am-add-mark>＋ Bookmark current view</button></div><p>Pensacola is your home bookmark. Bookmarks save on this device / desktop app.</p>");
  if(!p)return;
  function save(){try{localStorage.setItem("rowdy-airmap-bookmarks",JSON.stringify(marks));}catch(e){}}
  $$("[data-go]",p).forEach(function(b){b.addEventListener("click",function(){var m=marks[Number(b.getAttribute("data-go"))];flyTo(m.lat,m.lon,m.zoom);});});
  $$("[data-del]",p).forEach(function(b){b.addEventListener("click",function(){marks.splice(Number(b.getAttribute("data-del")),1);save();bookmarksPanel();});});
  $("#am-add-mark",p).addEventListener("click",function(){var map=api.map;if(!map)return;var c=map.getCenter();var name=prompt("Bookmark name","My place");if(!name)return;marks.push({name:name,lat:c.lat,lon:c.lng,zoom:map.getZoom()});save();bookmarksPanel();});
}
function searchPanel(){
  var p=showTool("🔎 Search","<label>Flight, aircraft, registration, airport or city</label><input type=search id=am-q placeholder=\"e.g. UAL123, N12345, PNS, Pensacola, London\"><ul class=am-list id=am-results></ul>");
  if(!p)return;var q=$("#am-q",p),out=$("#am-results",p);
  q.addEventListener("input",function(){
    var s=q.value.trim().toUpperCase();if(s.length<2){out.innerHTML="";return;}
    var flights=(api.flights||[]).filter(function(f){return ((f.callsign||"")+" "+(f.reg||"")+" "+(f.aircraft||f.type||"")).toUpperCase().indexOf(s)>=0;}).slice(0,20);
    var aps=AIRPORTS.filter(function(a){return (a[0]+" "+a[1]).toUpperCase().indexOf(s)>=0;}).slice(0,10);
    out.innerHTML=flights.map(function(f){return "<li><span>✈️ <b>"+esc(f.callsign||f.id)+"</b> "+esc(f.reg||"")+" "+esc(f.aircraft||f.type||"")+"</span><button data-flight=\""+esc(f.id)+"\">View</button></li>";}).join("")+
      aps.map(function(a){return "<li><span>🛫 <b>"+a[0]+"</b> "+esc(a[1])+"</span><button data-airport=\""+a[0]+"\">Airport</button></li>";}).join("")||"<li>No matches in live worldwide data yet.</li>";
    $$("[data-flight]",out).forEach(function(b){b.addEventListener("click",function(){api.select(b.getAttribute("data-flight"),true);});});
    $$("[data-airport]",out).forEach(function(b){b.addEventListener("click",function(){airportPanel(b.getAttribute("data-airport"));});});
  });q.focus();
}
api.setOpenTool(function(orig,name){if(name==="settings")return settingsPanel();if(name==="playback")return playbackPanel();return orig(name);});
function addToolbar(){
  var first=$("[data-tool='settings']");if(!first||$("[data-am-tool]"))return;var bar=first.parentElement;
  [["airport","🛫","Airports",function(){airportPanel("PNS");}],["bookmarks","⭐","Bookmarks",bookmarksPanel],["search","🔎","Search",searchPanel]].forEach(function(t){
    var b=document.createElement("button");b.type="button";b.setAttribute("data-am-tool",t[0]);b.innerHTML=t[1]+"<span>"+t[2]+"</span>";b.title=t[2];b.addEventListener("click",t[3]);bar.appendChild(b);
  });
  var host=$(".map-shell")||document.body;var chip=document.createElement("button");chip.type="button";chip.className="am-bookmark";chip.textContent="⭐ Pensacola";chip.title="Bookmark: Pensacola (PNS)";chip.addEventListener("click",function(){flyTo(30.473,-87.187,10);airportPanel("PNS");});host.appendChild(chip);
}
function init(){
  addToolbar();applySettings();setTimeout(function(){if(api.load)api.load();},300);
  var map=api.map;
  if(map){var goWorld=function(){try{map.jumpTo({center:[12,24],zoom:2.1});}catch(e){}};if(map.loaded&&map.loaded())goWorld();else if(map.once)map.once("load",goWorld);}
  if(settings.mapType!=="satellite")setTimeout(function(){setMapType(settings.mapType);},800);
  var wanted=new URLSearchParams(location.search).get("flight");
  if(wanted){var tries=0;var iv=setInterval(function(){tries++;var f=(api.flights||[]).filter(function(x){return (x.callsign||"").toUpperCase()===wanted.toUpperCase();})[0];if(f){clearInterval(iv);api.select(f.id,true);}else if(tries>30)clearInterval(iv);},1000);}
  if(window.rowdyDesktop&&window.rowdyDesktop.onMenu){window.rowdyDesktop.onMenu(function(action){
    if(action==="worldwide")flyTo(24,12,2.1);else if(action==="pensacola"){flyTo(30.473,-87.187,10);airportPanel("PNS");}
    else if(action==="settings")settingsPanel();else if(action==="bookmarks")bookmarksPanel();else if(action==="search")searchPanel();
    else if(action==="airport")airportPanel("PNS");else if(action==="playback")playbackPanel();
    else if(action==="atc"){var f=api.selectedId&&api.flightById()[api.selectedId];playAtc(f?nearestAirport(f.lat,f.lon):{code:"PNS"});}
    else if(action.indexOf("map:")===0)setMapType(action.slice(4));
  });}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.ROWDY_AIRMAP={settings:settings,airportPanel:airportPanel,bookmarksPanel:bookmarksPanel,searchPanel:searchPanel,settingsPanel:settingsPanel,playbackPanel:playbackPanel,nearestAirport:nearestAirport,drawTrail:drawTrail};
})();





/* Worldwide fallback: if /v2/world is unavailable on the deployed
   worker, query every continent center via /v2/lat/... and dedupe. */
(function(){
  var api=window.ROWDY_RADAR&&window.ROWDY_RADAR._api; if(!api||!api.setLoadLive) return;
  var proxy=((window.ROWDY_CONFIG||{}).ADSB_PROXY||"https://rowdy-adsb.areturns13.workers.dev");
  api.setLoadLive(function(orig){
    var seen={};
    var jobs=(api.centers||[]).map(function(c){
      return api.fetchJson(proxy+"/v2/lat/"+c[0]+"/lon/"+c[1]+"/dist/250")
        .then(function(d){return api.parseAdsb(d,seen);})
        .catch(function(){return 0;});
    });
    return Promise.all(jobs).then(function(ns){
      var n=ns.reduce(function(a,b){return a+b;},0);
      if(n>0){api.sourceName="worldwide proxy · "+api.centers.length+" centers · deduped by hex";return n;}
      return orig();
    });
  });
  if(api.load) setTimeout(function(){api.load();},400);
})();

/* Rowdy AirMap smart tracker (original): Listen live + honest panels.
   ATC audio is LiveATC link-out (nearest airport). No transcript or
   ACARS feed is connected, so those panels say so - never fake data. */
(function(){
  var css=document.createElement("style");
  css.textContent=".am-listen{display:block;width:100%;margin:10px 0;padding:13px;border:0;border-radius:14px;background:#ffb400;color:#17202b;font-weight:900;font-size:16px;cursor:pointer}.am-panel{margin:10px 0;padding:12px;border-radius:14px;background:#f4f7fb;color:#334}.am-panel h4{margin:0 0 6px;font-size:14px}.am-panel p{margin:0;font-size:13px;line-height:1.45}";
  document.head.appendChild(css);
  function enhance(){
    var detail=document.querySelector("[data-detail],.flight-detail,#detail,.detail-panel");
    if(!detail||detail.hidden||detail.querySelector(".am-listen")) return;
    if(!detail.textContent||detail.textContent.length<20) return;
    var box=document.createElement("div"); box.className="am-smart";
    box.innerHTML='<button type="button" class="am-listen">🎧 Listen live — nearest ATC (LiveATC)</button>'
      +'<section class="am-panel"><h4>📝 ATC transcript</h4><p>Unavailable — no real-time transcript source is connected to Rowdy AirMap yet. Listen live above for actual ATC audio; we do not generate fake transcripts.</p></section>'
      +'<section class="am-panel"><h4>📡 ACARS</h4><p>Unavailable — no ACARS feed is connected to Rowdy AirMap yet. Aircraft data shown here is live ADS-B only.</p></section>';
    var actions=detail.querySelector(".am-actions");
    if(actions) detail.insertBefore(box,actions); else detail.appendChild(box);
    box.querySelector(".am-listen").addEventListener("click",function(){
      var existing=detail.querySelector(".am-atc button, [data-atc] button");
      if(existing){existing.click();return;}
      window.open("https://www.liveatc.net/search/","rowdy-atc","width=900,height=700");
    });
  }
  new MutationObserver(enhance).observe(document.body,{childList:true,subtree:true});
  setInterval(enhance,2000); enhance();
})();

/* Honest Cloudflare status badge: green only when the rowdy-adsb
   Worker /health endpoint actually returns ok. Not Turnstile. */
(function(){
  var proxy=((window.ROWDY_CONFIG||{}).ADSB_PROXY||"https://rowdy-adsb.areturns13.workers.dev").replace(/\/$/,"");
  var a=document.createElement("a");
  a.href=proxy+"/health"; a.target="_blank"; a.rel="noopener";
  a.textContent="☁ Checking Cloudflare proxy…";
  a.style.cssText="position:fixed;right:12px;bottom:34px;z-index:20;padding:9px 13px;border-radius:999px;background:#fff;color:#334;font:800 13px system-ui;text-decoration:none;box-shadow:0 4px 18px rgba(0,0,0,.25);border:2px solid #ccd";
  document.body.appendChild(a);
  function check(){
    fetch(proxy+"/health",{cache:"no-store"}).then(function(r){return r.json();}).then(function(d){
      if(d&&d.ok){a.textContent="✓ Success — Cloudflare proxy live";a.style.background="#e8f8ee";a.style.color="#087f3f";a.style.borderColor="#22c55e";}
      else{a.textContent="⚠ Cloudflare proxy not ok";a.style.background="#fff4e5";a.style.color="#9a5b00";a.style.borderColor="#ffb400";}
    }).catch(function(){a.textContent="⚠ Cloudflare proxy unreachable";a.style.background="#fdecec";a.style.color="#b42318";a.style.borderColor="#f04438";});
  }
  check(); setInterval(check,60000);
})();

/* Original 3D preview, category filters, history (honest limits).
   Photo via ADSBdb/Planespotters when available; no fake paint,
   no fake history. Military/government/private shown only when the
   live data carries a category tag. */
(function(){
  var api=window.ROWDY_RADAR&&window.ROWDY_RADAR._api;
  function selected(){ if(!api) return null; var id=api.selectedId; return (api.flights||[]).find(function(f){return f.id===id;})||null; }
  function enhance(){
    var detail=document.querySelector("[data-flight-detail],.detail-drawer");
    if(!detail||detail.hidden||detail.querySelector(".am-history")) return;
    var f=selected(); if(!f) return;
    var q=encodeURIComponent((f.reg||f.callsign||"")+" aircraft history accidents");
    var cat=f.category||f.dbFlags||f.military||f.government||f.private;
    var box=document.createElement("div"); box.className="am-history";
    box.innerHTML='<section class="am-panel"><h4>🧊 3D model / preview</h4><p>Original Rowdy AirMap 3D preview: use the <b>3D</b> button below for pitched map view. Aircraft photo (airline colors) comes from ADSBdb / Planespotters when available — no fake paint is generated.</p></section>'
      +(cat?'<section class="am-panel"><h4>🏷️ Category</h4><p>'+String(cat).replace(/</g,"&lt;")+'</p></section>':'<section class="am-panel"><h4>🏷️ Military / government / private</h4><p>No category tag in the live data for this aircraft, so none is shown. Filters appear only when data tags exist.</p></section>')
      +'<section class="am-panel"><h4>🕘 Aircraft history / accidents</h4><p><a target="_blank" rel="noopener" href="https://www.google.com/search?q='+q+'">Search history &amp; accidents for '+(f.reg||f.callsign||"this aircraft")+'</a> (external search; Rowdy AirMap does not invent history).</p></section>'
      +'<section class="am-panel"><h4>📅 30-day history</h4><p>Honest limit: Rowdy AirMap has no 30-day archive feed connected. Playback shows snapshots recorded in this browser session only.</p></section>';
    var actions=detail.querySelector(".am-actions");
    if(actions) detail.insertBefore(box,actions); else detail.appendChild(box);
  }
  new MutationObserver(enhance).observe(document.body,{childList:true,subtree:true});
  setInterval(enhance,2500);
  // Category filter chips in toolbar (only act when tags exist)
  var bar=document.querySelector(".bottom-bar");
  if(bar&&!bar.querySelector(".am-cat")){
    ["Military","Government","Private"].forEach(function(name){
      var b=document.createElement("button"); b.className="am-cat"; b.innerHTML="🏷️<span>"+name+"</span>";
      b.title=name+" filter (only when live data tags exist)";
      b.addEventListener("click",function(){
        var flights=(api&&api.flights)||[];
        var tagged=flights.filter(function(f){return JSON.stringify(f).toLowerCase().indexOf(name.toLowerCase())>-1;});
        alert(tagged.length? name+": "+tagged.length+" tagged aircraft in live data." : name+": no category tags in current live data, so this filter cannot honestly show results yet.");
      });
      bar.appendChild(b);
    });
  }
})();

/* Airport info bottom sheet (original): photo credit, name/city,
   IATA/ICAO codes, elevation, local time + UTC offset, coordinates,
   close X, Listen live, departures/arrivals. Worldwide data subset;
   photo via Wikipedia when available, credited, never faked. */
(function(){
  var DATA={
   PNS:["Pensacola International Airport","Pensacola, FL","KPNS",121,"America/Chicago",30.473,-87.187],
   ATL:["Hartsfield-Jackson Atlanta International","Atlanta, GA","KATL",1026,"America/New_York",33.641,-84.428],
   JFK:["John F. Kennedy International","New York, NY","KJFK",13,"America/New_York",40.641,-73.778],
   LAX:["Los Angeles International","Los Angeles, CA","KLAX",125,"America/Los_Angeles",33.942,-118.408],
   ORD:["Chicago O'Hare International","Chicago, IL","KORD",672,"America/Chicago",41.974,-87.907],
   DFW:["Dallas/Fort Worth International","Dallas, TX","KDFW",607,"America/Chicago",32.900,-97.040],
   DEN:["Denver International","Denver, CO","KDEN",5431,"America/Denver",39.862,-104.673],
   MIA:["Miami International","Miami, FL","KMIA",8,"America/New_York",25.796,-80.290],
   LHR:["London Heathrow","London, UK","EGLL",83,"Europe/London",51.470,-0.454],
   CDG:["Paris Charles de Gaulle","Paris, France","LFPG",392,"Europe/Paris",49.010,2.548],
   FRA:["Frankfurt Airport","Frankfurt, Germany","EDDF",364,"Europe/Berlin",50.033,8.562],
   AMS:["Amsterdam Schiphol","Amsterdam, Netherlands","EHAM",-11,"Europe/Amsterdam",52.308,4.764],
   MAD:["Madrid-Barajas","Madrid, Spain","LEMD",2000,"Europe/Madrid",40.498,-3.568],
   DXB:["Dubai International","Dubai, UAE","OMDB",62,"Asia/Dubai",25.253,55.365],
   SIN:["Singapore Changi","Singapore","WSSS",22,"Asia/Singapore",1.364,103.992],
   HND:["Tokyo Haneda","Tokyo, Japan","RJTT",35,"Asia/Tokyo",35.549,139.780],
   SYD:["Sydney Kingsford Smith","Sydney, Australia","YSSY",21,"Australia/Sydney",-33.946,151.177],
   YYZ:["Toronto Pearson","Toronto, Canada","CYYZ",569,"America/Toronto",43.678,-79.632],
   MEX:["Mexico City International","Mexico City, Mexico","MMMX",7316,"America/Mexico_City",19.436,-99.072],
   GRU:["Sao Paulo/Guarulhos","Sao Paulo, Brazil","SBGR",2459,"America/Sao_Paulo",-23.436,-46.473],
   JNB:["O.R. Tambo International","Johannesburg, South Africa","FAOR",5558,"Africa/Johannesburg",-26.136,28.241],
   BOM:["Mumbai Chhatrapati Shivaji","Mumbai, India","VABB",39,"Asia/Kolkata",19.090,72.866],
   ICN:["Seoul Incheon","Seoul, South Korea","RKSI",23,"Asia/Seoul",37.460,126.441],
   PEK:["Beijing Capital","Beijing, China","ZBAA",116,"Asia/Shanghai",40.080,116.585]
  };
  function offset(tz){try{var p=new Intl.DateTimeFormat("en-US",{timeZone:tz,timeZoneName:"longOffset"}).formatToParts(new Date());var z=p.find(function(x){return x.type==="timeZoneName";});return z?z.value.replace("GMT","UTC"):"";}catch(e){return "";}}
  function localTime(tz){try{return new Intl.DateTimeFormat("en-US",{timeZone:tz,hour:"numeric",minute:"2-digit",weekday:"short",month:"short",day:"numeric"}).format(new Date());}catch(e){return "";}}
  window.ROWDY_AIRPORT_SHEET=function(code){
    var a=DATA[code]; if(!a) return;
    var old=document.querySelector(".am-sheet"); if(old) old.remove();
    var el=document.createElement("section"); el.className="am-sheet";
    el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:0;z-index:900;width:min(560px,100vw);max-height:86vh;overflow:auto;background:#fff;color:#17202b;border-radius:24px 24px 0 0;box-shadow:0 -12px 44px rgba(0,0,0,.35);font-family:system-ui";
    el.innerHTML='<div style="position:relative;height:190px;background:linear-gradient(135deg,#0b1d33,#1463a6)"><img alt="" style="width:100%;height:100%;object-fit:cover;display:none"><span class="am-credit" style="position:absolute;right:10px;bottom:8px;color:#fff;font-size:11px;text-shadow:0 1px 4px #000">Photo: loading…</span><button class="am-x" aria-label="Close" style="position:absolute;top:10px;right:10px;width:38px;height:38px;border:0;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;font-size:20px;cursor:pointer">×</button></div>'
      +'<div style="padding:18px 20px 24px"><h2 style="margin:0;font-size:24px">'+a[0]+'</h2><p style="margin:4px 0 14px;color:#567">'+a[1]+'</p>'
      +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'
      +'<div><b>Codes</b><br>IATA '+code+' · ICAO '+a[2]+'</div>'
      +'<div><b>Elevation</b><br>'+a[3].toLocaleString()+' ft</div>'
      +'<div><b>Local time</b><br>'+localTime(a[4])+'<br>'+offset(a[4])+'</div>'
      +'<div><b>Coordinates</b><br>'+a[5].toFixed(4)+', '+a[6].toFixed(4)+'</div></div>'
      +'<button class="am-listen2" style="display:block;width:100%;margin:16px 0;padding:13px;border:0;border-radius:14px;background:#ffb400;font-weight:900;font-size:16px;cursor:pointer">🎧 Listen live — '+code+' ATC (LiveATC)</button>'
      +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><section class="am-panel"><h4>🛫 Departures</h4><p>Open Airports panel for live departures inferred from ADS-B.</p></section><section class="am-panel"><h4>🛬 Arrivals</h4><p>Open Airports panel for live arrivals inferred from ADS-B.</p></section></div></div>';
    document.body.appendChild(el);
    el.querySelector(".am-x").addEventListener("click",function(){el.remove();});
    el.querySelector(".am-listen2").addEventListener("click",function(){window.open("https://www.liveatc.net/search/?icao="+a[2],"rowdy-atc","width=900,height=700");});
    fetch("https://en.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(a[0])).then(function(r){return r.json();}).then(function(d){
      var img=el.querySelector("img"),cr=el.querySelector(".am-credit");
      if(d&&d.thumbnail&&d.thumbnail.source){img.src=d.thumbnail.source;img.style.display="block";cr.textContent="Photo via Wikipedia";}
      else cr.textContent="Airport photo unavailable";
    }).catch(function(){el.querySelector(".am-credit").textContent="Airport photo unavailable";});
  };
  document.addEventListener("click",function(e){
    var m=e.target.closest&&e.target.closest(".airport-icon");
    if(m){var code=(m.textContent||"").trim().slice(0,3).toUpperCase(); if(DATA[code]) setTimeout(function(){window.ROWDY_AIRPORT_SHEET(code);},50);}
  },true);
})();

/* Happening now / Live ATC cards / bottom-sheet search / 3D follow
   (original). Emergency cards only from real squawk data in the live
   feed; no invented diversions. Frequency/transcript honest. */
(function(){
  var api=window.ROWDY_RADAR&&window.ROWDY_RADAR._api; if(!api) return;
  function sheet(title,html){
    var old=document.querySelector(".am-sheet"); if(old) old.remove();
    var el=document.createElement("section"); el.className="am-sheet";
    el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:0;z-index:900;width:min(560px,100vw);max-height:86vh;overflow:auto;background:#fff;color:#17202b;border-radius:24px 24px 0 0;box-shadow:0 -12px 44px rgba(0,0,0,.35);font-family:system-ui;padding:20px";
    el.innerHTML='<button class="am-x" aria-label="Close" style="float:right;width:38px;height:38px;border:0;border-radius:50%;background:#eef2f7;font-size:20px;cursor:pointer">×</button><h2 style="margin:0 0 12px">'+title+'</h2>'+html;
    document.body.appendChild(el);
    el.querySelector(".am-x").addEventListener("click",function(){el.remove();});
    return el;
  }
  function esc(s){return String(s||"").replace(/</g,"&lt;");}
  window.ROWDY_HAPPENING=function(){
    var flights=api.flights||[];
    var emerg=flights.filter(function(f){return ["7500","7600","7700"].indexOf(String(f.squawk))>-1;});
    var html='<h3>🚨 Happening now — ATC</h3>';
    html+=emerg.length?emerg.map(function(f){return '<section class="am-panel"><h4>'+esc(f.callsign)+' · squawk '+esc(f.squawk)+'</h4><p>'+esc(f.aircraft)+' · '+Math.round(f.altFt||0).toLocaleString()+' ft · real emergency squawk in live ADS-B data.</p></section>';}).join("")
      :'<section class="am-panel"><p>No emergency squawk (7500/7600/7700) aircraft in current live data. Diversions are only shown when real data tags them — none invented.</p></section>';
    html+='<h3>🎧 Live ATC</h3>'+[["PNS","Pensacola Tower","KPNS"],["ATL","Atlanta Tower","KATL"],["JFK","New York JFK Tower","KJFK"],["LAX","Los Angeles Tower","KLAX"],["LHR","London Heathrow Tower","EGLL"]].map(function(a){
      return '<section class="am-panel"><h4>'+a[1]+'</h4><p><a target="_blank" rel="noopener" href="https://www.liveatc.net/search/?icao='+a[2]+'">Listen live — '+a[0]+' tower (LiveATC)</a> · frequency listed on LiveATC.</p></section>';}).join("");
    html+='<h3>🔎 Search</h3><input class="am-q" type="search" placeholder="Callsign, registration, airport code" style="width:100%;padding:12px;border-radius:12px;border:1px solid #ccd"><div class="am-results"></div>';
    var el=sheet("Happening now",html);
    var q=el.querySelector(".am-q"),res=el.querySelector(".am-results");
    q.addEventListener("input",function(){
      var v=q.value.trim().toLowerCase(); if(v.length<2){res.innerHTML="";return;}
      var hits=flights.filter(function(f){return (f.callsign+" "+f.reg+" "+f.aircraft).toLowerCase().indexOf(v)>-1;}).slice(0,12);
      res.innerHTML=hits.map(function(f){return '<section class="am-panel"><h4>'+esc(f.callsign)+'</h4><p>'+esc(f.aircraft)+' · '+esc(f.reg)+' · '+Math.round(f.altFt||0).toLocaleString()+' ft</p></section>';}).join("")||'<p>No live matches.</p>';
    });
  };
  window.ROWDY_3D_FOLLOW=function(){
    var id=api.selectedId,f=(api.flights||[]).find(function(x){return x.id===id;});
    if(!f||!api.map){alert("Select a plane first, then 3D follow.");return;}
    api.map.easeTo({center:[f.lon,f.lat],zoom:8,pitch:60,bearing:f.heading||0,duration:1200});
    sheet("3D follow — "+esc(f.callsign),'<section class="am-panel"><h4>✈️ '+esc(f.callsign)+' · '+esc(f.aircraft)+'</h4><p>Pitched 3D follow view, heading '+Math.round(f.heading||0)+'°. Nearest ATC frequency is listed on LiveATC (link in detail Listen live).</p></section><section class="am-panel"><h4>📝 Transcript</h4><p>Unavailable — no real transcript source connected. No fake transcript.</p></section>');
  };
  var bar=document.querySelector(".bottom-bar");
  if(bar&&!bar.querySelector(".am-now")){
    var b=document.createElement("button"); b.className="am-now"; b.innerHTML="🔴<span>Happening now</span>";
    b.addEventListener("click",window.ROWDY_HAPPENING); bar.appendChild(b);
    var b2=document.createElement("button"); b2.className="am-3df"; b2.innerHTML="🧊<span>3D follow</span>";
    b2.addEventListener("click",window.ROWDY_3D_FOLLOW); bar.appendChild(b2);
  }
})();

/* Performance: pause refresh offscreen/hidden; MapLibre WebGL canvas
   renders map, DOM plane markers capped by zoom/viewport in flights.js. */
(function(){
  var api=window.ROWDY_RADAR&&window.ROWDY_RADAR._api; if(!api) return;
  document.addEventListener("visibilitychange",function(){
    if(api.setPlaying) api.setPlaying(!document.hidden);
    if(!document.hidden&&api.load) api.load();
  });
})();

/* Smooth priority: viewport-only fetch when zoomed in (single proxy
   center: adsb.lol/adsb.fi/adsb.one/airplanes.live/OpenSky failover
   in Worker), worldwide centers only at world zoom. */
(function(){
  var api=window.ROWDY_RADAR&&window.ROWDY_RADAR._api; if(!api||!api.map) return;
  var proxy=((window.ROWDY_CONFIG||{}).ADSB_PROXY||"https://rowdy-adsb.areturns13.workers.dev").replace(/\/$/,"");
  var last=0;
  function viewportFetch(){
    var map=api.map; if(!map||map.getZoom()<6) return;
    var now=Date.now(); if(now-last<15000) return; last=now;
    var c=map.getCenter();
    api.fetchJson(proxy+"/v2/lat/"+c.lat.toFixed(3)+"/lon/"+c.lng.toFixed(3)+"/dist/250").then(function(d){
      var p=api.parseAdsb(d);
      if(p&&p.length){api.flights=p; api.sourceName="viewport proxy · "+(d.source||"live"); api.render();}
    }).catch(function(){});
  }
  if(api.map.on) api.map.on("moveend",viewportFetch);
})();

/* ATC-to-text model: browser SpeechRecognition where supported.
   Honest limit: browsers cannot transcribe cross-origin LiveATC
   streams directly; this transcribes microphone audio (e.g. ATC
   playing nearby) only after user permission. Fallback labeled. */
(function(){
  var bar=document.querySelector(".bottom-bar"); if(!bar||bar.querySelector(".am-stt")) return;
  var b=document.createElement("button"); b.className="am-stt"; b.innerHTML="🎙️<span>ATC-to-text</span>";
  b.addEventListener("click",function(){
    var old=document.querySelector(".am-sheet"); if(old) old.remove();
    var el=document.createElement("section"); el.className="am-sheet";
    el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:0;z-index:900;width:min(560px,100vw);max-height:86vh;overflow:auto;background:#fff;color:#17202b;border-radius:24px 24px 0 0;box-shadow:0 -12px 44px rgba(0,0,0,.35);font-family:system-ui;padding:20px";
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    el.innerHTML='<button class="am-x" aria-label="Close" style="float:right;width:38px;height:38px;border:0;border-radius:50%;background:#eef2f7;font-size:20px;cursor:pointer">×</button><h2 style="margin:0 0 12px">📝 ATC-to-text</h2>'
      +(SR?'<p>Browser speech-to-text is supported here. Start Listen live ATC, then start transcription — it uses your microphone with permission, because browsers cannot transcribe cross-origin LiveATC audio directly.</p><button class="am-start" style="display:block;width:100%;padding:13px;border:0;border-radius:14px;background:#ffb400;font-weight:900;cursor:pointer">Start ATC-to-text</button><div class="am-transcript" style="margin-top:14px;line-height:1.6"></div>'
          :'<p>Unavailable in this browser — speech-to-text is not supported here. Listen live ATC audio still works; no fake transcript is shown.</p>');
    document.body.appendChild(el);
    el.querySelector(".am-x").addEventListener("click",function(){el.remove();});
    var start=el.querySelector(".am-start");
    if(start) start.addEventListener("click",function(){
      var rec=new SR(); rec.continuous=true; rec.interimResults=true; rec.lang="en-US";
      var out=el.querySelector(".am-transcript"); out.textContent="Listening…";
      rec.onresult=function(e){var t="";for(var i=0;i<e.results.length;i++)t+=e.results[i][0].transcript+" ";out.textContent=t;};
      rec.onerror=function(e){out.textContent="Speech-to-text error: "+e.error+" (honest fallback — no fake transcript).";};
      rec.start(); start.textContent="Listening… tap sheet × to close";
    });
  });
  bar.appendChild(b);
})();

/* Dark colored buttons; Listen live dark pill white text;
   Departures/Arrivals clickable live lists from real ADS-B. */
(function(){
  var css=document.createElement("style");
  css.textContent=".bottom-bar button{background:#0b1d33!important;color:#fff!important;border:1px solid #24507e!important;border-radius:14px!important;font-weight:800}.bottom-bar button:hover{background:#1463a6!important}.am-listen,.am-listen2{background:#0b1d33!important;color:#fff!important;border-radius:999px!important}.am-actions button{background:#0b1d33!important;color:#fff!important}.am-actions button.on{background:#ffb400!important;color:#17202b!important}.am-live-list{list-style:none;margin:8px 0;padding:0}.am-live-list button{display:block;width:100%;text-align:left;margin:6px 0;padding:10px;border:0;border-radius:12px;background:#0b1d33;color:#fff;font-weight:700;cursor:pointer}";
  document.head.appendChild(css);
  var api=window.ROWDY_RADAR&&window.ROWDY_RADAR._api;
  var proxy=((window.ROWDY_CONFIG||{}).ADSB_PROXY||"https://rowdy-adsb.areturns13.workers.dev").replace(/\/$/,"");
  function esc(s){return String(s||"").replace(/</g,"&lt;");}
  function enhance(){
    var sheet=document.querySelector(".am-sheet");
    if(!sheet||sheet.querySelector(".am-live-list")) return;
    var panels=sheet.querySelectorAll(".am-panel");
    var dep=null,arr=null;
    panels.forEach(function(p){if(/Departures/.test(p.textContent))dep=p;if(/Arrivals/.test(p.textContent))arr=p;});
    if(!dep||!arr) return;
    var m=sheet.textContent.match(/Coordinates\s*([\-0-9.]+),\s*([\-0-9.]+)/);
    if(!m) return;
    dep.innerHTML="<h4>🛫 Departures — live</h4><p>Loading live ADS-B…</p>";
    arr.innerHTML="<h4>🛬 Arrivals — live</h4><p>Loading live ADS-B…</p>";
    fetch(proxy+"/v2/lat/"+m[1]+"/lon/"+m[2]+"/dist/60").then(function(r){return r.json();}).then(function(d){
      var flights=api?api.parseAdsb(d):[];
      var deps=flights.filter(function(f){return (f.vRate||0)>300;}).slice(0,10);
      var arrs=flights.filter(function(f){return (f.vRate||0)<-300;}).slice(0,10);
      function list(el,title,items){
        el.innerHTML="<h4>"+title+"</h4>"+(items.length?'<ul class="am-live-list">'+items.map(function(f){return '<li><button data-id="'+esc(f.id)+'">'+esc(f.callsign)+' · '+esc(f.aircraft)+' · '+Math.round(f.altFt||0).toLocaleString()+' ft</button></li>';}).join("")+"</ul>":"<p>No live "+title.toLowerCase()+" in current ADS-B near this airport.</p>");
        el.querySelectorAll("button[data-id]").forEach(function(b){b.addEventListener("click",function(){if(api&&api.select)api.select(b.getAttribute("data-id"),true);sheet.remove();});});
      }
      list(dep,"🛫 Departures — live",deps);
      list(arr,"🛬 Arrivals — live",arrs);
    }).catch(function(){dep.innerHTML="<h4>🛫 Departures — live</h4><p>Live list unavailable right now.</p>";arr.innerHTML="<h4>🛬 Arrivals — live</h4><p>Live list unavailable right now.</p>";});
  }
  new MutationObserver(enhance).observe(document.body,{childList:true,subtree:true});
  setInterval(enhance,2000);
})();

/* In-site ATC audio player: try LiveATC stream inside Rowdy AirMap;
   if stream/terms block playback, labeled fallback link-out. */
(function(){
  document.addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest(".am-listen2,.am-listen");
    if(!btn) return;
    var sheet=btn.closest(".am-sheet");
    var text=sheet?sheet.textContent:btn.textContent;
    var m=text.match(/ICAO\s*([A-Z]{4})/)||btn.textContent.match(/([A-Z]{3}) ATC/);
    var icao=m?(m[1].length===3?"K"+m[1]:m[1]):"KPNS";
    e.preventDefault(); e.stopPropagation();
    var old=document.querySelector(".am-player"); if(old) old.remove();
    var el=document.createElement("div"); el.className="am-player";
    el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:86px;z-index:950;width:min(520px,94vw);background:#0b1d33;color:#fff;border-radius:20px;padding:16px;box-shadow:0 16px 44px rgba(0,0,0,.4);font-family:system-ui";
    var feed=icao.toLowerCase();
    el.innerHTML='<button class="am-x" aria-label="Close player" style="float:right;border:0;border-radius:50%;width:34px;height:34px;background:#fff;color:#0b1d33;cursor:pointer">×</button><h3 style="margin:0 0 8px">🎧 Listen live — '+icao+' ATC</h3><audio controls autoplay style="width:100%"><source src="https://s1-bos.liveatc.net/'+feed+'"><source src="https://s1-bos.liveatc.net/'+feed+'1_twr"><source src="https://s1-fmt2.liveatc.net/'+feed+'"></audio><p class="am-player-note" style="font-size:13px;line-height:1.5">Playing inside Rowdy AirMap if the LiveATC stream allows it. If audio does not start, stream playback is blocked/unknown for this feed — fallback: <a style="color:#ffd400" target="_blank" rel="noopener" href="https://www.liveatc.net/search/?icao='+icao+'">open '+icao+' on LiveATC</a>.</p>';
    document.body.appendChild(el);
    el.querySelector(".am-x").addEventListener("click",function(){var a=el.querySelector("audio");if(a)a.pause();el.remove();});
    var audio=el.querySelector("audio");
    audio.addEventListener("error",function(){el.querySelector(".am-player-note").innerHTML='In-site stream blocked/unavailable for '+icao+' — labeled fallback: <a style="color:#ffd400" target="_blank" rel="noopener" href="https://www.liveatc.net/search/?icao='+icao+'">open on LiveATC</a>.';},true);
  },true);
})();
