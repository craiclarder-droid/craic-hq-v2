const SUPABASE_URL = "https://svbappqtjnkivjbcxcpg.supabase.co";
const SUPABASE_KEY = "sb_publishable_ZzpDMdUmxkcHu00qnaA4QA_OBaT5KJi";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
const DB_KEY = "craic_hq_v2";

const seed = {
  blends: [
    {id:"GH",name:"Garlic / Herb",retail:4.49,wholesale:2.50,market:4.50},
    {id:"SC",name:"Salt / Chilli",retail:4.49,wholesale:2.50,market:4.50},
    {id:"SS",name:"Smokey / Sweet",retail:4.49,wholesale:2.50,market:4.50},
    {id:"HS",name:"Highlander Salt",retail:4.49,wholesale:2.50,market:4.50},
    {id:"MX",name:"Mexican Mix",retail:4.49,wholesale:2.50,market:4.50},
    {id:"KH",name:"Kebab House",retail:4.49,wholesale:2.50,market:4.50},
    {id:"LH",name:"Lemon / Herb",retail:4.49,wholesale:2.50,market:4.50}
  ],
  stock: [
    {blendId:"GH",qty:0,low:10},{blendId:"SC",qty:0,low:10},{blendId:"SS",qty:0,low:10},
    {blendId:"HS",qty:0,low:10},{blendId:"MX",qty:0,low:10},{blendId:"KH",qty:0,low:10},{blendId:"LH",qty:0,low:10}
  ],
  resources: [
    ["salt","Coarse Sea Salt","Ingredient","g"],["garlic","Garlic Minced 8/16","Ingredient","g"],
    ["blackpepper","Black Peppercorns Whole","Ingredient","g"],["onion","Kibbled Onion","Ingredient","g"],
    ["brownsugar","Light Brown Sugar","Ingredient","g"],["fenugreek","Fenugreek Whole","Ingredient","g"],
    ["oregano","Oregano Rubbed","Ingredient","g"],["thyme","Thyme Rubbed","Ingredient","g"],
    ["lemon","Lemon Peel Dried","Ingredient","g"],["pinkpepper","Pink Peppercorn Whole","Ingredient","g"],
    ["paprika","Paprika Noblesweet","Ingredient","g"],["smokedsalt","Maldon Smoked Sea Salt","Ingredient","g"],
    ["chilli","Chilli Crushed","Ingredient","g"],["coriander","Coriander Whole","Ingredient","g"],
    ["juniper","Juniper Berries","Ingredient","g"],["caraway","Caraway Whole","Ingredient","g"],
    ["fennel","Fennel Seed Whole","Ingredient","g"],["pimento","Pimento Whole","Ingredient","g"],
    ["parsley","Parsley","Ingredient","g"],["whitepepper","Pepper White Whole","Ingredient","g"],
    ["marjoram","Marjoram Rubbed","Ingredient","g"],["cumin","Cumin Whole","Ingredient","g"],
    ["ginger","Ginger Ground","Ingredient","g"],["cinnamon","Ground Cinnamon","Ingredient","g"],
    ["cayenne","Cayenne","Ingredient","g"],["pouch","Black Pouch","Packaging","item"],
    ["frontlabel","Front Label","Packaging","item"],["backlabel","Back Label","Packaging","item"],
    ["desiccant","Desiccant","Packaging","item"],["outerbox","Outer Box","Packaging","item"],
    ["tape","Tape","Packaging","item"],["postage","Postage","Packaging","item"]
  ].map(x=>({id:x[0],name:x[1],type:x[2],unit:x[3],qty:0,supplier:"",costPerUnit:0,reorder:0})),
  recipes: {
    GH:{salt:10,garlic:30,blackpepper:5,onion:5,brownsugar:5,fenugreek:5,oregano:3,thyme:3,lemon:1,pinkpepper:1},
    SC:{salt:40,chilli:25,garlic:10,brownsugar:13,blackpepper:2,coriander:2,juniper:1,caraway:1,fennel:.5,pimento:.5},
    SS:{brownsugar:20,paprika:19,smokedsalt:12,garlic:12,salt:5,onion:5,blackpepper:1},
    HS:{salt:40,parsley:9,onion:8,thyme:6,lemon:5,whitepepper:4,marjoram:4},
    KH:{salt:25,paprika:10,cumin:12,coriander:7,garlic:5,ginger:2,lemon:2,cayenne:2,cinnamon:3,blackpepper:1,brownsugar:1},
    MX:{paprika:16,salt:18,garlic:10,cumin:7,coriander:3,brownsugar:6,cayenne:2,lemon:3,onion:5,blackpepper:1,smokedsalt:5},
    LH:{salt:26,lemon:7,garlic:15,oregano:4,thyme:4,parsley:5,blackpepper:2,onion:5,brownsugar:2}
  },
  ingredientBatches:[],
  productionRuns:[], productionPlans:[], productionDraft:null, customers:[], wholesaleStockists:[], orders:[], deliveries:[], movements:[], haccp:[], activity:[], packagingConfig:{pouch:{enabled:true,qtyPerPouch:1},frontlabel:{enabled:true,qtyPerPouch:1},backlabel:{enabled:true,qtyPerPouch:1},desiccant:{enabled:false,qtyPerPouch:0}}, settings:{businessName:"Craic Larder",address:"",ehoNumber:"",defaultOperator:"James",labourPerBatch:0}
};

let db = loadAndMigrate();

function showCloudStatus(message, ok = false) {
  let box = document.getElementById("craicCloudStatus");
  if (!box) {
    box = document.createElement("div");
    box.id = "craicCloudStatus";
    box.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;padding:12px 14px;border-radius:8px;font:600 14px/1.35 system-ui,-apple-system,sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.25);";
    document.body.appendChild(box);
  }
  box.style.background = ok ? "#dff5e3" : "#ffe1e1";
  box.style.color = ok ? "#155724" : "#7a1010";
  box.style.border = ok ? "1px solid #9bd3a5" : "1px solid #e7a1a1";
  box.textContent = message;
}

function cloudErrorText(error) {
  if (!error) return "Unknown Supabase error";
  return [error.message, error.details, error.hint, error.code].filter(Boolean).join(" | ");
}

async function loadFromCloud() {
  const { data: { user } } = await supabaseClient.auth.getUser();

  if (!user) {
    showCloudStatus("CLOUD: NOT LOGGED IN — cloud sync cannot run.");
    console.log("Craic HQ: no Supabase login - using local data.");
    return false;
  }

  const { data, error } = await supabaseClient
    .from("craic_app_data")
    .select("data")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    showCloudStatus("CLOUD LOAD FAILED: " + cloudErrorText(error));
    console.error("Craic HQ cloud load failed:", error);
    return false;
  }

  if (data?.data) {
    localStorage.setItem(DB_KEY, JSON.stringify(data.data));
    db = loadAndMigrate();
    showCloudStatus("CLOUD: CONNECTED — data loaded from Supabase.", true);
    console.log("Craic HQ loaded from Supabase.");
    return true;
  }

  showCloudStatus("CLOUD: LOGGED IN — no cloud record yet. Creating it now...");
  console.log("Craic HQ: no cloud database found yet.");
  return false;
}
let currentView = "dashboard";
let preparedProduction = null;
const app = document.getElementById("app");

function clone(x){return JSON.parse(JSON.stringify(x))}
function uidSeed(name){return 'wh-seed-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}
function loadAndMigrate(){
  let loaded=null;
  for(const key of [DB_KEY,"craic_hq_v1"]){
    const raw=localStorage.getItem(key);
    if(raw){try{loaded=JSON.parse(raw);break}catch{}}
  }
  const out=loaded||clone(seed);
  for(const [k,v] of Object.entries(seed)) if(out[k]===undefined) out[k]=clone(v);
  // Initial directory transcribed from the user's October 2026 spreadsheet screenshot.
  // Only clearly readable names, towns and statuses are imported; missing details stay blank.
  if(!out.wholesaleScreenshotSeeded){
    if(!Array.isArray(out.wholesaleStockists))out.wholesaleStockists=[];
    const screenshotStockists=[["Connors Butchers","Troon","Cold"],["Struan Apiaries","Dingwall","Cold"],["Valhalla Croft","Brora","Cold"],["Arkleston Farmshop","Arkleston","Active"],["Gowanlea","Johnstone","Active"],["The Yellow Deli","Cullen","Active"],["Balgown Croft","Skye","Active"],["Elf Bothy","Beith","Active"],["Village Butchers","Newtownabbey","Active"],["ARL Agri","Caithness","Cold"],["Scott Brothers Butchers","Dundee","Lead"],["Mhor Bread","Callander","Prospect"],["The Wee Larder Aberfoyle","Aberfoyle","Active"],["Elderslie Butchers","Elderslie","Active"],["Bickets","Barrhead","Active"]];
    const existing=new Set(out.wholesaleStockists.map(x=>String(x.shopName||"").trim().toLowerCase()));
    for(const [shopName,location,status] of screenshotStockists){
      if(existing.has(shopName.toLowerCase()))continue;
      out.wholesaleStockists.push({id:uidSeed(shopName),shopName,location,status,wholesaleOrders:[],notes:"Imported from original stockist spreadsheet screenshot; review and update details."});
    }
    out.wholesaleScreenshotSeeded=true;
  }
  // 22 Oct: newly confirmed stockists and Connor's restock. Idempotent, non-destructive.
  if(!out.wholesaleOctoberUpdate2026){
    if(!Array.isArray(out.wholesaleStockists))out.wholesaleStockists=[];
    const names=new Set(out.wholesaleStockists.map(x=>String(x.shopName||"").trim().toLowerCase()));
    for(const [shopName,location] of [["Gledbrook Butchers","Paisley"],["A.D. Paton Butchers","Largs"]]){
      if(!names.has(shopName.toLowerCase()))out.wholesaleStockists.push({id:uidSeed(shopName),shopName,location,status:"Active",wholesaleOrders:[],notes:"Confirmed as a stockist by owner 22 Oct 2026. Order dates and quantities to be added."});
    }
    const connor=out.wholesaleStockists.find(x=>/connors? butchers/i.test(String(x.shopName||"")));
    if(connor){
      if(!connor.status||connor.status==="Cold"||connor.status==="Prospect")connor.status="Active";
      connor.notes=[connor.notes||"","Restock confirmed by owner 22 Oct 2026; exact order date, quantity and value not recorded."].filter(Boolean).join("\n");
    }
    out.wholesaleOctoberUpdate2026=true;
  }
  if(!Array.isArray(out.ingredientBatches)) out.ingredientBatches=[];
  if(!Array.isArray(out.productionPlans)) out.productionPlans=[];
  if(out.productionDraft===undefined) out.productionDraft=null;
  if(!out.packagingConfig || typeof out.packagingConfig!=="object"){
    out.packagingConfig={
      pouch:{enabled:true,qtyPerPouch:1},
      frontlabel:{enabled:true,qtyPerPouch:1},
      backlabel:{enabled:true,qtyPerPouch:1},
      desiccant:{enabled:false,qtyPerPouch:0}
    };
  }
  for(const r of out.resources.filter(x=>x.type==="Packaging")){
    if(!out.packagingConfig[r.id])out.packagingConfig[r.id]={enabled:false,qtyPerPouch:0};
  }
  out.resources=out.resources.map(r=>({...r,batch:undefined,active:r.active!==false}));
  out.blends=out.blends.map(b=>({...b,active:b.active!==false}));
  localStorage.setItem(DB_KEY,JSON.stringify(out));
  return out;
}
async function save() {
  // Keep a local emergency copy
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  try {const key=DB_KEY+"-daily-snapshots",snapshots=JSON.parse(localStorage.getItem(key)||"[]");if(!snapshots.some(s=>s.date===today())){snapshots.push({date:today(),data:clone(db)});localStorage.setItem(key,JSON.stringify(snapshots.slice(-7)));}}catch(e){console.warn("Local versioned backup unavailable",e); }

  // Save the full Craic HQ database to Supabase
  const { data: { user } } = await supabaseClient.auth.getUser();

  if (!user) {
    showCloudStatus("CLOUD SAVE SKIPPED: not logged into Supabase.");
    console.warn("Craic HQ: not logged into Supabase - cloud save skipped.");
    return;
  }

  const { error } = await supabaseClient
    .from("craic_app_data")
    .upsert({
      id: user.id,
      data: db,
      updated_at: new Date().toISOString()
    }, {
      onConflict: "id"
    });

  if (error) {
    showCloudStatus("CLOUD SAVE FAILED: " + cloudErrorText(error));
    console.error("Craic HQ cloud save failed:", error);
  } else {
    showCloudStatus("CLOUD: CONNECTED — save successful.", true);
    console.log("Craic HQ saved to Supabase.");
  }
}
function uid(prefix){return prefix+"-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6)}
function today(){return new Date().toISOString().slice(0,10)}
function blend(id){return db.blends.find(x=>x.id===id)}
function stock(id){return db.stock.find(x=>x.blendId===id)}
function resource(id){return db.resources.find(x=>x.id===id)}
function activeResources(){return db.resources.filter(r=>r.active!==false)}
function activeBlends(){return db.blends.filter(b=>b.active!==false)}
function packagingUsage(){
  const config=db.packagingConfig||{};
  return db.resources
    .filter(r=>r.type==="Packaging"&&r.active!==false)
    .map(r=>({resource:r,enabled:config[r.id]?.enabled===true,qtyPerPouch:Number(config[r.id]?.qtyPerPouch||0)}))
    .filter(x=>x.enabled&&x.qtyPerPouch>0);
}
function packagingRequiredForPouches(pouches){
  return packagingUsage().map(x=>({resourceId:x.resource.id,qty:Number(pouches)*x.qtyPerPouch,qtyPerPouch:x.qtyPerPouch}));
}
function lot(id){return db.ingredientBatches.find(x=>x.id===id)}
function esc(s){return String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[m]))}
function options(items,valueKey,labelKey,selected=""){return items.map(x=>`<option value="${esc(x[valueKey])}" ${String(x[valueKey])===String(selected)?"selected":""}>${esc(x[labelKey])}</option>`).join("")}
function fmt(n){return Number(n||0).toLocaleString(undefined,{maximumFractionDigits:3})}
function money(n){return "£"+Number(n||0).toFixed(2)}
function batchCode(blendId,date){
  const d=new Date(date+"T12:00:00");
  const base=`${blendId}-${String(d.getDate()).padStart(2,"0")}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getFullYear()).slice(-2)}`;
  const count=db.productionRuns.filter(r=>r.batchCode===base||r.batchCode.startsWith(base+"-")).length;
  return count?`${base}-${count+1}`:base;
}
function availableLots(resourceId){
  return db.ingredientBatches.filter(b=>b.resourceId===resourceId&&Number(b.remaining)>0)
    .sort((a,b)=>(a.receivedDate||"").localeCompare(b.receivedDate||""));
}
function recalcResourceQty(resourceId){
  const r=resource(resourceId);
  if(r) r.qty=availableLots(resourceId).reduce((sum,b)=>sum+Number(b.remaining||0),0);
}
function logActivity(type,details,date=today()){
  if(!Array.isArray(db.activity)) db.activity=[];
  db.activity.push({id:uid("ACT"),date,time:new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}),type,details});
}
function resourceValue(type){
  return db.resources.filter(r=>r.type===type).reduce((sum,r)=>sum+(Number(r.qty||0)*Number(r.costPerUnit||0)),0);
}
function blendCost(blendId){
  const rec=db.recipes[blendId]||{};
  const ingredients=Object.entries(rec).map(([rid,qty])=>({rid,qty:Number(qty),cost:Number(resource(rid)?.costPerUnit||0)*Number(qty)}));
  const packaging=packagingUsage().map(x=>({
    rid:x.resource.id,
    qty:x.qtyPerPouch,
    cost:Number(x.resource.costPerUnit||0)*x.qtyPerPouch
  }));
  const ingredientCost=ingredients.reduce((a,b)=>a+b.cost,0);
  const packagingCost=packaging.reduce((a,b)=>a+b.cost,0);
  return {ingredients,packaging,ingredientCost,packagingCost,total:ingredientCost+packagingCost};
}
function finishedStockCostValue(){
  return db.stock.reduce((sum,s)=>sum+(Number(s.qty||0)*blendCost(s.blendId).total),0);
}
function finishedStockRetailValue(){
  return db.stock.reduce((sum,s)=>sum+(Number(s.qty||0)*4),0);
}

