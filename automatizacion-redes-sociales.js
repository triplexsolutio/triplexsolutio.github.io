const primaryLanguage=document.documentElement.lang;
const englishPage=primaryLanguage==='en';
const secondLanguage=englishPage?'es':'en';
const demo = JSON.parse(document.querySelector('meta[name="ui-automatizacion"]').content);
const compartido = JSON.parse(document.querySelector('meta[name="ui-comunes"]').content);
const $=id=>document.getElementById(id);
const themeKey="triplex.demo.tema";
function setTheme(theme){
  document.documentElement.dataset.theme=theme;
  const action=theme==="light"?demo.modoOscuro:demo.modoClaro;
  setText("themeLabel",action);
  $("themeToggle").title=action;
  $("themeToggle").setAttribute("aria-label",demo.cambiarA + " "+action.toLowerCase())
}
let initialTheme="dark";
try{if(localStorage.getItem(themeKey)==="light")initialTheme="light"}catch{}
setTheme(initialTheme);
$("themeToggle").onclick=()=>{
  const theme=document.documentElement.dataset.theme==="light"?"dark":"light";
  setTheme(theme);
  try{localStorage.setItem(themeKey,theme)}catch{}
};
let previewKey="";
function keywords(value){
  return [...new Set(value.split(",").map(word=>word.trim().normalize("NFC").toLocaleUpperCase(document.documentElement.lang)).filter(Boolean))]
}
function updateKeywordChoices(){
  const words=keywords($("key").value);
  if(!words.includes(previewKey))previewKey=words[0]||"";
  const choices=$("keywordChoices");
  choices.replaceChildren();choices.hidden=words.length<2;
  if(choices.hidden)return;
  for(const word of words){
    const button=labelButton(choices,word,()=>{
      previewKey=word;
      for(const option of choices.children)option.setAttribute("aria-pressed",String(option===button));
      draw()
    });
    button.setAttribute("aria-pressed",String(word===previewKey))
  }
}
$("key").oninput=()=>{updateKeywordChoices();draw()};
$("key").onblur=()=>{$("key").value=keywords($("key").value).join(", ")};

