import React from 'react';
import {View,Text,Pressable,Image} from 'react-native';
import {GC,GS,normGrade} from '../theme';
import {GN} from '../data';
import {Kernel,Txt,Chip,Ring} from '../components';
import {useApp} from '../AppContext';
import {formatScanTime} from '../storage';
import {sfx} from '../sound';

export default function Row({h,i}){
  const {T,hist,detail,anim}=useApp();
  const g=h.g?normGrade(h.g):'Class I';
  const badgeKey=h.x?normGrade(h.x):g;
  const scanNum=String(Math.max(1,(hist?.length||1)-i)).padStart(2,'0');
  const thumbUri=h.originalImg||h.img||h.annotatedImg||null;
  const timeLabel=formatScanTime(h);
  const titleText=h.isAmbiguous?'Ambiguous sample':(GN[g]?.[0]||g);
  const subText=h.isAmbiguous?'Equal highest counts — rescan advised':(GN[g]?.[1]||'');
  const accentCol=h.isAmbiguous?'#d99a1c':GC[badgeKey];
  return (
    <Pressable
      onPress={()=>{sfx('tap');detail(h.id||i)}}
      style={({pressed})=>({
        flexDirection:'row',
        alignItems:'center',
        gap:14,
        backgroundColor:T.card,
        borderRadius:26,
        borderWidth:1,
        borderColor:T.line,
        padding:14,
        marginBottom:12,
        borderLeftWidth:(h.r||h.defectWarning)?4:1,
        borderLeftColor:h.defectWarning?GC.C:(h.r?GC.B:T.line),
        transform:[{scale:pressed&&anim?.98:1}],
        shadowColor:'#0d2a1a',
        shadowOpacity:.1,
        shadowRadius:12,
        shadowOffset:{width:0,height:5},
        elevation:3,
      })}
    >
      <View style={{width:58,height:58}}>
        <View style={{
          width:58,
          height:58,
          borderRadius:18,
          backgroundColor:'#26261f',
          alignItems:'center',
          justifyContent:'center',
          overflow:'hidden',
        }}>
          {thumbUri?(
            <Image source={{uri:thumbUri}} style={{width:'100%',height:'100%'}} resizeMode="cover"/>
          ):(
            <Kernel g={g} size={46} rot={-20}/>
          )}
        </View>
        <View style={{
          position:'absolute',
          right:-6,
          bottom:-6,
          minWidth:26,
          height:24,
          paddingHorizontal:4,
          borderRadius:9,
          backgroundColor:accentCol,
          alignItems:'center',
          justifyContent:'center',
          borderWidth:2,
          borderColor:T.card,
        }}>
          <Text style={{color:'#fff',fontFamily:'OpenRunde-Bold',fontSize:10.5}}>{h.isAmbiguous?'TIE':GS[badgeKey]}</Text>
        </View>
      </View>
      <View style={{flex:1}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
          <Txt s={16} w="700">{titleText}{h.x?' → '+h.x:''}</Txt>
          <Txt s={11.5} w="700" c={T.mute}>#{scanNum}</Txt>
        </View>
        <Txt s={12.5} c={T.mute}>{subText}</Txt>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:6,alignItems:'center'}}>
          <Txt s={12} c={T.mute}>{timeLabel}</Txt>
          {h.r?<Chip t="Review" c={GC.B}/>:<Chip t="Confident" c={GC.A}/>}
          {typeof h.total==='number'&&<Chip t={`${h.total} pcs`} c={T.g2}/>}
          {h.defectWarning&&typeof h.defectRate==='number'&&<Chip t={`Defect ${h.defectRate.toFixed(1)}%`} c={GC.C}/>}
        </View>
      </View>
      <Ring v={h.c} c={accentCol}/>
    </Pressable>
  );
}