function currentPlan(){
  return db.productionPlans.find(p=>p.status!=="Completed" && p.items.some(i=>i.status!=="Completed" && i.status!=="Cancelled")) || null;
}
function planTotals(plan){
  const totals={};
  if(!plan) return totals;
  for(const item of plan.items.filter(i=>i.status!=="Cancelled" && i.status!=="Completed")){
    const recipe=db.recipes[item.blendId]||{};
    for(const [rid,per] of Object.entries(recipe)){
      totals[rid]=(totals[rid]||0)+(Number(per)*Number(item.plannedQty||0));
    }
    for(const pkg of packagingRequiredForPouches(item.plannedQty||0)){
      totals[pkg.resourceId]=(totals[pkg.resourceId]||0)+pkg.qty;
    }
  }
  return totals;
}
function haccpForDate(date){
  return db.haccp.filter(h=>h.date===date).map(h=>h.id);
}
function updatePlanStatus(plan){
  if(!plan)return;
  const live=plan.items.filter(i=>i.status!=="Cancelled");
  plan.status=live.length&&live.every(i=>i.status==="Completed")?"Completed":live.some(i=>i.status==="Completed"||i.status==="In Progress")?"In Progress":"Planned";
}

function nav(v){currentView=v;render()}
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>nav(b.dataset.view));
document.getElementById("menuBtn").onclick=()=>document.getElementById("nav").scrollIntoView({behavior:"smooth"});

function render(){
  const map={dashboard,stock:stockView,planner:plannerView,resources:resourcesView,blends:blendsView,recipes:recipesView,production:productionView,orders:ordersView,customers:customersView,wholesale:wholesaleView,deliveries:deliveriesView,costing:costingView,reports:reportsView,traceability:traceabilityView,haccp:haccpView,settings:settingsView,backup:backupView};
  (map[currentView]||dashboard)();
  if(currentView==="dashboard") app.insertAdjacentHTML("afterbegin",dailyCommandCentre()+operationsAlerts());
  if(currentView==="planner"){app.insertAdjacentHTML("afterbegin",restockSuggestions());app.insertAdjacentHTML("afterbegin",smartProductionPanel());smartForecast();}
  if(currentView==="customers") app.insertAdjacentHTML("afterbegin",customerInsights());
  if(currentView==="haccp") app.insertAdjacentHTML("afterbegin",cleaningPanel());
  if(currentView==="costing") app.insertAdjacentHTML("afterbegin",overheadPanel());
  if(currentView==="reports") app.insertAdjacentHTML("afterbegin",efficiencyPanel());
}
function dashboard(){
  const lowBlends=db.stock.filter(s=>s.qty<=s.low).length;
  const lowResources=db.resources.filter(r=>Number(r.qty||0)<=Number(r.reorder||0)&&Number(r.reorder||0)>0).length;
  const rawValue=resourceValue("Ingredient");
  const packagingValue=resourceValue("Packaging");
  const finishedCost=finishedStockCostValue();
  const finishedRetail=finishedStockRetailValue();
  const recent=(db.activity||[]).slice(-10).reverse();
  app.innerHTML=`<div class="grid">
  <section class="card"><div class="muted">Current finished stock (estimated)</div><div class="kpi">${db.stock.reduce((a,b)=>a+Number(b.qty),0)}</div></section>
  <section class="card"><div class="muted">Low-stock blends</div><div class="kpi">${lowBlends}</div></section>
  <section class="card"><div class="muted">Low resources</div><div class="kpi">${lowResources}</div></section>
  <section class="card"><div class="muted">Open ingredient lots</div><div class="kpi">${db.ingredientBatches.filter(b=>b.remaining>0).length}</div></section>
  </div>
  <div class="grid">
  <section class="card"><h3>Inventory value</h3>
    <div class="metric-row"><span>Ingredients</span><b>${money(rawValue)}</b></div>
    <div class="metric-row"><span>Packaging</span><b>${money(packagingValue)}</b></div>
    <div class="metric-row"><span>Finished stock at cost</span><b>${money(finishedCost)}</b></div>
    <div class="metric-row"><span>Current finished stock · retail planning (£4/pouch)</span><b>${money(finishedRetail)}</b></div>
    <div class="metric-row"><span>Current finished stock · wholesale (£2.50/pouch)</span><b>${money(db.stock.reduce((sum,s)=>sum+Number(s.qty||0)*2.5,0))}</b></div>
  </section>
  <section class="card"><h3>Records</h3>
    <div class="metric-row"><span>Production batches</span><b>${db.productionRuns.length}</b></div>
    <div class="metric-row"><span>Completed orders</span><b>${db.orders.length}</b></div>
    <div class="metric-row"><span>HACCP records</span><b>${db.haccp.length}</b></div>
    <div class="metric-row"><span>Stock movements</span><b>${db.movements.length}</b></div>
  </section></div>
  <section class="card"><h2>Recent activity</h2>${recent.length?`<table><tr><th>Date</th><th>Time</th><th>Action</th><th>Details</th></tr>${recent.map(a=>`<tr><td>${a.date}</td><td>${a.time}</td><td>${esc(a.type)}</td><td>${esc(a.details)}</td></tr>`).join("")}</table>`:"<p>No activity recorded yet.</p>"}</section>`;
}
function plannerView(){
  const plan=currentPlan();
  const values={};
  if(plan) plan.items.forEach(i=>values[i.blendId]=i.plannedQty);

  const possible=activeBlends().map(b=>{
    const rec=db.recipes[b.id]||{};let max=Infinity,limiting="";
    for(const [rid,per] of Object.entries(rec)){
      if(Number(per)<=0)continue;
      const count=Math.floor(Number(resource(rid)?.qty||0)/Number(per));
      if(count<max){max=count;limiting=resource(rid)?.name||rid}
    }
    for(const pkg of packagingUsage()){
      const count=Math.floor(Number(pkg.resource.qty||0)/pkg.qtyPerPouch);
      if(count<max){max=count;limiting=pkg.resource.name}
    }
    if(max===Infinity)max=0;
    return {b,max,limiting};
  });

  app.innerHTML=`<section class="card"><h2>Multi-Blend Production Plan</h2>
  <div class="notice">Enter every blend you intend to make. The plan is saved permanently and remains available when you change tabs, close the app, or continue production on another day.</div>
  <label>Plan name</label><input id="planName" value="${esc(plan?.name||("Production Plan "+today()))}">
  <table><tr><th>Blend</th><th>Pouches planned</th><th>Current status</th><th>Completed batch</th></tr>
  ${activeBlends().map(b=>{
    const item=plan?.items.find(i=>i.blendId===b.id);
    return `<tr><td>${esc(b.name)}</td><td><input type="number" min="0" id="pq-${b.id}" value="${Number(values[b.id]||0)}"></td>
    <td>${esc(item?.status||"Not planned")}</td><td>${esc(item?.batchCode||"")}</td></tr>`;
  }).join("")}</table>
  <div class="actions"><button onclick="saveProductionPlan()">Save / Update Plan</button>
  ${plan?'<button class="secondary" onclick="clearProductionPlan()">Clear Active Plan</button>':""}</div></section>

  ${plan?renderPlanSummary(plan):'<section class="card"><p>No active production plan yet.</p></section>'}

  <section class="card"><h2>Current Stock Capacity</h2>
  <div class="grid">${possible.map(p=>`<section class="card plan-card"><h3>${esc(p.b.name)}</h3><div class="kpi">${p.max}</div><div class="muted">pouches possible now</div><p><b>Limiting item:</b> ${esc(p.limiting||"Recipe incomplete")}</p></section>`).join("")}</div></section>`;
}
function renderPlanSummary(plan){
  const totals=planTotals(plan);
  const rows=Object.entries(totals).map(([rid,need])=>{
    const r=resource(rid),have=availableLots(rid).filter(l=>r?.type==="Packaging"||!l.bestBefore||l.bestBefore>=today()).reduce((sum,l)=>sum+Number(l.remaining||0),0),short=Math.max(0,need-have);
    const status=plan.shoppingStatuses?.[rid] || (short>0?"Needs ordering":"In stock");
    return {rid,r,need,have,short,status};
  }).sort((a,b)=>(a.r?.name||"").localeCompare(b.r?.name||""));

  return `<section class="card"><h2>${esc(plan.name)}</h2>
  <p><b>Status:</b> ${esc(plan.status)} · <b>Created:</b> ${esc(plan.createdDate)}</p>
  <h3>Production Queue</h3>
  <table><tr><th>Blend</th><th>Planned</th><th>Status</th><th>Actual</th><th>Batch</th></tr>
  ${plan.items.filter(i=>i.status!=="Cancelled").map(i=>`<tr><td>${esc(blend(i.blendId)?.name||i.blendId)}</td><td>${i.plannedQty}</td><td>${esc(i.status)}</td><td>${i.actualQty||""}</td><td>${esc(i.batchCode||"")}</td></tr>`).join("")}</table>

  <h3>Combined Ingredient & Packaging Requirements</h3>
  <table><tr><th>Resource</th><th>Total needed</th><th>In stock</th><th>Short / spare</th><th>Ordering status</th></tr>
  ${rows.map(x=>`<tr><td>${esc(x.r?.name||x.rid)}</td><td>${fmt(x.need)} ${esc(x.r?.unit||"")}</td><td>${fmt(x.have)} ${esc(x.r?.unit||"")}</td>
  <td class="${x.short>0?'bad':'good'}">${x.short>0?"Order "+fmt(x.short):fmt(x.have-x.need)+" spare"} ${esc(x.r?.unit||"")}</td>
  <td><select onchange="setShoppingStatus('${x.rid}',this.value)">
  ${["Needs ordering","In basket","Ordered","Part received","Received","In stock"].map(s=>`<option ${s===x.status?"selected":""}>${s}</option>`).join("")}
  </select></td></tr>`).join("")}</table>
  <div class="actions"><button onclick="nav('production')">Open Production Queue</button></div></section>`;
}
window.saveProductionPlan=()=>{
  let plan=currentPlan();
  const items=activeBlends().map(b=>({blendId:b.id,plannedQty:Number(document.getElementById("pq-"+b.id).value||0)})).filter(i=>i.plannedQty>0);
  if(!items.length)return alert("Enter at least one blend quantity.");
  if(!plan){
    plan={id:uid("PLAN"),name:document.getElementById("planName").value.trim()||("Production Plan "+today()),createdDate:today(),status:"Planned",shoppingStatuses:{},items:items.map(i=>({id:uid("PI"),...i,status:"Planned",actualQty:null,batchCode:""}))};
    db.productionPlans.push(plan);
    logActivity("Production plan created",plan.name);
  }else{
    plan.name=document.getElementById("planName").value.trim()||plan.name;
    for(const entered of items){
      const existing=plan.items.find(i=>i.blendId===entered.blendId && i.status!=="Completed" && i.status!=="Cancelled");
      if(existing){
        existing.plannedQty=entered.plannedQty;
      }else{
        plan.items.push({id:uid("PI"),...entered,status:"Planned",actualQty:null,batchCode:""});
      }
    }
    for(const existing of plan.items){
      if(existing.status!=="Completed"&&!items.some(i=>i.blendId===existing.blendId))existing.status="Cancelled";
    }
    updatePlanStatus(plan);
    logActivity("Production plan updated",plan.name);
  }
  save();render();
}
window.setShoppingStatus=(rid,status)=>{
  const plan=currentPlan();if(!plan)return;
  plan.shoppingStatuses=plan.shoppingStatuses||{};plan.shoppingStatuses[rid]=status;save();
}
window.clearProductionPlan=()=>{
  const plan=currentPlan();if(!plan)return;
  if(!confirm("Clear the active plan? Completed production records will remain."))return;
  plan.items.filter(i=>i.status!=="Completed").forEach(i=>i.status="Cancelled");
  updatePlanStatus(plan);save();logActivity("Production plan cleared",plan.name);render();
}

function stockView(){
  app.innerHTML=`<section class="card"><h2>Add Opening Finished Stock</h2><div class="row"><div><label>Blend</label><select id="openBlend">${options(activeBlends(),"id","name")}</select></div><div><label>Quantity</label><input type="number" id="openQty" min="1"></div><div><label>Opening batch code</label><input id="openBatch" placeholder="e.g. GH-OPEN-160726"></div></div><button onclick="addOpeningFinished()">Add opening finished stock</button></section><section class="card"><h2>Finished Stock</h2>
  <table><tr><th>Blend</th><th>Total</th><th>Low level</th><th>Status</th></tr>
  ${db.stock.map(s=>`<tr><td>${blend(s.blendId).name}</td><td>${s.qty}</td>
  <td><input type="number" id="low-${s.blendId}" value="${s.low}"></td>
  <td><span class="badge ${s.qty<=s.low?'bad':'good'}">${s.qty<=s.low?'LOW':'OK'}</span> <button onclick="saveLow('${s.blendId}')">Save</button></td></tr>`).join("")}</table></section>
  <section class="card"><h2>Finished Batches</h2><table><tr><th>Batch</th><th>Blend</th><th>Made</th><th>Original</th><th>Remaining</th></tr>
  ${db.productionRuns.slice().reverse().map(r=>`<tr><td><b>${r.batchCode}</b></td><td>${blend(r.blendId).name}</td><td>${r.date}</td><td>${r.qty}</td><td>${r.remaining}</td></tr>`).join("")}</table></section>`;
}
window.saveLow=id=>{stock(id).low=Number(document.getElementById("low-"+id).value);save();render()}
window.addOpeningFinished=()=>{const blendId=document.getElementById("openBlend").value,qty=Number(document.getElementById("openQty").value),code=document.getElementById("openBatch").value.trim();if(qty<=0||!code)return alert("Enter quantity and an opening batch code.");stock(blendId).qty+=qty;db.productionRuns.push({id:uid("RUN"),date:today(),blendId,qty,batchCode:code,notes:"Opening finished stock",completedBy:"Opening Balance",inputs:[],remaining:qty,recipeSnapshot:clone(db.recipes[blendId]||{}),opening:true});db.movements.push({id:uid("MOV"),date:today(),type:"OPENING FINISHED IN",blendId,resourceId:"",qty,batchCode:code,notes:"Opening finished stock"});logActivity("Opening finished stock",`${code}: ${qty} ${blend(blendId).name}`);save();render()}

