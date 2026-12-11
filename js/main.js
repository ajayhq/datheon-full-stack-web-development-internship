const skills=[["JavaScript / TypeScript",92],["React & Next.js",88],["Node.js & Express",82],["HTML5 / CSS3 / Tailwind",95],["PostgreSQL & MongoDB",75],["Docker & CI/CD",70]];
const projects=[
 {t:"TaskFlow",d:"Kanban app with real-time collaboration and offline support.",tags:["React","Node","WebSockets"],c:"Full-stack",live:"#",code:"#"},
 {t:"WeatherLens",d:"Beautiful forecast PWA with location search and charts.",tags:["JavaScript","API","PWA"],c:"Frontend",live:"#",code:"#"},
 {t:"ShopKit API",d:"Scalable e-commerce REST API with auth, carts and payments.",tags:["Express","PostgreSQL","JWT"],c:"Backend",live:"#",code:"#"},
 {t:"DevBlog",d:"Markdown-powered blog with search, tags and RSS.",tags:["Next.js","MDX","Tailwind"],c:"Full-stack",live:"#",code:"#"},
 {t:"UI Components",d:"Accessible, themeable component library with docs.",tags:["TypeScript","Storybook"],c:"Frontend",live:"#",code:"#"},
 {t:"Pipeline Bot",d:"Slack bot that reports CI/CD status and deploys on command.",tags:["Node","Docker","GitHub API"],c:"Backend",live:"#",code:"#"}];
const $=s=>document.querySelector(s);
$("#yr").textContent=new Date().getFullYear();
$("#skills").innerHTML=skills.map(([n,v])=>`<div class="bar-row"><small><span>${n}</span><span>${v}%</span></small><div class="track"><div class="fill" data-w="${v}"></div></div></div>`).join("");
const cats=["All",...new Set(projects.map(p=>p.c))];
function draw(f){
  $("#filters").innerHTML=cats.map(c=>`<button class="${c===f?"on":""}" data-c="${c}">${c}</button>`).join("");
  $("#projGrid").innerHTML=projects.filter(p=>f==="All"||p.c===f).map(p=>`<article class="card"><h3>${p.t}</h3><p>${p.d}</p><div class="tags">${p.tags.map(t=>`<span class="tag">${t}</span>`).join("")}</div><div class="links"><a href="${p.live}">Live ↗</a><a href="${p.code}">Code ↗</a></div></article>`).join("");
}
draw("All");
$("#filters").addEventListener("click",e=>{const b=e.target.closest("button");if(b)draw(b.dataset.c)});
// theme
const root=document.documentElement,tb=$("#theme");
function isDark(){const t=root.dataset.theme;return t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches}
function sync(){tb.textContent=isDark()?"☀️":"🌙"}
try{const s=localStorage.getItem("theme");if(s)root.dataset.theme=s}catch(e){}
sync();
tb.onclick=()=>{const n=isDark()?"light":"dark";root.dataset.theme=n;try{localStorage.setItem("theme",n)}catch(e){}sync()};
// mobile menu
$("#menu").onclick=()=>$("#nav").classList.toggle("open");
$("#nav").addEventListener("click",e=>{if(e.target.tagName==="A")$("#nav").classList.remove("open")});
// reveal + skill bars
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");e.target.querySelectorAll(".fill").forEach(f=>f.style.width=f.dataset.w+"%");io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll(".reveal").forEach(el=>io.observe(el));
