import { api } from './apiClient';
import { useAuthStore } from '@/store/useAuthStore';
import { useBusinessStore } from '@/store/useBusinessStore';

export function workspaceScope() {
  const business=useBusinessStore.getState();
  const bu=business.activeBusinessUnitId;
  const locations=business.getAvailableLocations().filter(l=>l.business_unit_id==null || l.business_unit_id===bu);
  const allowed=locations.map(l=>Number(l.id));
  if(!bu || business.activeBusinessUnit?.business_unit_id!==bu || !allowed.length)throw new Error('Selecciona una empresa y sucursales autorizadas.');
  const selected=business.selectedLocationId;
  if(selected!=null && !allowed.includes(selected))throw new Error('La sucursal no pertenece al alcance autorizado.');
  return {business_unit_id:bu,active_location_id:selected??allowed[0],location_ids:(selected==null?allowed:[selected]).sort((a,b)=>a-b)};
}
export function workspaceKey(){
  const auth=useAuthStore.getState(),business=useBusinessStore.getState();
  return JSON.stringify([auth.sessionId,auth.user?.use_id,auth.apiBaseUrl,business.activeBusinessUnitId,business.selectedLocationId,business.getAvailableLocations().map(l=>[l.id,l.business_unit_id]).sort()]);
}
export function captureWorkspace(){
  const key=workspaceKey(),scope=workspaceScope();
  const assertCurrent=()=>{if(key!==workspaceKey())throw Object.assign(new Error('El alcance cambió'),{name:'AbortError'});};
  return {key,scope,assertCurrent,
    async request<T=any>(path:string,body:Record<string,unknown>,signal?:AbortSignal):Promise<T>{
      assertCurrent();
      const result=await api.post<T>(`/api/comandi/${path}`,{...body,...scope},{signal,timeout:180000,skipErrorToast:true});
      assertCurrent();return result.data;
    },
    async upload(file:{uri:string;name:string;type:string},operation:'files'|'transcribe',signal?:AbortSignal){
      assertCurrent();const form=new FormData();
      form.append('file',file as any);form.append('payload',JSON.stringify({...scope,knowledge:false}));
      const result=await api.post(`/api/comandi/${operation}`,form,{signal,timeout:180000,headers:{'Content-Type':'multipart/form-data'},transformRequest:data=>data,skipErrorToast:true});
      assertCurrent();return result.data as {id?:string;name?:string;text?:string;extraction?:string;preview?:string;characters?:number;warnings?:string[]};
    },
  };
}
