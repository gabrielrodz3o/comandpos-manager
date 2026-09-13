const mockPost=jest.fn();
const mockAuth={sessionId:'session-a',user:{use_id:7},apiBaseUrl:'https://local.example',token:'private-token'};
let mockBusiness:any;
jest.mock('@/services/apiClient',()=>({api:{post:(...args:any[])=>mockPost(...args)}}));
jest.mock('@/store/useAuthStore',()=>({useAuthStore:{getState:()=>mockAuth}}));
jest.mock('@/store/useBusinessStore',()=>({useBusinessStore:{getState:()=>mockBusiness}}));
import {captureWorkspace,workspaceScope,workspaceKey} from '@/services/comandiWorkspace';
import {chartSeries,chartAxis,initialChartMode} from '@/utils/comandiChart';
beforeEach(()=>{
  mockPost.mockReset();mockAuth.sessionId='session-a';mockAuth.user={use_id:7};
  mockBusiness={activeBusinessUnitId:10,activeBusinessUnit:{business_unit_id:10},selectedLocationId:11,getAvailableLocations:()=>[{id:11,business_unit_id:10},{id:12,business_unit_id:10}]};
});
describe('Comandi móvil respeta el alcance',()=>{
  it('una sucursal explícita no consolida otras sucursales',()=>{expect(workspaceScope()).toEqual({business_unit_id:10,active_location_id:11,location_ids:[11]});});
  it('consolidado incluye solo sucursales autorizadas de la empresa activa',()=>{
    mockBusiness.selectedLocationId=null;mockBusiness.getAvailableLocations=()=>[{id:11,business_unit_id:10},{id:99,business_unit_id:20}];
    expect(workspaceScope().location_ids).toEqual([11]);
  });
  it('rechaza una sucursal de otra empresa',()=>{mockBusiness.selectedLocationId=99;expect(workspaceScope).toThrow('alcance autorizado');});
  it('impide reemplazar el alcance desde la petición generada',async()=>{
    mockPost.mockResolvedValue({data:{runs:[]}});
    await captureWorkspace().request('workspace',{operation:'history',business_unit_id:20,location_ids:[99]});
    expect(mockPost.mock.calls[0][1]).toMatchObject({business_unit_id:10,location_ids:[11]});
  });
  it('descarta una respuesta que llega después de cambiar sucursal',async()=>{
    let complete!:(value:any)=>void;mockPost.mockImplementation(()=>new Promise(resolve=>{complete=resolve;}));
    const result=captureWorkspace().request('workspace',{operation:'bootstrap'});
    mockBusiness.selectedLocationId=12;complete({data:{secret:'otra sucursal'}});
    await expect(result).rejects.toMatchObject({name:'AbortError'});
  });
  it('no ejecuta acciones antiguas después de cambiar sesión',async()=>{
    const client=captureWorkspace(),key=workspaceKey();mockAuth.sessionId='session-b';
    expect(workspaceKey()).not.toBe(key);
    await expect(client.request('workspace',{operation:'decide_action'})).rejects.toMatchObject({name:'AbortError'});
    expect(mockPost).not.toHaveBeenCalled();
  });
});
describe('series móviles',()=>{
  it('un día con ventas usa una barra visible y una escala que incluye su importe',()=>{
    const dataset={kind:'line',rows:[{label:'2026-09-13',value:171720}]} as any;
    expect(initialChartMode(dataset)).toBe('bar');
    const axis=chartAxis([171720]);expect(axis.min).toBe(0);expect(axis.max).toBe(200000);expect(axis.range).toBeGreaterThan(0);
  });
  it('la escala admite importes negativos y series totalmente en cero',()=>{
    expect(chartAxis([-50,100])).toMatchObject({min:-50,max:100});
    expect(chartAxis([0]).range).toBeGreaterThan(0);
  });
  it('separa sucursales, conserva negativos y no inventa ceros en días ausentes',()=>{
    const chart=chartSeries({title:'Ventas',rows:[{label:'lunes',series:'A',value:20},{label:'lunes',series:'A',value:-5},{label:'martes',series:'B',value:10}]} as any,'value');
    expect(chart.labels).toEqual(['lunes','martes']);expect(chart.series[0].values).toEqual([15,null]);expect(chart.series[1].values).toEqual([null,10]);
  });
});
