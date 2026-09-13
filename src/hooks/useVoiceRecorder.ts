import {useCallback,useEffect,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {File} from 'expo-file-system';
import {useAudioRecorder,AudioModule,RecordingPresets,setAudioModeAsync} from 'expo-audio';

export function useVoiceRecorder(){
  const recorder=useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording,setRecording]=useState(false),[starting,setStarting]=useState(false),[error,setError]=useState<string|null>(null);
  const generation=useRef(0),alive=useRef(true),active=useRef(false),pending=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const clearTimer=()=>{if(timer.current)clearTimeout(timer.current);timer.current=undefined;};
  const cancel=useCallback(async()=>{
    generation.current++;clearTimer();active.current=false;
    try{await recorder.stop();}catch{}
    try{if(recorder.uri)new File(recorder.uri).delete();}catch{}
    await setAudioModeAsync({allowsRecording:false}).catch(()=>{});
    if(alive.current){setRecording(false);setStarting(false);}
  },[recorder]);
  const start=useCallback(async()=>{
    if(pending.current||active.current)return false;
    const current=++generation.current;pending.current=true;setStarting(true);setError(null);
    try{
      const permission=await AudioModule.requestRecordingPermissionsAsync();
      if(current!==generation.current||!alive.current)return false;
      if(!permission.granted)throw new Error('Permite el micrófono en Ajustes para hablar con Comandi.');
      await setAudioModeAsync({allowsRecording:true,playsInSilentMode:true});
      await recorder.prepareToRecordAsync();
      if(current!==generation.current||!alive.current){await recorder.stop().catch(()=>{});await setAudioModeAsync({allowsRecording:false});return false;}
      recorder.record();active.current=true;setRecording(true);
      timer.current=setTimeout(()=>{void cancel();if(alive.current)setError('La nota alcanzó 2 minutos. Graba una consulta más corta.');},120000);
      return true;
    }catch(e:any){await setAudioModeAsync({allowsRecording:false}).catch(()=>{});if(alive.current&&current===generation.current)setError(e.message||'No se pudo grabar.');return false;}
    finally{pending.current=false;if(alive.current&&current===generation.current)setStarting(false);}
  },[recorder,cancel]);
  const stop=useCallback(async()=>{
    if(!active.current)return null;clearTimer();active.current=false;
    try{await recorder.stop();return recorder.uri??null;}
    catch{if(alive.current)setError('La grabación se interrumpió. Intenta de nuevo.');return null;}
    finally{await setAudioModeAsync({allowsRecording:false}).catch(()=>{});if(alive.current)setRecording(false);}
  },[recorder]);
  useEffect(()=>{
    alive.current=true;
    const subscription=AppState.addEventListener('change',state=>{if(state!=='active'&&(active.current||pending.current))void cancel();});
    return()=>{alive.current=false;subscription.remove();void cancel();};
  },[cancel]);
  return {recording,starting,error,start,stop,cancel};
}
