export const CACHE_KEY = 'qualipea.psa.prices.v1';
export const MAX_AGE = 86400000;
const validText = v => typeof v === 'string' && v.trim().length > 0;
export function validCache(d) {
  return d && Number.isFinite(d.syncedAt) && d.syncedAt > 0 && [d.source,d.unit,d.commodity].every(validText)
    && Array.isArray(d.rows) && d.rows.length === 7 && d.rows.every((r,i) => r?.id === String(i+84) && validText(r.location)
      && (r.observation === null || (validText(r.observation?.period) && Number.isFinite(r.observation.rank)
        && Number.isFinite(r.observation.price) && r.observation.price > 0)))
    && d.rows.some(r=>r.observation);
}
export function createMarketStore(storage, download) {
  let state = {data:null, loading:false, status:'Not checked', cacheStatus:'Checking', checkedAt:null};
  let pending, startup, lastAttempt = 0;
  const listeners = new Set();
  const update = patch => { state = {...state,...patch}; listeners.forEach(fn=>fn()); };
  async function readCache() {
    const previous = state.data;
    try {
      const raw = await storage.getItem(CACHE_KEY);
      if (state.data !== previous) return;
      if (!raw) { update({cacheStatus:'No saved data'}); return; }
      const data = JSON.parse(raw);
      if (!validCache(data)) throw new Error();
      update({data,cacheStatus:Date.now()-data.syncedAt >= MAX_AGE ? 'Needs refresh' : 'Available'});
    } catch { update({cacheStatus:'Storage error'}); }
    finally {update({cacheCheckedAt:Date.now()});}
  }
  function hydrate() { return startup ||= readCache(); }
  async function refresh(manual=false) {
    await hydrate();
    if (pending) return pending;
    if (!manual && (Date.now()-(state.data?.syncedAt || 0)<MAX_AGE || Date.now()-lastAttempt<60000)) return;
    lastAttempt = Date.now();
    update({loading:true,status:'Checking'});
    pending = (async()=>{
      try {
        const data = await download();
        if (!validCache(data)) throw new Error('Invalid response');
        try { await storage.setItem(CACHE_KEY,JSON.stringify(data)); }
        catch { update({status:'Reachable',cacheStatus:'Storage error'}); return; }
        update({data,status:'Reachable',cacheStatus:'Available'});
      } catch (e) { update({status:e.message}); }
      finally { update({loading:false,checkedAt:Date.now()}); pending=null; }
    })();
    return pending;
  }
  return {refresh,readCache,subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},snapshot:()=>state};
}