for(let i=0;i<38;i++){
  const t=i/37;
  const path=document.createElementNS("http://www.w3.org/2000/svg","path");
  path.setAttribute("d","M0 "+(250-155*t)+" C135 "+(350-290*t)+" 170 "+(15+270*t)+" 320 133 S500 "+(-86+400*t)+" 640 "+(120-55*t));
  $("rays").append(path)
}
const examples=[
{business:demo.magdalenasDelBarrio,key:demo.caja,reward:demo.elMenu,post:demo.esteSabadoPreparamosCajas,pub:demo.teHeEnviadoEl,msg:demo.holaLauraEstaSemana,eng:demo.hiLauraThisWeek,mode:"pick",labels:[demo.cajaDe69,demo.cajaDe1216],en:[demo.boxOf69,demo.boxOf1216]},
{business:demo.bolsosDeMarisol,key:demo.bolso,reward:demo.elCatalogo,post:demo.laColeccionDePrimavera,pub:demo.listoTeHePasado,msg:demo.holaLauraAquiTienes,eng:demo.hiLauraExploreThe,mode:"url",labels:[demo.bandoleras,demo.bolsosDeMano,demo.mochilas],en:[demo.crossbodyBags,demo.handbags,demo.backpacks]},
{business:compartido.triplexsolutio,key:demo.skill,reward:demo.misSkills,post:demo.asiPreparoMisImagenes,pub:demo.tePasoMisSkills,msg:demo.holaAquiTienesMis,eng:demo.hiBrowseMySkills,mode:"lang",labels:[englishPage?compartido.viewSkills:compartido.verSkills],en:[englishPage?compartido.verSkills:compartido.viewSkills]}
];
const cases=[
{icons:["cake","cake","cake"],title:demo.pedidosYRecogida,short:demo.pedidos,field:demo.puntoDeRecogida,value:demo.tiendaDelBarrio,select:demo.horarioDeRecogida,options:[demo.sabado10A12,demo.sabado12A14,demo.domingo10A12],urls:["https://magdalenas.example/caja-6","https://magdalenas.example/caja-12"],first:"detail",side:"left"},
{icons:["bag","bag","bag"],title:demo.catalogoDeBolsos,short:demo.catalogo,field:demo.coleccion,value:demo.primavera,select:demo.disponibilidad,options:[demo.enTiendaYOnline,demo.soloEnTienda,demo.soloOnline],urls:["https://marisol.example/bandoleras","https://marisol.example/bolsos-de-mano","https://marisol.example/mochilas"],first:"links",side:"right"},
{icons:["code","chip","spark"],title:demo.iaYTecnologia,short:demo.skills,field:demo.skill2,value:demo.guiaDeImagenesCon,select:demo.formato,options:[demo.guiaPdf,demo.video,demo.plantilla],urls:[document.querySelector('meta[name="demo-skills"]').content],first:"messages",side:"right"}
];
const extraEnglish=[demo.localPickupSaturday10,demo.springInStoreAnd,demo.aiImageGuidePdf];
const defaultPrompt=demo.holaAntesDeEnviarte;
let current=2,buttons=[],picked="",clicked="",style="base",singleMode="url";
const isCustom=()=>style==="custom";
const isLang=()=>$("mode").value==="lang";
const hasDetail=()=>style==="preset"||(isCustom()&&$("showDetail").checked);
const publicVisible=()=>!isCustom()||$("showPublic").checked;
function setText(id,s){$(id).textContent=s}
function updateBrand(){
  setText("board",examples[current].business);
  setText("fieldLabel",$("fieldName").value.trim()||demo.detalle);
}
const openParts=new Set(["trigger"]);
let activePart="trigger",languageShown="";
function highlightPart(id){
  activePart=id;
  $("chat").dataset.active=id;
  for(const section of $("editor").querySelectorAll(".fold")){
    section.classList.toggle("current",section.id===id)
  }
}
function refreshSteps(){
  const nodes=[...$("editor").querySelectorAll(".fold:not([hidden])")];
  if(!openParts.has(activePart)||$(activePart).hidden){
    activePart=nodes.findLast(section=>openParts.has(section.id))?.id||""
  }
  const labels=buttons.map(b=>b.text.trim()).filter(Boolean);
  setText("triggerSummary",[$("enabled").selectedOptions[0].textContent,$("channel").selectedOptions[0].textContent,...keywords($("key").value)].join(" · "));
  const total=publicVariants($("pub").value).length;
  setText("publicBoxSummary",total>1?total+" " + demo.variantesEleccionAleatoria:total?demo.unaRespuestaFija:demo.anadeUnaRespuesta);
  setText("privateBoxSummary",isLang()?demo.elegirIdiomaEspanolE:$("mode").selectedOptions[0].textContent);
  setText("linksSummary",labels.join("  ·  ")||demo.anadeUnEnlace);
  setText("detailSummary",[$("extra").value,$("choice").value].filter(Boolean).join(" · "));
  nodes.forEach((section,i)=>{
    const selected=openParts.has(section.id);
    section.querySelector(".stepNo").textContent=i+1;
    section.querySelector(".stepToggle").setAttribute("aria-expanded",String(selected));
    $(section.id+"Body").hidden=!selected;
    for(const node of $("chat").querySelectorAll('[data-for="'+section.id+'"]'))node.textContent=i+1
  });
  highlightPart(activePart)
}
function activatePart(id){
  if(openParts.has(id)){
    openParts.delete(id);
    refreshSteps();
    return
  }
  openParts.add(id);
  activePart=id;
  refreshSteps();
  if(isLang()&&(id==="links"||id==="detail")&&!languageShown){languageShown=primaryLanguage;draw()}
  if(innerWidth>820){
    const focusArea=$("chat").querySelector('[data-for="'+id+'"]');
    if(focusArea){
      const offset=focusArea.getBoundingClientRect().top-$("chat").getBoundingClientRect().top;
      if(offset<0||offset>$("chat").clientHeight-100)$("chat").scrollTop+=offset-60;
    }
  }
  const after=$(id).getBoundingClientRect().top;
  if(after<0||after>innerHeight-100)$(id).scrollIntoView({block:"start",behavior:"instant"});
}
for(const button of $("editor").querySelectorAll(".stepToggle")){
  button.onclick=()=>activatePart(button.closest(".fold").id)
}
$("editor").addEventListener("focusin",event=>{
  const section=event.target.closest(".fold");
  if(section&&openParts.has(section.id)&&!event.target.closest(".stepToggle")){
    highlightPart(section.id)
  }
});
function setWorkspace(){
  const info=cases[current],tailor=isCustom(),standard=style==="base";
  $("ruleEditor").dataset.skin=["bakery","shop","tech"][current]+(tailor?"-custom":"");
  $("work").classList.toggle("custom",!standard);$("work").dataset.case=String(current);
  info.icons.forEach((icon,i)=>$("art"+(i+1)).setAttribute("href","#"+icon));
  updateBrand();
  setText("editorTitle",demo.configuraLaRegla);
  $("preset").hidden=current===2;
  setText("preset",info.short);
  $("special").hidden=!tailor;
  $("detail").hidden=!hasDetail();
  $("fieldNameBox").hidden=!tailor;
  const dm=$("channel").value==="dm";
  $("publicBox").hidden=$("replyZone").hidden=$("replyLine").hidden=$("commentTest").hidden=dm||!publicVisible();
  $("showPublic").disabled=dm;
  $("feed").hidden=dm;$("incoming").hidden=!dm;
  setText("chatLabel",compartido.mensajePrivado);
  setText("detailTitle",info.title);
  setText("choiceLabel",info.select);
  $("first").querySelector('[value="detail"]').disabled=!$("showDetail").checked;
  if(!$("showDetail").checked&&$("first").value==="detail")$("first").value="messages";
  const first=standard?"messages":tailor?$("first").value:info.first;
  const order=[first,...["messages","detail","links"].filter(x=>x!==first)];
  for(const id of order){if(id==="messages")$("blocks").append($("publicBox"),$("privateBox"));else $("blocks").append($(id))}
  $("replyLab").classList.toggle("left",!standard&&(tailor?$("side").value:info.side)==="left");
  for(const b of document.querySelectorAll("[data-example]"))b.setAttribute("aria-pressed",String(Number(b.dataset.example)===current));
  for(const b of document.querySelectorAll("[data-style]"))b.setAttribute("aria-pressed",String(b.dataset.style===style));
  drawFields();draw()
}
for(const b of document.querySelectorAll("[data-style]"))b.onclick=()=>{
  style=b.dataset.style;
  if(!editing)preferred=style;
  setWorkspace();
  if(!editing)setText("notice",isCustom()?demo.abreUnaReglaO:demo.abreUnaReglaPara);
  if(b.closest(".plans"))$("work").scrollIntoView({block:"start"})
};
function title(i,lang=primaryLanguage){
  const button=buttons[i];
  return (lang===secondLanguage&&button.en.trim())||button.text.trim()||demo.boton + " "+(i+1)
}
function target(i,lang){
  const b=buttons[i];return (lang===secondLanguage&&b.enUrl.trim())||b.url.trim()
}
function valid(value){
  try{const u=new URL(value);return /^https?:\/\//i.test(value)&&!!u.hostname&&!u.username&&!u.password}
  catch{return false}
}
function labelButton(p,s,fn){const b=document.createElement("button");b.type="button";b.textContent=s;b.onclick=fn;p.append(b);return b}
function makeMessage(parent,message){parent.replaceChildren();let msg=document.createElement("div");msg.className="bubble";msg.textContent=message||"…";let options=document.createElement("div");options.className="options";parent.append(msg,options);return options}
function result(){setText("decision",picked||"—");setText("click",clicked||"—");$("destination").hidden=true}
function link(el,label,i,lang){
  const url=target(i,lang),name=title(i,lang);
  const control=labelButton(el,label+"\u00a0↗",()=>{
    const ok=valid(url);
    clicked=ok?name:"";result();$("testStats").open=true;
    setText("destTitle",ok?demo.destinoSimulado + " "+new URL(url).hostname:demo.enlacePendiente);
    setText("destName",ok?name:demo.revisaLaUrlDel + " "+(i+1));
    setText("destUrl",ok?url:demo.escribeUnaDireccionCompleta);
    $("destination").classList.toggle("invalid",!ok);$("destination").hidden=false;
    $("destination").scrollIntoView({block:"nearest"})
  });
  control.title=url
}
function follow(text,msg){
  picked=text;clicked="";result();$("next").hidden=false;
  const row=makeMessage($("next"),msg);const b=document.createElement("div");b.className="chosen";b.textContent=text;$("next").prepend(b);
  return row
}
function message(lang){return $(lang===secondLanguage?"eng":"msg").value}
function partLabel(id,title){
  const label=document.createElement("div"),badge=document.createElement("span");
  label.className="zoneLabel";badge.dataset.for=id;
  badge.textContent=$(id).querySelector(".stepNo").textContent;
  label.append(badge,title);return label
}
function showContext(options,lang){
  if(hasDetail()){
    const data=lang===secondLanguage?$("extraEn").value.trim():[$("extra").value.trim(),$("choice").value].filter(Boolean).join(" · ");
    if(data){
      const detail=document.createElement("div");
      detail.className="inlineData";detail.append(partLabel("detail",$("detailTitle").textContent),data);
      options.before(detail)
    }
  }
  options.before(partLabel("links",$("linksTitle").textContent))
}
let publicSource=null,commentNumber=1,variantIndex=0;
function publicVariants(text){
  return text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
}
function previewComment(){
  const source=$("pub").value,variants=publicVariants(source);
  if(publicSource!==source){
    publicSource=source;commentNumber=1;
    variantIndex=variants.length>1?Math.floor(Math.random()*variants.length):0
  }
  setText("variantCount",variants.length+(variants.length===1?" " + demo.variante:" " + demo.variantes));
  setText("reply",variants[variantIndex]||"…");
  setText("sampleNumber",variants.length?(variants.length===1?demo.respuestaFija:demo.variante2 + " "+(variantIndex+1)+" " + demo.de + " "+variants.length):demo.anadeUnaRespuesta);
  $("anotherComment").disabled=!variants.length
}
$("anotherComment").onclick=()=>{
  const count=publicVariants($("pub").value).length;
  commentNumber++;languageShown="";
  variantIndex=count>1?Math.floor(Math.random()*count):0;
  draw()
};
function draw(){
  const item=examples[current],name=examples[current].business,word=previewKey||"…",mode=$("mode").value;
  setText("dmWord",word);setText("simState",$("enabled").value==="no"?demo.pausadaDemo:compartido.simulacion);
  if(editing)setText("draftTitle",keywords($("key").value).join(", ")||demo.escribeUnaPalabraClave);
  const primary=editing?.id==="base"&&keywords($("key").value).includes(item.key);
  setText("name",name);setText("sender",name);
  setText("post",$("channel").value==="dm"?demo.instagramMensajeDirecto:primary?item.post+" "+demo.comenta+word+demo.cierreComentario:demo.comenta+word+demo.yTeEnvioLos);
  setText("word",word);previewComment();refreshSteps();
  $("bilingual").checked=isLang();
  $("extraEnBox").hidden=!isLang();
  $("promptBox").hidden=$("engBox").hidden=!isLang();
  setText("msgLabel",isLang()?demo.mensajePrivadoEnEspanol:compartido.mensajePrivado);
  $("next").hidden=true;$("next").replaceChildren();picked=clicked="";result();
  const opts=makeMessage($("intro"),isLang()?$("prompt").value:message(primaryLanguage));
  if(isLang()){
    function showLanguage(text,lang,scroll){
      languageShown=lang;
      const next=follow(text,message(lang));
      next.previousElementSibling.lang=lang;
      showContext(next,lang);buttons.forEach((v,i)=>link(next,title(i,lang),i,lang));
      if(scroll)$("next").scrollIntoView({block:"nearest"})
    }
    // The first field is always in the page language. The second holds the alternative.
    const languages=englishPage?[compartido.english,compartido.espanol]:[compartido.espanol,compartido.english];
    for(const [text,lang] of [[languages[0],primaryLanguage],[languages[1],secondLanguage]]){
      labelButton(opts,text,()=>showLanguage(text,lang,true)).lang=lang;
      if(languageShown===lang)showLanguage(text,lang,false)
    }
  }else {showContext(opts,primaryLanguage);buttons.forEach((v,i)=>{
    const text=title(i);
    if(mode==="url")link(opts,text,i,primaryLanguage);
    else labelButton(opts,text,()=>{
      const next=follow(text,demo.hasElegido+text+demo.aquiTienesElEnlace);
      link(next,demo.abrirEnlace,i,primaryLanguage);$("next").scrollIntoView({block:"nearest"})
    })
  })}
}
function drawFields(){
  $("fields").replaceChildren();
  setText("count",buttons.length+" " + demo.de3Botones);
  $("add").disabled=buttons.length>=3;
  buttons.forEach((v,i)=>{
    const card=document.createElement("section"),head=document.createElement("div"),n=document.createElement("strong");
    card.className="linkCard";head.className="row";n.textContent=demo.boton0+(i+1);head.append(n);
    const remove=labelButton(head,"×",()=>{buttons.splice(i,1);drawFields();draw()});
    remove.className="remove";remove.setAttribute("aria-label",demo.quitarBoton + " "+(i+1));remove.disabled=buttons.length===1;
    card.append(head);
    function pair(second){
      const row=document.createElement("div");row.className="linkPair";card.append(row);
      function field(key,label,isUrl,placeholder){
        const wrap=document.createElement("label"),input=document.createElement("input"),error=document.createElement("small");
        wrap.textContent=label;
        input.value=v[key];input.placeholder=placeholder;input.type=isUrl?"url":"text";
        input.maxLength=isUrl?2048:20;
        input.setAttribute("aria-label",label+" " + demo.delBoton + " "+(i+1));
        error.className="error";error.textContent=demo.usaUnaUrlCon;error.hidden=true;
        function validate(){
          if(!isUrl)return;
          const ok=(second&&!input.value.trim())||valid(input.value.trim());
          input.setAttribute("aria-invalid",String(!ok));error.hidden=ok
        }
        input.oninput=()=>{v[key]=input.value;validate();if(isLang())languageShown=second?secondLanguage:primaryLanguage;draw()};
        wrap.append(input,error);row.append(wrap);validate()
      }
      field(second?"en":"text",second?demo.textoEn:isLang()?demo.textoEs:demo.texto,false,second?demo.igualQueEnEs:demo.verMas);
      field(second?"enUrl":"url",second?demo.enlaceEnOpcional:isLang()?demo.enlaceEs:demo.enlace,true,second?demo.usarElMismoEnlace:"https://…")
    }
    pair(false);if(isLang())pair(true);
    $("fields").append(card)
  })
}
const fields=["key","pub","msg","eng","mode","prompt","extraEn","extra","fieldName","choice","first","side","channel","enabled"];
const modeNames={pick:demo.confirmaEnElChat,url:demo.enlaceDirecto,lang:demo.eligeIdioma};
const channelNames={comment:demo.comentario,dm:demo.mensajeDirecto,both:demo.comentarioYDm};
const seedRows=[
  [[demo.menu,demo.aquiTienesLosSabores,demo.verMenu,"menu"],[demo.encargo,demo.cuentanosParaCuantasPersonas,demo.pedirPresupuesto,"encargos"]],
  [[demo.envio,demo.consultaLosPlazosY,demo.verEnvios,"envios"],[demo.colores,demo.eligeElColorQue,demo.verColores,"colores"]],
  [[demo.demo,demo.asiOrganizoLasRespuestas,demo.probarLaDemo,"demo"],[demo.guia,demo.aquiTienesMiGuia,demo.verGuia,"guia"]]
];
function starter(i){
  const item=examples[i],info=cases[i];
  const base={id:"base",key:[item.key,[demo.cajas,demo.bolsos,demo.skills2][i]].join(", "),pub:item.pub,msg:item.msg,eng:item.eng,mode:item.mode,
    prompt:defaultPrompt,extraEn:extraEnglish[i],extra:info.value,fieldName:info.field,choice:info.options[0],first:info.first,side:info.side,
    showPublic:true,showDetail:i!==2,channel:"comment",enabled:"yes",style:i===2?"base":"preset",
    buttons:item.labels.map((text,j)=>({text,url:info.urls[j],en:item.en[j],enUrl:""}))};
  return [base,...seedRows[i].map(([key,msg,text,path],j)=>({...base,id:path,key,msg,eng:demo.hiHereSThe,pub:demo.listoTeHeEnviado,channel:j?"both":"dm",mode:j?"pick":"url",enabled:j?"no":"yes",
    buttons:[{text,url:"https://"+["magdalenas","marisol","triplex"][i]+".example/"+path,en:demo.openLink,enUrl:""}]}))]
}
const storageKey="triplex.demo.reglas.v1"+(englishPage?".en":"");
let local=true,editing=null,original="",preferred=null,removing=null,highlight=null;
let lists=examples.map((_,i)=>starter(i));
try{
  const saved=JSON.parse(localStorage.getItem(storageKey));
  if(Array.isArray(saved)&&saved.length===3&&saved.every(Array.isArray))lists=saved
}catch{local=false}
function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify(lists));local=true}catch{local=false}
}
function snapshot(){
  const data={id:editing.id,style,showPublic:$("showPublic").checked,showDetail:$("showDetail").checked,buttons:buttons.map(b=>({...b}))};
  for(const id of fields)data[id]=$(id).value;
  return data
}
function fill(data){
  openParts.clear();openParts.add("trigger");
  activePart="trigger";languageShown="";$("testStats").open=false;$("special").open=false;
  publicSource=null;
  style=data.style;buttons=data.buttons.map(b=>({...b}));
  $("choice").replaceChildren(...cases[current].options.map(s=>new Option(s,s)));
  for(const id of fields)$(id).value=data[id];
  previewKey="";updateKeywordChoices();
  singleMode=isLang()?"url":data.mode;
  $("showPublic").checked=data.showPublic;$("showDetail").checked=data.showDetail;
  setWorkspace()
}
function canLeave(){
  return !editing||original===JSON.stringify(snapshot())||confirm(demo.salirSinGuardarLos)
}
function icon(name){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");
  svg.setAttribute("aria-hidden","true");use.setAttribute("href","#"+name);svg.append(use);return svg
}
function listRules(){
  const list=$("items"),q=$("filter").value.trim().toLocaleUpperCase(document.documentElement.lang);
  const visible=lists[current].filter(r=>keywords(r.key).some(word=>word.includes(q)));
  $("work").append($("ruleEditor"));$("ruleEditor").hidden=true;
  list.replaceChildren();setText("ruleCount","· "+lists[current].length);
  setText("storageNote",local?demo.guardadoLocalEnEste:demo.losCambiosSeConservan);
  if(!visible.length){
    const empty=document.createElement("p");empty.id="emptyRules";empty.textContent=q?demo.noHayCoincidenciasPrueba:demo.todaviaNoHayReglas;list.append(empty)
  }
  for(const r of visible){
    const row=document.createElement("div");row.className="ruleRow";row.classList.toggle("highlight",highlight===r.id);
    const open=()=>editRule(r,row),main=labelButton(row,"",open);
    main.className="ruleMain";main.setAttribute("aria-expanded","false");main.setAttribute("aria-controls","ruleEditor");
    const keyword=document.createElement("span"),name=document.createElement("b"),caret=icon("chevron");
    caret.classList.add("caret");name.textContent=r.key;keyword.append(caret,name);
    const channel=document.createElement("span"),mode=document.createElement("span"),qty=document.createElement("span");
    channel.append(icon(r.channel==="dm"?"send":r.channel),channelNames[r.channel]);
    mode.textContent=modeNames[r.mode];qty.className="qty";qty.textContent=String(r.buttons.length);
    const suffix=document.createElement("em");suffix.textContent=r.buttons.length===1?demo.boton2:demo.botones;qty.append(suffix);
    main.setAttribute("aria-label",[r.key,channelNames[r.channel],modeNames[r.mode],r.buttons.length+" "+suffix.textContent].join(" · "));
    main.append(keyword,channel,mode,qty);
    const state=document.createElement("span"),active=r.enabled==="yes";
    state.className=active?"ruleState on":"ruleState";state.textContent=active?demo.activa:demo.pausada;row.append(state);
    function control(symbol,action,fn){
      const b=labelButton(row,"",fn);b.title=action+" "+r.key;b.setAttribute("aria-label",b.title);b.className="iconBtn "+symbol;b.append(icon(symbol))
    }
    control("pencil",demo.editar,open);
    control("trash",demo.eliminar,()=>{
      if(editing&&!canLeave())return;
      removing=r;setText("removeName",r.key+" · "+channelNames[r.channel]+" · "+examples[current].business);
      $("deleteDialog").showModal()
    });
    list.append(row)
  }
}
function showList(message="",focus=true){
  editing=null;$("filter").disabled=false;$("filter").value="";
  const reference=lists[current].find(r=>r.id===highlight)||lists[current][0]||starter(current)[0];
  fill({...reference,style:preferred||reference.style});
  listRules();setText("notice",message);
  if(focus){
    const focusTarget=$("items").querySelector(".highlight .ruleMain")||$("rulesHeading");
    focusTarget.focus({preventScroll:true});$("library").scrollIntoView({block:"start"})
  }
}
function editRule(data,row){
  if(!canLeave())return;
  if(editing&&editing.id===data.id){showList();return}
  for(const open of $("items").querySelectorAll(".open")){
    open.classList.remove("open");open.querySelector(".ruleMain").setAttribute("aria-expanded","false")
  }
  $("items").querySelector("#emptyRules")?.remove();
  editing={...data,style:preferred||data.style};setText("notice","");
  const panel=$("ruleEditor");
  if(row){row.after(panel);row.classList.add("open");row.querySelector(".ruleMain").setAttribute("aria-expanded","true")}
  else $("items").prepend(panel);
  panel.hidden=false;$("filter").disabled=true;
  setText("editingLabel",row?demo.editarRegla:demo.nuevaRegla);
  setText("draftTitle",row?data.key:demo.escribeUnaPalabraClave);
  fill(editing);original=JSON.stringify(snapshot());
  panel.scrollIntoView({block:"start"});$("key").focus({preventScroll:true})
}
$("newRule").onclick=()=>{
  const base=starter(current)[0];
  editRule({...base,id:null,key:"",style,buttons:[{text:demo.verMas,url:"https://ejemplo.test/enlace",en:demo.learnMore,enUrl:""}],
    msg:demo.holaAquiTienesLa,eng:demo.hiHeresTheInformation,pub:demo.listoTeLoHe})
};
$("cancel").onclick=()=>showList();
$("reset").onclick=()=>fill(editing);
$("filter").oninput=listRules;
$("cancelDelete").onclick=()=>$("deleteDialog").close();
$("removeRule").onclick=()=>{
  lists[current]=lists[current].filter(r=>r.id!==removing.id);persist();highlight=null;
  $("deleteDialog").close();showList(demo.regla+removing.key+demo.eliminada)
};
function saveRule(){
  const data=snapshot(),rows=lists[current],isNew=data.id===null;
  const words=keywords(data.key);
  data.key=words.join(", ");
  function warn(id,text){
    const input=typeof id==="string"?$(id):id;
    const section=input.closest(".fold");if(section){openParts.add(section.id);activePart=section.id;refreshSteps()}
    input.setCustomValidity(text);input.reportValidity();input.setCustomValidity("")
  }
  if(!data.key)return warn("key",demo.escribeUnaPalabraClave2);
  const conflict=words.find(word=>rows.some(r=>r.id!==data.id&&r.enabled==="yes"&&data.enabled==="yes"&&
    (r.channel===data.channel||r.channel==="both"||data.channel==="both")&&keywords(r.key).includes(word)));
  if(conflict)return warn("key",demo.apertura+conflict+demo.yaEstaActivaEn);
  if(data.channel!=="dm"&&publicVisible()&&!publicVariants(data.pub).length)return warn("pub",demo.escribeUnaRespuestaPara);
  if(!data.msg.trim())return warn("msg",demo.escribeElMensajePrivado);
  if(isLang()&&!data.prompt.trim())return warn("prompt",demo.escribeLaPreguntaPara);
  if(isLang()&&!data.eng.trim())return warn("eng",demo.escribeElMensajeEn);
  for(const [i,b] of data.buttons.entries()){
    const inputs=$("fields").children[i].querySelectorAll("input");
    if(!b.text.trim())return warn(inputs[0],demo.escribeElTextoDel);
    if(!valid(b.url.trim()))return warn(inputs[1],demo.introduceUnEnlaceValido);
    if(isLang()&&b.enUrl.trim()&&!valid(b.enUrl.trim()))return warn(inputs[3],demo.introduceUnEnlaceValido2)
  }
  if(isNew)data.id="r"+Date.now();
  lists[current]=[data,...rows.filter(r=>r.id!==data.id)];highlight=data.id;preferred=null;persist();
  showList(demo.apertura+data.key+demo.cierre+" "+(isNew?demo.creada:demo.actualizada)+(local?" " + demo.yGuardada:" " + demo.paraEstaSesion))
}
for(const button of document.querySelectorAll(".saveRule"))button.onclick=saveRule;
$("channel").onchange=setWorkspace;
$("enabled").onchange=draw;
function choose(i){
  if(!canLeave())return;
  current=i;preferred=null;highlight=null;showList("",false)
}
document.querySelectorAll("[data-example]").forEach(b=>b.onclick=()=>choose(Number(b.dataset.example)));
$("backList").onclick=()=>showList();
$("add").onclick=()=>{
  if(buttons.length===3)return;
  buttons.push({text:demo.nuevoBoton,url:"https://ejemplo.test/enlace-"+(buttons.length+1),en:"",enUrl:""});
  drawFields();draw();$("fields").lastElementChild.querySelector("input").select()
};
for(const id of ["first","side","showPublic","showDetail"])$(id).onchange=setWorkspace;
$("mode").onchange=()=>{
  languageShown="";if(!isLang())singleMode=$("mode").value;
  drawFields();draw()
};
$("bilingual").onchange=()=>{$("mode").value=$("bilingual").checked?"lang":singleMode;drawFields();draw()};
for(const id of ["pub","msg","eng","prompt","extra","extraEn","fieldName","choice"])$(id).oninput=()=>{
  if(isLang()&&["msg","extra","eng","extraEn","prompt"].includes(id))languageShown=id==="prompt"?"":id==="eng"||id==="extraEn"?secondLanguage:primaryLanguage;
  updateBrand();draw()
};
$("ask").onclick=()=>{
  const sample=!editing&&!lists[current].length?[demo.quieroConfigurarMiPrimera]:[demo.respuestasEnInstagram + " "+$("key").value,demo.recorrido + " "+$("mode").selectedOptions[0].textContent,demo.botones2 + " "+buttons.map(b=>b.text).join(" / ")];
  if(isCustom())sample.push(demo.primerBloque + " "+$("first").selectedOptions[0].textContent,demo.respuestaPublica + " "+(publicVisible()?demo.si:demo.no));
  if(hasDetail())sample.push(demo.campoAdicional + " "+$("fieldName").value);
  $("body").value=[demo.holaCarlosMeInteresa,"",demo.miNegocioYMis,demo.laTareaQueMas,demo.loHagoUnasVeces,demo.meGustariaTenerloListo,"",demo.ejemploProbado + " "+examples[current].business,demo.meInteresaElPanel + " "+(style==="base"?demo.estandar:demo.aMedida),...sample,"",demo.mePuedesIndicarEl].join("\n");
  $("contact").showModal()
};
$("close").onclick=()=>$("contact").close();
$("mail").onclick=()=>{$("mail").href="mailto:"+compartido.correo+"?subject="+encodeURIComponent(demo.automatizacionDeRedesSociales + " "+(style==="base"?demo.estandar2:demo.aMedida2))+"&body="+encodeURIComponent($("body").value)};
document.querySelector(".languages a")?.addEventListener("click",event=>{
  if(!canLeave())event.preventDefault();
});
choose(2);