function stocktakeView(){
  const previous=db.stocktakeHistory||[];
  app.innerHTML=`<section class="card"><h2>Fresh Stocktake</h2><div class="notice">This resets ONLY ingredient and packaging availability. Recipes, costs, suppliers, production history and supplier lot records remain. Historical lots are closed, not deleted. Your separate backup remains important.</div>
  <p><b>Step 1:</b> Confirm a new stocktake. <b>Step 2:</b> Weigh and count stock. <b>Step 3:</b> Record each physical supplier batch under Deliveries → Save as opening balance.</p>
  <p>Last reset: ${previous.length?esc(previous[previous.length-1].date):"Never"}</p>
  <button class="danger" onclick="startFreshStocktake()">Start fresh stocktake - reset quantities</button>
  <p class="muted">For each ingredient lot, record the exact supplier batch code, best-before date and actual weight. Different supplier batches must be entered separately. Packaging can also be entered as an opening balance.</p></section>`;
}
window.startFreshStocktake=()=>{
  if(!confirm("START FRESH STOCKTAKE?\\n\\nThis will set all ingredient and packaging quantities to ZERO and close the remaining balance on existing supplier lots. Historical records will be preserved. Continue?"))return;
  const phrase=prompt('Type RESET STOCK to confirm. This cannot be undone without restoring a backup.');
  if(phrase!=='RESET STOCK')return alert('Stocktake cancelled. Nothing changed.');
  const stamp=new Date().toISOString(),snapshot={
    id:uid('STK'),date:stamp,
    resources:db.resources.map(r=>({id:r.id,name:r.name,qty:Number(r.qty||0)})),
    lots:db.ingredientBatches.map(l=>({id:l.id,remaining:Number(l.remaining||0)}))
  };
  db.stocktakeHistory=db.stocktakeHistory||[];
  db.stocktakeHistory.push(snapshot);
  db.ingredientBatches.forEach(l=>{l.remaining=0;l.stocktakeClosedAt=stamp;});
  db.resources.forEach(r=>{r.qty=0;});
  db.movements.push({id:uid('MOV'),date:today(),type:'STOCKTAKE RESET',qty:0,notes:'Physical stocktake reset; previous lot balances preserved in stocktakeHistory '+snapshot.id});
  logActivity('Fresh stocktake reset','All ingredient and packaging quantities set to zero; historical lots closed.');
  save();render();
  alert('Stock reset recorded. Now use Deliveries → Save as opening balance for each physically counted supplier batch. Check cloud save status before leaving.');
}
function resourcesView(){app.innerHTML=`<section class="card"><h2>Stocktake</h2><p>Old ingredient or packaging figures wrong? Start a fresh physical stocktake.</p><button onclick="stocktakeView()">Open Fresh Stocktake</button></section><section class="card"><h2>Add Ingredient or Packaging</h2><div class="row"><div><label>Name</label><input id="newResName"></div><div><label>Type</label><select id="newResType"><option>Ingredient</option><option>Packaging</option></select></div><div><label>Unit</label><select id="newResUnit"><option>g</option><option>kg</option><option>item</option><option>ml</option><option>litre</option><option>roll</option><option>box</option></select></div><div><label>Reorder level</label><input type="number" step="0.01" id="newResReorder" value="0"></div></div><div class="row"><div><label>Default supplier</label><input id="newResSupplier"></div><div><label>Cost per unit</label><input type="number" step="0.00001" id="newResCost" value="0"></div></div><button onclick="addResource()">Add resource</button></section><section class="card"><h2>Ingredients & Packaging</h2><input class="search-box" id="resSearch" placeholder="Search resources" oninput="renderResourceTable()"><div class="notice">Use Deliveries or Opening Balance to add physical stock.</div><div id="resourceTable"></div></section><section class="card"><h2>Record Stock Usage</h2><p>For labels used at markets, displays, samples or other non-production jobs. Deducts from existing stock without changing production.</p><div class="row"><div><label>Resource</label><select id="usageRes">${options(db.resources.filter(r=>r.active!==false),"id","name")}</select></div><div><label>Quantity</label><input id="usageQty" type="number" min="1" step="1"></div><div><label>Reason</label><select id="usageReason"><option>Market display</option><option>Samples</option><option>Damaged / wasted</option><option>Testing</option><option>Other</option></select></div></div><label>Notes</label><input id="usageNotes"><button onclick="recordManualUsage()">Deduct from stock</button><h3>Recent manual usage</h3><div id="usageHistory"></div></section>`;renderResourceTable();renderManualUsageHistory()}
window.stocktakeView=stocktakeView;
window.renderResourceTable=()=>{const q=(document.getElementById("resSearch")?.value||"").toLowerCase(),rows=db.resources.filter(r=>r.name.toLowerCase().includes(q)||r.type.toLowerCase().includes(q));document.getElementById("resourceTable").innerHTML=`<table><tr><th>Resource</th><th>Type</th><th>Available</th><th>Unit</th><th>Supplier</th><th>Cost/unit</th><th>Reorder</th><th>Actions</th></tr>${rows.map(r=>`<tr class="${r.active===false?'archived':''}"><td><input id="rn-${r.id}" value="${esc(r.name)}"></td><td><select id="rtp-${r.id}"><option ${r.type==="Ingredient"?"selected":""}>Ingredient</option><option ${r.type==="Packaging"?"selected":""}>Packaging</option></select></td><td>${fmt(r.qty)}</td><td><input id="ru-${r.id}" value="${esc(r.unit)}"></td><td><input id="rs-${r.id}" value="${esc(r.supplier||"")}"></td><td><input type="number" step="0.00001" id="rc-${r.id}" value="${r.costPerUnit||0}"></td><td><input type="number" step="0.01" id="rr-${r.id}" value="${r.reorder||0}"></td><td><div class="manager-actions"><button onclick="saveResource('${r.id}')">Save</button><button class="secondary" onclick="toggleResource('${r.id}')">${r.active===false?'Restore':'Archive'}</button></div></td></tr>`).join("")}</table>`}
window.renderManualUsageHistory=()=>{const el=document.getElementById("usageHistory");if(!el)return;const history=Array.isArray(db.manualResourceUsage)?db.manualResourceUsage:[];el.innerHTML=history.length?'<table><tr><th>Date</th><th>Resource</th><th>Qty</th><th>Reason</th><th>Notes</th></tr>'+history.slice(-20).reverse().map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.name)+'</td><td>'+fmt(x.qty)+'</td><td>'+esc(x.reason)+'</td><td>'+esc(x.notes)+'</td></tr>').join("")+'</table>':'<p>No manual usage recorded.</p>';};
window.recordManualUsage=()=>{const id=document.getElementById("usageRes").value,r=resource(id),qty=Number(document.getElementById("usageQty").value),reason=document.getElementById("usageReason").value,notes=document.getElementById("usageNotes").value.trim();if(!r||!Number.isInteger(qty)||qty<=0)return alert("Enter a whole number greater than zero.");if(qty>Number(r.qty||0))return alert("Not enough available stock.");const lots=availableLots(id);if(lots.reduce((sum,l)=>sum+Number(l.remaining||0),0)<qty)return alert("Supplier lot stock is insufficient. Check Deliveries or Stocktake; nothing deducted.");if(!confirm("Deduct "+qty+" "+r.unit+" of "+r.name+" for "+reason+"?"))return;let left=qty;const date=today(),usageId=uid("USE");for(const l of lots){if(left<=0)break;const take=Math.min(left,Number(l.remaining));l.remaining-=take;left-=take;db.movements.push({id:uid("MOV"),date,type:"RESOURCE OUT",blendId:"",resourceId:id,qty:-take,batchCode:"",supplierBatch:l.supplierBatch,notes:"Manual usage "+usageId+": "+reason+(notes?" — "+notes:"")});}recalcResourceQty(id);db.manualResourceUsage=db.manualResourceUsage||[];db.manualResourceUsage.push({id:usageId,date,resourceId:id,name:r.name,qty,unit:r.unit,reason,notes,cost:qty*Number(r.costPerUnit||0)});logActivity("Manual resource usage",r.name+": "+qty+" "+r.unit+" ("+reason+")");save();render();};
window.addResource=()=>{const name=document.getElementById("newResName").value.trim();if(!name)return alert("Enter a resource name.");const id="RES-"+Date.now().toString(36),type=document.getElementById("newResType").value;db.resources.push({id,name,type,unit:document.getElementById("newResUnit").value,qty:0,supplier:document.getElementById("newResSupplier").value,costPerUnit:Number(document.getElementById("newResCost").value),reorder:Number(document.getElementById("newResReorder").value),active:true});if(type==="Packaging"){db.packagingConfig=db.packagingConfig||{};db.packagingConfig[id]={enabled:false,qtyPerPouch:0};}logActivity("Resource added",name);save();render()}
window.saveResource=id=>{const r=resource(id);r.name=document.getElementById("rn-"+id).value.trim()||r.name;r.type=document.getElementById("rtp-"+id).value;if(r.type==="Packaging"){db.packagingConfig=db.packagingConfig||{};if(!db.packagingConfig[id])db.packagingConfig[id]={enabled:false,qtyPerPouch:0};}r.unit=document.getElementById("ru-"+id).value.trim()||r.unit;r.supplier=document.getElementById("rs-"+id).value;r.costPerUnit=Number(document.getElementById("rc-"+id).value);r.reorder=Number(document.getElementById("rr-"+id).value);save();logActivity("Resource updated",r.name);render()}
window.toggleResource=id=>{const r=resource(id);r.active=r.active===false;save();logActivity(r.active?"Resource restored":"Resource archived",r.name);render()}
function blendsView(){app.innerHTML=`<section class="card"><h2>Add Blend</h2><div class="row"><div><label>Blend name</label><input id="newBlendName"></div><div><label>Short code</label><input id="newBlendCode" maxlength="6" placeholder="e.g. GH"></div><div><label>Wholesale</label><input type="number" step="0.01" id="newBlendWholesale" value="2.50"></div><div><label>Retail</label><input type="number" step="0.01" id="newBlendRetail" value="4.49"></div><div><label>Market</label><input type="number" step="0.01" id="newBlendMarket" value="4.50"></div></div><button onclick="addBlend()">Add blend</button></section><section class="card"><h2>Manage Blends</h2><table><tr><th>Name</th><th>Code</th><th>Wholesale</th><th>Retail</th><th>Market</th><th>Actions</th></tr>${db.blends.map(b=>`<tr class="${b.active===false?'archived':''}"><td><input id="bn-${b.id}" value="${esc(b.name)}"></td><td><b>${esc(b.id)}</b></td><td><input type="number" step="0.01" id="bw-${b.id}" value="${b.wholesale}"></td><td><input type="number" step="0.01" id="br-${b.id}" value="${b.retail}"></td><td><input type="number" step="0.01" id="bm-${b.id}" value="${b.market}"></td><td><div class="manager-actions"><button onclick="saveBlend('${b.id}')">Save</button><button class="secondary" onclick="toggleBlend('${b.id}')">${b.active===false?'Restore':'Archive'}</button></div></td></tr>`).join("")}</table></section>`}
window.addBlend=()=>{const name=document.getElementById("newBlendName").value.trim(),code=document.getElementById("newBlendCode").value.trim().toUpperCase().replace(/[^A-Z0-9]/g,"");if(!name||!code)return alert("Enter a blend name and short code.");if(db.blends.some(b=>b.id===code))return alert("That blend code already exists.");db.blends.push({id:code,name,wholesale:Number(document.getElementById("newBlendWholesale").value),retail:Number(document.getElementById("newBlendRetail").value),market:Number(document.getElementById("newBlendMarket").value),active:true});db.stock.push({blendId:code,qty:0,low:10});db.recipes[code]={};logActivity("Blend added",name);save();render()}
window.saveBlend=id=>{const b=blend(id);b.name=document.getElementById("bn-"+id).value.trim()||b.name;b.wholesale=Number(document.getElementById("bw-"+id).value);b.retail=Number(document.getElementById("br-"+id).value);b.market=Number(document.getElementById("bm-"+id).value);save();logActivity("Blend updated",b.name);render()}
window.toggleBlend=id=>{const b=blend(id);b.active=b.active===false;save();logActivity(b.active?"Blend restored":"Blend archived",b.name);render()}

function recipesView(){
  const selected=document.getElementById("recipeBlend")?.value||db.blends[0].id;
  const rec=db.recipes[selected]||{};
  const lines=Object.entries(rec);
  app.innerHTML=`<section class="card"><h2>Master Recipes</h2>
  <div class="notice">Quantities are per retail pouch. Production multiplies these amounts by the number of pouches made.</div>
  <label>Blend</label><select id="recipeBlend" onchange="changeRecipeBlend()">${options(db.blends,"id","name",selected)}</select>
  <div id="recipeLines">
  ${lines.map(([rid,qty],i)=>recipeLine(i,rid,qty)).join("")}
  </div>
  <div class="actions"><button class="secondary" onclick="addRecipeLine()">Add ingredient</button><button onclick="saveRecipe()">Save master recipe</button></div>
  <p><b>Total pouch weight:</b> <span id="recipeTotal">${fmt(Object.values(rec).reduce((a,b)=>a+Number(b),0))}</span>g</p>
  </section>`;
}
function recipeLine(i,rid="",qty=""){return `<div class="recipe-line" data-i="${i}">
  <div><label>Ingredient</label><select class="recipe-resource">${options(activeResources().filter(r=>r.type==="Ingredient"),"id","name",rid)}</select></div>
  <div><label>Qty per pouch</label><input class="recipe-qty" type="number" step="0.01" value="${qty}"></div>
  <div><label>Unit</label><input value="g" disabled></div>
  <button class="danger" onclick="this.parentElement.remove();updateRecipeTotal()">Remove</button>
</div>`}
window.changeRecipeBlend=()=>render()
window.addRecipeLine=()=>{const box=document.getElementById("recipeLines");box.insertAdjacentHTML("beforeend",recipeLine(Date.now()));updateRecipeTotal()}
window.updateRecipeTotal=()=>{document.getElementById("recipeTotal").textContent=fmt([...document.querySelectorAll(".recipe-qty")].reduce((a,x)=>a+Number(x.value||0),0))}
window.saveRecipe=()=>{
  const blendId=document.getElementById("recipeBlend").value, rec={};
  document.querySelectorAll(".recipe-line").forEach(line=>{
    const rid=line.querySelector(".recipe-resource").value,qty=Number(line.querySelector(".recipe-qty").value);
    if(rid&&qty>0)rec[rid]=(rec[rid]||0)+qty;
  });
  db.recipes[blendId]=rec;save();alert("Master recipe saved.");render()
}

