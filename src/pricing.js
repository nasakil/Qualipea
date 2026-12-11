export const PSA_URL = 'https://openstat.psa.gov.ph:443/PXWeb/api/v1/en/DB/2M/NFG/0032M4AFN03.px';
const places = ['84','85','86','87','88','89','90'];
const initial = { Geolocation: places, Commodity: ['12'], Year: ['14','15','16'], Period: ['12'] };
const invalid = () => new Error('Invalid response');
function requireValid(condition) { if (!condition) throw invalid(); }

async function request(query, format) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    // OpenSTAT accepts the JSON query as text but returns 404 to browser preflights.
    const options = query ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ query: Object.entries(query).map(([code, values]) => ({code, selection:{filter:'item', values}})), response:{format} }) } : {};
    const res = await fetch(PSA_URL, {...options, signal:controller.signal});
    if (!res.ok) throw new Error('API error (HTTP ' + res.status + ')');
    const body = await res.text();
    if (format === 'px') return body;
    try { return JSON.parse(body); } catch { throw invalid(); }
  } catch (e) {
    if (controller.signal.aborted) throw new Error('Timeout');
    if (e instanceof TypeError) throw new Error('Offline / Unreachable');
    throw e;
  } finally { clearTimeout(timer); }
}

export async function getMetadata() {
  const data = await request();
  const meta = {};
  for (const [key, codes] of Object.entries(initial)) {
    const v = data?.variables?.find(x => x.code === key);
    requireValid(Array.isArray(v?.values) && Array.isArray(v.valueTexts) && v.values.length === v.valueTexts.length);
    meta[key] = Object.fromEntries(v.values.map((id,i) => [id,v.valueTexts[i]]));
    requireValid(Object.values(meta[key]).every(label => typeof label === 'string' && label.trim()) && codes.every(id => meta[key][id]));
  }
  return meta;
}

function dataset(meta, query, axes, dimensions, values, unit, source) {
  requireValid(axes.length === 4 && Object.keys(initial).every(key => axes.includes(key)) && typeof unit === 'string' && unit.trim());
  const size = axes.map(key => dimensions[key].length);
  const cells = size.reduce((a,b)=>a*b,1);
  requireValid(values && typeof values === 'object' && (Array.isArray(values)
    ? values.length === cells
    : Object.keys(values).every(k => /^(0|[1-9]\d*)$/.test(k) && Number(k)<cells)));
  for (const key of axes) requireValid(dimensions[key].length === query[key].length && query[key].every(id => dimensions[key].includes(id)));
  const rows = places.map(id => ({id, location:meta.Geolocation[id].replace(/^\.+/,''), observation:null}));
  const months = ['january','february','march','april','may','june','july','august','september','october','november','december','annual'];
  for (let n=0;n<cells;n++) {
    const price = values[n];
    if (price == null) continue;
    requireValid(Number.isFinite(price));
    if (price <= 0) continue;
    let index = n;
    const key = {};
    for (let i=axes.length-1;i>=0;i--) {
      key[axes[i]] = dimensions[axes[i]][index % size[i]];
      index = Math.floor(index/size[i]);
    }
    const year = meta.Year[key.Year], period = meta.Period[key.Period];
    const order = months.indexOf(period.toLowerCase());
    requireValid(/^\d{4}$/.test(year) && order >= 0);
    const rank = Number(year)*13 + order;
    const row = rows.find(r => r.id === key.Geolocation);
    if (!row.observation || rank > row.observation.rank) row.observation = {price,period:period+' '+year,rank};
  }
  return {rows, commodity:meta.Commodity['12'], unit, source:source || 'PSA OpenSTAT'};
}

export function parsePx(body, meta, query) {
  const field = key => {
    const match = body.match(new RegExp('(?:^|;\\s*)'+key+'\\s*=\\s*([^;]*);','i'));
    requireValid(match);
    return match[1];
  };
  const strings = key => Array.from(field(key).matchAll(/"([^"]*)"/g), m=>m[1]);
  const axes = [...strings('STUB'),...strings('HEADING')];
  const dimensions = {};
  for (const key of axes) {
    requireValid(Object.hasOwn(initial,key));
    dimensions[key] = strings('VALUES\\("'+key+'"\\)').map(label => query[key].find(id=>meta[key][id]===label));
  }
  const values = field('DATA').trim().split(/\s+/).map(token => /^"\.{1,6}"$/.test(token) ? null : Number(token));
  return dataset(meta,query,axes,dimensions,values,strings('UNITS')[0],strings('SOURCE')[0]);
}

export function parseJsonStat(data, meta, query) {
  requireValid(data?.class === 'dataset' && Array.isArray(data.id) && Array.isArray(data.size));
  const dimensions = {};
  data.id.forEach((key,i) => {
    const index = data.dimension?.[key]?.category?.index;
    requireValid(index && Object.hasOwn(initial,key));
    const entries = Array.isArray(index) ? index : Object.keys(index).sort((a,b)=>index[a]-index[b]);
    requireValid(entries.length === data.size[i]);
    dimensions[key] = entries;
  });
  const unit = data.dimension.Commodity?.category?.unit?.['12']?.label || data.extension?.unit;
  return dataset(meta,query,data.id,dimensions,data.value,unit,data.source);
}

export async function fetchReferenceMarketPrice() {
  const meta = await getMetadata();
  // The supplied annual selection also verifies the table's unit and layout.
  const annual = parsePx(await request(initial,'px'),meta,initial);
  const query = {...initial,Year:Object.keys(meta.Year),Period:Object.keys(meta.Period)};
  let result;
  try {
    result = parseJsonStat(await request(query,'json-stat2'),meta,query);
  } catch (error) {
    if (['Timeout','Offline / Unreachable'].includes(error.message)) throw error;
    result = parsePx(await request(query,'px'),meta,query);
  }
  for (const row of result.rows) {
    const older = annual.rows.find(r => r.id === row.id).observation;
    if (older && (!row.observation || older.rank > row.observation.rank)) row.observation = older;
  }
  requireValid(result.rows.some(row=>row.observation));
  return {...result,syncedAt:Date.now()};
}
