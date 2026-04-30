const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const imageInput = document.getElementById("imageInput");
const applyBtn = document.getElementById("applyBtn");
const resetBtn = document.getElementById("resetBtn");
const downloadBtn = document.getElementById("downloadBtn");
const effectsPanel = document.getElementById("effectsPanel");
const selectMode = document.getElementById("selectMode");
const brushSize = document.getElementById("brushSize");
const clearSelectionBtn = document.getElementById("clearSelectionBtn");

const effects = [
  ["Pixelate", 2, 80, 18], ["Polar Pixelate", 0, 100, 0], ["Slices", 0, 50, 10], ["Jitter", 0, 60, 10], ["Melt", 0, 80, 0], ["Wobble", 0, 60, 8], ["Shake", 0, 30, 0], ["Edges", 0, 100, 30], ["Solarize", 0, 100, 0], ["Dot Matrix", 0, 100, 0], ["Posterize", 2, 16, 12], ["DuoTone", 0, 100, 0], ["Bad TV", 0, 100, 8], ["Brightness & Contrast", -100, 100, 0], ["Half Tone", 0, 100, 0], ["Linocut", 0, 100, 0], ["Rainbow", 0, 100, 0], ["RGB Shift", 0, 50, 7], ["Mirror", 0, 2, 0], ["InstaColor", 0, 100, 0], ["Glow", 0, 100, 0], ["Hue & Saturation", -100, 100, 0], ["Vignette", 0, 100, 10], ["Tilt Shift", 0, 100, 0], ["Barrel Blur", 0, 100, 0], ["Smear", 0, 100, 0], ["Scanlines", 0, 100, 20],
];
let original = null;
let selectionMask = null;
let isPainting = false;

const clamp = (v) => Math.max(0, Math.min(255, v));
const hasSelection = () => selectionMask && selectionMask.some((v) => v === 1);
const selected = (idx) => !hasSelection() || selectionMask[idx / 4] === 1;

function buildControls() { effects.forEach(([name,min,max,value],idx)=>{ const wrap=document.createElement("details"); wrap.className="effect-group"; wrap.innerHTML=`<summary>${name}</summary><div class="control"><label>Amount: <span>${value}</span></label><input id="e${idx}" type="range" min="${min}" max="${max}" value="${value}" /></div>`; effectsPanel.appendChild(wrap); const input=wrap.querySelector("input"); input.addEventListener("input",()=>{wrap.querySelector("span").textContent=input.value;});}); }

function drawPlaceholder(){const g=ctx.createLinearGradient(0,0,canvas.width,canvas.height);g.addColorStop(0,"#2e1d3e");g.addColorStop(1,"#120f1c");ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="rgba(255,255,255,0.9)";ctx.font="700 52px Inter";ctx.fillText("Upload image to start",180,canvas.height/2);} 
function drawImage(img){const r=Math.min(canvas.width/img.width,canvas.height/img.height);const w=img.width*r;const h=img.height*r;ctx.fillStyle="#050405";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,(canvas.width-w)/2,(canvas.height-h)/2,w,h);drawSelectionOverlay();}

function processPixelEffects(img, vals){const d=img.data;const len=d.length;
 if(vals[13]!==0){for(let i=0;i<len;i+=4){if(!selected(i))continue;d[i]=clamp(d[i]+vals[13]);d[i+1]=clamp(d[i+1]+vals[13]);d[i+2]=clamp(d[i+2]+vals[13]);}}
 if(vals[10]>0){const lv=Math.max(2,vals[10]);const step=255/lv;for(let i=0;i<len;i+=4){if(!selected(i))continue;d[i]=Math.floor(d[i]/step)*step;d[i+1]=Math.floor(d[i+1]/step)*step;d[i+2]=Math.floor(d[i+2]/step)*step;}}
 if(vals[8]>0){const t=(vals[8]/100)*255;for(let i=0;i<len;i+=4){if(!selected(i))continue;d[i]=d[i]>t?255-d[i]:d[i];d[i+1]=d[i+1]>t?255-d[i+1]:d[i+1];d[i+2]=d[i+2]>t?255-d[i+2]:d[i+2];}}
}

function applyOverlayEffects(vals){if(!hasSelection()) return; const sel=[]; for(let i=0;i<selectionMask.length;i++) if(selectionMask[i]) sel.push(i); if(!sel.length) return; ctx.save(); ctx.globalAlpha=.18; ctx.fillStyle='#68f2ff'; sel.forEach((p)=>{if(Math.random()<0.002){const x=p%canvas.width; const y=(p/canvas.width)|0; ctx.fillRect(x,y,2,2);}}); ctx.restore();}

function applyAll(){const vals=effects.map((_,i)=>Number(document.querySelector(`#e${i}`).value)); const img=ctx.getImageData(0,0,canvas.width,canvas.height); processPixelEffects(img,vals); ctx.putImageData(img,0,0); applyOverlayEffects(vals); drawSelectionOverlay();}

function getCanvasPoint(event){const rect=canvas.getBoundingClientRect(); return {x:((event.clientX-rect.left)*canvas.width)/rect.width,y:((event.clientY-rect.top)*canvas.height)/rect.height};}
function paintSelection(event){if(!selectMode.checked)return; const {x,y}=getCanvasPoint(event); const r=Number(brushSize.value); if(!selectionMask) selectionMask=new Uint8Array(canvas.width*canvas.height);
 const x0=Math.max(0,Math.floor(x-r)),x1=Math.min(canvas.width-1,Math.ceil(x+r)); const y0=Math.max(0,Math.floor(y-r)),y1=Math.min(canvas.height-1,Math.ceil(y+r));
 for(let yy=y0;yy<=y1;yy++){for(let xx=x0;xx<=x1;xx++){const dx=xx-x,dy=yy-y;if(dx*dx+dy*dy<=r*r) selectionMask[yy*canvas.width+xx]=1;}}
 drawSelectionOverlay();}
function drawSelectionOverlay(){ if(!hasSelection()) return; const img=ctx.getImageData(0,0,canvas.width,canvas.height); for(let i=0;i<selectionMask.length;i++){if(selectionMask[i]){const p=i*4; img.data[p]=clamp(img.data[p]+16); img.data[p+2]=clamp(img.data[p+2]+34);}} ctx.putImageData(img,0,0);} 
function clearSelection(){selectionMask=null; if(original) drawImage(original);}

imageInput.addEventListener("change",(e)=>{const [file]=e.target.files; if(!file)return; const reader=new FileReader(); reader.onload=()=>{const img=new Image(); img.onload=()=>{original=img;selectionMask=null;drawImage(img);}; img.src=reader.result;}; reader.readAsDataURL(file);});
applyBtn.addEventListener("click",()=>{if(original)applyAll();});
resetBtn.addEventListener("click",()=>{if(original)drawImage(original);else drawPlaceholder();});
downloadBtn.addEventListener("click",()=>{const a=document.createElement("a");a.download=`glitch-studio-${Date.now()}.png`;a.href=canvas.toDataURL("image/png");a.click();});
clearSelectionBtn.addEventListener('click', clearSelection);
canvas.addEventListener('mousedown',(e)=>{if(!selectMode.checked)return;isPainting=true;paintSelection(e);});
canvas.addEventListener('mousemove',(e)=>{if(isPainting)paintSelection(e);});
window.addEventListener('mouseup',()=>{isPainting=false;});

buildControls(); drawPlaceholder();