function productionView(){
  const plan=currentPlan();
  const queue=plan?plan.items.filter(i=>i.status==="Planned"||i.status==="In Progress"):[];
  const draft=db.productionDraft;
  app.innerHTML=`<section class="card"><h2>Production Queue</h2>
  ${plan?`<p><b>${esc(plan.name)}</b> · ${esc(plan.status)}</p>`:'<div class="notice">Create a saved plan in Production Planner first.</div>'}
  <table><tr><th>Blend</th><th>Planned</th><th>Status</th><th>Action</th></tr>
  ${queue.map(i=>`<tr><td>${esc(blend(i.blendId)?.name||i.blendId)}</td><td>${i.plannedQty}</td><td>${esc(i.status)}</td>
  <td><button onclick="startQueueItem('${plan.id}','${i.id}')">${i.status==="In Progress"?"Continue batch":"Start batch"}</button></td></tr>`).join("")}</table></section>
  <div id="productionPlan">${draft?renderProductionDraft(draft):""}</div>
  <section class="card"><h2>Production History</h2><table><tr><th>Batch</th><th>Date</th><th>Blend</th><th>Planned</th><th>Actual</th><th>By</th></tr>
  ${db.productionRuns.slice().reverse().map(r=>`<tr><td><b>${r.batchCode}</b></td><td>${r.date}</td><td>${esc(blend(r.blendId)?.name||r.blendId)}</td><td>${r.plannedQty||r.qty}</td><td>${r.qty}</td><td>${esc(r.completedBy||"")}</td></tr>`).join("")}</table></section>`;
}
window.startQueueItem=(planId,itemId)=>{
  const plan=db.productionPlans.find(p=>p.id===planId),item=plan?.items.find(i=>i.id===itemId);
  if(!item)return alert("Queue item not found.");
  item.status="In Progress";updatePlanStatus(plan);
  db.productionDraft={planId,itemId,date:today(),actualQty:item.actualQty||item.plannedQty,completedBy:db.settings?.defaultOperator||"James",notes:"",wastage:0,wastageReason:""};
  save();render();
}
function renderProductionDraft(draft){
  const plan=db.productionPlans.find(p=>p.id===draft.planId),item=plan?.items.find(i=>i.id===draft.itemId);
  if(!item)return "";
  const rec=db.recipes[item.blendId]||{};
  const qty=Number(draft.actualQty||item.plannedQty);
  draft.lotAllocations=draft.lotAllocations||{};
  const requirements=Object.entries(rec).map(([rid,per])=>({resourceId:rid,required:Number(per)*qty,lots:availableLots(rid)}));
  return `<section class="card"><h2>Complete ${esc(blend(item.blendId)?.name||item.blendId)}</h2>
  <div class="row"><div><label>Production date</label><input type="date" id="qdDate" value="${esc(draft.date||today())}"></div>
  <div><label>Planned pouches</label><input value="${item.plannedQty}" disabled></div>
  <div><label>Actual pouches made</label><input type="number" min="1" id="qdActual" value="${qty}" onchange="updateProductionDraft(true)"></div>
  <div><label>Operator</label><input id="qdBy" value="${esc(draft.completedBy||"")}" onchange="updateProductionDraft()"></div></div>
  <div class="row"><div><label>Wastage / lost pouches</label><input type="number" min="0" id="qdWaste" value="${Number(draft.wastage||0)}" onchange="updateProductionDraft()"></div>
  <div><label>Wastage reason</label><input id="qdWasteReason" value="${esc(draft.wastageReason||"")}" onchange="updateProductionDraft()"></div></div>
  <label>Production notes</label><textarea id="qdNotes" onchange="updateProductionDraft()">${esc(draft.notes||"")}</textarea>
  <h3>Exact Supplier Lots</h3><div class="actions"><button class="secondary" onclick="refreshSupplierAllocations()">Auto-allocate remaining stock</button></div>
  <div class="notice">Eligible lots are allocated earliest best-before first automatically. You can adjust the amounts, but every ingredient must be fully covered before the batch can be completed.</div>
  ${requirements.map(req=>renderLotAllocation(req,draft)).join("")}
  <h3>Packaging</h3>
  ${packagingUsage().length
    ? `<table><tr><th>Packaging</th><th>Per pouch</th><th>Total required</th></tr>
       ${packagingUsage().map(x=>`<tr><td>${esc(x.resource.name)}</td><td>${fmt(x.qtyPerPouch)}</td><td>${fmt(x.qtyPerPouch*qty)} ${esc(x.resource.unit)}</td></tr>`).join("")}</table>
       <p>Enabled packaging will be deducted FIFO.</p>`
    : "<p>No packaging items are enabled.</p>"}
  <h3>HACCP link</h3><p>${haccpForDate(draft.date||today()).length} HACCP records currently match this production date. They will be linked automatically.</p>
  <div class="actions"><button onclick="completeQueueBatch()">Complete Batch & Generate Code</button><button class="secondary" onclick="cancelProductionDraft()">Pause and return later</button></div></section>`;
}
function autoAllocateLots(resourceId,required){
  let left=Number(required),allocations=[];
  for(const l of availableLots(resourceId).filter(l=>!l.bestBefore||l.bestBefore>=today()).sort((a,b)=>(a.bestBefore||"9999").localeCompare(b.bestBefore||"9999"))){
    if(left<=0)break;
    const amount=Math.min(Number(l.remaining),left);
    if(amount>0)allocations.push({lotId:l.id,amount});
    left-=amount;
  }
  return allocations;
}
function topUpAllocations(resourceId,required,existing){
  const result=existing.map(a=>({...a}));
  let left=Number(required)-result.reduce((sum,a)=>sum+Number(a.amount||0),0);
  if(left<=0)return result;
  for(const l of availableLots(resourceId).filter(l=>!l.bestBefore||l.bestBefore>=today()).sort((a,b)=>(a.bestBefore||"9999").localeCompare(b.bestBefore||"9999"))){
    const entry=result.find(a=>a.lotId===l.id);
    const amount=Math.min(left,Math.max(0,Number(l.remaining)-Number(entry?.amount||0)));
    if(amount<=0)continue;
    if(entry)entry.amount=Number(entry.amount||0)+amount;
    else result.push({lotId:l.id,amount});
    left-=amount;
    if(left<=0)break;
  }
  return result;
}
function renderLotAllocation(req,draft){
  const r=resource(req.resourceId);
  let allocations=draft.lotAllocations?.[req.resourceId];
  const before=JSON.stringify(allocations||[]);
  if(!Array.isArray(allocations)||!allocations.length){
    allocations=autoAllocateLots(req.resourceId,req.required);
  }else if(!draft.manualAllocations?.[req.resourceId]){
    allocations=topUpAllocations(req.resourceId,req.required,allocations);
  }
  draft.lotAllocations[req.resourceId]=allocations;
  if(before!==JSON.stringify(allocations))save();
  const allocated=allocations.reduce((a,x)=>a+Number(x.amount||0),0);
  const short=Math.max(0,req.required-allocated);
  const statusClass=short>0?"bad":"good";
  const statusText=short>0?`SHORT ${fmt(short)} ${r?.unit||""}`:"FULLY ALLOCATED";
  return `<div class="batch-choice">
    <div><b>${esc(r?.name||req.resourceId)}</b> — need ${fmt(req.required)} ${esc(r?.unit||"")}</div>
    <div class="badge ${statusClass}">${statusText}</div>
    ${availableLots(req.resourceId).filter(l=>l.bestBefore&&l.bestBefore<today()).map(l=>`<p class="bad">Excluded: ${esc(l.supplierBatch)} — ${fmt(l.remaining)} ${esc(r?.unit||"")} — best before ${esc(l.bestBefore)}</p>`).join("")}
    ${allocations.map((a,i)=>{
      const l=lot(a.lotId);
      return `<div class="batch-line">
        <div><label>Supplier lot</label><select id="qaLot-${req.resourceId}-${i}" onchange="updateAllocation('${req.resourceId}',${i})">
          ${availableLots(req.resourceId).map(opt=>`<option value="${opt.id}" ${opt.id===a.lotId?"selected":""}>${esc(opt.supplierBatch)} · ${fmt(opt.remaining)} ${esc(r?.unit||"")} left · ${esc(opt.supplier)}</option>`).join("")}
        </select></div>
        <div><label>Amount used</label><input type="number" step="0.01" min="0" id="qaAmt-${req.resourceId}-${i}" value="${Number(a.amount||0)}" onchange="updateAllocation('${req.resourceId}',${i})"></div>
        <div><label>Available</label><input value="${fmt(l?.remaining||0)} ${esc(r?.unit||"")}" disabled></div>
        <button class="danger" onclick="removeAllocation('${req.resourceId}',${i})">Remove</button>
      </div>`;
    }).join("")}
    <div class="actions"><button class="secondary" onclick="addAllocation('${req.resourceId}')">Add another lot</button></div>
  </div>`;
}
window.addAllocation=(resourceId)=>{
  const d=db.productionDraft;if(!d)return;
  d.manualAllocations=d.manualAllocations||{};d.manualAllocations[resourceId]=true;
  d.lotAllocations=d.lotAllocations||{};
  d.lotAllocations[resourceId]=d.lotAllocations[resourceId]||[];
  const used=new Set(d.lotAllocations[resourceId].map(x=>x.lotId));
  const next=availableLots(resourceId).find(l=>!used.has(l.id));
  if(!next)return alert("No more supplier lots are available for this ingredient.");
  d.lotAllocations[resourceId].push({lotId:next.id,amount:0});
  save();render();
}
window.removeAllocation=(resourceId,index)=>{
  const d=db.productionDraft;if(!d)return;
  d.manualAllocations=d.manualAllocations||{};d.manualAllocations[resourceId]=true;
  d.lotAllocations?.[resourceId]?.splice(index,1);
  save();render();
}
window.updateAllocation=(resourceId,index)=>{
  const d=db.productionDraft;if(!d)return;
  d.manualAllocations=d.manualAllocations||{};d.manualAllocations[resourceId]=true;
  const lotEl=document.getElementById(`qaLot-${resourceId}-${index}`);
  const amtEl=document.getElementById(`qaAmt-${resourceId}-${index}`);
  d.lotAllocations=d.lotAllocations||{};
  d.lotAllocations[resourceId]=d.lotAllocations[resourceId]||[];
  d.lotAllocations[resourceId][index]={lotId:lotEl.value,amount:Number(amtEl.value||0)};
  save();render();
}
window.updateProductionDraft=(rebuildAllocations=false)=>{
  const d=db.productionDraft;if(!d)return;
  d.date=document.getElementById("qdDate")?.value||d.date;
  d.actualQty=Number(document.getElementById("qdActual")?.value||d.actualQty);
  d.completedBy=document.getElementById("qdBy")?.value||d.completedBy;
  d.notes=document.getElementById("qdNotes")?.value||"";
  d.wastage=Number(document.getElementById("qdWaste")?.value||0);
  d.wastageReason=document.getElementById("qdWasteReason")?.value||"";
  if(rebuildAllocations){d.lotAllocations={};d.manualAllocations={};}
  save();render();
}
window.refreshSupplierAllocations=()=>{if(!confirm("Recalculate supplier lots? Check the proposed lots against ingredients actually used."))return;updateProductionDraft(true);}
window.cancelProductionDraft=()=>{save();nav("planner")}
function consumeExactAllocations(resourceId,allocations,finishedCode,date){
  const uses=[];
  for(const a of allocations){
    const l=lot(a.lotId),amount=Number(a.amount||0);
    if(!l||amount<=0||Number(l.remaining)<amount)return {ok:false};
    l.remaining=Number(l.remaining)-amount;
    uses.push({lotId:l.id,supplierBatch:l.supplierBatch,qty:amount});
    db.movements.push({id:uid("MOV"),date,type:"RESOURCE OUT",blendId:"",resourceId,qty:-amount,batchCode:finishedCode,supplierBatch:l.supplierBatch,notes:`Used supplier lot ${l.supplierBatch} in ${finishedCode}`});
  }
  recalcResourceQty(resourceId);
  return {ok:true,uses};
}
function consumeFifo(resourceId,amount,finishedCode,date){
  let left=amount,uses=[];
  for(const l of availableLots(resourceId)){
    if(left<=0)break;
    const take=Math.min(Number(l.remaining),left);l.remaining-=take;left-=take;
    uses.push({lotId:l.id,supplierBatch:l.supplierBatch,qty:take});
    db.movements.push({id:uid("MOV"),date,type:"RESOURCE OUT",blendId:"",resourceId,qty:-take,batchCode:finishedCode,supplierBatch:l.supplierBatch,notes:`Used in ${finishedCode}`});
  }
  recalcResourceQty(resourceId);return {ok:left<=0,uses,left};
}
window.completeQueueBatch=()=>{
  updateProductionDraft();
  const d=db.productionDraft,plan=db.productionPlans.find(p=>p.id===d?.planId),item=plan?.items.find(i=>i.id===d?.itemId);
  if(!d||!item)return alert("No production draft found.");
  const qty=Number(d.actualQty);
  if(qty<=0)return alert("Actual quantity must be above zero.");
  const recipe=db.recipes[item.blendId]||{};
  const prepared=[];
  for(const [rid,per] of Object.entries(recipe)){
    const required=Number(per)*qty;
    const allocations=d.lotAllocations?.[rid]||[];
    const total=allocations.reduce((a,x)=>a+Number(x.amount||0),0);
    if(Math.abs(total-required)>0.001)return alert(`${resource(rid)?.name||rid} is not fully allocated. Need ${fmt(required)}, allocated ${fmt(total)}.`);
    const seen=new Set();
    for(const a of allocations){
      if(seen.has(a.lotId))return alert(`${resource(rid)?.name||rid} has the same supplier lot selected more than once.`);
      seen.add(a.lotId);
      const l=lot(a.lotId);
      if(!l||l.resourceId!==rid)return alert(`A supplier lot is missing or incorrect for ${resource(rid)?.name||rid}.`);
      if(l.bestBefore&&l.bestBefore<(d.date>today()?d.date:today()))return alert(`Lot ${l.supplierBatch} is past best before. Production not saved. Quarantine and assess separately.`);
      if(Number(a.amount||0)<=0)return alert(`Enter an amount above zero for ${l.supplierBatch}.`);
      if(Number(l.remaining)<Number(a.amount))return alert(`${l.supplierBatch} only has ${fmt(l.remaining)} available.`);
    }
    prepared.push({rid,required,allocations});
  }
  for(const pkg of packagingRequiredForPouches(qty)){
    const available=availableLots(pkg.resourceId).reduce((a,b)=>a+Number(b.remaining),0);
    if(available<pkg.qty)return alert(`Not enough ${resource(pkg.resourceId)?.name||pkg.resourceId}. Need ${fmt(pkg.qty)}, available ${fmt(available)}. Record a delivery first.`);
  }
  const code=batchCode(item.blendId,d.date),inputs=[];
  for(const x of prepared){
    const result=consumeExactAllocations(x.rid,x.allocations,code,d.date);
    if(!result.ok)return alert(`Could not deduct ${resource(x.rid)?.name||x.rid}.`);
    result.uses.forEach(u=>inputs.push({resourceId:x.rid,name:resource(x.rid)?.name||x.rid,qty:u.qty,unit:resource(x.rid)?.unit||"g",supplierBatch:u.supplierBatch,lotId:u.lotId}));
  }
  for(const pkg of packagingRequiredForPouches(qty)){
    const rid=pkg.resourceId;
    const result=consumeFifo(rid,pkg.qty,code,d.date);
    result.uses.forEach(u=>inputs.push({resourceId:rid,name:resource(rid)?.name||rid,qty:u.qty,unit:resource(rid)?.unit||"item",supplierBatch:u.supplierBatch,lotId:u.lotId}));
  }
  stock(item.blendId).qty+=qty;
  db.movements.push({id:uid("MOV"),date:d.date,type:"FINISHED IN",blendId:item.blendId,resourceId:"",qty,batchCode:code,notes:"Production completed"});
  const cost=blendCost(item.blendId);
  db.productionRuns.push({id:uid("RUN"),planId:plan.id,planItemId:item.id,date:d.date,blendId:item.blendId,plannedQty:item.plannedQty,qty,batchCode:code,notes:d.notes,completedBy:d.completedBy,inputs,remaining:qty,recipeSnapshot:clone(recipe),costSnapshot:{ingredientCost:cost.ingredientCost,packagingCost:cost.packagingCost,costPerPouch:cost.total,totalBatchCost:cost.total*qty},wastage:Number(d.wastage||0),wastageReason:d.wastageReason||"",haccpRecordIds:haccpForDate(d.date)});
  item.status="Completed";item.actualQty=qty;item.batchCode=code;item.completedDate=d.date;
  updatePlanStatus(plan);db.productionDraft=null;
  logActivity("Production completed",`${code}: ${qty} ${blend(item.blendId)?.name||item.blendId}`,d.date);
  save();
  const createHaccp=confirm(`Batch complete: ${code}\n\nCreate a Production HACCP record for this batch now?`);
  if(createHaccp){
    const existingProductionHaccp=db.haccp.some(h=>
      h.date===d.date &&
      h.type==="Production" &&
      String(h.notes||"").includes(code)
    );
    if(!existingProductionHaccp){
      const productionHaccp={
        id:uid("HACCP"),
        date:d.date,
        type:"Production",
        by:d.completedBy||db.settings?.defaultOperator||"James",
        result:"Pass",
        notes:`Batch ${code} — ${blend(item.blendId)?.name||item.blendId}. Planned ${item.plannedQty}, actual ${qty}. Ingredients checked against master recipe and supplier lots recorded.`,
        action:"N/A",
        batchCode:code,
        blendId:item.blendId,
        productionRunId:db.productionRuns[db.productionRuns.length-1]?.id||""
      };
      db.haccp.push(productionHaccp);
      const latestRun=db.productionRuns[db.productionRuns.length-1];
      if(latestRun){
        latestRun.haccpRecordIds=latestRun.haccpRecordIds||[];
        if(!latestRun.haccpRecordIds.includes(productionHaccp.id))latestRun.haccpRecordIds.push(productionHaccp.id);
      }
      logActivity("Production HACCP created",`${code}: Pass`,d.date);
      save();
    }
  }
  alert(`Batch complete: ${code}`);
  render();
}

