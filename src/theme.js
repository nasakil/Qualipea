import {createContext,useContext} from 'react';
import {Dimensions} from 'react-native';

export const W=Dimensions.get('window').width;
export const LT={bg:'#eef3ec',card:'#ffffff',ink:'#14261c',mute:'#667a6d',line:'#dbe3d6',g2:'#1f6a49',hero:['#1b6242','#0b2b1e']};
export const DK={bg:'#131916',card:'#1b2420',ink:'#d7e2db',mute:'#8b9d92',line:'#283630',g2:'#42a376',hero:['#1a3d2d','#12291f']};
export const Th=createContext(LT),useT=()=>useContext(Th);
export const AnimCtx=createContext(true),useAnim=()=>useContext(AnimCtx);

export const GR='#123d2b',GOLD='#e3a63b';

export const GRADES=['Extra Class','Class I','Class II','Defect'];

export const GC={
  'Extra Class':'#1ea866',
  'Class I':'#2a9d8f',
  'Class II':'#d99a1c',
  'Defect':'#c2453d',
  A:'#1ea866',
  B:'#d99a1c',
  C:'#c2453d',
};

export const GS={
  'Extra Class':'EX',
  'Class I':'I',
  'Class II':'II',
  'Defect':'DF',
};

export const COL={
  'Extra Class':['#f4ca82','#be7d2e'],
  'Class I':['#ebc076','#b0712c'],
  'Class II':['#dba35e','#98602a'],
  'Defect':['#a8763f','#573619'],
};

export function parseValidGrade(raw){
  if(raw===null||raw===undefined)return null;
  if(GRADES.includes(raw))return raw;
  const s=String(raw).toUpperCase().trim();
  if(!s)return null;
  if(s==='A'||s==='EX'||s.includes('EXTRA'))return 'Extra Class';
  if(s==='C1'||s==='I'||(s.includes('CLASS I')&&!s.includes('CLASS II'))||s==='CLASS 1')return 'Class I';
  if(s==='B'||s==='C2'||s==='II'||s.includes('CLASS II')||s.includes('CLASS 2'))return 'Class II';
  if(s==='C'||s==='DF'||s.includes('DEFECT')||s.includes('REJECT'))return 'Defect';
  return null;
}

export function normGrade(raw,fallback='Class I'){
  return parseValidGrade(raw)||fallback;
}

export function fontForWeight(w){
  const s=String(w||'400').toLowerCase();
  if(s==='700'||s==='800'||s==='900'||s==='bold')return 'OpenRunde-Bold';
  if(s==='600')return 'OpenRunde-Semibold';
  if(s==='500')return 'OpenRunde-Medium';
  return 'OpenRunde-Regular';
}

export const pc=c=>(typeof c==='number'&&Number.isFinite(c)?Math.round(c*100):null);
export const fmtConf=c=>{const v=pc(c);return v!==null?`${v}%`:'n/a';};
