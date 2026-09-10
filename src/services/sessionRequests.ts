import { CanceledError, type InternalAxiosRequestConfig } from 'axios';
import { sessionRequestContext } from './sessionCache';

/** Enlaza cualquier API autenticada a la vida de la sesión, conservando la cancelación del llamador. */
export function bindSessionRequest(config: InternalAxiosRequestConfig) {
  const context = sessionRequestContext();
  config.sessionGeneration = context.generation;
  const abort = new AbortController();
  const cancel = () => abort.abort();
  const originalSignal = config.signal;
  context.signal.addEventListener('abort', cancel, { once: true });
  originalSignal?.addEventListener?.('abort', cancel, { once: true });
  if (context.signal.aborted || originalSignal?.aborted) abort.abort();
  config.signal = abort.signal;
  config.releaseSessionSignal = () => {
    context.signal.removeEventListener('abort', cancel);
    originalSignal?.removeEventListener?.('abort', cancel);
  };
  return config;
}
export function assertCurrentSession(config: InternalAxiosRequestConfig) {
  config.releaseSessionSignal?.();
  if (config.sessionGeneration !== sessionRequestContext().generation)
    throw new CanceledError('Sesión anterior');
}
