import {GRADES,normGrade} from './theme';

export const GN={
  'Extra Class':['Extra Class','Superior whole-kernel quality'],
  'Class I':['Class I','Good quality with minimal blemishes'],
  'Class II':['Class II','Acceptable quality with visible variation'],
  'Defect':['Defect','Quality concern — separate from good batch'],
};

export const HANDLING_CATEGORIES = [
  ['Sorting','filter-outline'], ['Storage','archive-outline'], ['Packaging','cube-outline'],
  ['Transport','car-outline'], ['Market','storefront-outline'],
];

export const CLASS_RECOMMENDATIONS = {
  'Extra Class': [
    'Remove any remaining dirt, stones, shells, or foreign materials. Keep only whole and healthy kernels.',
    'Ensure moisture content is below 13%. Store in a cool, dry, and well-ventilated area.',
    'Place the kernels in clean, dry, food-grade bags or containers.',
    'Use clean, covered vehicles. Protect the packages from rain, moisture, pests, and physical damage.',
    'Sell your peanuts as premium-quality products. Use their excellent appearance and condition as a basis for a higher selling price.',
  ],
  'Class I': [
    'Remove defective, moldy, heavily shriveled, or discolored kernels. Keep Class I kernels separate from other classifications.',
    'Dry the kernels to below 13% moisture content.',
    'Use clean and dry packaging materials to prevent moisture and contamination.',
    'Place the packaged kernels in clean, dry vehicles. Avoid rough handling and exposure to rain or moisture.',
    'You can sell these kernels as good-quality peanuts. Set a reasonable selling price based on their physical appearance and condition.',
  ],
  'Class II': [
    'Separate Class II kernels from higher-quality classifications. Remove moldy, heavily discolored, and other unsuitable kernels.',
    'Keep the kernels in separate, clean, and dry containers. Ensure proper drying and protect them from moisture and pests.',
    'Use clean and secure packaging.',
    'Keep the kernels separate from Extra Class and Class I products during transportation.',
    'You can offer these kernels to buyers who accept lower-grade peanuts. You can also process suitable kernels into other peanut products, depending on their condition.',
  ],
  Defect: [
    'Immediately separate defective kernels from healthy ones. Remove moldy, heavily discolored, and contaminated kernels.',
    'Discard moldy or unsafe kernels. Do not store them together with market-ready peanuts.',
    'Do not mix defective kernels with good-quality products.',
    'Do not transport defective kernels together with products intended for sale. Dispose of unsafe kernels properly.',
    'Do not sell moldy or unsafe kernels for human consumption. Discard rejected kernels. Suitable broken kernels without contamination may be considered for processing, depending on their condition.',
  ],
};

export const HANDLING_REFERENCES = [
  ['Sorting and transport · FAO','https://openknowledge.fao.org/server/api/core/bitstreams/df74865e-d64d-4da7-ac3a-e84ec2d49848/content'],
  ['Storage guidance','https://share.google/meREWVbEf2L7xONub'],
  ['Packaging · ASEAN Standard for Peanuts','https://bafs.da.gov.ph/wp-content/uploads/2025/04/36-ASEAN-standard-for-peanuts_clean-text.pdf?utm_source'],
];
export const GENERAL_HANDLING = [
  ['Sorting','Use good lighting. Remove foreign matter and separate kernels by size, appearance and quality. Keep shriveled, discolored, moldy, insect-damaged and broken kernels separate from good stock.'],
  ['Storage','Dry kernels to below 13% moisture. Put only clean sorted kernels into clean, dry gunny or polybags. Keep bags off the floor and avoid heaping pods on the ground. Keep storage ventilated, dry and low in humidity. Control insects and rodents and keep new and old stocks separate.'],
  ['Packaging','Use clean, good-quality materials that protect kernels from damage and moisture. Use non-toxic ink or glue for labels.'],
  ['Transport','Identify each lot. Use clean jute bags, cartons or food-grade plastic bags. Use dry, weatherproof, pest-free carriers. Protect loads from water and damage during loading and unloading. Refrigerated vehicles may be used when the climate requires them.'],
];

