import React,{useState} from 'react';
import {View,Text,Pressable,ScrollView,StyleSheet} from 'react-native';
import Svg,{Line,Rect,Polyline,Circle,Text as SvgText,Defs,LinearGradient,Stop} from 'react-native-svg';
import type {ComandiDataset} from '@/types/comandiWorkspace';
import {chartSeries,chartAxis,initialChartMode,compactChartNumber,chartLabel} from '@/utils/comandiChart';
const number=(v:number)=>new Intl.NumberFormat('es-DO',{maximumFractionDigits:2}).format(v);
export default function WorkspaceArtifact({dataset,onSave,onTask,onComplete,disabled}:{dataset:ComandiDataset;onSave?:()=>void;onTask?:(row?:Record<string,any>)=>void;onComplete?:(row:Record<string,any>)=>void;disabled?:boolean}){
  const canChart=['sales','purchases','expenses','sales_forecast','sales_scenario'].includes(dataset.domain);
  const metrics=dataset.columns.filter(c=>c.numeric&&['value','cost','gross_profit'].includes(c.key));
  const [metric,setMetric]=useState('value'),[mode,setMode]=useState(initialChartMode(dataset));
  const [page,setPage]=useState(0),[selected,setSelected]=useState<{label:string;series:string;value:number}>(),[details,setDetails]=useState(false),[availableWidth,setAvailableWidth]=useState(300);
  const {labels,series}=chartSeries(dataset,metric);
  const points=series.flatMap(group=>group.values.filter((v):v is number=>v!==null));
  const axis=chartAxis(points),left=44,right=16,top=30,plotHeight=178;
  const width=Math.max(availableWidth,labels.length*series.length*7+left+right);
  const step=(width-left-right)/Math.max(1,labels.length),x=(i:number)=>left+(i+.5)*step,y=(v:number)=>top+(axis.max-v)/axis.range*plotHeight;
  const groupWidth=Math.min(step*.64,series.length*34),barWidth=Math.max(2,groupWidth/Math.max(1,series.length)-3);
  const labelEvery=Math.max(1,Math.ceil(labels.length/Math.max(2,Math.floor((width-left)/60))));
  const rows=dataset.rows.slice(page*25,(page+1)*25),additive=['sales','purchases','expenses','receivables','payables'].includes(dataset.domain);
  const total=additive?points.reduce((sum,value)=>sum+value,0):null;
  const metricLabel=metric==='cost'?'Costo':metric==='gross_profit'?'Utilidad bruta':dataset.domain==='sales'?'Ventas netas':dataset.columns.find(c=>c.key==='value')?.label||'Importe';
  const currency=dataset.columns.find(c=>c.key==='value')?.label.match(/\(([A-Z]{3})\)/)?.[1];
  const allBalances=['receivables','payables'].includes(dataset.domain)&&dataset.coverage.note.includes('sin limitar');
  return <View style={s.card}>
    <View style={s.header}><View style={{flex:1}}><Text style={s.title}>{dataset.title}</Text><Text style={s.muted}>{allBalances?'Saldo actual · todas las fechas':`${chartLabel(dataset.period.from)} — ${chartLabel(dataset.period.to)}`}</Text></View>{onSave&&<Pressable accessibilityRole="button" accessibilityLabel="Guardar análisis" hitSlop={8} disabled={disabled} onPress={onSave} style={s.save}><Text style={s.link}>Guardar</Text></Pressable>}</View>
    {total!==null&&<View style={s.summary}><Text style={s.eyebrow}>{metricLabel.replace(/\s*\([A-Z]{3}\)/,'')}</Text><Text style={s.total}>{currency==='DOP'?'RD$ ':currency?currency+' ':''}{number(total)}</Text><Text style={s.muted}>{dataset.coverage.row_count} {canChart?'registros en el período':'facturas pendientes'}</Text></View>}
    {canChart&&<View style={s.controls}>{(['bar','line','table'] as const).map(value=><Pressable key={value} accessibilityRole="button" accessibilityState={{selected:mode===value}} onPress={()=>{setMode(value);setSelected(undefined);}} style={[s.control,mode===value&&s.controlActive]}><Text style={[s.controlText,mode===value&&s.controlTextActive]}>{{bar:'Barras',line:'Líneas',table:'Tabla'}[value]}</Text></Pressable>)}</View>}
    {canChart&&metrics.length>1&&<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.metricRow}>{metrics.map(m=><Pressable key={m.key} hitSlop={6} onPress={()=>{setMetric(m.key);setSelected(undefined);}}><Text style={[s.metric,metric===m.key&&s.metricActive]}>{m.key==='value'?'Ventas':m.key==='cost'?'Costo':'Utilidad'}</Text></Pressable>)}</ScrollView>}
    {canChart&&mode!=='table'&&points.length>0?<>
      <View onLayout={event=>setAvailableWidth(event.nativeEvent.layout.width)} style={s.chartFrame}>
        <ScrollView horizontal showsHorizontalScrollIndicator={width>availableWidth+1} style={s.chartScroll} contentContainerStyle={{height:244}}>
          <Svg width={width} height={244} accessibilityLabel={`Gráfico de ${metricLabel}: ${points.length} valores`}>
            <Defs>{series.map((group,g)=><LinearGradient key={group.name} id={`bar${g}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={group.color}/><Stop offset="1" stopColor={group.color} stopOpacity={.72}/></LinearGradient>)}</Defs>
            {axis.ticks.map(value=><React.Fragment key={value}><Line x1={left} x2={width-right} y1={y(value)} y2={y(value)} stroke={value===0?'#d4cde1':'#eeebf4'} strokeDasharray={value===0?undefined:'3 5'}/><SvgText x={left-8} y={y(value)+3} textAnchor="end" fontSize={10} fill="#9a91a6">{compactChartNumber(value)}</SvgText></React.Fragment>)}
            {labels.map((label,i)=>(i%labelEvery===0||i===labels.length-1)&&<SvgText key={i} x={x(i)} y={232} fontSize={10} fill="#938a9e" textAnchor="middle">{chartLabel(label)}</SvgText>)}
            {series.map((group,g)=><React.Fragment key={group.name}>
              {mode==='line'&&group.values.map((v,i)=>v!==null&&i>0&&group.values[i-1]!==null?<Polyline key={`line${i}`} points={`${x(i-1)},${y(group.values[i-1]!)} ${x(i)},${y(v)}`} fill="none" stroke={group.color} strokeWidth={2.5}/>:null)}
              {group.values.map((value,i)=>{
                if(value===null)return null;
                const focus=()=>setSelected({label:labels[i],series:group.name,value});
                const barX=x(i)-groupWidth/2+g*groupWidth/series.length+1.5;
                return <React.Fragment key={i}>
                  {mode==='line'?<Circle cx={x(i)} cy={y(value)} r={labels.length===1?7:4} fill={group.color} stroke="#fff" strokeWidth={2} onPress={focus}/>:<Rect x={barX} y={Math.min(y(value),y(0))} width={barWidth} height={Math.max(value===0?2:3,Math.abs(y(value)-y(0)))} rx={Math.min(5,barWidth/3)} fill={`url(#bar${g})`} onPress={focus}/>}
                  {labels.length<=5&&series.length<=2&&<SvgText x={mode==='line'?x(i):barX+barWidth/2} y={value<0?y(value)+15:y(value)-9} textAnchor="middle" fontSize={11} fontWeight="600" fill={group.color} onPress={focus}>{compactChartNumber(value)}</SvgText>}
                </React.Fragment>;
              })}
            </React.Fragment>)}
          </Svg>
        </ScrollView>
      </View>
      {selected&&<View style={s.selection}><View style={{flex:1}}><Text style={s.selectionLabel}>{selected.label} · {selected.series}</Text><Text style={s.selectionValue}>{currency?currency+' ':''}{number(selected.value)}</Text></View><Pressable accessibilityLabel="Cerrar detalle" hitSlop={8} onPress={()=>setSelected(undefined)}><Text style={s.link}>×</Text></Pressable></View>}
      <View style={s.legend}>{series.map(group=><View key={group.name} style={s.legendItem}><View style={[s.dot,{backgroundColor:group.color}]}/><Text style={s.legendText}>{group.name}</Text></View>)}</View>
    </>:dataset.rows.length===0?<View style={s.empty}><Text style={s.title}>Sin registros en esta consulta</Text><Text style={s.muted}>Revisa las fechas o actualiza los datos para incluir operaciones nuevas.</Text></View>:<>
      <ScrollView horizontal showsHorizontalScrollIndicator><View><View style={s.tableHead}>{dataset.columns.map(c=><Text key={c.key} style={[s.cell,s.columnTitle]}>{c.label}</Text>)}{(onTask||onComplete)&&<Text style={[s.cell,s.columnTitle]}>Acciones</Text>}</View>
      {rows.map((row,index)=><View key={page*25+index} style={[s.row,index%2===1&&{backgroundColor:'#fbfaff'}]}>{dataset.columns.map(c=><Text key={c.key} style={s.cell}>{row[c.key]===null?'—':c.numeric?number(Number(row[c.key])):String(row[c.key]??'')}</Text>)}{(onTask||onComplete)&&<View style={s.cell}>{onTask&&<Pressable disabled={disabled} onPress={()=>onTask(row)}><Text style={s.link}>Preparar tarea</Text></Pressable>}{onComplete&&row.series==='PENDIENTE'&&<Pressable disabled={disabled} onPress={()=>onComplete(row)}><Text style={s.link}>Completar</Text></Pressable>}</View>}</View>)}</View></ScrollView>
      <View style={s.pagination}><Pressable disabled={page===0} onPress={()=>setPage(page-1)}><Text style={[s.link,page===0&&{opacity:.35}]}>Anterior</Text></Pressable><Text style={s.muted}>{page*25+1}–{Math.min((page+1)*25,dataset.rows.length)} de {dataset.rows.length}</Text><Pressable disabled={(page+1)*25>=dataset.rows.length} onPress={()=>setPage(page+1)}><Text style={[s.link,(page+1)*25>=dataset.rows.length&&{opacity:.35}]}>Siguiente</Text></Pressable></View>
    </>}
    <View style={s.footer}><Text style={s.timestamp}>Consultado {new Date(dataset.coverage.generated_at).toLocaleTimeString('es-DO',{hour:'2-digit',minute:'2-digit',timeZone:'America/Santo_Domingo'})}</Text><Pressable hitSlop={6} onPress={()=>setDetails(!details)}><Text style={s.link}>{details?'Ocultar fuente':'Fuente y alcance'} {details?'⌃':'⌄'}</Text></Pressable></View>
    {details&&<View style={s.details}><Text style={s.muted}>{dataset.source.label}: {dataset.source.definition}</Text><Text style={s.muted}>{dataset.coverage.note} · {dataset.coverage.complete?'Cobertura completa':'Cobertura parcial'}</Text><Text style={s.muted}>{new Date(dataset.coverage.generated_at).toLocaleString('es-DO',{timeZone:'America/Santo_Domingo'})}</Text></View>}
    {onTask&&<Pressable disabled={disabled} onPress={()=>onTask()} style={s.taskButton}><Text style={s.link}>＋ Crear tarea desde este análisis</Text></Pressable>}
  </View>;
}
const s=StyleSheet.create({card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#eae5f2',borderRadius:18,padding:16,marginVertical:12},header:{flexDirection:'row',alignItems:'flex-start',gap:8},title:{fontSize:15,fontWeight:'700',color:'#352941'},muted:{fontSize:11,lineHeight:17,color:'#9a91a6',marginTop:4},save:{borderWidth:1,borderColor:'#ede5f6',borderRadius:8,paddingHorizontal:9,paddingVertical:5},link:{fontSize:11,fontWeight:'600',color:'#7c3aed'},summary:{marginTop:20,marginBottom:14},eyebrow:{fontSize:11,color:'#92869e',fontWeight:'500'},total:{fontSize:28,fontWeight:'700',letterSpacing:-.8,color:'#352941',marginTop:5},controls:{flexDirection:'row',alignSelf:'flex-start',backgroundColor:'#f5f2f9',borderRadius:9,padding:3,marginTop:8,marginBottom:4},control:{paddingHorizontal:14,paddingVertical:7,borderRadius:7},controlActive:{backgroundColor:'#fff'},controlText:{fontSize:11,fontWeight:'500',color:'#978bA4'},controlTextActive:{color:'#6d28d9',fontWeight:'700'},metricRow:{gap:20,paddingVertical:12},metric:{fontSize:11,color:'#9a91a6'},metricActive:{color:'#7c3aed',fontWeight:'700'},chartFrame:{height:244,marginHorizontal:-5},chartScroll:{height:244,flexGrow:0},legend:{flexDirection:'row',justifyContent:'center',flexWrap:'wrap',gap:12,paddingTop:10,paddingBottom:16},legendItem:{flexDirection:'row',alignItems:'center',gap:6},dot:{width:6,height:6,borderRadius:3},legendText:{fontSize:10,color:'#91849d'},selection:{backgroundColor:'#f5f0ff',borderRadius:10,padding:10,flexDirection:'row',alignItems:'center'},selectionLabel:{fontSize:10,color:'#8a759f'},selectionValue:{fontSize:16,fontWeight:'700',color:'#6d28d9',marginTop:4},tableHead:{flexDirection:'row',backgroundColor:'#f7f4fb',marginTop:12},row:{flexDirection:'row',borderBottomWidth:1,borderColor:'#f1edf6'},cell:{width:135,paddingHorizontal:10,paddingVertical:12,fontSize:12,color:'#5f526d'},columnTitle:{fontWeight:'600',fontSize:11,color:'#8d7b9e'},pagination:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:12},footer:{borderTopWidth:1,borderColor:'#f1edf6',paddingTop:12,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},timestamp:{fontSize:10,color:'#aaa0b3'},details:{paddingTop:8,gap:4},taskButton:{alignSelf:'flex-start',paddingVertical:12},empty:{paddingVertical:32,gap:6}});
