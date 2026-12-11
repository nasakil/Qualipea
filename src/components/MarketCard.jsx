import React, {useState} from 'react';
import {View, Pressable, ActivityIndicator} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useApp} from '../AppContext';
import {market,useMarket} from '../market';
import {Card,Txt} from './index';

export default function MarketCard() {
  const {T,setSheet,close,anim} = useApp();
  const {data,status,loading,cacheStatus} = useMarket();
  const [id,setId] = useState('84');
  const row = data?.rows.find(r=>r.id===id);
  const observation = row?.observation;
  const offline = status==='Offline / Unreachable';
  const label = loading ? 'Refreshing' : cacheStatus==='Storage error' ? 'Storage error' : status==='Reachable' ? 'Successfully synced'
    : offline && data ? 'Offline · saved price available' : data ? 'Showing saved price' : status==='Not checked' ? 'No saved price' : 'PSA unavailable';
  function chooseLocation() {
    setSheet({title:'Reporting location', node:<View style={{width:'100%'}}>{data.rows.map(item=>(
      <Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:id===item.id}} onPress={()=>{setId(item.id);close();}} style={{paddingVertical:10}}>
        <Txt w={id===item.id?'800':'500'}>{item.location}</Txt>
      </Pressable>))}</View>,btns:[['Close','sec',close]]});
  }
  return <Card style={{marginBottom:14,gap:8,borderWidth:1,borderColor:T.line}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
      <Txt w="800" s={18} style={{flex:1}}>Reference market price</Txt>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh market price" disabled={loading} onPress={()=>market.refresh(true)} style={{padding:9}}>
        {loading && anim ? <ActivityIndicator color={T.g2}/> : <Ionicons name="refresh-outline" size={21} color={T.g2}/>}
      </Pressable>
    </View>
    {data && <Pressable accessibilityRole="button" onPress={chooseLocation}><Txt w="700" c={T.g2}>{row.location}  ▾</Txt></Pressable>}
    {observation ? <View><Txt s={30} w="800">{/pesos per kilogram/i.test(data.unit)?'₱':''}{observation.price.toFixed(2)}</Txt>
      <Txt>{data.unit} · {observation.period}</Txt></View>
      : loading && !data ? <View accessibilityLabel="Loading prices" style={{height:28,width:'50%',borderRadius:8,backgroundColor:T.line}}/>
      : <Txt>{data?'No data for selected location':'No saved price yet.'}</Txt>}
    {data && <Txt>{data.commodity}</Txt>}
    <Txt s={12} c={T.mute}>PSA OpenSTAT · Published farmgate reference</Txt>
    <Txt s={12} c={T.mute}>{label}{data?' · Last sync '+new Date(data.syncedAt).toLocaleString():''}</Txt>
  </Card>;
}