export const DEFECT_CATALOG=[
  {
    id:'moldy',
    name:'Moldy',
    summary:'Fuzzy green, gray or black growth',
    lookFor:'Powdery or fuzzy patches, often green, gray or black, sometimes with a musty smell.',
    gradeHint:'Defect',
    icon:'warning-outline',
    color:'#c2453d',
    steps:[
      'Remove moldy kernels immediately',
      'Do not eat, sell, or feed (aflatoxin risk)',
      'Clean containers & re-dry the rest',
    ],
  },
  {
    id:'damaged',
    name:'Broken / Damaged',
    summary:'Split, cracked or crushed kernel',
    lookFor:'Kernels that are split in half, cracked, chipped or crushed.',
    gradeHint:'Class II',
    icon:'cut-outline',
    color:'#d99a1c',
    steps:[
      'Separate split kernels from whole ones',
      'Only suitable, uncontaminated broken kernels may be considered for processing',
      'Discard split kernels with black or dark-colored spots',
    ],
  },
  {
    id:'discolored',
    name:'Discolored',
    summary:'Dark, brown or stained kernel',
    lookFor:'Dark brown or stained patches on the skin or kernel that are not part of the normal color.',
    gradeHint:'Class II',
    icon:'color-fill-outline',
    color:'#b8732a',
    steps:[
      'Separate heavily discolored kernels from healthy ones',
      'Discard split kernels with black or dark-colored spots',
    ],
  },
  {
    id:'shriveled',
    name:'Shriveled',
    summary:'Thin, wrinkled, undersized kernel',
    lookFor:'Kernels that are noticeably thin, wrinkled or smaller than the rest of the batch.',
    gradeHint:'Class II',
    icon:'contract-outline',
    color:'#c78a22',
    steps:[
      'Separate shriveled or underdeveloped kernels as rejects',
    ],
  },
  {
    id:'insect',
    name:'Insect-damaged',
    summary:'Small holes, tunnels or powdery dust',
    lookFor:'Tiny holes or tunnels in the kernel, sometimes with fine powdery dust (frass) around them.',
    gradeHint:'Defect',
    icon:'bug-outline',
    color:'#c2453d',
    steps:[
      'Isolate & inspect batch for live pests',
      'Clean storage & seal tightly',
      'Keep cool, dry, and check regularly',
    ],
  },
];

export const defectById=id=>DEFECT_CATALOG.find(d=>d.id===id)||null;

export const REF_GUIDE=[
  {
    id:'Extra Class',
    title:'Extra Class',
    badge:'Superior',
    grade:'Extra Class',
    summary:'Top-tier whole, uniform, clean kernels with natural tan skin and virtually zero defects.',
    cues:[
      'Plump, intact shape with very consistent size',
      'Even light-golden to tan seed coat',
      'Free from dark spots, splits, cracks, or musty odor',
    ],
  },
  {
    id:'Class I',
    title:'Class I',
    badge:'Good Quality',
    grade:'Class I',
    summary:'Good commercial whole kernels with only very minor skin scuffs or slight size variation.',
    cues:[
      'Mostly uniform whole kernels suitable for retail packing',
      'Very slight skin blemishes that do not affect kernel integrity',
      'No mold, insect holes, or rancid discoloration',
    ],
  },
  {
    id:'Class II',
    title:'Class II',
    badge:'Intermediate',
    grade:'Class II',
    summary:'Acceptable kernels showing noticeable surface blemishes, split halves, or shriveling.',
    cues:[
      'Moderate skin discoloration, staining, or uneven sizing',
      'Contains broken, split, chipped, or shriveled kernels',
      'Only suitable kernels may be considered for processing',
    ],
  },
  {
    id:'Defect',
    title:'Defect',
    badge:'Quality Concern',
    grade:'Defect',
    summary:'Kernels with severe defects such as mold growth, heavy darkening, or insect tunneling.',
    cues:[
      'Fuzzy green, gray, or black mold patches (aflatoxin risk)',
      'Deep insect holes, tunnels, or powdery dust (frass)',
      'Severely dark, decayed, or damaged kernels — set aside immediately',
    ],
  },
];

export const TROUBLESHOOT_STEPS=[
  ['Plug the ethernet cable of the imaging chamber into your laptop.',null],
  ['Switch on the power of the Raspberry Pi and wait about a minute for it to boot.',null],
  ['On your laptop, open Windows PowerShell.',null],
  ['Connect to the Pi with this command, then enter the device password:','ssh qualipearpi@10.42.0.1'],
  ['Start the Raspberry Pi server and keep the terminal window open:','python3 camera_stream.py'],
  ['On your phone, connect to the Wi-Fi network "qualipea" (password: peanut123) or your shared hotspot.',null],
  ['Return to Settings or Home and tap Connect chamber. You can now grade freely!',null],
];

export const HARDWARE_SPECS=[
  ['Raspberry Pi 4 4Gb','Quad-core ARM processor · runs local YOLO26n & Flask API'],
  ['Raspberry Pi Camera Module 3','12 MP · captures peanut kernel images inside the chamber'],
  ['LED light','Uniform white illumination inside the imaging chamber'],
  ['Imaging Chamber','Custom enclosure with matte background to shut out room glare'],
  ['microSD Card','32 GB · stores Raspberry Pi OS and model weights'],
  ['Power Supply','Official Raspberry Pi power adapter'],
  ['Android / iOS Smartphone','Runs the QualiPea companion app for Raspberry Pi chamber control'],
];

export const SOFTWARE_SPECS=[
  ['Raspberry Pi OS','Operating system of the imaging device'],
  ['Python 3 + Flask','Local HTTP API (port 8000) serving capture, stream, classification & health checks'],
  ['Ultralytics YOLO26n','4-class Spanish peanut classifier (Extra Class, Class I, Class II, Defect)'],
  ['OpenCV','Image preprocessing and frame capture'],
  ['Expo + React Native','Cross-platform mobile app with offline AsyncStorage persistence'],
];

/**
 * Generates a clear, human-readable explanation of the scan's grading outcome
 * using only actual recorded counts, percentages, and model confidence (never fabricated).
 */
