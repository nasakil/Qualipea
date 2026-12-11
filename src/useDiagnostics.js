import {useCallback,useRef,useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {normalizeUrl,checkPiHealth} from './api';
import {market} from './market';

async function storageProbe() {
  const key = '@qualipea_probe_'+Date.now()+'_'+Math.random();
  try {
    await AsyncStorage.setItem(key,key);
    if (await AsyncStorage.getItem(key)!==key) throw new Error();
  } finally { await AsyncStorage.removeItem(key); }
}
async function bounded(action) {
  let timer;
  try {
    await Promise.race([action,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timeout')),6000);})]);
  } finally {clearTimeout(timer);}
}

export function useDiagnostics(piUrl) {
  const [events,setEvents] = useState({});
  const [storage,setStorage] = useState(null);
  const [busy,setBusy] = useState(false);
  const lock = useRef(false);
  const report = useCallback((url,key,status,extra={})=>{
    const endpoint = normalizeUrl(url);
    setEvents(old=>({...old,[endpoint]:{...old[endpoint],[key]:{status,time:Date.now(),...extra}}}));
  },[]);
  const reportCamera = useCallback((url,status)=>report(url,'camera',status),[report]);
  const reportInference = (url,ok)=>report(url,'inference',ok?'Last inference successful':'Last inference failed');
  async function health(url) {
    const res = await checkPiHealth(url);
    const now = Date.now(), endpoint = normalizeUrl(url);
    setEvents(old=>{
      const previous = old[endpoint] || {};
      const ready = res.data?.model_ready ?? res.data?.model_loaded;
      const next = {...previous,pi:{status:res.ok?'Connected':res.status,time:now,lastOK:res.ok?now:previous.pi?.lastOK,latency:res.latency,error:res.error}};
      if (typeof ready==='boolean') next.inference = {status:ready?'Ready':'Model unavailable',time:now};
      return {...old,[endpoint]:next};
    });
    return res;
  }
  async function runDiag() {
    if (lock.current) return;
    lock.current=true;
    setBusy(true);
    setStorage({status:'Checking'});
    report(piUrl,'pi','Checking',{lastOK:events[normalizeUrl(piUrl)]?.pi?.lastOK});
    try {
      await Promise.allSettled([health(piUrl),market.refresh(true),bounded(market.readCache()),
        bounded(storageProbe()).then(()=>setStorage({status:'Available',time:Date.now()}),
          ()=>setStorage({status:'Storage error',time:Date.now()}))]);
    } finally { lock.current=false;setBusy(false); }
  }
  return {events:events[normalizeUrl(piUrl)] || {},storage,busy,runDiag,health,reportCamera,reportInference};
}
