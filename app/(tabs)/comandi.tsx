import React,{useCallback,useEffect,useRef,useState} from 'react';
import {View,Text,TextInput,Pressable,ScrollView,StyleSheet,KeyboardAvoidingView,Platform,Modal,Alert,Image,ActivityIndicator} from 'react-native';
import {useFocusEffect} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {randomUUID} from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import {File} from 'expo-file-system';
import {useAuthStore} from '@/store/useAuthStore';
import {useBusinessStore} from '@/store/useBusinessStore';
import {captureWorkspace,workspaceKey} from '@/services/comandiWorkspace';
import {useVoiceRecorder} from '@/hooks/useVoiceRecorder';
import WorkspaceArtifact from '@/components/comandi/WorkspaceArtifact';
import type {ComandiDataset,ComandiResponse} from '@/types/comandiWorkspace';

const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santo_Domingo'}).format(new Date());
const message=(e:any)=>e.normalized?.message||e.response?.data?.message||e.message||'No se pudo completar la operación.';
function Button({title,onPress,disabled=false,primary=false}:{title:string;onPress:()=>void;disabled?:boolean;primary?:boolean}){
  return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={onPress} style={[s.button,primary&&s.primary,disabled&&{opacity:.4}]}><Text style={[s.buttonText,primary&&{color:'#fff'}]}>{title}</Text></Pressable>;
}
function AnalysisNote({text}:{text:string}){
  const [expanded,setExpanded]=useState(false);
  return <View style={{marginBottom:14}}><Pressable hitSlop={6} onPress={()=>setExpanded(!expanded)}><Text style={{fontSize:11,color:'#9a85ae'}}>{expanded?'⌃ Ocultar explicación':'⌄ Ver análisis de Comandi'}</Text></Pressable>{expanded&&<Text selectable style={s.body}>{text}</Text>}</View>;
}
export default function ComandiScreen(){
  useBusinessStore();useAuthStore();
  return <Workspace key={workspaceKey()}/>;
}
function Workspace(){
  const [client]=useState(()=>{try{return captureWorkspace();}catch{return null;}});
  const [bootstrap,setBootstrap]=useState<any>(null),[runs,setRuns]=useState<any[]>([]),[conversation,setConversation]=useState<string>();
  const [question,setQuestion]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [tab,setTab]=useState<'chat'|'saved'|'tasks'>('chat'),[history,setHistory]=useState(false),[tasks,setTasks]=useState<ComandiDataset>();
  const [period,setPeriod]=useState({from:today().slice(0,8)+'01',to:today()});
  const [files,setFiles]=useState<{id:string;name:string}[]>([]),[preview,setPreview]=useState<any>(null);
  const [task,setTask]=useState<any>(null),[completion,setCompletion]=useState<any>(null),[evidence,setEvidence]=useState('');
  const voice=useVoiceRecorder();
  useFocusEffect(useCallback(()=>()=>{void voice.cancel();},[voice.cancel]));
  const alive=useRef(true),locked=useRef(false),controller=useRef(new AbortController()),scroll=useRef<ScrollView>(null);
  const current=()=>{client?.assertCurrent();if(!alive.current)throw Object.assign(new Error('Pantalla cerrada'),{name:'AbortError'});};
  const request=async<T=any>(path:string,body:Record<string,unknown>):Promise<T>=>{
    if(!client)throw new Error('Selecciona una empresa autorizada.');current();
    const result=await client.request<T>(path,body,controller.current.signal);current();return result;
  };
  const refresh=async()=>{const data=await request('workspace',{operation:'bootstrap'});setBootstrap(data);};
  async function perform(work:()=>Promise<void>){
    if(locked.current)return;locked.current=true;setBusy(true);setError('');
    try{await work();}catch(e:any){if(alive.current&&e.name!=='AbortError'&&e.code!=='ERR_CANCELED')setError(message(e));}
    finally{locked.current=false;if(alive.current)setBusy(false);}
  }
  useEffect(()=>{
    alive.current=true;controller.current=new AbortController();
    if(client)void perform(refresh);
    return()=>{alive.current=false;controller.current.abort();};
  },[]);
  useEffect(()=>{if(voice.error)setError(voice.error);},[voice.error]);
  async function openConversation(id:string){
    const data=await request('workspace',{operation:'history',conversation_id:id});
    setConversation(id);setRuns(data.runs);setFiles([]);setQuestion('');setHistory(false);setTab('chat');
  }
  async function send(text=question){
    if(!text.trim()||voice.recording)return;
    await perform(async()=>{
      const value=text.trim();
      const result=await request<ComandiResponse>('agent',{question:value,request_id:randomUUID(),conversation_id:conversation,period,file_ids:files.map(f=>f.id),context:{path:'/comandi',label:'ComandPOS Manager'}});
      setConversation(result.conversation_id);setRuns(old=>[...old,{question:value,status:'completed',result}]);setQuestion('');setFiles([]);setTab('chat');await refresh();
      setTimeout(()=>{if(alive.current)scroll.current?.scrollToEnd({animated:true});},100);
    });
  }
  const save=(dataset:ComandiDataset,parent=conversation)=>perform(async()=>{await request('workspace',{operation:'save_artifact',conversation_id:parent,id:dataset.id,saved:true});setNotice('Análisis guardado.');await refresh();});
  const loadTasks=async()=>{const data=await request<ComandiDataset>('data',{query:{domain:'tasks',from:period.from,to:period.to,group_by:'record',visualization:'table'}});setTasks(data);};
  function prepareTask(dataset?:ComandiDataset,row?:Record<string,any>){
    setTask({title:`Revisar ${row?.label||dataset?.title||'actividad'}`.slice(0,200),detail:`${dataset?.title||''}\n${row?JSON.stringify(row):dataset?.source.definition||''}`.slice(0,2000),activity_type:row?.invoice_id?'COBRO':'TAREA',assigned_to:bootstrap.scope.userId,location_id:client!.scope.location_ids[0],due_date:today(),due_time:'09:00',remind_before_minutes:1440,invoice_id:row?.invoice_id?Number(row.invoice_id):null});
  }
  const propose=()=>perform(async()=>{
    const result=await request('workspace',{operation:'propose_task',conversation_id:conversation,task});setRuns(old=>[...old,{question:'Preparar tarea',status:'completed',result}]);setTask(null);setTab('chat');
  });
  function decide(action:any,decision:'execute'|'reject'){
    const execute=()=>void perform(async()=>{
      await request('workspace',{operation:'decide_action',id:action.id,decision});
      if(conversation)await openConversation(conversation);setNotice(decision==='execute'?'Registro creado en el ERP.':'Propuesta descartada.');
    });
    if(decision==='reject'){execute();return;}
    Alert.alert('Confirmar acción en el ERP',action.summary,[{text:'Volver',style:'cancel'},{text:'Confirmar',onPress:execute}]);
  }
  async function attach(kind:'camera'|'image'|'document'){
    if(files.length>=3){setError('Puedes adjuntar hasta 3 archivos por consulta.');return;}
    await perform(async()=>{
      let upload:{uri:string;name:string;type:string}|undefined;
      if(kind==='document'){
        const result=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,multiple:false,type:['application/pdf','image/jpeg','image/png','image/webp','text/plain','text/csv','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']});
        current();if(result.canceled)return;const item=result.assets[0];upload={uri:item.uri,name:item.name,type:item.mimeType||'application/octet-stream'};
      }else{
        if(kind==='camera'){
          const permission=await ImagePicker.requestCameraPermissionsAsync();current();
          if(!permission.granted)throw new Error('Permite el acceso a la cámara para fotografiar documentos.');
        }
        const options:ImagePicker.ImagePickerOptions={mediaTypes:['images'],quality:.85,allowsEditing:false,base64:false,preferredAssetRepresentationMode:ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible};
        const result=kind==='camera'?await ImagePicker.launchCameraAsync(options):await ImagePicker.launchImageLibraryAsync(options);
        current();if(result.canceled)return;const item=result.assets[0];upload={uri:item.uri,name:item.fileName||'documento.jpg',type:item.mimeType||'image/jpeg'};
      }
      if(new File(upload.uri).size>5*1024*1024)throw new Error('El archivo supera 5 MB. Reduce su tamaño.');
      const result=await client!.upload(upload,'files',controller.current.signal);current();
      if(!result.id)throw new Error('No se pudo guardar el archivo.');
      setFiles(old=>[...old,{id:result.id!,name:result.name||upload!.name}]);setPreview(result);await refresh();
    });
  }
  async function toggleVoice(){
    if(voice.recording){
      await perform(async()=>{
        const uri=await voice.stop();current();if(!uri)throw new Error('No se grabó audio.');
        try{const result=await client!.upload({uri,name:'voz.m4a',type:'audio/mp4'},'transcribe',controller.current.signal);current();setQuestion(old=>[old,result.text].filter(Boolean).join(' '));setNotice('Voz transcrita. Revisa la consulta y pulsa Enviar.');}
        finally{try{new File(uri).delete();}catch{}}
      });
    }else if(!busy)await voice.start();
  }
  function newConversation(){
    if(locked.current||voice.recording||voice.starting)return;
    setConversation(undefined);setRuns([]);setQuestion('');setFiles([]);setNotice('');setError('');setPreview(null);setHistory(false);setTab('chat');
    scroll.current?.scrollTo({y:0,animated:false});
  }
  const canTask=!!bootstrap?.can_create_task&&client?.scope.location_ids.length===1&&!!conversation;
  const blocked=busy||voice.recording||voice.starting;
  return <SafeAreaView style={s.safe} edges={['top']}><KeyboardAvoidingView style={s.fill} behavior={Platform.OS==='ios'?'padding':undefined} keyboardVerticalOffset={90}>
    <View style={s.header}>
      <View style={s.headerBrand}><Image source={require('../../assets/comandi.jpg')} style={s.logo}/><View style={s.fill}><Text style={s.heading}>Comandi</Text><Text style={s.caption}>IA de tu negocio</Text></View></View>
      <View style={s.headerActions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Empezar un nuevo chat" accessibilityState={{disabled:blocked||!client}} disabled={blocked||!client} onPress={newConversation} hitSlop={6} style={[s.headerAction,s.newChatAction,(blocked||!client)&&{opacity:.4}]}><Text style={s.newChatText}>＋ Nuevo chat</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Ver historial de conversaciones" disabled={blocked} onPress={()=>setHistory(true)} hitSlop={6} style={[s.headerAction,s.historyAction,blocked&&{opacity:.4}]}><Text style={s.buttonText}>Historial</Text></Pressable>
      </View>
    </View>
    <View style={s.scope}><Text style={s.company}>{bootstrap?.scope?.company||'Empresa seleccionada'} {bootstrap?.scope?.rnc?`· RNC ${bootstrap.scope.rnc}`:''}</Text><Text style={s.caption}>{bootstrap?.scope?.branches?.filter((b:any)=>client?.scope.location_ids.includes(b.id)).map((b:any)=>b.name).join(' · ')||'Solo las sucursales autorizadas de esta empresa'}</Text></View>
    {!client?<Text style={s.error}>Selecciona una empresa y una sucursal autorizada desde el selector de la app.</Text>:<>
      <View style={s.workspaceTabs}>{(['chat','saved','tasks'] as const).map(value=><Pressable key={value} disabled={blocked} style={[s.workspaceTab,tab===value&&s.workspaceTabActive]} onPress={()=>{setTab(value);if(value==='tasks')void perform(loadTasks);}}><Text style={[s.workspaceTabText,tab===value&&{color:'#6d28d9',fontWeight:'700'}]}>{{chat:'Conversación',saved:'Guardados',tasks:'Tareas'}[value]}</Text></Pressable>)}</View>
      <View style={s.dates}><TextInput accessibilityLabel="Fecha desde, año mes día" style={s.date} value={period.from} editable={!blocked} onChangeText={from=>setPeriod({...period,from})} placeholder="AAAA-MM-DD"/><Text style={s.caption}>a</Text><TextInput accessibilityLabel="Fecha hasta, año mes día" style={s.date} value={period.to} editable={!blocked} onChangeText={to=>setPeriod({...period,to})} placeholder="AAAA-MM-DD"/></View>
      {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}{!!notice&&<Pressable onPress={()=>setNotice('')}><Text style={s.notice}>{notice}</Text></Pressable>}
      <ScrollView ref={scroll} style={s.fill} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {tab==='chat'&&<>
          {runs.length>0&&<Pressable disabled={blocked} onPress={()=>void send(runs[runs.length-1].question)} style={{alignSelf:'flex-end',paddingVertical:8}}><Text style={{fontSize:11,color:'#9a85ae'}}>↻ Actualizar datos</Text></Pressable>}
          {!runs.length&&<View style={s.welcome}><Text style={s.heading}>¿Qué revisamos hoy?</Text><Text style={s.body}>Pregunta, habla o adjunta una factura. Tus análisis y conversaciones se guardan en esta empresa y alcance.</Text>{['Muéstrame las ventas de hoy','Grafica las ventas diarias de este mes','Qué actividades siguen pendientes'].map(q=><Button key={q} title={q} disabled={blocked||!bootstrap} onPress={()=>void send(q)}/>)}</View>}
          {runs.map((run,index)=><View key={run.id||run.result?.run_id||index}><Text style={s.question}>{run.question}</Text><Text style={s.author}>Comandi · IA del negocio</Text>{!run.result?.artifacts?.length&&<Text selectable style={s.body}>{run.result?.answer||(run.status==='running'?'Consulta en curso. Actualiza el historial en unos momentos.':run.error||'La consulta no se completó.')}</Text>}
            {run.result?.artifacts?.map((dataset:ComandiDataset)=><WorkspaceArtifact key={dataset.id} dataset={dataset} disabled={blocked} onSave={()=>void save(dataset)} onTask={canTask?(row)=>prepareTask(dataset,row):undefined}/>)}
            {!!run.result?.artifacts?.length&&<AnalysisNote text={run.result.answer}/>}
            {run.result?.actions?.map((action:any)=><View key={action.id} style={s.proposal}><Text style={s.company}>{action.summary}</Text><Text style={s.body}>{[action.payload?.title,action.payload?.detail,action.payload?.due_date?`Vence: ${action.payload.due_date} ${action.payload.due_time||''}`:'',action.payload?.assigned_to?`Responsable: ${bootstrap?.assignees?.find((p:any)=>p.id===action.payload.assigned_to)?.name||'Usuario asignado'}`:'',action.payload?.justification,action.payload?.needed_by_date?`Fecha requerida: ${action.payload.needed_by_date}`:''].filter(Boolean).join('\n')}</Text><Text style={s.caption}>Estado: {action.status}</Text>{action.status==='proposed'&&<View style={s.tabs}><Button title="Confirmar" primary disabled={blocked} onPress={()=>decide(action,'execute')}/><Button title="Descartar" disabled={blocked} onPress={()=>decide(action,'reject')}/></View>}</View>)}
          </View>)}
        </>}
        {tab==='saved'&&(bootstrap?.artifacts?.length?bootstrap.artifacts.map((item:any)=><View key={item.id}><WorkspaceArtifact dataset={item.dataset}/><Button title="Abrir conversación" disabled={blocked} onPress={()=>void perform(()=>openConversation(item.conversation_id))}/></View>):<Text style={s.body}>Guarda un gráfico o tabla desde una conversación para encontrarlo aquí.</Text>)}
        {tab==='tasks'&&<><Button title="Actualizar actividades" disabled={blocked} onPress={()=>void perform(loadTasks)}/>{tasks&&<WorkspaceArtifact key={`${period.from}:${period.to}:${tasks.coverage.generated_at}`} dataset={tasks} disabled={blocked} onComplete={bootstrap?.can_complete_task?(row)=>{setCompletion(row);setEvidence('');}:undefined}/>}<Text style={s.caption}>Para crear tareas, selecciona una sola sucursal y usa «Crear tarea» en un análisis o pídeselo a Comandi.</Text></>}
        {busy&&<View style={s.tabs}><ActivityIndicator color="#6d28d9"/><Text style={s.caption}>Comandi está trabajando…</Text></View>}
      </ScrollView>
      {tab==='chat'&&<View style={s.composer}>
        <ScrollView horizontal><View style={s.tabs}><Button title={voice.recording?'Detener voz':voice.starting?'Abriendo micrófono…':'Hablar'} disabled={busy||voice.starting||!bootstrap} onPress={()=>void toggleVoice()}/>{voice.recording&&<Button title="Cancelar voz" onPress={()=>void voice.cancel()}/>}<Button title="Cámara" disabled={blocked||!bootstrap} onPress={()=>void attach('camera')}/><Button title="Foto" disabled={blocked||!bootstrap} onPress={()=>void attach('image')}/><Button title="Archivo" disabled={blocked||!bootstrap} onPress={()=>void attach('document')}/></View></ScrollView>
        {voice.recording&&<Text style={s.notice}>Grabando · máximo 2 minutos</Text>}
        {files.map(file=><Pressable key={file.id} disabled={blocked} onPress={()=>setFiles(old=>old.filter(f=>f.id!==file.id))}><Text style={s.caption}>📎 {file.name} · quitar</Text></Pressable>)}
        <View style={s.inputRow}><TextInput multiline maxLength={12000} style={s.input} value={question} editable={!blocked} onChangeText={setQuestion} placeholder="Pregúntale a Comandi…" placeholderTextColor="#9490a3"/><Button title="Enviar" primary disabled={blocked||!question.trim()||!bootstrap} onPress={()=>void send()}/></View><Text style={s.footnote}>Comandi propone. Tú revisas y confirmas las acciones.</Text>
      </View>}
    </>}
    <Modal visible={history} animationType="slide" onRequestClose={()=>setHistory(false)}><SafeAreaView style={s.modal}><Text style={s.heading}>Conversaciones de este alcance</Text><Button title="Cerrar" onPress={()=>setHistory(false)}/><ScrollView>{bootstrap?.conversations?.map((c:any)=><Button key={c.id} title={c.title} disabled={busy} onPress={()=>void perform(()=>openConversation(c.id))}/>)}{!bootstrap?.conversations?.length&&<Text style={s.body}>Todavía no hay conversaciones.</Text>}</ScrollView></SafeAreaView></Modal>
    <Modal visible={!!preview} animationType="slide" onRequestClose={()=>setPreview(null)}><SafeAreaView style={s.modal}><Text style={s.heading}>{preview?.name}</Text><Text style={s.body}>{preview?.extraction==='ocr'?'Lectura OCR: verifica importes, RNC, NCF y fechas contra el original.':'Texto extraído del documento.'}</Text><ScrollView><Text selectable style={s.body}>{preview?.preview}</Text>{preview?.characters>6000&&<Text style={s.caption}>Vista previa de 6.000 caracteres. El análisis usa el texto completo.</Text>}</ScrollView><Button title="Listo" primary onPress={()=>setPreview(null)}/></SafeAreaView></Modal>
    <Modal visible={!!task} animationType="slide" onRequestClose={()=>setTask(null)}><SafeAreaView style={s.modal}><Text style={s.heading}>Preparar tarea</Text><ScrollView>{task&&<><TextInput style={s.field} value={task.title} onChangeText={title=>setTask({...task,title})} placeholder="Título" maxLength={200}/><TextInput multiline style={s.field} value={task.detail} onChangeText={detail=>setTask({...task,detail})} placeholder="Descripción" maxLength={2000}/><TextInput style={s.field} value={task.due_date} onChangeText={due_date=>setTask({...task,due_date})} placeholder="Fecha AAAA-MM-DD"/><TextInput style={s.field} value={task.due_time} onChangeText={due_time=>setTask({...task,due_time})} placeholder="Hora HH:MM"/><Text style={s.company}>Responsable</Text>{bootstrap?.assignees?.map((person:any)=><Button key={person.id} title={person.name} primary={task.assigned_to===person.id} onPress={()=>setTask({...task,assigned_to:person.id})}/>)}</>}</ScrollView><Button title="Preparar propuesta" primary disabled={busy} onPress={()=>void propose()}/><Button title="Cancelar" disabled={busy} onPress={()=>setTask(null)}/>{!!error&&<Text style={s.error}>{error}</Text>}</SafeAreaView></Modal>
    <Modal visible={!!completion} animationType="slide" onRequestClose={()=>setCompletion(null)}><SafeAreaView style={s.modal}><Text style={s.heading}>Completar {completion?.label}</Text><TextInput multiline style={s.field} value={evidence} onChangeText={setEvidence} placeholder="Describe qué hiciste y la evidencia (mínimo 10 caracteres)" maxLength={2000}/><Button title="Registrar resolución" primary disabled={busy||evidence.trim().length<10} onPress={()=>void perform(async()=>{await request('workspace',{operation:'complete_task',activity_id:Number(completion.activity_id),evidence});setCompletion(null);await loadTasks();})}/><Button title="Volver" disabled={busy} onPress={()=>setCompletion(null)}/>{!!error&&<Text style={s.error}>{error}</Text>}</SafeAreaView></Modal>
  </KeyboardAvoidingView></SafeAreaView>;
}
const s=StyleSheet.create({safe:{flex:1,backgroundColor:'#faf8ff'},fill:{flex:1},header:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:14,paddingVertical:12,backgroundColor:'#fff'},headerBrand:{flex:1,flexDirection:'row',alignItems:'center',gap:8},headerActions:{flexDirection:'row',gap:5,alignItems:'center'},headerAction:{minHeight:32,alignItems:'center',justifyContent:'center',borderRadius:9,paddingHorizontal:9},newChatAction:{backgroundColor:'#f0e8fc'},historyAction:{backgroundColor:'transparent'},newChatText:{fontSize:11,fontWeight:'600',color:'#7c3aed'},logo:{width:32,height:32,borderRadius:9},heading:{fontSize:20,fontWeight:'700',color:'#39225d'},caption:{fontSize:11,color:'#82748f',lineHeight:17},scope:{paddingHorizontal:16,paddingVertical:10,borderBottomWidth:1,borderColor:'#eae3f2'},company:{fontSize:13,fontWeight:'700',color:'#49325e'},workspaceTabs:{flexDirection:'row',gap:4,marginHorizontal:14,marginVertical:10,padding:3,borderRadius:10,backgroundColor:'#f0ebf6'},workspaceTab:{flex:1,alignItems:'center',paddingVertical:8,borderRadius:8},workspaceTabActive:{backgroundColor:'#fff'},workspaceTabText:{fontSize:11,color:'#9a8ba7'},tabs:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:8,paddingVertical:6},button:{borderRadius:10,paddingVertical:9,paddingHorizontal:11,backgroundColor:'#f1eafa',marginVertical:3},primary:{backgroundColor:'#6d28d9'},buttonText:{fontSize:12,fontWeight:'600',color:'#6d28d9'},dates:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,gap:8},date:{flex:1,backgroundColor:'#fff',padding:8,borderRadius:8,fontSize:12,color:'#49325e'},content:{padding:16,paddingBottom:32},welcome:{paddingVertical:24,gap:12},body:{fontSize:14,lineHeight:23,color:'#4d4259',marginVertical:8},question:{backgroundColor:'#6d28d9',color:'#fff',borderRadius:14,padding:14,fontSize:14,lineHeight:22,marginTop:20,marginBottom:12,alignSelf:'flex-end'},author:{fontSize:12,fontWeight:'700',color:'#6d28d9'},proposal:{borderRadius:14,borderWidth:1,borderColor:'#d8c5ef',padding:14,marginVertical:10,backgroundColor:'#f5eeff'},composer:{padding:10,backgroundColor:'#fff',borderTopWidth:1,borderColor:'#eae3f2'},inputRow:{flexDirection:'row',alignItems:'flex-end',gap:8},input:{flex:1,minHeight:44,maxHeight:120,padding:10,borderWidth:1,borderColor:'#e3d8ef',borderRadius:12,fontSize:14,color:'#49325e'},footnote:{fontSize:10,textAlign:'center',color:'#93869f',marginTop:8},error:{color:'#b42318',backgroundColor:'#fff1f0',padding:12,fontSize:12},notice:{color:'#6d28d9',padding:10,fontSize:12},modal:{flex:1,padding:20,backgroundColor:'#faf8ff',gap:12},field:{padding:14,backgroundColor:'#fff',borderWidth:1,borderColor:'#e3d8ef',borderRadius:10,marginVertical:8,color:'#49325e'}});
