// client-side logic
const stateEl = document.getElementById("state");
const districtEl = document.getElementById("district");
const complexEl = document.getElementById("court_complex");
const courtEl = document.getElementById("court");
const captchaImg = document.getElementById("captcha_img");
const loadCaptchaBtn = document.getElementById("load_captcha");
const causeForm = document.getElementById("causeForm");
const statusEl = document.getElementById("status");
const caseListEl = document.getElementById("case_list");
const searchBtn = document.getElementById("search_btn");
const clearBtn = document.getElementById("clear_btn");
const todayBtn = document.getElementById("todayBtn");
const tomorrowBtn = document.getElementById("tomorrowBtn");

// initial states list (frontend fallback) - backend also serves /api/states
const statesFallback = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat",
  "Haryana","Himachal Pradesh","Jammu and Kashmir","Jharkhand","Karnataka","Kerala","Ladakh",
  "Lakshadweep","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland",
  "Odisha","Puducherry","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura",
  "Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu","Delhi"
];

function populateStates(list){
  stateEl.innerHTML = "<option value=''>Select state / UT</option>";
  list.forEach(s=>{
    const opt = document.createElement("option");
    opt.value = s; opt.textContent = s;
    stateEl.appendChild(opt);
  });
  // expand on focus to show all options
  stateEl.size = 1;
  stateEl.addEventListener("focus", ()=> stateEl.size = Math.min(list.length+1, 20));
  stateEl.addEventListener("blur", ()=> stateEl.size = 1);
  stateEl.addEventListener("change", ()=> stateEl.size = 1);
}

// small helper
function setStatus(t){ statusEl.textContent = t; }

// fetch states from backend
async function loadStates(){
  try{
    const res = await fetch("/api/states");
    if(res.ok){
      const j = await res.json();
      if(Array.isArray(j.states)) return populateStates(j.states);
    }
  }catch(e){ console.warn(e); }
  populateStates(statesFallback);
}

// when state changes -> fetch districts
stateEl.addEventListener("change", async ()=>{
  const st = stateEl.value;
  districtEl.innerHTML = "<option>Loading...</option>";
  complexEl.innerHTML = "<option>Select court complex</option>";
  courtEl.innerHTML = "<option>Select court</option>";
  try{
    const res = await fetch(`/api/districts?state=${encodeURIComponent(st)}`);
    if(!res.ok) throw new Error(await res.text());
    const j = await res.json();
    districtEl.innerHTML = "<option value=''>Select district</option>";
    (j.districts||[]).forEach(d=>{
      const opt = document.createElement("option"); opt.value = d; opt.textContent = d;
      districtEl.appendChild(opt);
    });
    setStatus(`Loaded ${j.districts?.length||0} districts for ${st}`);
  }catch(err){
    console.error(err);
    districtEl.innerHTML = "<option value=''>Select district (error)</option>";
    setStatus("Could not load districts — try again.");
  }
});

// when district changes -> load court complexes
districtEl.addEventListener("change", async ()=>{
  const st = stateEl.value; const dist = districtEl.value;
  complexEl.innerHTML = "<option>Loading...</option>";
  courtEl.innerHTML = "<option>Select court</option>";
  try{
    const res = await fetch(`/api/court_complexes?state=${encodeURIComponent(st)}&district=${encodeURIComponent(dist)}`);
    if(!res.ok) throw new Error(await res.text());
    const j = await res.json();
    complexEl.innerHTML = "<option value=''>Select court complex</option>";
    (j.complexes||[]).forEach(c=>{
      const opt = document.createElement("option"); opt.value = c; opt.textContent = c;
      complexEl.appendChild(opt);
    });
    setStatus(`Loaded ${j.complexes?.length||0} complexes`);
  }catch(err){
    console.error(err);
    complexEl.innerHTML = "<option value=''>Select court complex (error)</option>";
    setStatus("Could not load court complexes.");
  }
});

// when complex changes -> load courts
complexEl.addEventListener("change", async ()=>{
  const st = stateEl.value; const dist = districtEl.value; const comp = complexEl.value;
  courtEl.innerHTML = "<option>Loading...</option>";
  try{
    const res = await fetch(`/api/courts?state=${encodeURIComponent(st)}&district=${encodeURIComponent(dist)}&complex=${encodeURIComponent(comp)}`);
    if(!res.ok) throw new Error(await res.text());
    const j = await res.json();
    courtEl.innerHTML = "<option value=''>Select court</option>";
    (j.courts||[]).forEach(c=>{
      const opt = document.createElement("option"); opt.value = c; opt.textContent = c;
      courtEl.appendChild(opt);
    });
    setStatus(`Loaded ${j.courts?.length||0} courts`);
  }catch(err){
    console.error(err);
    courtEl.innerHTML = "<option value=''>Select court (error)</option>";
    setStatus("Could not load courts.");
  }
});

