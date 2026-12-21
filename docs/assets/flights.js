// Rowdy FlightRadar - original design/branding by Rowdy AI.
// Full-screen satellite photo map (Esri World Imagery + labels via
// MapLibre; optional Apple MapKit with Ji token). Many yellow airplane
// icons rotated by heading with callsign labels. Live ADS-B comes
// through the Rowdy Cloudflare Worker proxy (worker/adsb-proxy.js)
// because the public feeds block browser CORS; fallbacks are the direct
// adsb.fi / adsb.lol feeds, then OpenSky, then labeled demo data.
// Top search, bottom Settings/Weather/Filters/Alerts/Playback/ATC,
// click-plane flight detail with trail, AI chat via APIv2.
(function () {
  var CFG = window.ROWDY_CONFIG || {};
  var TOKEN = CFG.MAPKIT_TOKEN || "";
  var PROXY = (CFG.ADSB_PROXY || "").replace(/\/$/, "");
  var REFRESH_MS = CFG.REFRESH_MS || 15000;
  var APIV2 = "https://apiv2.areturns13.workers.dev";
  var MAX_PLANES = 1200;
  var AIRPORTS = { DFW:[32.9,-97.04], ORD:[41.97,-87.91], ATL:[33.64,-84.43], LAX:[33.94,-118.41],
    JFK:[40.64,-73.78], DEN:[39.86,-104.67], SFO:[37.62,-122.38], MIA:[25.79,-80.29],
    BOS:[42.36,-71.01], SEA:[47.45,-122.31], PHX:[33.44,-112.07], IAH:[29.99,-95.34] };
  var ATC_AIRPORTS = [
    ["KJFK","JFK — New York JFK"],["KLAX","LAX — Los Angeles"],["KORD","ORD — Chicago O'Hare"],
    ["KATL","ATL — Atlanta"],["KDFW","DFW — Dallas/Fort Worth"],["KDEN","DEN — Denver"],
    ["KSFO","SFO — San Francisco"],["KMIA","MIA — Miami"],["KBOS","BOS — Boston"],
    ["KSEA","SEA — Seattle"],["KPHX","PHX — Phoenix"],["KIAH","IAH — Houston"],
    ["KLAS","LAS — Las Vegas"],["KEWR","EWR — Newark"],["KCLT","CLT — Charlotte"]
  ];
  var DEMO = [
    { id:"ROWDY1", callsign:"ROWDY1", from:"DFW Dallas", to:"ORD Chicago", lat:35.2, lon:-93.4, altFt:35000, speedKt:452, heading:42, aircraft:"A320", reg:"N101RW (demo)", dep:"16:05 CST", arr:"18:20 CST", progress:46 },
    { id:"PALM25", callsign:"PALM25", from:"LAX Los Angeles", to:"JFK New York", lat:38.9, lon:-104.8, altFt:37000, speedKt:468, heading:78, aircraft:"B737", reg:"N2525P (demo)", dep:"13:10 PST", arr:"21:45 EST", progress:38 },
    { id:"JI101", callsign:"JI101", from:"IAH Houston", to:"ATL Atlanta", lat:31.4, lon:-88.9, altFt:33000, speedKt:441, heading:65, aircraft:"A321", reg:"N101JI (demo)", dep:"15:40 CST", arr:"18:55 EST", progress:61 },
    { id:"WALLY7", callsign:"WALLY7", from:"DEN Denver", to:"SFO San Francisco", lat:39.6, lon:-114.2, altFt:36000, speedKt:455, heading:262, aircraft:"B787", reg:"N777WA (demo)", dep:"14:20 MST", arr:"16:05 PST", progress:72 },
    { id:"BOT404", callsign:"BOT404", from:"MIA Miami", to:"BOS Boston", lat:32.8, lon:-78.5, altFt:34000, speedKt:449, heading:28, aircraft:"A330", reg:"N404CB (demo)", dep:"15:15 EST", arr:"18:40 EST", progress:55 },
    { id:"ROWDY9", callsign:"ROWDY9", from:"SEA Seattle", to:"PHX Phoenix", lat:42.1, lon:-117.3, altFt:35000, speedKt:447, heading:158, aircraft:"B737", reg:"N909RW (demo)", dep:"13:55 PST", arr:"17:30 MST", progress:49 }
  ];
  var flights=[], source="demo", sourceName="", map=null, mkMap=null, markers={}, mkAnnotations=[];
  var playing=true, timer=null, mapStyle="satellite", minAlt=0, weatherOn=false, selectedId=null;
  var trails={}, atcWindow=null, loading=false;
  var listEl=document.querySelector("[data-flight-list]"), detailEl=document.querySelector("[data-flight-detail]");
  var statusEl=document.querySelector("[data-data-status]"), searchEl=document.querySelector("[data-search]");
  var toolPanel=document.querySelector("[data-tool-panel]");
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(ch){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch];});}
  var PLANE='<svg width="26" height="26" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M50 4 L58 34 L92 62 L92 72 L58 60 L58 82 L70 92 L70 98 L50 94 L30 98 L30 92 L42 82 L42 60 L8 72 L8 62 L42 34 Z" fill="#ffd400" stroke="#111" stroke-width="4" stroke-linejoin="round"/></svg>';
  function styleFor(kind){
    if(kind==="light") return {version:8,sources:{osm:{type:"raster",tiles:["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],tileSize:256,attribution:"&copy; OpenStreetMap contributors"}},
      layers:[{id:"osm",type:"raster",source:"osm",paint:{"raster-saturation":-0.35,"raster-brightness-min":0.08}}]};
    return {version:8,sources:{
      sat:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],tileSize:256,attribution:"Esri, Maxar, Earthstar Geographics"},
      labels:{type:"raster",tiles:["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"],tileSize:256,attribution:"Esri"}},
      layers:[{id:"sat",type:"raster",source:"sat"},{id:"labels",type:"raster",source:"labels",paint:{"raster-opacity":0.9}}]};
  }
  function syncLabels(){
    var el=document.getElementById("map");
    if(el&&map) el.classList.toggle("labels-off", map.getZoom()<4.6);
  }
  function initMapLibre(badge){
    if(badge) badge.innerHTML="Map: <strong>satellite photo map</strong> (Esri) + labels";
    if(!window.maplibregl||!document.getElementById("map")) return;
    map=new maplibregl.Map({container:"map",center:[-98.35,39.5],zoom:4,style:styleFor(mapStyle),attributionControl:{compact:true}});
    map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),"bottom-right");
    map.addControl(new maplibregl.ScaleControl(),"bottom-left");
    map.on("load",function(){
      try{ map.fitBounds([[-124,24.5],[-67,49.5]],{padding:24,duration:0}); }catch(e){}
      addAirports(); render();
    });
    map.on("zoomend",syncLabels);
  }
  function addAirports(){
    if(!map||!window.maplibregl) return;
    Object.keys(AIRPORTS).forEach(function(code){
      var el=document.createElement("div"); el.className="airport-icon";
      el.innerHTML='<span class="airport-dot"></span><span class="airport-code">'+code+"</span>";
      el.title=code+" airport";
      el.addEventListener("click",function(){ map.flyTo({center:[AIRPORTS[code][1],AIRPORTS[code][0]],zoom:8}); });
      new maplibregl.Marker({element:el}).setLngLat([AIRPORTS[code][1],AIRPORTS[code][0]]).addTo(map);
    });
  }
  function initMapKit(badge){
    var s=document.createElement("script"); s.src="https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js"; s.crossOrigin="anonymous";
    s.onload=function(){try{
      mapkit.init({authorizationCallback:function(done){done(TOKEN);}});
      mkMap=new mapkit.Map("map",{center:new mapkit.Coordinate(39.5,-98.35),cameraDistance:4500000,
        mapType:mapkit.Map.MapTypes.Satellite,showsZoomControl:true,showsMapTypeControl:true});
      if(badge) badge.textContent="Map: Apple Maps satellite via MapKit JS"; render();
    }catch(e){initMapLibre(badge);}};
    s.onerror=function(){initMapLibre(badge);};
    document.head.appendChild(s);
  }
  function filtered(){
    var q=(searchEl&&searchEl.value||"").trim().toLowerCase();
    var out=flights.filter(function(f){
      return (f.altFt||0)>=minAlt && (!q||(f.callsign+" "+(f.from||"")+" "+(f.to||"")+" "+(f.aircraft||"")+" "+(f.reg||"")+" "+(f.id||"")).toLowerCase().includes(q));
    });
    if(q) out.sort(function(a,b){
      var as=a.callsign.toLowerCase().startsWith(q)?0:1, bs=b.callsign.toLowerCase().startsWith(q)?0:1;
      return as-bs || (b.altFt||0)-(a.altFt||0);
    });
    return out;
  }
  function planeElement(f){
    var el=document.createElement("div"); el.className="plane-icon"; el.title=f.callsign;
    el.innerHTML='<span class="plane-rot">'+PLANE+'</span><span class="plane-label">'+esc(f.callsign)+"</span>";
    el.addEventListener("click",function(ev){ ev.stopPropagation(); select(f.id,false); });
    return el;
  }
  function updatePlaneElement(el,f){
    var rot=el.querySelector(".plane-rot");
    if(rot) rot.style.transform="rotate("+Math.round(f.heading||0)+"deg)";
    el.classList.toggle("selected", f.id===selectedId);
  }
  function drawTrail(){
    if(!map||!map.isStyleLoaded||!map.isStyleLoaded()) return;
    var pts=(selectedId&&trails[selectedId])||[];
    var data={type:"Feature",geometry:{type:"LineString",coordinates:pts.length>1?pts:[]}};
    if(map.getSource("trail")){ map.getSource("trail").setData(data); return; }
    map.addSource("trail",{type:"geojson",data:data});
    map.addLayer({id:"trail",type:"line",source:"trail",
      paint:{"line-color":"#ffd400","line-width":3,"line-opacity":0.9}});
  }
  function render(){
    var all=filtered();
    var shown=all.slice(0,MAX_PLANES);
    if(statusEl) statusEl.innerHTML=source==="live"
      ? '<span class="pill live">● LIVE ADS-B</span> '+esc(sourceName)+" · <strong>"+flights.length.toLocaleString()+" planes</strong> · updated "+new Date().toLocaleTimeString()+(playing?" · refresh "+Math.round(REFRESH_MS/1000)+"s":" · ⏸ paused")
      : '<span class="pill demo">● DEMO DATA</span> Live ADS-B unavailable · '+flights.length+" demo flights (labeled)";
    if(listEl) listEl.innerHTML=(all.length>shown.length?'<p class="muted">Showing '+shown.length.toLocaleString()+" of "+all.length.toLocaleString()+" matching planes — search to narrow.</p>":"")+
      shown.slice(0,80).map(function(f){
      return '<button class="flight" data-flight="'+esc(f.id)+'"><span><b>✈️ '+esc(f.callsign)+'</b><br><span class="muted">'+esc(f.aircraft||"")+" "+esc(f.reg||"")+'</span></span><span class="muted">'+Math.round(f.altFt||0).toLocaleString()+" ft<br>"+Math.round(f.speedKt||0)+" kt</span></button>";
    }).join("")||'<p class="muted">No flights match.</p>';
    if(listEl) listEl.querySelectorAll("[data-flight]").forEach(function(b){
      b.addEventListener("click",function(){select(b.getAttribute("data-flight"),true);});
    });
    if(map&&window.maplibregl){
      var keep={};
      shown.forEach(function(f){
        if(f.lat==null||f.lon==null) return;
        keep[f.id]=true;
        var mk=markers[f.id];
        if(!mk){
          var el=planeElement(f);
          mk=new maplibregl.Marker({element:el}).setLngLat([f.lon,f.lat]).addTo(map);
          markers[f.id]=mk;
        } else {
          mk.setLngLat([f.lon,f.lat]);
        }
        updatePlaneElement(mk.getElement(),f);
      });
      Object.keys(markers).forEach(function(k){
        if(!keep[k]){ markers[k].remove(); delete markers[k]; }
      });
      drawTrail();
    }
    if(mkMap&&window.mapkit){
      if(mkAnnotations.length) mkMap.removeAnnotations(mkAnnotations);
      mkAnnotations=shown.filter(function(f){return f.lat!=null;}).map(function(f){
        var ann=new mapkit.Annotation(new mapkit.Coordinate(f.lat,f.lon),function(){
          var el=document.createElement("div"); el.className="mk-plane";
          el.innerHTML='<span class="plane-rot" style="transform:rotate('+Math.round(f.heading||0)+'deg)">'+PLANE+"</span>";
          el.title=f.callsign;
          el.addEventListener("click",function(){select(f.id,false);}); return el;
        },{title:f.callsign});
        ann.addEventListener("select",function(){select(f.id,false);}); return ann;
      });
      mkMap.addAnnotations(mkAnnotations);
    }
  }
  function select(id,pan){
    var f=flights.find(function(x){return x.id===id;}); if(!f||!detailEl) return;
    selectedId=id;
    var prog=(typeof f.progress==="number")?f.progress:null;
    detailEl.hidden=false;
    detailEl.innerHTML='<button class="drawer-close" data-close aria-label="Close">✕</button>'+
      '<div class="drawer-head"><span class="drawer-plane">'+PLANE+'</span><div><h3>'+esc(f.callsign)+'</h3><div class="muted">'+esc(f.aircraft||"Aircraft unknown")+" · "+esc(f.reg||"Registration unknown")+"</div></div></div>"+
      '<div class="route"><div><b>'+esc((f.from||"???").split(" ")[0])+'</b><span>'+esc(f.from||"Origin unknown")+'</span><span>'+esc(f.dep||"Departure time n/a")+'</span></div>'+
      '<div class="route-line"><span style="width:'+(prog==null?50:prog)+'%"></span>✈️</div>'+
      '<div><b>'+esc((f.to||"???").split(" ")[0])+'</b><span>'+esc(f.to||"Destination unknown")+'</span><span>'+esc(f.arr||"Arrival time n/a")+"</span></div></div>"+
      (prog==null?'<p class="muted">Route/progress is not in the live ADS-B feed — showing live position, altitude and speed only, not invented.</p>':'<p class="muted">Progress '+prog+"% (demo route)</p>")+
      '<table><tr><td>Altitude</td><td>'+Math.round(f.altFt||0).toLocaleString()+" ft</td><td>Speed</td><td>"+Math.round(f.speedKt||0)+" kt</td></tr>"+
      "<tr><td>Heading</td><td>"+Math.round(f.heading||0)+"°</td><td>Vertical</td><td>"+(f.vRate==null?"—":Math.round(f.vRate)+" ft/min")+"</td></tr>"+
      "<tr><td>Position</td><td>"+Number(f.lat).toFixed(3)+", "+Number(f.lon).toFixed(3)+"</td><td>Squawk</td><td>"+esc(f.squawk||"—")+"</td></tr>"+
      "<tr><td>Hex</td><td>"+esc(f.id)+"</td><td>Data</td><td>"+(source==="live"?"Live ADS-B ("+esc(sourceName)+")":"Demo (labeled)")+"</td></tr></table>"+
      '<p><button class="btn" data-ask-flight>Ask Rowdy AI</button> <button class="btn ghost" data-open-atc>🎧 ATC audio</button></p>';
    detailEl.querySelector("[data-close]").addEventListener("click",function(){detailEl.hidden=true;selectedId=null;render();});
    detailEl.querySelector("[data-open-atc]").addEventListener("click",function(){openTool("atc");});
    detailEl.querySelector("[data-ask-flight]").addEventListener("click",function(){
      askAI("Tell me about flight "+f.callsign+" ("+(f.aircraft||"")+" "+(f.reg||"")+") at "+Math.round(f.altFt||0)+" ft, "+Math.round(f.speedKt||0)+" kt. Travel tips?");
    });
    if(pan&&f.lat!=null){
      if(map) map.flyTo({center:[f.lon,f.lat],zoom:Math.max(map.getZoom(),6)});
      if(mkMap&&window.mapkit) mkMap.setCenterAnimated(new mapkit.Coordinate(f.lat,f.lon));
    }
    render();
  }
  function parseAdsb(d){
    return ((d&&(d.ac||d.aircraft))||[]).filter(function(a){return a.lat!=null&&a.lon!=null&&a.alt_baro!=="ground";}).map(function(a){
      return {id:a.hex,callsign:(a.flight||a.r||a.hex||"").trim()||a.hex,from:"",to:"",lat:a.lat,lon:a.lon,
        altFt:typeof a.alt_baro==="number"?a.alt_baro:(typeof a.alt_geom==="number"?a.alt_geom:0),
        speedKt:a.gs||0,heading:(a.track!=null?a.track:(a.true_heading||a.mag_heading||0)),
        aircraft:a.desc||a.t||"Live ADS-B",reg:a.r||"",squawk:a.squawk||"",vRate:a.baro_rate};
    });
  }
  function parseOpenSky(d){
    return (d.states||[]).filter(function(s){return s[5]!=null&&s[6]!=null&&!s[8];}).map(function(s){
      return {id:s[0],callsign:(s[1]||s[0]||"").trim()||s[0],from:s[2]||"",to:"",lon:s[5],lat:s[6],
        altFt:(s[7]||0)*3.28084,speedKt:(s[9]||0)*1.94384,heading:s[10]||0,aircraft:"Live ADS-B",reg:"",squawk:s[14]||"",vRate:s[11]==null?null:s[11]*196.85};
    });
  }
  function fetchJson(url){
    var ctrl=("AbortController" in window)?new AbortController():null;
    var to=ctrl?setTimeout(function(){ctrl.abort();},12000):null;
    return fetch(url,ctrl?{signal:ctrl.signal}:undefined).then(function(r){
      if(to)clearTimeout(to);
      if(!r.ok)throw new Error(r.status);
      return r.json();
    },function(e){ if(to)clearTimeout(to); throw e; });
  }
  var CENTERS=[[39.5,-98.35],[35,-90],[40,-75],[37,-120],[33,-84],[30,-95]];
  function loadFrom(base,label){
    return Promise.allSettled(CENTERS.map(function(c){
      return fetchJson(base+"/v2/lat/"+c[0]+"/lon/"+c[1]+"/dist/250");
    })).then(function(results){
      var byId={}, upstream="";
      results.forEach(function(r){
        if(r.status==="fulfilled"){
          if(r.value&&r.value.source) upstream=r.value.source;
          parseAdsb(r.value).forEach(function(f){byId[f.id]=f;});
        }
      });
      var p=Object.values(byId);
      if(!p.length) throw new Error("empty");
      return {flights:p,name:upstream?upstream+" via "+label:label};
    });
  }
  function rememberTrails(){
    flights.forEach(function(f){
      if(f.lat==null||f.lon==null) return;
      var t=trails[f.id]||(trails[f.id]=[]);
      var last=t[t.length-1];
      if(!last||Math.abs(last[0]-f.lon)>0.01||Math.abs(last[1]-f.lat)>0.01){
        t.push([f.lon,f.lat]);
        if(t.length>80)t.shift();
      }
    });
  }
  function load(){
    if(loading) return;
    loading=true;
    var attempts=[];
    if(PROXY) attempts.push(function(){return loadFrom(PROXY,"Cloudflare proxy");});
    attempts.push(function(){return loadFrom("https://opendata.adsb.fi/api","adsb.fi direct");});
    attempts.push(function(){return loadFrom("https://api.adsb.lol","adsb.lol direct");});
    attempts.push(function(){
      return fetchJson("https://opensky-network.org/api/states/all?lamin=24&lomin=-125&lamax=50&lomax=-66")
        .then(function(d){
          var p=parseOpenSky(d);
          if(!p.length)throw new Error("empty");
          return {flights:p,name:"OpenSky Network"};
        });
    });
    var chain=Promise.reject(new Error("start"));
    attempts.forEach(function(fn){ chain=chain.catch(fn); });
    chain.then(function(res){
      flights=res.flights; source="live"; sourceName=res.name;
      rememberTrails(); render();
      if(selectedId&&detailEl&&!detailEl.hidden){
        var still=flights.some(function(f){return f.id===selectedId;});
        if(still) select(selectedId,false);
      }
    }).catch(function(){
      if(source!=="live"){ flights=DEMO.slice(); source="demo"; sourceName=""; render(); }
    }).then(function(){ loading=false; });
  }
  function setPlaying(on){
    playing=on;
    if(timer) clearInterval(timer);
    if(playing) timer=setInterval(load,REFRESH_MS);
    render();
  }
  function toggleWeather(){
    if(!map) return;
    weatherOn=!weatherOn;
    if(!weatherOn){if(map.getLayer("radar"))map.removeLayer("radar");if(map.getSource("radar"))map.removeSource("radar");return;}
    fetchJson("https://api.rainviewer.com/public/weather-maps.json").then(function(d){
      var frames=(d.radar&&d.radar.past)||[]; if(!frames.length) return;
      var path=frames[frames.length-1].path;
      if(map.getSource("radar")){map.removeLayer("radar");map.removeSource("radar");}
      map.addSource("radar",{type:"raster",tiles:["https://tilecache.rainviewer.com"+path+"/256/{z}/{x}/{y}/2/1_1.png"],tileSize:256,attribution:"RainViewer"});
      map.addLayer({id:"radar",type:"raster",source:"radar",paint:{"raster-opacity":0.55}});
    }).catch(function(){});
  }
  function openTool(name){
    if(!toolPanel) return;
    if(toolPanel.dataset.open===name){toolPanel.hidden=true;toolPanel.dataset.open="";return;}
    toolPanel.dataset.open=name; toolPanel.hidden=false;
    if(name==="settings") toolPanel.innerHTML="<h3>⚙️ Settings</h3><p>Map style:</p><p><button class=btn data-mapstyle=satellite>🛰️ Satellite photo</button> <button class='btn ghost' data-mapstyle=light>🗺️ Light streets</button></p><p class=muted>Real MapLibre map. Live ADS-B via Cloudflare Worker proxy. Apple MapKit optional later with Ji token (config.js).</p>";
    if(name==="weather") toolPanel.innerHTML="<h3>🌦️ Weather</h3><p><button class=btn data-weather>"+(weatherOn?"Hide":"Show")+" precipitation radar</button></p><p class=muted>Radar tiles: RainViewer. Always check official weather before flying.</p>";
    if(name==="filters") toolPanel.innerHTML="<h3>🎚️ Filters</h3><label>Minimum altitude <select data-min-alt><option value=0>All flights</option><option value=10000>Above 10,000 ft</option><option value=25000>Above 25,000 ft</option><option value=35000>Above 35,000 ft</option></select></label><p class=muted>Use top search for callsign, aircraft type, or registration. Press Enter to fly to the first match.</p>";
    if(name==="alerts"){
      var alerts=flights.filter(function(f){return ["7500","7600","7700"].includes(String(f.squawk));});
      toolPanel.innerHTML="<h3>🔔 Alerts</h3>"+(alerts.length?alerts.map(function(f){return "<p>⚠️ "+esc(f.callsign)+" squawk "+esc(f.squawk)+"</p>";}).join(""):"<p>No emergency squawks (7500/7600/7700) in current "+source+" data ("+flights.length.toLocaleString()+" planes).</p>")+"<p class=muted>For real emergencies, official sources only.</p>";
    }
    if(name==="playback") toolPanel.innerHTML="<h3>⏯️ Playback</h3><p><button class=btn data-playback>"+(playing?"⏸ Pause live refresh":"▶ Resume live")+"</button> <button class='btn ghost' data-refresh2>↻ Refresh now</button></p><p class=muted>Live ADS-B refreshes every "+Math.round(REFRESH_MS/1000)+"s through the Cloudflare proxy. Historical playback needs a history feed — not faked.</p>";
    if(name==="atc"){
      toolPanel.innerHTML="<h3>🎧 ATC audio</h3><p class=muted>Pick an airport, press play. Audio by <strong>LiveATC.net</strong> opens on their site (link-out, not embedded, to respect their terms).</p>"+
        '<p><select data-atc-select aria-label="ATC airport" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:11px 13px;font:inherit;background:#f5f5f7">'+
        ATC_AIRPORTS.map(function(a){return '<option value="'+a[0]+'">'+esc(a[1])+"</option>";}).join("")+"</select></p>"+
        '<p><button class="btn" data-atc-go>▶ Play ATC</button> <button class="btn ghost" data-atc-stop>⏸ Pause / Stop</button></p>'+
        '<p class="muted" data-atc-note>Select an airport.</p>';
      var sel2=toolPanel.querySelector("[data-atc-select]");
      var note=toolPanel.querySelector("[data-atc-note]");
      toolPanel.querySelector("[data-atc-go]").addEventListener("click",function(){
        var code=sel2.value;
        atcWindow=window.open("https://www.liveatc.net/search/?icao="+encodeURIComponent(code),"_blank","noopener");
        note.textContent="Opened LiveATC for "+code+" in a new tab — press play there.";
      });
      toolPanel.querySelector("[data-atc-stop]").addEventListener("click",function(){
        if(atcWindow&&!atcWindow.closed) atcWindow.close();
        atcWindow=null; note.textContent="ATC stopped.";
      });
    }
    toolPanel.querySelectorAll("[data-mapstyle]").forEach(function(b){b.addEventListener("click",function(){
      mapStyle=b.getAttribute("data-mapstyle");
      if(map){ Object.keys(markers).forEach(function(k){markers[k].remove();}); markers={};
        map.setStyle(styleFor(mapStyle));
        map.once("style.load",function(){weatherOn=false;addAirports();render();}); }
    });});
    var w=toolPanel.querySelector("[data-weather]"); if(w)w.addEventListener("click",function(){toggleWeather();toolPanel.dataset.open="";openTool("weather");});
    var sel=toolPanel.querySelector("[data-min-alt]"); if(sel){sel.value=String(minAlt);sel.addEventListener("change",function(){minAlt=Number(sel.value);render();});}
    var pb=toolPanel.querySelector("[data-playback]"); if(pb)pb.addEventListener("click",function(){setPlaying(!playing);toolPanel.dataset.open="";openTool("playback");});
    var rf=toolPanel.querySelector("[data-refresh2]"); if(rf)rf.addEventListener("click",load);
  }
  document.querySelectorAll("[data-tool]").forEach(function(b){
    b.addEventListener("click",function(){openTool(b.getAttribute("data-tool"));});
  });
  document.querySelectorAll("[data-toggle-panel]").forEach(function(b){
    b.addEventListener("click",function(){
      var el=document.querySelector(b.getAttribute("data-toggle-panel"));
      if(el) el.hidden=!el.hidden;
    });
  });
  var chatLog=document.querySelector("[data-chat-log]"), chatForm=document.querySelector("[data-chat-form]");
  function askAI(q){
    var panel=document.querySelector("[data-chat-panel]");
    if(panel) panel.hidden=false;
    if(!chatLog)return;
    chatLog.textContent="You: "+q+"\n\nRowdy AI is thinking…";
    var ctx=flights.slice(0,8).map(function(f){return f.callsign+" "+Math.round(f.altFt||0)+"ft";}).join("; ");
    fetch(APIV2+"/chat",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({message:"You are Rowdy AI flight assistant (CEO Ji, Boss Wally, Manager Coding Bot). Current "+source+" flights ("+flights.length+"): "+ctx+".\n\nUser: "+q,history:[]})})
      .then(function(r){return r.json();}).then(function(d){chatLog.textContent="You: "+q+"\n\nRowdy AI: "+(d.reply||"No reply.");})
      .catch(function(){chatLog.textContent="You: "+q+"\n\nRowdy AI: APIv2 unreachable right now.";});
  }
  if(chatForm)chatForm.addEventListener("submit",function(e){e.preventDefault();var i=chatForm.querySelector("input");if(i.value.trim()){askAI(i.value.trim());i.value="";}});
  if(searchEl){
    searchEl.addEventListener("input",render);
    searchEl.addEventListener("keydown",function(e){
      if(e.key!=="Enter")return;
      e.preventDefault();
      var first=filtered()[0];
      if(first) select(first.id,true);
    });
  }
  var refresh=document.querySelector("[data-refresh]"); if(refresh)refresh.addEventListener("click",load);
  var locate=document.querySelector("[data-locate]");
  if(locate)locate.addEventListener("click",function(){
    if(!navigator.geolocation)return;
    navigator.geolocation.getCurrentPosition(function(p){
      if(map)map.flyTo({center:[p.coords.longitude,p.coords.latitude],zoom:7});
      if(mkMap&&window.mapkit)mkMap.setCenterAnimated(new mapkit.Coordinate(p.coords.latitude,p.coords.longitude));
    });
  });
  var badge=document.querySelector("[data-map-badge]");
  if(TOKEN)initMapKit(badge);else initMapLibre(badge);
  load(); setPlaying(true);
})();