function customersView(){
  app.innerHTML=`<section class="card"><h2>Add Customer / Stockist</h2>
  <div class="row"><div><label>Business</label><input id="cBiz"></div><div><label>Contact</label><input id="cContact"></div>
  <div><label>Type</label><select id="cType"><option>Stockist</option><option>Wholesale</option><option>Website</option><option>Market</option></select></div></div>
  <div class="row"><div><label>Email</label><input id="cEmail"></div><div><label>Phone</label><input id="cPhone"></div></div>
  <label>Address / notes</label><textarea id="cNotes"></textarea><button onclick="addCustomer()">Save customer</button></section>
  <section class="card"><h2>Customers</h2><table><tr><th>Business</th><th>Contact</th><th>Type</th><th>Orders</th></tr>
  ${db.customers.map(c=>`<tr><td>${esc(c.business)}</td><td>${esc(c.contact)}</td><td>${c.type}</td><td>${db.orders.filter(o=>o.customerId===c.id).length}</td></tr>`).join("")}</table></section>`;
}
window.addCustomer=()=>{const business=document.getElementById("cBiz").value.trim();if(!business)return alert("Business name required.");db.customers.push({id:uid("CUS"),business,contact:document.getElementById("cContact").value,type:document.getElementById("cType").value,email:document.getElementById("cEmail").value,phone:document.getElementById("cPhone").value,notes:document.getElementById("cNotes").value});save();render()}

function ordersView(){
  const batches=db.productionRuns.filter(r=>r.remaining>0);
  app.innerHTML=`<section class="card"><h2>Create & Complete Order</h2>
  ${db.customers.length?"":'<div class="notice">Add a customer first.</div>'}
  <div class="row"><div><label>Date</label><input id="oDate" type="date" value="${today()}"></div>
  <div><label>Customer</label><select id="oCustomer">${options(db.customers,"id","business")}</select></div>
  <div><label>Batch supplied</label><select id="oBatch">${batches.map(r=>`<option value="${r.id}">${r.batchCode} · ${blend(r.blendId).name} · ${r.remaining} left</option>`).join("")}</select></div>
  <div><label>Quantity</label><input id="oQty" type="number" min="1" value="5"></div></div>
  <label>Notes</label><textarea id="oNotes"></textarea><button onclick="completeOrder()">Complete order & deduct stock</button></section>
  <section class="card"><h2>Order History</h2><table><tr><th>Date</th><th>Customer</th><th>Blend</th><th>Batch</th><th>Qty</th></tr>
  ${db.orders.slice().reverse().map(o=>`<tr><td>${o.date}</td><td>${esc(db.customers.find(c=>c.id===o.customerId)?.business||"")}</td><td>${blend(o.blendId)?.name||""}</td><td>${o.batchCode}</td><td>${o.qty}</td></tr>`).join("")}</table></section>`;
}
window.completeOrder=()=>{
  if(!db.customers.length)return alert("Add a customer first.");
  const run=db.productionRuns.find(r=>r.id===document.getElementById("oBatch").value),qty=Number(document.getElementById("oQty").value);
  if(!run)return alert("Choose an available batch.");if(qty<=0||qty>run.remaining)return alert(`Enter a quantity up to ${run.remaining}.`);
  run.remaining-=qty;stock(run.blendId).qty-=qty;
  const order={id:uid("ORD"),date:document.getElementById("oDate").value,customerId:document.getElementById("oCustomer").value,blendId:run.blendId,batchCode:run.batchCode,qty,status:"Complete",notes:document.getElementById("oNotes").value};
  db.orders.push(order);logActivity("Order completed",`${db.customers.find(c=>c.id===order.customerId)?.business||""}: ${qty} x ${run.batchCode}`,order.date);db.movements.push({id:uid("MOV"),date:order.date,type:"FINISHED OUT",blendId:run.blendId,resourceId:"",qty:-qty,batchCode:run.batchCode,notes:`Order to ${db.customers.find(c=>c.id===order.customerId)?.business||""}`});save();render()
}

// Read-only comparison from recorded supplier lots; never changes stock or costing.
function deliveryPriceDate(value){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const ms=Date.parse(value);
  return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value;
}
function paidDeliveryPrice(value){
  if((typeof value!=="number"&&typeof value!=="string")||String(value).trim()==="")return null;
  const n=Number(value);return Number.isFinite(n)&&n>0?n:null;
}
function deliveryPriceBasis(unit){
  const raw=String(unit||"").trim(),normal=raw.toLowerCase();
  if(normal==="g")return {factor:1000,label:"kg"};
  if(normal==="ml")return {factor:1000,label:"litre"};
  return {factor:1,label:raw||"unit"};
}
function compareDeliveryPrice(lots,resourceId,receivedDate,quantity,cost,unit){
  if(!resourceId||!deliveryPriceDate(receivedDate))return {status:"date"};
  const basis=deliveryPriceBasis(unit);
  let previous=null;
  for(const l of Array.isArray(lots)?lots:[]){
    if(!l||l.resourceId!==resourceId||/opening\s*(balance|stock)/i.test(String(l.entryType||""))||
      !deliveryPriceDate(l.receivedDate)||l.receivedDate>receivedDate)continue;
    const oldQty=paidDeliveryPrice(l.quantity),oldCost=paidDeliveryPrice(l.cost);
    if(oldQty===null||oldCost===null)continue;
    const oldRate=oldCost/oldQty;
    if(!Number.isFinite(oldRate)||oldRate<=0||!Number.isFinite(oldRate*basis.factor))continue;
    // Later array entries win on a date tie; actual calendar date wins otherwise.
    if(!previous||l.receivedDate>=previous.date)previous={date:l.receivedDate,supplier:String(l.supplier||"").trim(),rate:oldRate,unit:String(l.purchaseUnit||l.unit||"").trim(),quantity:oldQty,cost:oldCost};
  }
  if(!previous)return {status:"no-history",basis};
  if(previous.unit&&previous.unit.toLowerCase()!==String(unit||"").trim().toLowerCase())return {status:"different-unit",previous,basis};
  const q=paidDeliveryPrice(quantity),c=paidDeliveryPrice(cost);
  if(q===null||c===null)return {status:"waiting",previous,basis};
  const rate=c/q,change=rate-previous.rate;
  const tolerance=Math.max(Math.abs(rate),Math.abs(previous.rate))*1e-10;
  const percent=change/previous.rate*100,orderDelta=c-previous.rate*q;
  if(!Number.isFinite(rate)||rate<=0||!Number.isFinite(percent)||!Number.isFinite(orderDelta)||!Number.isFinite(rate*basis.factor))return {status:"waiting",previous,basis};
  return {status:Math.abs(change)<=tolerance?"unchanged":change>0?"increase":"decrease",previous,basis,rate,percent,orderDelta};
}
function deliveryPriceDisplay(rate,basis){
  return new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP",minimumFractionDigits:2,maximumFractionDigits:6}).format(rate*basis.factor)+" / "+basis.label;
}
function refreshDeliveryPriceAlert(){
  const box=document.getElementById("dPriceAlert"),label=document.getElementById("dQuantityLabel");
  if(!box||!label)return;
  const get=id=>document.getElementById(id)?.value??"";
  const r=resource(get("dRes"));
  label.textContent=r?.unit?"Quantity ("+r.unit+")":"Quantity";
  const result=compareDeliveryPrice(db.ingredientBatches,r?.id,get("dDate"),get("dQty"),get("dCost"),r?.unit);
  const {status,previous,basis}=result;
  let title="Price check",details="",note="";
  if(status==="date")details="Choose a resource and valid received date.";
  else if(status==="no-history")details="No earlier paid delivery recorded for this resource. A paid delivery will establish a comparison.";
  else if(status==="different-unit")details="Previous delivery used "+previous.unit+", rather than "+r.unit+". Check the units before comparing prices.";
  else {
    const old=deliveryPriceDisplay(previous.rate,basis),where=previous.supplier?" from "+previous.supplier:" (supplier not recorded)";
    const date=previous.date.split("-").reverse().join("/");
    const currentSupplier=get("dSupplier").trim().toLowerCase();
    const different=currentSupplier&&previous.supplier&&currentSupplier!==previous.supplier.toLowerCase();
    const supplierNote=different?" Different supplier - this compares purchase costs, not an increase by that supplier.":"";
    note="Last priced delivery: "+date+where+"."+supplierNote+" Check quantity units, VAT and delivery charges are on the same basis.";
    if(!previous.unit)note+=" Older records use the resource's current unit.";
    if(status==="waiting")details="Previous price: "+old+". Enter quantity and cost paid to compare.";
    else{
      const sign=status==="increase"?"+":status==="decrease"?"−":"";
      const pct=Math.abs(result.percent),pctText=pct>0&&pct<0.01?"<0.01%":pct.toLocaleString("en-GB",{maximumFractionDigits:2})+"%";
      title=status==="increase"?"Price increase":status==="decrease"?"Price decrease":"Price unchanged";
      details=old+" → "+deliveryPriceDisplay(result.rate,basis);
      if(status!=="unchanged"){
        const extra=Math.abs(result.orderDelta),costText=extra<0.005?"less than 1p":money(extra);
        details+=" ("+sign+pctText+"). "+costText+(status==="increase"?" more":" less")+" for this quantity than the previous unit price.";
      }else details+=". Same unit cost.";
    }
  }
  box.className="summary-box "+(status==="increase"?"bad":status==="decrease"?"good":"");
  box.style.background=status==="increase"?"var(--bad,#ffe4e4)":status==="decrease"?"var(--good,#e9f7ea)":"#fff";
  box.style.borderColor=status==="increase"?"#b54848":status==="decrease"?"#548854":"var(--line,#d9d1c3)";
  box.querySelector("strong").textContent=title;
  box.querySelector("[data-price-details]").textContent=details;
  box.querySelector("[data-price-note]").textContent=note;
  box.querySelector("[data-price-note]").hidden=!note;
  refreshDeliveryMarginImpact(r?.id,result);
}
function estimateDeliveryMarginImpact(data,draft) {
  const validNumber=x=>{if((typeof x!=="string"&&typeof x!=="number")||String(x).trim()==="")return null;const n=Number(x);return Number.isFinite(n)&&n>0?n:null};
  const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
  const has=(x,k)=>obj(x)&&Object.prototype.hasOwnProperty.call(x,k);
  const unit=r=>String(r?.unit||"").trim().toLowerCase();
  const compatible=r=>r?.type==="Ingredient"?unit(r)==="g":r?.type==="Packaging"?unit(r)==="item":false;
  const resources=Array.isArray(data?.resources)?data.resources:[], blends=Array.isArray(data?.blends)?data.blends:[];
  const rid=draft?.resourceId;
  const selected=resources.find(r=>r?.id===rid&&r.active!==false);
  if(!selected)return {status:"no-resource",rows:[]};
  if(!compatible(selected)||draft?.priorUnitMismatch)return {status:"unit-review",rows:[]};
  const qty=validNumber(draft?.quantity),paid=validNumber(draft?.cost);
  if(qty===null||paid===null)return {status:"waiting",rows:[]};
  const rate=paid/qty;
  if(!Number.isFinite(rate)||rate<=0)return {status:"waiting",rows:[]};
  const oldRate=validNumber(selected.costPerUnit);
  const pkg=obj(data?.packagingConfig)?data.packagingConfig:null;
  const rows=[];
  for(const b of blends.filter(x=>x&&x.active!==false)){
    const recipe=obj(data?.recipes?.[b.id])?data.recipes[b.id]:null;
    const ingredientAffected=selected.type==="Ingredient"&&has(recipe,rid);
    const packagingAffected=selected.type==="Packaging"&&pkg?.[rid]?.enabled===true;
    if(!ingredientAffected&&!packagingAffected)continue;
    let before=0,after=0,missingBefore=[],missingAfter=[],selectedUsage=null;
    const failBoth=label=>{missingBefore.push(label);missingAfter.push(label)};
    function addLine(lineId,usage,type) {
      const resource=resources.find(r=>r?.id===lineId);
      const label=String(resource?.name||lineId);
      const count=validNumber(usage);
      if(!resource||resource.type!==type||resource.active===false||!compatible(resource)||count===null){
        failBoth(label+" (check quantity / unit)");return;
      }
      const currentRate=validNumber(resource.costPerUnit),nextRate=lineId===rid?rate:currentRate;
      if(lineId===rid)selectedUsage=count;
      const oldCost=currentRate===null?null:currentRate*count,nextCost=nextRate===null?null:nextRate*count;
      if(oldCost===null||!Number.isFinite(oldCost))missingBefore.push(label+" (missing cost)");else before+=oldCost;
      if(nextCost===null||!Number.isFinite(nextCost))missingAfter.push(label+" (missing cost)");else after+=nextCost;
    }
    if(!recipe||Object.keys(recipe).length===0)failBoth("master recipe");
    else for(const [lineId,usage] of Object.entries(recipe))addLine(lineId,usage,"Ingredient");
    if(!pkg)failBoth("packaging setup");
    else for(const [lineId,cfg] of Object.entries(pkg)){
      if(cfg?.enabled!==true)continue;
      const r=resources.find(x=>x?.id===lineId);
      // Archived package skipped consistently with packagingUsage().
      if(r?.active===false)continue;
      addLine(lineId,cfg.qtyPerPouch,"Packaging");
    }
    if(!Number.isFinite(before))missingBefore.push("cost calculation");
    if(!Number.isFinite(after))missingAfter.push("cost calculation");
    before=missingBefore.length?null:before;
    after=missingAfter.length?null:after;
    const rawDelta=oldRate!==null&&selectedUsage!==null?(rate-oldRate)*selectedUsage:null;
    const delta=rawDelta!==null&&Number.isFinite(rawDelta)?(Math.abs(rawDelta)<=Math.max(rate,oldRate)*selectedUsage*1e-10?0:rawDelta):null;
    const channels=["wholesale","retail","market"].map(key=>{
      const price=validNumber(b[key]);
      const get=total=>price===null||total===null?null:{spread:price-total,marginPct:(price-total)/price*100};
      const a=get(before),z=get(after);
      return {key,price,before:a&&Number.isFinite(a.marginPct)&&Number.isFinite(a.spread)?a:null,after:z&&Number.isFinite(z.marginPct)&&Number.isFinite(z.spread)?z:null};
    });
    rows.push({blendId:b.id,name:String(b.name||b.id),selectedUsage,delta,before,after,missingBefore:[...new Set(missingBefore)],missingAfter:[...new Set(missingAfter)],channels});
  }
  return {status:rows.length?"ready":"no-affected",rows:rows.sort((a,b)=>Math.abs(b.delta??0)-Math.abs(a.delta??0))};
}

