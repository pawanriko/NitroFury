const key='apex-gp.settings.v1';
export function preferences() {
  const defaults={quality:'low',volume:.55,muted:false,defaultCamera:'chase',racingLineAssist:true,sensitivity:1,autoAccel:false,touch:true};
  try {
    const data=JSON.parse(localStorage.getItem(key));
    if(['fast','low','med','high'].includes(data?.quality)) defaults.quality=data.quality;
    if(['chase','cockpit','tvpod'].includes(data?.defaultCamera)) defaults.defaultCamera=data.defaultCamera;
    if(Number.isFinite(data?.volume)) defaults.volume=Math.max(0,Math.min(1,data.volume));
    defaults.muted=!!data?.muted;
    defaults.racingLineAssist=data?.racingLineAssist!==false;
    if(Number.isFinite(data?.sensitivity)) defaults.sensitivity=Math.max(.5,Math.min(1.5,data.sensitivity));
    defaults.autoAccel=!!data?.autoAccel;
    defaults.touch=data?.touch!==false;
  } catch { /* Storage may be unavailable in private browsing. */ }
  return defaults;
}
export function save(settings) {
  try {localStorage.setItem(key,JSON.stringify(settings));} catch { /* Session only. */ }
}
