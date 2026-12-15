const $=id=>document.getElementById(id);
const themeKey="triplex.demo.tema";
function setTheme(theme){
  document.documentElement.dataset.theme=theme;
  const action=theme==="light"?"Modo oscuro":"Modo claro";
  setText("themeLabel",action);
  $("themeToggle").title=action;
  $("themeToggle").setAttribute("aria-label","Cambiar a "+action.toLowerCase())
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
  return [...new Set(value.split(",").map(word=>word.trim().normalize("NFC").toLocaleUpperCase("es")).filter(Boolean))]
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
{business:"Magdalenas del Barrio",key:"CAJA",reward:"el menú.",post:"Este sábado preparamos cajas para compartir 🧁",pub:"¡Te he enviado el menú por privado! Mira también en solicitudes 🧁\n¡Listo! Ya tienes los sabores de esta semana en tus mensajes.\nTe paso las opciones de cajas por DM 📩",msg:"¡Hola, Laura! Esta semana tenemos limón, chocolate y canela. ¿Qué caja te apetece?",eng:"Hi, Laura! This week we have lemon, chocolate and cinnamon. Pick a box below.",mode:"pick",labels:["Caja de 6 · 9 €","Caja de 12 · 16 €"],en:["Box of 6 · €9","Box of 12 · €16"]},
{business:"Bolsos de Marisol",key:"BOLSO",reward:"el catálogo.",post:"La colección de primavera ya está aquí.",pub:"¡Listo! Te he pasado los modelos por DM 👜\nYa tienes la colección en tus mensajes 💌\nTe envío el catálogo por privado. ¡Mira también en solicitudes!",msg:"¡Hola, Laura! Aquí tienes los modelos, los colores y los precios de esta colección. ¿Cuál quieres ver?",eng:"Hi, Laura! Explore the new collection, available colors and prices.",mode:"url",labels:["Bandoleras","Bolsos de mano","Mochilas"],en:["Crossbody bags","Handbags","Backpacks"]},
{business:"TriplexSolutio",key:"SKILL",reward:"mis skills.",post:"Así preparo mis imágenes de anime con IA.",pub:"Te paso mis skills por DM 📩 / Check your DMs!\n¡Listo! Mira también en solicitudes 👀 / DM sent!\n¡Hecho! 🙌 / Check your inbox and message requests.",msg:"¡Hola! 👋 Aquí tienes mis skills de AnimeVeritas.",eng:"Hi! 👋 Browse my skills on AnimeVeritas.",mode:"lang",labels:["Ver skills"],en:["View skills"]}
];
const cases=[
{icons:["cake","cake","cake"],title:"Pedidos y recogida",short:"Pedidos",field:"Punto de recogida",value:"Tienda del barrio",select:"Horario de recogida",options:["Sábado · 10 a 12 h","Sábado · 12 a 14 h","Domingo · 10 a 12 h"],urls:["https://magdalenas.example/caja-6","https://magdalenas.example/caja-12"],first:"detail",side:"left",group:"Cajas disponibles"},
{icons:["bag","bag","bag"],title:"Catálogo de bolsos",short:"Catálogo",field:"Colección",value:"Primavera",select:"Disponibilidad",options:["En tienda y online","Solo en tienda","Solo online"],urls:["https://marisol.example/bandoleras","https://marisol.example/bolsos-de-mano","https://marisol.example/mochilas"],first:"links",side:"right",group:"Categorías"},
{icons:["code","chip","spark"],title:"IA y tecnología",short:"Skills",field:"Skill",value:"Guía de imágenes con IA",select:"Formato",options:["Guía PDF","Vídeo","Plantilla"],urls:["https://animeveritas.com/skills"],first:"messages",side:"right",group:"Botones"}
];
const extraEnglish=["Local pickup · Saturday, 10 am to noon","Spring · In store and online","AI image guide · PDF"];
const defaultPrompt="¡Hola! 👋 Antes de enviarte la información, ¿en qué idioma prefieres recibirla?\nHi! Would you like the details in English or Spanish?";
let current=2,buttons=[],picked="",clicked="",style="base",singleMode="url";
const isCustom=()=>style==="custom";
const isLang=()=>$("mode").value==="lang";
const hasDetail=()=>style==="preset"||(isCustom()&&$("showDetail").checked);
const publicVisible=()=>!isCustom()||$("showPublic").checked;
function setText(id,s){$(id).textContent=s}
function updateBrand(){
  setText("board",examples[current].business);
  setText("fieldLabel",$("fieldName").value.trim()||"Detalle");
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
  setText("publicBoxSummary",total>1?total+" variantes · Elección aleatoria":total?"Una respuesta fija":"Añade una respuesta");
  setText("privateBoxSummary",isLang()?"Elegir idioma · Español e inglés":$("mode").selectedOptions[0].textContent);
  setText("linksSummary",labels.join("  ·  ")||"Añade un enlace");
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
  if(isLang()&&(id==="links"||id==="detail")&&!languageShown){languageShown="es";draw()}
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
  setText("editorTitle","Configura la regla");
  $("preset").hidden=current===2;
  setText("preset",info.short);
  $("special").hidden=!tailor;
  $("detail").hidden=!hasDetail();
  $("fieldNameBox").hidden=!tailor;
  const dm=$("channel").value==="dm";
  $("publicBox").hidden=$("replyZone").hidden=$("replyLine").hidden=$("commentTest").hidden=dm||!publicVisible();
  $("showPublic").disabled=dm;
  $("feed").hidden=dm;$("incoming").hidden=!dm;
  setText("chatLabel","Mensaje privado");
  setText("detailTitle",info.title);
  setText("choiceLabel",info.select);
  setText("linksTitle",style==="base"?"Botones y enlaces":info.group+" y enlaces");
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
  if(!editing)setText("notice",isCustom()?"Abre una regla o crea una para personalizar el panel.":"Abre una regla para probar este diseño.");
  if(b.closest(".plans"))$("work").scrollIntoView({block:"start"})
};
function title(i,lang){
  const button=buttons[i];
  return (lang==="en"&&button.en.trim())||button.text.trim()||"Botón "+(i+1)
}
function target(i,lang){
  const b=buttons[i];return (lang==="en"&&b.enUrl.trim())||b.url.trim()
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
    setText("destTitle",ok?"Destino simulado · "+new URL(url).hostname:"Enlace pendiente");
    setText("destName",ok?name:"Revisa la URL del botón "+(i+1));
    setText("destUrl",ok?url:"Escribe una dirección completa que empiece por https:// o http://.");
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
function message(lang){return $(lang==="en"?"eng":"msg").value}
function partLabel(id,title){
  const label=document.createElement("div"),badge=document.createElement("span");
  label.className="zoneLabel";badge.dataset.for=id;
  badge.textContent=$(id).querySelector(".stepNo").textContent;
  label.append(badge,title);return label
}
function showContext(options,lang){
  if(hasDetail()){
    const data=lang==="en"?$("extraEn").value.trim():[$("extra").value.trim(),$("choice").value].filter(Boolean).join(" · ");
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
  setText("variantCount",variants.length+(variants.length===1?" variante":" variantes"));
  setText("reply",variants[variantIndex]||"…");
  setText("sampleNumber",variants.length?(variants.length===1?"Respuesta fija":"Variante "+(variantIndex+1)+" de "+variants.length):"Añade una respuesta");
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
  setText("dmWord",word);setText("simState",$("enabled").value==="no"?"Pausada · Demo":"Simulación");
  if(editing)setText("draftTitle",keywords($("key").value).join(", ")||"Escribe una palabra clave");
  const primary=editing?.id==="base"&&keywords($("key").value).includes(item.key);
  setText("name",name);setText("sender",name);
  setText("post",$("channel").value==="dm"?"Instagram · Mensaje directo":primary?item.post+" Comenta «"+word+"».":"Comenta «"+word+"» y te envío los detalles.");
  setText("word",word);previewComment();refreshSteps();
  $("bilingual").checked=isLang();
  $("extraEnBox").hidden=!isLang();
  $("promptBox").hidden=$("engBox").hidden=!isLang();
  setText("msgLabel",isLang()?"Mensaje privado en español":"Mensaje privado");
  $("next").hidden=true;$("next").replaceChildren();picked=clicked="";result();
  const opts=makeMessage($("intro"),isLang()?$("prompt").value:message("es"));
  if(isLang()){
    function showLanguage(text,lang,scroll){
      languageShown=lang;
      const next=follow(text,message(lang));
      showContext(next,lang);buttons.forEach((v,i)=>link(next,title(i,lang),i,lang));
      if(scroll)$("next").scrollIntoView({block:"nearest"})
    }
    for(const [text,lang] of [["Español","es"],["English","en"]]){
      labelButton(opts,text,()=>showLanguage(text,lang,true));
      if(languageShown===lang)showLanguage(text,lang,false)
    }
  }else {showContext(opts,"es");buttons.forEach((v,i)=>{
    const text=title(i);
    if(mode==="url")link(opts,text,i,"es");
    else labelButton(opts,text,()=>{
      const next=follow(text,"Has elegido «"+text+"». Aquí tienes el enlace 👇");
      link(next,"Abrir enlace",i,"es");$("next").scrollIntoView({block:"nearest"})
    })
  })}
}
function drawFields(){
  $("fields").replaceChildren();
  setText("count",buttons.length+" de 3 botones");
  $("add").disabled=buttons.length>=3;
  buttons.forEach((v,i)=>{
    const card=document.createElement("section"),head=document.createElement("div"),n=document.createElement("strong");
    card.className="linkCard";head.className="row";n.textContent="Botón 0"+(i+1);head.append(n);
    const remove=labelButton(head,"×",()=>{buttons.splice(i,1);drawFields();draw()});
    remove.className="remove";remove.setAttribute("aria-label","Quitar botón "+(i+1));remove.disabled=buttons.length===1;
    card.append(head);
    function pair(english){
      const row=document.createElement("div");row.className="linkPair";card.append(row);
      function field(key,label,isUrl,placeholder){
        const wrap=document.createElement("label"),input=document.createElement("input"),error=document.createElement("small");
        wrap.textContent=label;
        input.value=v[key];input.placeholder=placeholder;input.type=isUrl?"url":"text";
        input.maxLength=isUrl?2048:20;
        input.setAttribute("aria-label",label+" del botón "+(i+1));
        error.className="error";error.textContent="Usa una URL con https:// o http://.";error.hidden=true;
        function validate(){
          if(!isUrl)return;
          const ok=(english&&!input.value.trim())||valid(input.value.trim());
          input.setAttribute("aria-invalid",String(!ok));error.hidden=ok
        }
        input.oninput=()=>{v[key]=input.value;validate();if(isLang())languageShown=english?"en":"es";draw()};
        wrap.append(input,error);row.append(wrap);validate()
      }
      field(english?"en":"text",english?"Texto EN":isLang()?"Texto ES":"Texto",false,english?"Igual que en ES":"Ver más");
      field(english?"enUrl":"url",english?"Enlace EN · opcional":isLang()?"Enlace ES":"Enlace",true,english?"Usar el mismo enlace":"https://…")
    }
    pair(false);if(isLang())pair(true);
    $("fields").append(card)
  })
}
const fields=["key","pub","msg","eng","mode","prompt","extraEn","extra","fieldName","choice","first","side","channel","enabled"];
const modeNames={pick:"Confirma en el chat",url:"Enlace directo",lang:"Elige idioma"};
const channelNames={comment:"Comentario",dm:"Mensaje directo",both:"Comentario y DM"};
const seedRows=[
  [["MENÚ","Aquí tienes los sabores y los precios de esta semana.","Ver menú","menu"],["ENCARGO","Cuéntanos para cuántas personas es tu celebración.","Pedir presupuesto","encargos"]],
  [["ENVÍO","Consulta los plazos y gastos de envío de tu pedido.","Ver envíos","envios"],["COLORES","Elige el color que mejor combina contigo.","Ver colores","colores"]],
  [["DEMO","Así organizo las respuestas automáticas de mis redes.","Probar la demo","demo"],["GUÍA","Aquí tienes mi guía para crear imágenes con IA.","Ver guía","guia"]]
];
function starter(i){
  const item=examples[i],info=cases[i];
  const base={id:"base",key:[item.key,["CAJAS","BOLSOS","SKILLS"][i]].join(", "),pub:item.pub,msg:item.msg,eng:item.eng,mode:item.mode,
    prompt:defaultPrompt,extraEn:extraEnglish[i],extra:info.value,fieldName:info.field,choice:info.options[0],first:info.first,side:info.side,
    showPublic:true,showDetail:i!==2,channel:"comment",enabled:"yes",style:i===2?"base":"preset",
    buttons:item.labels.map((text,j)=>({text,url:info.urls[j],en:item.en[j],enUrl:""}))};
  return [base,...seedRows[i].map(([key,msg,text,path],j)=>({...base,id:path,key,msg,eng:"Hi! Here's the link you asked for.",pub:"¡Listo! Te he enviado los detalles por privado.",channel:j?"both":"dm",mode:j?"pick":"url",enabled:j?"no":"yes",
    buttons:[{text,url:"https://"+["magdalenas","marisol","triplex"][i]+".example/"+path,en:"Open link",enUrl:""}]}))]
}
const storageKey="triplex.demo.reglas.v1";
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
  return !editing||original===JSON.stringify(snapshot())||confirm("¿Salir sin guardar los cambios de esta regla?")
}
function icon(name){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");
  svg.setAttribute("aria-hidden","true");use.setAttribute("href","#"+name);svg.append(use);return svg
}
function listRules(){
  const list=$("items"),q=$("filter").value.trim().toLocaleUpperCase("es");
  const visible=lists[current].filter(r=>keywords(r.key).some(word=>word.includes(q)));
  $("work").append($("ruleEditor"));$("ruleEditor").hidden=true;
  list.replaceChildren();setText("ruleCount","· "+lists[current].length);
  setText("storageNote",local?"Guardado local en este navegador. La demo no envía mensajes.":"Los cambios se conservan solo durante esta sesión. La demo no envía mensajes.");
  if(!visible.length){
    const empty=document.createElement("p");empty.id="emptyRules";empty.textContent=q?"No hay coincidencias. Prueba otra palabra.":"Todavía no hay reglas. Pulsa «Nueva regla» para crear la primera.";list.append(empty)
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
    const suffix=document.createElement("em");suffix.textContent=r.buttons.length===1?"botón":"botones";qty.append(suffix);
    main.setAttribute("aria-label",[r.key,channelNames[r.channel],modeNames[r.mode],r.buttons.length+" "+suffix.textContent].join(" · "));
    main.append(keyword,channel,mode,qty);
    const state=document.createElement("span"),active=r.enabled==="yes";
    state.className=active?"ruleState on":"ruleState";state.textContent=active?"Activa":"Pausada";row.append(state);
    function control(symbol,action,fn){
      const b=labelButton(row,"",fn);b.title=action+" "+r.key;b.setAttribute("aria-label",b.title);b.className="iconBtn "+symbol;b.append(icon(symbol))
    }
    control("pencil","Editar",open);
    control("trash","Eliminar",()=>{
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
  setText("editingLabel",row?"Editar regla":"Nueva regla");
  setText("draftTitle",row?data.key:"Escribe una palabra clave");
  fill(editing);original=JSON.stringify(snapshot());
  panel.scrollIntoView({block:"start"});$("key").focus({preventScroll:true})
}
$("newRule").onclick=()=>{
  const base=starter(current)[0];
  editRule({...base,id:null,key:"",style,buttons:[{text:"Ver más",url:"https://ejemplo.test/enlace",en:"Learn more",enUrl:""}],
    msg:"¡Hola! Aquí tienes la información que me has pedido.",eng:"Hi! Here’s the information you requested.",pub:"¡Listo! Te lo he enviado por privado 📩\n¡Hecho! Revisa tus mensajes o solicitudes 🙌\nTe lo paso por DM. ¡Gracias por comentar!"})
};
$("cancel").onclick=()=>showList();
$("reset").onclick=()=>fill(editing);
$("filter").oninput=listRules;
$("cancelDelete").onclick=()=>$("deleteDialog").close();
$("removeRule").onclick=()=>{
  lists[current]=lists[current].filter(r=>r.id!==removing.id);persist();highlight=null;
  $("deleteDialog").close();showList("Regla «"+removing.key+"» eliminada.")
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
  if(!data.key)return warn("key","Escribe una palabra clave.");
  const conflict=words.find(word=>rows.some(r=>r.id!==data.id&&r.enabled==="yes"&&data.enabled==="yes"&&
    (r.channel===data.channel||r.channel==="both"||data.channel==="both")&&keywords(r.key).includes(word)));
  if(conflict)return warn("key","«"+conflict+"» ya está activa en otra regla del mismo canal.");
  if(data.channel!=="dm"&&publicVisible()&&!publicVariants(data.pub).length)return warn("pub","Escribe una respuesta para el comentario.");
  if(!data.msg.trim())return warn("msg","Escribe el mensaje privado.");
  if(isLang()&&!data.prompt.trim())return warn("prompt","Escribe la pregunta para elegir idioma.");
  if(isLang()&&!data.eng.trim())return warn("eng","Escribe el mensaje en inglés.");
  for(const [i,b] of data.buttons.entries()){
    const inputs=$("fields").children[i].querySelectorAll("input");
    if(!b.text.trim())return warn(inputs[0],"Escribe el texto del botón.");
    if(!valid(b.url.trim()))return warn(inputs[1],"Introduce un enlace válido.");
    if(isLang()&&b.enUrl.trim()&&!valid(b.enUrl.trim()))return warn(inputs[3],"Introduce un enlace válido o deja el campo vacío.")
  }
  if(isNew)data.id="r"+Date.now();
  lists[current]=[data,...rows.filter(r=>r.id!==data.id)];highlight=data.id;preferred=null;persist();
  showList("«"+data.key+"» "+(isNew?"creada":"actualizada")+(local?" y guardada.":" para esta sesión."))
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
  buttons.push({text:"Nuevo botón",url:"https://ejemplo.test/enlace-"+(buttons.length+1),en:"",enUrl:""});
  drawFields();draw();$("fields").lastElementChild.querySelector("input").select()
};
for(const id of ["first","side","showPublic","showDetail"])$(id).onchange=setWorkspace;
$("mode").onchange=()=>{
  languageShown="";if(!isLang())singleMode=$("mode").value;
  drawFields();draw()
};
$("bilingual").onchange=()=>{$("mode").value=$("bilingual").checked?"lang":singleMode;drawFields();draw()};
for(const id of ["pub","msg","eng","prompt","extra","extraEn","fieldName","choice"])$(id).oninput=()=>{
  if(isLang()&&["msg","extra","eng","extraEn","prompt"].includes(id))languageShown=id==="prompt"?"":id==="eng"||id==="extraEn"?"en":"es";
  updateBrand();draw()
};
$("ask").onclick=()=>{
  const sample=!editing&&!lists[current].length?["Quiero configurar mi primera regla."]:["Respuestas en Instagram · "+$("key").value,"Recorrido · "+$("mode").selectedOptions[0].textContent,"Botones · "+buttons.map(b=>b.text).join(" / ")];
  if(isCustom())sample.push("Primer bloque · "+$("first").selectedOptions[0].textContent,"Respuesta pública · "+(publicVisible()?"Sí":"No"));
  if(hasDetail())sample.push("Campo adicional · "+$("fieldName").value);
  $("body").value=["Hola, Carlos. Me interesa una propuesta de automatización de redes sociales.","","Mi negocio y mis redes son…","La tarea que más repito es…","Lo hago unas … veces al mes.","Me gustaría tenerlo listo para…","","Ejemplo probado · "+examples[current].business,"Me interesa el panel "+(style==="base"?"estándar":"a medida"),...sample,"","¿Me puedes indicar el precio y el plazo?"].join("\n");
  $("contact").showModal()
};
$("close").onclick=()=>$("contact").close();
$("mail").onclick=()=>{$("mail").href="mailto:triplexsolutio@gmail.com?subject="+encodeURIComponent("Automatización de redes sociales · "+(style==="base"?"Estándar":"A medida"))+"&body="+encodeURIComponent($("body").value)};
choose(2);