function renderDeliveryMarginImpact(result) {
  const escape=value=>String(value??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
  const gbp=n=>new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP",minimumFractionDigits:2,maximumFractionDigits:6}).format(n);
  const rate=n=>n===null?"Unavailable":gbp(n);
  const pct=x=>x===null?"Unavailable":x.marginPct.toFixed(2)+"%";
  const note="<p class=\"small\">Preview only: current recipe ingredient and enabled per-pouch packaging cost, compared with the cost you have entered. It is not batch history or accounting profit. Selling margins use your recorded single-pouch prices; discounts, delivery fees, postage, labour and other selling costs are excluded unless already configured as per-pouch material costs.</p>";
  if(result.status!=="ready"){
    const messages={"no-resource":"Select a resource.","unit-review":"Check resource and recipe units before estimating the effect.","waiting":"Enter a positive quantity and paid cost.","no-affected":"No active recipe or enabled packaging uses this resource."};
    return "<strong>Recipe cost impact</strong><p>"+escape(messages[result.status]||"Preview unavailable.")+"</p>";
  }
  const known=result.rows.filter(row=>row.delta!==null),max=known[0];
  const summary=max?(max.delta===0?"No change for "+max.name:(max.delta>0?"+":"−")+gbp(Math.abs(max.delta))+" per pouch for "+max.name+" ("+(max.delta>0?"+":"−")+gbp(Math.abs(max.delta)*100)+" per 100)"):"Cost change unavailable until the previous rate and recipe quantities are recorded.";
  const anyBelow=result.rows.some(row=>row.channels.some(c=>c.after&&c.after.spread<0));
  const incomplete=result.rows.some(row=>row.delta===null||row.before===null||row.after===null);
  return "<strong>Recipe cost impact · "+result.rows.length+" affected</strong><p>"+escape(summary)+"</p>"+(incomplete?"<p class=\"small\">Some affected blends have missing costs or units. Check details.</p>":"")+(anyBelow?"<p role=\"status\"><strong>Material cost exceeds a configured selling price. Check the details below.</strong></p>":"")+"<details><summary>See affected blends and material margins</summary>"+note+result.rows.map(row=>{
    const impact=row.delta===null?"Change unavailable":row.delta===0?"No cost change":(row.delta>0?"+":"−")+gbp(Math.abs(row.delta))+" per pouch ("+(row.delta>0?"+":"−")+gbp(Math.abs(row.delta)*100)+" per 100)";
    const issues=[...new Set([...row.missingBefore,...row.missingAfter])];
    const below=row.channels.filter(c=>c.after&&c.after.spread<0).map(c=>({wholesale:"Wholesale",retail:"Retail",market:"Market"}[c.key]));
    const title="<strong>"+escape(row.name)+"</strong><p style=\"margin:.25em 0\">"+escape(impact)+"</p><p class=\"small\" style=\"margin:.25em 0\">Estimated material cost: "+escape(rate(row.before))+" → "+escape(rate(row.after))+"</p>";
    const warning=below.length?"<p role=\"status\"><strong>Material costs exceed configured "+escape(below.join(", "))+" price.</strong></p>":"";
    const missing=issues.length?"<p class=\"small\">Check costs or units: "+escape(issues.join(", "))+".</p>":"";
    const channels=row.channels.map(c=>"<p class=\"small\" style=\"margin:.35em 0\">"+escape(({wholesale:"Wholesale",retail:"Retail",market:"Market"}[c.key]))+" "+escape(c.price===null?"(price unavailable)":"("+gbp(c.price)+")")+": "+escape(pct(c.before))+" → "+escape(pct(c.after))+"</p>").join("");
    return "<div style=\"border-top:1px solid var(--line,#d9d1c3);padding-top:.6rem;margin-top:.6rem;overflow-wrap:anywhere\">"+title+warning+missing+"<details><summary>Configured single-pouch material margins</summary>"+channels+"</details></div>";
  }).join("")+"</details>";
}
function refreshDeliveryMarginImpact(resourceId,priceCheck) {
  const box=document.getElementById("dMarginImpact");
  if(!box)return;
  const get=id=>document.getElementById(id)?.value??"";
  const markup=priceCheck?.status==="date"?"<strong>Recipe cost impact</strong><p>Choose a valid received date.</p>":renderDeliveryMarginImpact(estimateDeliveryMarginImpact(db,{resourceId,quantity:get("dQty"),cost:get("dCost"),priorUnitMismatch:priceCheck?.status==="different-unit"}));
  // Blur may fire a duplicate change event: don't replace a live details target.
  if(box._craicMarginMarkup===markup)return;
  const expanded=box.querySelector("details")?.open;
  box.innerHTML=markup;box._craicMarginMarkup=markup;
  if(expanded)box.querySelector("details")?.setAttribute("open","");
}
function deliveriesView(){
  app.innerHTML=`<section class="card"><h2>Record Delivery / Supplier Lot</h2>
  <div class="row"><div><label>Date received</label><input id="dDate" type="date" value="${today()}"></div>
  <div><label>Resource</label><select id="dRes">${options(activeResources(),"id","name")}</select></div>
  <div><label id="dQuantityLabel" for="dQty">Quantity</label><input id="dQty" type="number" step="0.01"></div><div><label for="dCost">Cost paid (£)</label><input id="dCost" type="number" step="0.01"></div></div>
  <div id="dPriceAlert" class="summary-box" role="status" aria-live="polite" aria-atomic="true" style="overflow-wrap:anywhere"><strong>Price check</strong><p data-price-details style="margin:6px 0"></p><p data-price-note class="small" style="margin:6px 0 0"></p></div>
  <div id="dMarginImpact" class="summary-box" style="overflow-wrap:anywhere"><strong>Recipe cost impact</strong></div>
  <div class="row"><div><label>Supplier</label><input id="dSupplier" list="supplierNames"><datalist id="supplierNames">${[...new Set([...db.resources.map(r=>r.supplier),...db.ingredientBatches.map(l=>l.supplier)].filter(Boolean))].sort().map(s=>`<option value="${esc(s)}"></option>`).join("")}</datalist></div><div><label>Supplier batch code</label><input id="dBatch"></div>
  <div><label>Best before</label><input id="dBBE" type="date"></div></div>
  <label>Notes</label><textarea id="dNotes"></textarea><div class="actions"><button onclick="addDelivery()">Save delivery lot</button><button class="secondary" onclick="addOpeningBalance()">Save as opening balance</button></div></section>
  <section class="card"><h2>Delivery History</h2><input placeholder="Search all deliveries" oninput="filterDeliveryRows(this.value)"><div role="region" aria-label="Scrollable delivery history" tabindex="0" style="max-width:100%;overflow-x:auto"><table id="deliveryHistory"><tr><th>Date</th><th>Resource</th><th>Supplier batch</th><th>Received</th><th>Remaining</th><th>Supplier</th><th>Best before</th><th>Cost paid</th><th>Unit cost</th><th>Action</th></tr>
  ${db.ingredientBatches.slice().reverse().map(d=>{
    const used=Number(d.remaining)<Number(d.quantity) || db.productionRuns.some(r=>(r.inputs||r.ingredients||[]).some(i=>i.lotId===d.id));
    return `<tr><td>${d.receivedDate}</td><td>${resource(d.resourceId)?.name||""}</td><td><b>${esc(d.supplierBatch)}</b></td><td>${fmt(d.quantity)}</td><td>${fmt(d.remaining)}</td><td>${esc(d.supplier)}</td><td>${esc(d.bestBefore||"Not recorded")}</td><td>${money(d.cost||0)}</td><td>${d.quantity>0?(Number(d.cost||0)/Number(d.quantity)).toFixed(6):"—"}</td>
    <td><button onclick="correctLotCost(\'${d.id}\')">Correct cost</button><button onclick="correctLotBestBefore('${d.id}')">Correct best before</button>${used?'<span class="badge warn">Used — locked</span>':`<button class="danger" onclick="deleteDeliveryLot('${d.id}')">Delete</button>`}</td></tr>`;
  }).join("")}</table></div></section>`;
  for(const id of ["dRes","dDate","dQty","dCost","dSupplier"]){
    const field=document.getElementById(id);field.addEventListener("input",refreshDeliveryPriceAlert);field.addEventListener("change",refreshDeliveryPriceAlert);
  }
  refreshDeliveryPriceAlert();
}
window.correctLotBestBefore=(id)=>{
 const l=lot(id);if(!l)return;
 if(Number(l.remaining)<Number(l.quantity)||db.productionRuns.some(r=>(r.inputs||r.ingredients||[]).some(i=>i.lotId===id)))return alert("Used lot: review historical traceability before correcting.");
 const next=prompt("Enter verified supplier best-before date (YYYY-MM-DD)",l.bestBefore||"");if(next===null)return;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(next)||!Number.isFinite(Date.parse(next))||new Date(next).toISOString().slice(0,10)!==next)return alert("Enter a valid date in YYYY-MM-DD format.");
 if(next===l.bestBefore)return;
 const reason=prompt("Reason for correction (check original supplier label)");if(!reason?.trim())return;
 const old=l.bestBefore||"Not recorded";l.bestBefore=next;
 for(const d of db.deliveries)if(d.id===id)d.bestBefore=next;
 logActivity("Best before corrected",resource(l.resourceId)?.name+" / "+l.supplierBatch+" / "+id+": "+old+" → "+next+"; "+reason.trim());
 save();render();
}
function saveLot(mode){const resourceId=document.getElementById("dRes").value,r=resource(resourceId),qty=Number(document.getElementById("dQty").value);let supplierBatch=document.getElementById("dBatch").value.trim();if(!Number.isFinite(qty)||qty<=0)return alert("Enter a valid quantity.");if(!Number.isFinite(Number(document.getElementById("dCost").value))||Number(document.getElementById("dCost").value)<0)return alert("Enter a valid cost.");if(!supplierBatch)return alert("Supplier batch code is required for traceability.");const bbe=document.getElementById("dBBE").value;if(r?.type==="Ingredient"&&bbe&&bbe<today()&&!confirm("This best-before date is in the past. This lot will be excluded from production. Save anyway?"))return;const d={id:uid("LOT"),receivedDate:document.getElementById("dDate").value,resourceId,quantity:qty,remaining:qty,cost:Number(document.getElementById("dCost").value),supplier:document.getElementById("dSupplier").value,supplierBatch,bestBefore:document.getElementById("dBBE").value,notes:document.getElementById("dNotes").value,entryType:mode};db.ingredientBatches.push(d);db.deliveries.push({...d});r.supplier=d.supplier||r.supplier;if(d.cost>0)r.costPerUnit=d.cost/qty;recalcResourceQty(resourceId);logActivity(mode,`${r.name}: ${qty} ${r.unit}, lot ${supplierBatch}`,d.receivedDate);db.movements.push({id:uid("MOV"),date:d.receivedDate,type:mode==="Opening Balance"?"OPENING RESOURCE IN":"RESOURCE IN",blendId:"",resourceId,qty,batchCode:"",supplierBatch,lotId:d.id,notes:mode==="Opening Balance"?"Opening balance":`Delivery from ${d.supplier}`});save();render()}
window.addDelivery=()=>saveLot("Delivery received")
window.addOpeningBalance=()=>saveLot("Opening Balance")

window.deleteDeliveryLot=(lotId)=>{
  const deliveryLot=lot(lotId);
  if(!deliveryLot)return alert("This supplier lot could not be found.");

  const usedInProduction=db.productionRuns.some(run=>
    (run.inputs||run.ingredients||[]).some(input=>input.lotId===lotId)
  );
  const quantityUsed=Number(deliveryLot.remaining)<Number(deliveryLot.quantity);

  if(usedInProduction||quantityUsed){
    return alert("This delivery cannot be deleted because some or all of the lot has already been used. It must remain for traceability.");
  }

  const itemName=resource(deliveryLot.resourceId)?.name||deliveryLot.resourceId;
  const confirmed=confirm(
    `Delete this unused delivery?\n\n${itemName}\nLot: ${deliveryLot.supplierBatch}\nQuantity: ${fmt(deliveryLot.quantity)} ${resource(deliveryLot.resourceId)?.unit||""}\n\nThis cannot be undone.`
  );
  if(!confirmed)return;

  db.ingredientBatches=db.ingredientBatches.filter(entry=>entry.id!==lotId);
  db.deliveries=db.deliveries.filter(entry=>entry.id!==lotId);

  // Remove only the matching inbound stock movement.
  let removedMovement=false;
  db.movements=db.movements.filter(movement=>{
    if(removedMovement)return true;

    const exactLotMatch=movement.lotId===lotId;
    const legacyExactMatch=!movement.lotId &&
      movement.resourceId===deliveryLot.resourceId &&
      movement.supplierBatch===deliveryLot.supplierBatch &&
      movement.date===deliveryLot.receivedDate &&
      Number(movement.qty)===Number(deliveryLot.quantity) &&
      (movement.type==="RESOURCE IN"||movement.type==="OPENING RESOURCE IN");

    if(exactLotMatch||legacyExactMatch){
      removedMovement=true;
      return false;
    }
    return true;
  });

  recalcResourceQty(deliveryLot.resourceId);
  logActivity("Unused delivery deleted",`${itemName}: lot ${deliveryLot.supplierBatch}, ${deliveryLot.quantity} ${resource(deliveryLot.resourceId)?.unit||""}`);
  save();
  render();
}

function traceabilityView(){
  app.innerHTML=`<section class="card"><h2>Traceability Search</h2><label>Finished batch, supplier batch, blend or customer</label>
  <input id="traceSearch" placeholder="e.g. GH-160726 or GAR-240701-A"><button onclick="runTrace()">Search</button></section><div id="traceResults"></div>`;
}
window.runTrace=()=>{
  const q=document.getElementById("traceSearch").value.toLowerCase().trim();
  const runs=db.productionRuns.filter(r=>{
    const cust=db.orders.filter(o=>o.batchCode===r.batchCode).map(o=>db.customers.find(c=>c.id===o.customerId)?.business||"").join(" ");
    const supplier=(r.inputs||r.ingredients||[]).map(i=>i.supplierBatch||"").join(" ");
    return [r.batchCode,blend(r.blendId)?.name||"",r.date,cust,supplier,r.completedBy||""].join(" ").toLowerCase().includes(q);
  });
  document.getElementById("traceResults").innerHTML=runs.map(r=>{
    const outs=db.orders.filter(o=>o.batchCode===r.batchCode),inputs=r.inputs||r.ingredients||[];
    const savedLinked=(r.haccpRecordIds||[]).map(id=>db.haccp.find(h=>h.id===id)).filter(Boolean);
    const sameDateLinked=db.haccp.filter(h=>h.date===r.date);
    const linked=[...savedLinked,...sameDateLinked].filter((record,index,array)=>
      record && array.findIndex(x=>x.id===record.id)===index
    );
    const plan=db.productionPlans.find(p=>p.id===r.planId);
    return `<section class="card"><h3>${esc(r.batchCode)} · ${esc(blend(r.blendId)?.name||r.blendId)}</h3>
    <p><b>Production plan:</b> ${esc(plan?.name||"Standalone / opening stock")}</p>
    <p><b>Made:</b> ${r.date} · <b>Operator:</b> ${esc(r.completedBy||"")} · <b>Planned:</b> ${r.plannedQty||r.qty} · <b>Actual:</b> ${r.qty} · <b>Remaining:</b> ${r.remaining}</p>
    <p><b>Wastage:</b> ${Number(r.wastage||0)} ${r.wastageReason?`· ${esc(r.wastageReason)}`:""}</p>
    <h4>Exact supplier lots used</h4><table><tr><th>Resource</th><th>Quantity</th><th>Supplier batch</th></tr>
    ${inputs.map(i=>`<tr><td>${esc(i.name)}</td><td>${fmt(i.qty)} ${esc(i.unit)}</td><td><b>${esc(i.supplierBatch)}</b></td></tr>`).join("")}</table>
    <h4>Recipe snapshot</h4><table><tr><th>Ingredient</th><th>Per pouch</th></tr>
    ${Object.entries(r.recipeSnapshot||{}).map(([rid,qty])=>`<tr><td>${esc(resource(rid)?.name||rid)}</td><td>${fmt(qty)} ${esc(resource(rid)?.unit||"g")}</td></tr>`).join("")}</table>
    <h4>Linked HACCP records</h4>${linked.length?`<table><tr><th>Type</th><th>Result</th><th>By</th><th>Notes</th></tr>${linked.map(h=>`<tr><td>${esc(h.type)}</td><td>${esc(h.result)}</td><td>${esc(h.by)}</td><td>${esc(h.notes)}</td></tr>`).join("")}</table>`:"<p>No HACCP records are currently recorded for this production date.</p>"}
    <h4>Customers supplied</h4>${outs.length?`<table><tr><th>Date</th><th>Customer</th><th>Qty</th></tr>${outs.map(o=>`<tr><td>${o.date}</td><td>${esc(db.customers.find(c=>c.id===o.customerId)?.business||"")}</td><td>${o.qty}</td></tr>`).join("")}</table>`:"<p>None recorded.</p>"}</section>`;
  }).join("")||`<section class="card">No matching traceability record.</section>`;
}