// load captcha image for current selection (backend will open the page and return the img)
loadCaptchaBtn.addEventListener("click", async ()=>{
  setStatus("Loading CAPTCHA from eCourts...");
  captchaImg.src = "";
  loadCaptchaBtn.disabled = true;
  try{
    const payload = {
      state: stateEl.value, district: districtEl.value,
      court_complex: complexEl.value, court: courtEl.value,
      date: document.getElementById("date").value || "",
      case_type: document.getElementById("case_type").value || "criminal"
    };
    const res = await fetch("/api/captcha", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(payload)
    });
    if(!res.ok) throw new Error(await res.text());
    const j = await res.json();
    if(j.image_base64){
      captchaImg.src = `data:image/png;base64,${j.image_base64}`;
      setStatus("CAPTCHA loaded. Enter it and click Search.");
    } else {
      setStatus("No CAPTCHA returned.");
    }
  }catch(err){
    console.error(err);
    setStatus("Failed to load CAPTCHA. Check backend logs.");
  }finally{
    loadCaptchaBtn.disabled = false;
  }
});

// date helpers
function formatDDMMYYYY(d){
  const dd = String(d.getDate()).padStart(2,'0');
  const mm = String(d.getMonth()+1).padStart(2,'0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}
todayBtn.addEventListener("click", ()=> document.getElementById("date").value = formatDDMMYYYY(new Date()));
tomorrowBtn.addEventListener("click", ()=> {
  const d = new Date(); d.setDate(d.getDate()+1);
  document.getElementById("date").value = formatDDMMYYYY(d);
});

// submit search
causeForm.addEventListener("submit", async (e)=>{
  e.preventDefault();
  searchBtn.disabled = true;
  setStatus("Searching... please wait (backend runs Selenium)...");
  caseListEl.innerHTML = "";
  const data = {
    state: stateEl.value,
    district: districtEl.value,
    court_complex: complexEl.value,
    court: courtEl.value,
    date: document.getElementById("date").value,
    case_type: document.getElementById("case_type").value,
    captcha: document.getElementById("captcha_input").value,
    save_path: document.getElementById("save_path").value || "./saved_files"
  };
  try{
    const res = await fetch("/api/search", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(data)
    });
    if(!res.ok) {
      const txt = await res.text();
      throw new Error(txt || "Server error");
    }
    const j = await res.json();
    setStatus(`Found ${j.case_list?.length || 0} cases.`);
    renderCaseList(j.case_list || [], j.pdfs || {});
  }catch(err){
    console.error(err);
    setStatus("Search failed: " + err.message);
  } finally {
    searchBtn.disabled = false;
  }
});

function downloadBase64File(base64Data, filename, mimeType){
  const link = document.createElement("a");
  link.href = `data:${mimeType};base64,${base64Data}`;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function renderCaseList(list, pdfs){
  caseListEl.innerHTML = "";
  if(!list.length){
    const li = document.createElement("li"); li.textContent = "No cases found.";
    caseListEl.appendChild(li); return;
  }
  list.forEach(item=>{
    const li = document.createElement("li");
    const left = document.createElement("div"); left.style.maxWidth="75%";
    left.innerHTML = `<strong>${item.serial}</strong> — ${escapeHtml(item.info)}`;
    const actions = document.createElement("div");
    actions.className = "case-actions";
    if(pdfs && pdfs[item.serial]){
      const btn = document.createElement("button"); btn.textContent="Download PDF";
      btn.onclick = ()=> downloadBase64File(pdfs[item.serial], `case_${item.serial}.pdf`, "application/pdf");
      actions.appendChild(btn);
    } else {
      const btn = document.createElement("button"); btn.textContent="View (server)";
      btn.onclick = ()=> viewCaseDetail(item.serial);
      actions.appendChild(btn);
    }
    li.appendChild(left); li.appendChild(actions);
    caseListEl.appendChild(li);
  });
}

async function viewCaseDetail(serial){
  setStatus(`Fetching details for ${serial}...`);
  try{
    const res = await fetch(`/api/case?serial=${encodeURIComponent(serial)}`);
    if(!res.ok) throw new Error(await res.text());
    const j = await res.json();
    if(j.pdf_base64) {
      downloadBase64File(j.pdf_base64, `case_${serial}.pdf`, "application/pdf");
      setStatus(`Downloaded PDF for ${serial}.`);
    } else if (j.html) {
      const w = window.open(); w.document.write(j.html); w.document.close();
      setStatus(`Opened details for ${serial}.`);
    } else {
      setStatus("No details returned.");
    }
  }catch(err){
    console.error(err);
    setStatus("Failed to load case detail.");
  }
}

function escapeHtml(s){ if(!s) return ""; return s.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

clearBtn.addEventListener("click", ()=>{
  causeForm.reset(); captchaImg.src = ""; caseListEl.innerHTML = ""; setStatus("Cleared.");
});

// initialize
loadStates();
setStatus("Ready. Select state to load districts and load CAPTCHA when ready.");