export function buildWhySummary(scan){
  if(!scan)return {headline:'',detail:'',factors:[]};
  if(scan.isUnsuccessful){
    return {
      headline:'No valid kernels detected in sample',
      detail:'Place 5 or more Spanish peanut kernels on the tray and scan again.',
      factors:['No valid kernels were detected in this capture. Re-arrange the tray and rescan.'],
    };
  }
  if(scan.isAmbiguous&&Array.isArray(scan.tiedClasses)&&scan.tiedClasses.length>1){
    const tiedText=scan.tiedClasses.join(' and ');
    return {
      headline:`Ambiguous sample (${tiedText} tied)`,
      detail:`Equal highest kernel counts between ${tiedText}. Re-sort or rescan the tray.`,
      factors:[
        `Equal highest kernel counts were detected for ${tiedText}.`,
        'Until a tie-breaking rule is validated, please rescan the sample.',
      ],
    };
  }
  const g=normGrade(scan.x||scan.g);
  const hasConf=typeof scan.c==='number'&&Number.isFinite(scan.c);
  const pct=hasConf?Math.round(scan.c*100):null;
  const defects=(scan.defects||[]).map(defectById).filter(Boolean);

  const factors=[];

  if(scan.reason){
    factors.push(scan.reason);
  }

  if(typeof scan.total==='number'&&scan.total>0&&scan.counts){
    const parts=GRADES.filter(k=>(scan.counts[k]||0)>0).map(k=>`${k}: ${scan.counts[k]}`);
    factors.push(`Detected ${scan.total} valid kernels (${parts.join(', ')}).`);
  }

  if(typeof scan.defectRate==='number'&&scan.defectCount>0){
    factors.push(
      `Defective kernels: ${scan.defectCount} of ${scan.total} (${scan.defectRate.toFixed(1)}% defect rate).`
    );
  }

  const confText=pct!==null?` with ${pct}% average model confidence`:'';
  if(g==='Extra Class'){
    factors.push(`Dominant classification is Extra Class${confText}.`);
  }else if(g==='Class I'){
    factors.push(`Dominant classification is Class I${confText}.`);
  }else if(g==='Class II'){
    factors.push(`Dominant classification is Class II${confText}.`);
  }else{
    factors.push(`Dominant classification is Defect${confText}.`);
  }

  if(defects.length){
    const names=defects.map(d=>d.name).join(', ');
    factors.push(`Identified defects: ${names}.`);
  }

  const headline=
    g==='Extra Class'
      ? 'Clean, uniform premium kernel profile'
      : g==='Class I'
        ? 'Good whole-kernel profile with minor blemishes'
        : g==='Class II'
          ? 'Moderate surface, split, or size variation detected'
          : 'Defective kernels detected in sample';

  return {
    headline,
    detail:factors[0]||'',
    factors,
  };
}

export const SEED=[
  {id:'seed-1',g:'Extra Class',c:.93,d:0,tm:'9:42',total:24,counts:{'Extra Class':21,'Class I':2,'Class II':1,'Defect':0},defectCount:0,defectRate:0,defectWarning:false,p:{'Extra Class':.875,'Class I':.083,'Class II':.042,'Defect':0}},
  {id:'seed-2',g:'Class I',c:.88,d:0,tm:'9:40',total:22,counts:{'Extra Class':3,'Class I':17,'Class II':2,'Defect':0},defectCount:0,defectRate:0,defectWarning:false,p:{'Extra Class':.136,'Class I':.773,'Class II':.091,'Defect':0}},
  {id:'seed-3',g:'Class II',c:.84,d:0,tm:'9:37',total:20,counts:{'Extra Class':1,'Class I':3,'Class II':15,'Defect':1},defectCount:1,defectRate:5,defectWarning:true,p:{'Extra Class':.05,'Class I':.15,'Class II':.75,'Defect':.05}},
  {id:'seed-4',g:'Defect',c:.71,d:1,tm:'4:10',r:1,total:18,counts:{'Extra Class':0,'Class I':2,'Class II':5,'Defect':11},defectCount:11,defectRate:61.1,defectWarning:true,p:{'Extra Class':0,'Class I':.111,'Class II':.278,'Defect':.611}},
  {id:'seed-5',g:'Class II',c:.82,d:1,tm:'2:25',total:20,counts:{'Extra Class':1,'Class I':4,'Class II':15,'Defect':0},defectCount:0,defectRate:0,defectWarning:false,p:{'Extra Class':.05,'Class I':.20,'Class II':.75,'Defect':0}},
  {id:'seed-6',g:'Extra Class',c:.95,d:1,tm:'11:02',total:25,counts:{'Extra Class':24,'Class I':1,'Class II':0,'Defect':0},defectCount:0,defectRate:0,defectWarning:false,p:{'Extra Class':.96,'Class I':.04,'Class II':0,'Defect':0}},
  {id:'seed-7',g:'Defect',c:.88,d:2,tm:'Mon',total:16,counts:{'Extra Class':0,'Class I':1,'Class II':3,'Defect':12},defectCount:12,defectRate:75,defectWarning:true,p:{'Extra Class':0,'Class I':.063,'Class II':.188,'Defect':.75}},
];