function haccpView(){
  app.innerHTML=`<section class="card"><h2>Add HACCP Record</h2>
  <div class="row"><div><label>Date</label><input id="hDate" type="date" value="${today()}"></div>
  <div><label>Record type</label><select id="hType"><option>Cleaning</option><option>Production</option><option>Pest Control</option><option>Calibration</option><option>Complaint</option><option>Corrective Action</option><option>Recall Test</option><option>Market Checklist</option><option>Opening Check</option><option>Closing Check</option><option>Temperature</option><option>Maintenance</option><option>Glass & Plastic Inspection</option><option>Supplier Delivery Check</option></select></div>
  <div><label>Completed by</label><input id="hBy" value="James"></div><div><label>Result</label><select id="hResult"><option>Pass</option><option>Fail</option><option>N/A</option></select></div></div>
  <label>Notes / observations</label><textarea id="hNotes"></textarea><label>Corrective action</label><textarea id="hAction"></textarea><button onclick="addHaccp()">Save signed record</button></section>
  <section class="card"><h2>HACCP Log</h2><table><tr><th>Date</th><th>Type</th><th>By</th><th>Result</th><th>Notes</th><th>Action</th></tr>
  ${db.haccp.slice().reverse().map(h=>`<tr><td>${h.date}</td><td>${h.type}</td><td>${esc(h.by)}</td><td>${h.result}</td><td>${esc(h.notes)}</td><td>${esc(h.action)}</td></tr>`).join("")}</table></section>`;
}
window.addHaccp=()=>{const rec={id:uid("HACCP"),date:document.getElementById("hDate").value,type:document.getElementById("hType").value,by:document.getElementById("hBy").value,result:document.getElementById("hResult").value,notes:document.getElementById("hNotes").value,action:document.getElementById("hAction").value,createdAt:new Date().toISOString()};db.haccp.push(rec);logActivity("HACCP recorded",`${rec.type}: ${rec.result}`,rec.date);save();render()}

function movementTable(moves){return `<table><tr><th>Date</th><th>Type</th><th>Item</th><th>Qty</th><th>Finished batch</th><th>Supplier batch</th></tr>${moves.map(m=>`<tr><td>${m.date}</td><td>${m.type}</td><td>${m.blendId?blend(m.blendId)?.name:resource(m.resourceId)?.name||""}</td><td>${fmt(m.qty)}</td><td>${esc(m.batchCode)}</td><td>${esc(m.supplierBatch||"")}</td></tr>`).join("")}</table>`}

function costingView(){
  app.innerHTML=`<section class="card"><h2>Blend Costing</h2><button onclick="exportMarketCosts()">Export costs for Market Manager</button>
  <div class="notice">Costs use the latest cost per gram/item stored against each resource. Enter delivery costs to keep these figures current.</div>
  <table><tr><th>Blend</th><th>Ingredient cost</th><th>Packaging</th><th>Total cost</th><th>Wholesale profit / margin</th><th>Retail profit / margin</th><th>Market profit / margin</th></tr>
  ${db.blends.map(b=>{
    const c=blendCost(b.id);
    const calc=p=>({profit:Number(p)-c.total,margin:Number(p)>0?((Number(p)-c.total)/Number(p))*100:0});
    const w=calc(b.wholesale),r=calc(b.retail),m=calc(b.market);
    return `<tr><td><b>${esc(b.name)}</b></td><td>${money(c.ingredientCost)}</td><td>${money(c.packagingCost)}</td><td><b>${money(c.total)}</b></td>
    <td>${money(w.profit)} / ${w.margin.toFixed(1)}%</td><td>${money(r.profit)} / ${r.margin.toFixed(1)}%</td><td>${money(m.profit)} / ${m.margin.toFixed(1)}%</td></tr>`;
  }).join("")}</table></section>
  ${db.blends.map(b=>{
    const c=blendCost(b.id);
    return `<section class="card"><h3>${esc(b.name)}</h3>
    <div class="grid"><div><h4>Ingredients</h4>${c.ingredients.map(i=>`<div class="metric-row"><span>${esc(resource(i.rid)?.name||i.rid)} · ${fmt(i.qty)}g</span><b>${money(i.cost)}</b></div>`).join("")}</div>
    <div><h4>Packaging</h4>${c.packaging.map(i=>`<div class="metric-row"><span>${esc(resource(i.rid)?.name||i.rid)}</span><b>${money(i.cost)}</b></div>`).join("")}</div></div>
    <div class="metric-row"><span>Cost per pouch</span><b>${money(c.total)}</b></div>
    <div class="metric-row"><span>Cost per kg</span><b>${money((c.total/((Object.values(db.recipes[b.id]||{}).reduce((a,x)=>a+Number(x),0)||1)))*1000)}</b></div>
    </section>`;
  }).join("")}`;
}

function reportsView(){
  const lowRes=db.resources.filter(r=>Number(r.reorder||0)>0&&Number(r.qty||0)<=Number(r.reorder||0));
  app.innerHTML=`<section class="card no-print"><h2>Reports</h2><div class="actions"><button onclick="window.print()">Print current report</button></div></section>
  <section class="card"><h2>${esc(db.settings?.businessName||"Craic Larder")} — Stock Valuation</h2>
  <div class="metric-row"><span>Ingredients</span><b>${money(resourceValue("Ingredient"))}</b></div>
  <div class="metric-row"><span>Packaging</span><b>${money(resourceValue("Packaging"))}</b></div>
  <div class="metric-row"><span>Finished stock at production cost</span><b>${money(finishedStockCostValue())}</b></div>
  <div class="metric-row"><span>Finished stock at retail value</span><b>${money(finishedStockRetailValue())}</b></div></section>
  <section class="card"><h2>Low Stock</h2>${lowRes.length?`<table><tr><th>Resource</th><th>Available</th><th>Reorder level</th></tr>${lowRes.map(r=>`<tr><td>${esc(r.name)}</td><td>${fmt(r.qty)} ${r.unit}</td><td>${fmt(r.reorder)} ${r.unit}</td></tr>`).join("")}</table>`:"<p>No resources are below their reorder levels.</p>"}</section>
  <section class="card"><h2>Production History</h2><table><tr><th>Date</th><th>Batch</th><th>Blend</th><th>Qty</th><th>Batch cost</th><th>Cost/pouch</th><th>Forecast</th></tr>
  ${db.productionRuns.slice().reverse().map(r=>`<tr><td>${r.date}</td><td>${r.batchCode}</td><td>${blend(r.blendId)?.name||""}</td><td>${r.qty}</td><td>${money(r.costSnapshot?.totalBatchCost||0)}</td><td>${money(r.costSnapshot?.costPerPouch||blendCost(r.blendId).total)}</td><td>${r.opening?"Opening stock":`<button class="secondary" onclick="toggleForecastExclusion(\'${r.id}\')">${r.forecastExcluded?"Include":"Exclude"}</button>`}</td></tr>`).join("")}</table></section>
  <section class="card"><h2>HACCP Records</h2><table><tr><th>Date</th><th>Type</th><th>By</th><th>Result</th><th>Notes</th></tr>${db.haccp.slice().reverse().map(h=>`<tr><td>${h.date}</td><td>${h.type}</td><td>${esc(h.by)}</td><td>${h.result}</td><td>${esc(h.notes)}</td></tr>`).join("")}</table></section>`;
}

function settingsView(){
  const s=db.settings||{};
  app.innerHTML=`<section class="card"><h2>Settings</h2>
  <label>Business name</label><input id="setBusiness" value="${esc(s.businessName||"Craic Larder")}">
  <label>Business address</label><textarea id="setAddress">${esc(s.address||"")}</textarea>
  <label>EHO registration / reference</label><input id="setEho" value="${esc(s.ehoNumber||"")}">
  <label>Default operator</label><input id="setOperator" value="${esc(s.defaultOperator||"James")}">
  <label>Optional labour cost per production batch</label><input type="number" step="0.01" id="setLabour" value="${Number(s.labourPerBatch||0)}">
  <div class="actions"><button onclick="saveSettings()">Save settings</button></div></section>
  <section class="card"><h2>Packaging Manager</h2>
  <div class="notice">Enable only packaging used for every pouch. Disabled items remain in historical records but are excluded from future planning, costing and stock deductions.</div>
  <table><tr><th>Packaging</th><th>Enabled</th><th>Quantity per pouch</th><th>Current stock</th></tr>
  ${db.resources.filter(r=>r.type==="Packaging"&&r.active!==false).map(r=>{
    const cfg=db.packagingConfig?.[r.id]||{enabled:false,qtyPerPouch:0};
    return `<tr><td>${esc(r.name)}</td>
      <td><input type="checkbox" id="pkgEnabled-${r.id}" ${cfg.enabled?"checked":""}></td>
      <td><input type="number" min="0" step="0.01" id="pkgQty-${r.id}" value="${Number(cfg.qtyPerPouch||0)}"></td>
      <td>${fmt(r.qty)} ${esc(r.unit)}</td></tr>`;
  }).join("")}</table>
  <div class="actions"><button onclick="savePackagingConfig()">Save packaging setup</button></div></section>
  <section class="card"><h2>Blend selling prices</h2><table><tr><th>Blend</th><th>Wholesale</th><th>Retail</th><th>Market</th><th></th></tr>
  ${db.blends.map(b=>`<tr><td>${esc(b.name)}</td><td><input type="number" step="0.01" id="wh-${b.id}" value="${b.wholesale}"></td><td><input type="number" step="0.01" id="rt-${b.id}" value="${b.retail}"></td><td><input type="number" step="0.01" id="mk-${b.id}" value="${b.market}"></td><td><button onclick="saveBlendPrice('${b.id}')">Save</button></td></tr>`).join("")}</table></section>`;
}
window.saveSettings=()=>{db.settings={businessName:document.getElementById("setBusiness").value,address:document.getElementById("setAddress").value,ehoNumber:document.getElementById("setEho").value,defaultOperator:document.getElementById("setOperator").value,labourPerBatch:Number(document.getElementById("setLabour").value)};save();logActivity("Settings updated","Business settings changed");render()}
window.savePackagingConfig=()=>{
  db.packagingConfig=db.packagingConfig||{};
  for(const r of db.resources.filter(x=>x.type==="Packaging"&&x.active!==false)){
    db.packagingConfig[r.id]={
      enabled:document.getElementById("pkgEnabled-"+r.id)?.checked===true,
      qtyPerPouch:Number(document.getElementById("pkgQty-"+r.id)?.value||0)
    };
  }
  save();
  logActivity("Packaging setup updated",packagingUsage().map(x=>`${x.resource.name} x${x.qtyPerPouch}`).join(", ")||"No packaging enabled");
  alert("Packaging setup saved.");
  render();
}
window.saveBlendPrice=id=>{const b=blend(id);b.wholesale=Number(document.getElementById("wh-"+id).value);b.retail=Number(document.getElementById("rt-"+id).value);b.market=Number(document.getElementById("mk-"+id).value);save();logActivity("Selling prices updated",b.name);render()}

function backupView(){
  app.innerHTML=`<section class="card"><h2>Backup & Transfer</h2><p><b>App version:</b> 1.1.5 HACCP Linking</p><div class="notice"><b>Current version:</b> data is stored on this device. Export a backup regularly. Live multi-device sync is not connected yet.</div>
  <div class="actions"><button onclick="exportBackup()">Export full backup</button><button onclick="exportDailySnapshot()">Export daily snapshot</button><button class="secondary" onclick="document.getElementById('importFile').click()">Import backup</button><input hidden id="importFile" type="file" accept=".json" onchange="importBackup(event)"><button class="danger" onclick="resetApp()">Reset all data</button></div>
  <p>${db.productionRuns.length} batches · ${db.ingredientBatches.length} supplier lots · ${db.orders.length} orders · ${db.haccp.length} HACCP records · ${(db.activity||[]).length} activity entries</p></section>`;
}
window.exportBackup=()=>{const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`craic-hq-backup-${today()}.json`;a.click();URL.revokeObjectURL(a.href)}
window.importBackup=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const incoming=JSON.parse(r.result);if(!incoming||!["resources","blends","stock","productionRuns","orders","haccp","ingredientBatches"].every(k=>Array.isArray(incoming[k])))throw Error("Invalid backup structure");if(!confirm("Replace current records with this backup? Exporting current data first."))return;exportBackup();db=incoming;if(!Array.isArray(db.productionPlans))db.productionPlans=[];if(db.productionDraft===undefined)db.productionDraft=null;if(!db.packagingConfig)db.packagingConfig={pouch:{enabled:true,qtyPerPouch:1},frontlabel:{enabled:true,qtyPerPouch:1},backlabel:{enabled:true,qtyPerPouch:1},desiccant:{enabled:false,qtyPerPouch:0}};save();render();alert("Backup imported.")}catch{alert("Invalid backup file.")}};r.readAsText(f)}
window.resetApp=()=>{if(prompt("WARNING: this can replace your cloud database too. Export a backup first. Type RESET ALL DATA to confirm.")==="RESET ALL DATA"){exportBackup();db=clone(seed);save();render()}}
async function signInCraicHQ(email, password) {
  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    alert("Login failed: " + error.message);
    return false;
  }

  const loaded = await loadFromCloud();
  if (!loaded) await save();
  render();
  return true;
}

async function signOutCraicHQ() {
  await supabaseClient.auth.signOut();
  location.reload();
}

window.signInCraicHQ = signInCraicHQ;
window.signOutCraicHQ = signOutCraicHQ;
async function startCraicHQ() {
  const { data: { user } } = await supabaseClient.auth.getUser();

  if (!user) {
    app.innerHTML = `
      <section class="card">
        <h2>Craic HQ Login</h2>
        <label>Email</label>
        <input id="craicLoginEmail" type="email" autocomplete="email">

        <label>Password</label>
        <input id="craicLoginPassword" type="password" autocomplete="current-password">

        <div class="actions">
          <button id="craicLoginButton">Log in</button>
        </div>
      </section>
    `;

    document.getElementById("craicLoginButton").onclick = async () => {
      const email = document.getElementById("craicLoginEmail").value.trim();
      const password = document.getElementById("craicLoginPassword").value;

      if (!email || !password) {
        alert("Enter your email and password.");
        return;
      }

      await signInCraicHQ(email, password);
    };

    return;
  }

  const loaded = await loadFromCloud();
  if (!loaded) await save();
  render();
}

if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
startCraicHQ();


