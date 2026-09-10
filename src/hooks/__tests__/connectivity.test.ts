import { QueryClient, QueryObserver, onlineManager } from '@tanstack/react-query';
import { isNetworkOnline } from '../useConnectivity';
jest.mock('expo-network', () => ({}));

describe('conectividad y actualización', () => {
  afterEach(() => onlineManager.setOnline(true));
  it('solo confirma offline cuando el estado de conexión o alcance lo indica', () => {
    expect(isNetworkOnline({})).toBe(true);
    expect(isNetworkOnline({ isConnected: true, isInternetReachable: false })).toBe(false);
    expect(isNetworkOnline({ isConnected: false })).toBe(false);
    expect(isNetworkOnline({ isConnected: true, isInternetReachable: true })).toBe(true);
  });
  it('reanuda una consulta pausada al recuperar red', async () => {
    onlineManager.setOnline(false);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    client.mount();
    const fetch = jest.fn(async () => ({ sales: 20 }));
    const observer = new QueryObserver(client, { queryKey: ['today'], queryFn: fetch });
    let loaded!: () => void;
    const done = new Promise<void>((resolve) => {
      loaded = resolve;
    });
    const unsubscribe = observer.subscribe((result) => {
      if (result.isSuccess) loaded();
    });
    expect(observer.getCurrentResult().fetchStatus).toBe('paused');
    expect(fetch).not.toHaveBeenCalled();
    onlineManager.setOnline(true);
    await done;
    expect(observer.getCurrentResult().data).toEqual({ sales: 20 });
    expect(fetch).toHaveBeenCalledTimes(1);
    unsubscribe();
    client.unmount();
    client.clear();
  });
  it('un refresco fallido conserva el importe y su hora real de recepción', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const key = ['today'];
    client.setQueryData(key, { sales: 100 }, { updatedAt: 1234 });
    await expect(
      client.fetchQuery({
        queryKey: key,
        queryFn: async () => {
          throw new Error('offline');
        },
      }),
    ).rejects.toThrow();
    expect(client.getQueryState(key)?.dataUpdatedAt).toBe(1234);
    expect(client.getQueryData(key)).toEqual({ sales: 100 });
    expect(client.getQueryState(key)?.status).toBe('error');
    client.clear();
  });
});
