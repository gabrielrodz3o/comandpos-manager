import type {ComandiDataset} from '@/types/comandiWorkspace';
const colors=['#7c3aed','#14b8a6','#f59e0b','#3b82f6','#ec4899','#84cc16'];
export function chartSeries(dataset:ComandiDataset,metric:string){
  const labels=[...new Set(dataset.rows.map(r=>String(r.label??'')))];
  const groups=new Map<string,Map<string,number>>();
  for(const row of dataset.rows){
    const name=String(row.series??dataset.title),label=String(row.label??'');
    if(!groups.has(name))groups.set(name,new Map());
    const value=row[metric];
    if(value!==null&&value!==undefined&&Number.isFinite(Number(value))){const values=groups.get(name)!;values.set(label,(values.get(label)??0)+Number(value));}
  }
  return {labels,series:[...groups].map(([name,values],index)=>({name,color:colors[index%colors.length],values:labels.map(label=>values.get(label)??null)}))};
}
export function chartAxis(values:number[]){
  const low=Math.min(0,...values),high=Math.max(0,...values),span=high-low||1;
  const power=10**Math.floor(Math.log10(span/4));
  const raw=span/4/power;
  const step=(raw<=1?1:raw<=2?2:raw<=5?5:10)*power;
  const min=low<0?Math.floor(low/step)*step:0;
  const max=high>0?Math.ceil(high/step)*step:low===0?step*4:0;
  const ticks:number[]=[];for(let value=min;value<=max+step*.001;value+=step)ticks.push(Number(value.toPrecision(12)));
  return {min,max,range:max-min||1,ticks};
}
export function initialChartMode(dataset:ComandiDataset):'bar'|'line'|'table'{
  if(dataset.kind==='table')return 'table';
  if(dataset.kind==='line'&&new Set(dataset.rows.map(r=>r.label)).size>1)return 'line';
  return 'bar';
}
export function compactChartNumber(value:number){
  const absolute=Math.abs(value),unit=absolute>=1e6?1e6:absolute>=1e3?1e3:1;
  return new Intl.NumberFormat('es-DO',{maximumFractionDigits:unit===1?1:Math.abs(value/unit)<10?1:0}).format(value/unit)+(unit===1e6?'M':unit===1e3?'k':'');
}
export function chartLabel(value:string){
  return /^\d{4}-\d{2}-\d{2}$/.test(value)?new Intl.DateTimeFormat('es-DO',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z')):value.length>16?value.slice(0,14)+'…':value;
}