window.filterDeliveryRows=q=>{document.querySelectorAll("#deliveryHistory tr").forEach((r,i)=>{if(i)r.hidden=!r.textContent.toLowerCase().includes(q.toLowerCase())})};
window.correctLotCost=id=>{
 const l=lot(id),r=l&&resource(l.resourceId);if(!l||!r||!(Number(l.quantity)>0))return alert("Invalid lot.");
 const raw=prompt("Correct total purchase cost (£), for "+l.quantity+" "+r.unit,l.cost||0);if(raw===null)return;
 const cost=Number(raw);if(!raw.trim()||!Number.isFinite(cost)||cost<0)return alert("Invalid cost.");
 const reason=prompt("Reason for correction");if(!reason||!reason.trim())return;
 const updateCurrent=confirm("Also update CURRENT recipe costing to £"+(cost/Number(l.quantity)).toFixed(6)+" per "+r.unit+"? Choose Cancel to correct historical purchase only.");
 const old=l.cost; l.cost=cost;
 db.deliveries.filter(d=>d.id===id).forEach(d=>d.cost=cost);
 if(updateCurrent)r.costPerUnit=cost/Number(l.quantity);
 logActivity("Purchase cost corrected",r.name+" / "+l.supplierBatch+": £"+old+" → £"+cost+"; "+reason+"; current cost updated: "+updateCurrent);
 save();render();
};
function operationsAlerts(){
 const limit=new Date();limit.setDate(limit.getDate()+30);const end=limit.toISOString().slice(0,10);
 const lots=db.ingredientBatches.filter(l=>Number(l.remaining)>0&&resource(l.resourceId)?.type==="Ingredient"&&(!l.bestBefore||l.bestBefore<=end));
 const pending=[...new Set(db.productionRuns.map(r=>r.date))].filter(date=>!db.haccp.some(h=>h.date===date&&h.type==="End-of-day cleaning"&&h.result==="Pass"));
 return '<section class="card"><h2>Operations alerts</h2>'+lots.map(l=>'<p>'+esc(resource(l.resourceId)?.name||"")+' · '+esc(l.supplierBatch)+' · '+esc(l.bestBefore||"Best before missing")+(l.bestBefore&&l.bestBefore<today()?' — EXPIRED':'')+'</p>').join("")+'<p>Production dates without a passed end-of-day cleaning record: '+pending.length+'</p><button onclick="nav(\'haccp\')">Open cleaning</button></section>';
}
var endCleaningTasks=["Blender","Filler","Scales","Utensils and containers","Work surfaces","Floors","Waste removed","Ingredients sealed and stored","Equipment inspected","Final area check"];
function cleaningPanel(){return '<section class="card"><h2>End-of-day production cleaning</h2><label>Date</label><input type="date" id="cleanDate" value="'+today()+'"><label>Completed by</label><input id="cleanBy" value="'+esc(db.settings?.defaultOperator||"James")+'">'+endCleaningTasks.map((t,i)=>'<p>'+esc(t)+' <select id="clean-'+i+'"><option value="">Select result</option><option>Pass</option><option>Fail</option><option>N/A</option></select></p>').join("")+'<label>Notes / corrective action (required for failures or N/A)</label><textarea id="cleanNotes"></textarea><button onclick="saveEndCleaning()">Save cleaning record</button></section>'}
window.saveEndCleaning=()=>{
 const date=document.getElementById("cleanDate").value,by=document.getElementById("cleanBy").value.trim(),notes=document.getElementById("cleanNotes").value.trim();
 const checks=endCleaningTasks.map((task,i)=>({task,result:document.getElementById("clean-"+i).value}));
 if(!date||date>today()||!by||checks.some(c=>!c.result))return alert("Complete every field.");
 if(checks.some(c=>c.result!=="Pass")&&!notes)return alert("Record reasons or corrective action.");
 const result=checks.some(c=>c.result==="Fail")?"Fail":"Pass";
 const rec={id:uid("HACCP"),date,type:"End-of-day cleaning",by,result,notes:checks.map(c=>c.task+": "+c.result).join("; "),action:notes,checks,createdAt:new Date().toISOString()};
 db.haccp.push(rec);db.productionRuns.filter(r=>r.date===date).forEach(r=>{r.haccpRecordIds=[...new Set([...(r.haccpRecordIds||[]),rec.id])]});logActivity("Cleaning recorded",result,date);save();render();
};

function dailyCommandCentre(){
 const low=db.resources.filter(r=>r.active!==false&&Number(r.reorder)>0&&Number(r.qty)<=Number(r.reorder));
 const queue=db.productionPlans.flatMap(p=>(p.items||[]).filter(i=>["Pending","In Progress","Planned"].includes(i.status)));
 return '<section class="card"><h2>Start here — daily tasks</h2><p>Choose what you need to do next.</p><div class="actions">'+[['deliveries','Receive ingredients'],['planner','Plan a restock'],['production','Make products'],['orders','Dispatch an order'],['haccp','Food safety & cleaning'],['backup','Export a backup']].map(([v,label])=>'<button onclick="nav(\''+v+'\')">'+label+'</button>').join('')+'</div><p>'+low.length+' resources at or below reorder level · '+queue.length+' queued production items</p>'+low.map(r=>'<p>'+esc(r.name)+' — '+fmt(r.qty)+' '+esc(r.unit)+' remaining</p>').join('')+'</section>';
}

function adaptiveProductionSplit(blends,runs,total,asOf){
 const end=Date.parse(asOf), windows=[[0,14,.5],[14,30,.3],[30,90,.2]];
 const counts=windows.map(([lo,hi,weight])=>{
  const quantities=blends.map(b=>runs.filter(r=>!r.opening&&!r.forecastExcluded&&r.blendId===b.id&&Number(r.qty)>0&&Number.isFinite(Number(r.qty))&&((end-Date.parse(r.date))/86400000)>=lo&&((end-Date.parse(r.date))/86400000)<hi).reduce((s,r)=>s+Number(r.qty),0));
  return {quantities,weight,sum:quantities.reduce((a,b)=>a+b,0)};
 });
 const valid=counts.filter(w=>w.sum>0), weight=valid.reduce((s,w)=>s+w.weight,0);
 const rows=blends.map((b,i)=>{const share=weight?valid.reduce((s,w)=>s+w.weight*w.quantities[i]/w.sum,0)/weight:1/blends.length;return {id:b.id,name:b.name,share,qty:Math.floor(total*share),fraction:total*share-Math.floor(total*share)}});
 let left=total-rows.reduce((s,r)=>s+r.qty,0);
 for(const row of [...rows].sort((a,b)=>b.fraction-a.fraction)){if(left<=0)break;row.qty++;left--}
 return {rows,hasHistory:valid.length>0};
}
function smartProductionPanel(){
 return '<section class="card"><h2>Smart Production Planner</h2><p>Adaptive forecast from actual completed production: last 14 days 50%, previous 16 days 30%, previous 60 days 20%. Empty periods are ignored. Opening stock and excluded batches are ignored. Production is a proxy for demand, not recorded sales.</p><label>Planning mode</label><select id="smartMode" onchange="smartForecast()"><option value="production">Production — total pouches</option><option value="market">Market — expected revenue (£)</option></select><label>Total pouches / expected revenue (£)</label><input id="smartTotal" type="number" min="0" value="150" oninput="smartForecast()"><label>Market average price per pouch (£)</label><input id="smartPrice" type="number" min="0.01" step="0.01" value="4" oninput="smartForecast()"><label>Market extra stock buffer (%)</label><input id="smartBuffer" type="number" min="0" max="100" value="0" oninput="smartForecast()"><button onclick="smartForecast()">Calculate split</button><div id="smartResult"></div><button class="secondary" onclick="smartForecast(true)">Copy quantities into production plan</button><p>Market quantities are what to take, not necessarily what to make. Deduct any stock you already have before saving. Existing stock and plans are not changed by calculating.</p></section>';
}
window.smartForecast=(apply=false)=>{
 const mode=document.getElementById("smartMode").value,raw=document.getElementById("smartTotal").value,amount=Number(raw),price=Number(document.getElementById("smartPrice").value),buffer=Number(document.getElementById("smartBuffer").value),out=document.getElementById("smartResult");
 const total=mode==="market"?Math.ceil(amount/price*(1+buffer/100)):amount;
 if(!raw.trim()||!Number.isSafeInteger(total)||total<0||total>1000000||(mode==="market"&&(!(price>0)||!Number.isFinite(buffer)||buffer<0||buffer>100))){out.textContent="Enter valid quantities, price and buffer.";return}
 const result=adaptiveProductionSplit(activeBlends(),db.productionRuns,total,today());
 if(!result.rows.length){out.textContent="No active blends.";return}
 out.innerHTML='<p><b>'+total+' pouches</b> · '+(result.hasHistory?'Based on recent production':'No recent history — equal split')+'</p><table><tr><th>Blend</th><th>Share</th><th>Pouches</th></tr>'+result.rows.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+(r.share*100).toFixed(1)+'%</td><td>'+r.qty+'</td></tr>').join('')+'</table>';
 if(apply){if(currentPlan()){alert("An active plan already exists. Finish or clear it before copying a new forecast, to protect queued work.");return}if(!confirm("Replace unsaved planner quantities with this forecast? Nothing is saved until you save the plan."))return;for(const r of result.rows){const input=document.getElementById("pq-"+r.id);if(input)input.value=r.qty}}
};
window.toggleForecastExclusion=id=>{const r=db.productionRuns.find(r=>r.id===id);if(!r||r.opening)return; if(!confirm(r.forecastExcluded?"Include this batch in future forecasts?":"Exclude this exceptional batch from future forecasts? Production and traceability records remain unchanged."))return;r.forecastExcluded=!r.forecastExcluded;logActivity("Forecast exclusion changed",r.batchCode+": "+(r.forecastExcluded?"Excluded":"Included"));save();render()};

function restockSuggestions(){
 const rows=db.stock.filter(s=>blend(s.blendId)?.active!==false&&blend(s.blendId)).map(s=>{
 const target=Number(s.restockTarget??s.low??0),onHand=Number(s.qty||0);
 const queued=db.productionPlans.flatMap(p=>p.items||[]).filter(i=>i.blendId===s.blendId&&["Pending","Planned","In Progress"].includes(i.status)).reduce((sum,i)=>sum+Number(i.plannedQty||0),0);
 return {s,target,onHand,queued,needed:Math.max(0,Math.ceil(target-onHand-queued))};
 });
 return '<section class="card"><h2>Suggested restock</h2><p>Based on recorded stock and queued production. Add unrecorded customer commitments and market requirements manually. Suggestions do not change stock or create plans.</p>'+rows.map(({s,target,onHand,queued,needed})=>'<p><b>'+esc(blend(s.blendId).name)+'</b> — '+onHand+' in stock, '+queued+' queued, '+needed+' more suggested</p><label>Target stock</label><input type="number" min="0" step="1" id="target-'+esc(s.blendId)+'" value="'+target+'"><button onclick="saveRestockTarget(\''+esc(s.blendId)+'\')">Save target</button>').join('')+'</section>';
}
window.saveRestockTarget=id=>{const s=stock(id),v=document.getElementById("target-"+id).value,n=Number(v);if(!s||!v.trim()||!Number.isSafeInteger(n)||n<0)return alert("Enter a whole number of pouches.");s.restockTarget=n;logActivity("Restock target changed",blend(id).name+": "+n);save();render()};
function customerInsights(){
 const rows=db.customers.map(c=>{
 const orders=db.orders.filter(o=>o.customerId===c.id),dates=[...new Set(orders.map(o=>o.date).filter(Boolean))].sort();
 const last=dates.at(-1),days=last?Math.floor((Date.parse(today())-Date.parse(last))/86400000):null;
 const interval=dates.length>1?(Date.parse(last)-Date.parse(dates[0]))/86400000/(dates.length-1):null;
 return {c,last,days,interval,units:orders.reduce((s,o)=>s+Number(o.qty||0),0)};
 }).sort((a,b)=>(b.days??-1)-(a.days??-1));
 return '<section class="card"><h2>Customer follow-ups</h2><p>Based on recorded dispatch dates, not invoices or confirmed reorder commitments.</p>'+rows.map(x=>'<p><b>'+esc(x.c.business)+'</b> · '+x.units+' units supplied · '+(x.last?'Last dispatch '+esc(x.last)+' ('+x.days+' days ago)':'No dispatch recorded')+(x.interval!==null?' · Typical dispatch gap '+Math.round(x.interval)+' days'+(x.days>x.interval?' — consider follow-up':''):'')+'</p>').join('')+'</section>';
}

window.exportDailySnapshot=()=>{try{const list=JSON.parse(localStorage.getItem(DB_KEY+"-daily-snapshots")||"[]");if(!list.length)return alert("No daily snapshots yet.");const date=prompt("Choose a snapshot date: "+list.map(s=>s.date).join(", "),list.at(-1).date);const s=list.find(x=>x.date===date);if(!s)return;const a=document.createElement("a"),url=URL.createObjectURL(new Blob([JSON.stringify(s.data,null,2)],{type:"application/json"}));a.href=url;a.download="craic-hq-snapshot-"+s.date+".json";a.click();URL.revokeObjectURL(url)}catch(e){alert("Snapshot unavailable.")}};
function overheadPanel(){const p=db.costingAssumptions||{};return '<section class="card"><h2>Estimated contribution per pouch</h2><p>Optional estimates, not accounting profit. Costs are not added to historical batches.</p>'+[['labour','Labour per pouch (£)'],['overhead','Energy and overhead per pouch (£)'],['selling','Average selling costs per pouch (£)']].map(([k,l])=>'<label>'+l+'</label><input type="number" min="0" step="0.01" id="assume-'+k+'" value="'+Number(p[k]||0)+'">').join('')+'<button onclick="saveAssumptions()">Save estimates</button>'+activeBlends().map(b=>{const cost=blendCost(b.id).total+Number(p.labour||0)+Number(p.overhead||0)+Number(p.selling||0);return '<p><b>'+esc(b.name)+'</b> — wholesale '+money(Number(b.wholesale)-cost)+' · retail '+money(Number(b.retail)-cost)+' · market '+money(Number(b.market)-cost)+'</p>'}).join('')+'</section>'}
window.saveAssumptions=()=>{const p={};for(const k of ["labour","overhead","selling"]){const n=Number(document.getElementById("assume-"+k).value);if(!Number.isFinite(n)||n<0)return alert("Enter non-negative costs.");p[k]=n;}db.costingAssumptions=p;logActivity("Costing estimates updated","Contribution assumptions");save();render()};
function efficiencyPanel(){const runs=db.productionRuns.filter(r=>r.date>=new Date(Date.now()-30*86400000).toISOString().slice(0,10));return '<section class="card"><h2>Production — last 30 days</h2><p>'+runs.length+' batches · '+runs.reduce((s,r)=>s+Number(r.qty||0),0)+' pouches · '+runs.reduce((s,r)=>s+Number(r.wastage||0),0)+' recorded lost pouches</p><p>Recorded production time only:</p>'+runs.map(r=>'<p>'+esc(r.batchCode)+' — '+Number(r.qty||0)+' pouches · '+(r.activeMinutes>0?Math.round(r.qty*60/r.activeMinutes)+' pouches/hour':'Time not recorded')+' <button onclick="recordRunMinutes(\''+esc(r.id)+'\')">Record minutes</button></p>').join('')+'</section>'}
window.recordRunMinutes=id=>{const r=db.productionRuns.find(x=>x.id===id);if(!r)return;const v=prompt("Actual active production minutes for this batch",r.activeMinutes||"");if(v===null)return;const n=Number(v);if(!Number.isFinite(n)||n<=0)return alert("Enter positive minutes.");r.activeMinutes=n;logActivity("Production time recorded",r.batchCode+": "+n+" minutes");save();render()};

window.exportMarketCosts=()=>{const costs=activeBlends().map(b=>({name:b.name,cost:blendCost(b.id).total}));if(costs.some(x=>!Number.isFinite(x.cost)||x.cost<=0))return alert("Check incomplete or zero blend costs before exporting.");const url=URL.createObjectURL(new Blob([JSON.stringify({format:"craic-market-costs-v1",date:today(),costs},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="craic-market-costs-"+today()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
