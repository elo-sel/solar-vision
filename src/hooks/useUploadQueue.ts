'use client';

import { useSyncExternalStore } from 'react';
import { subscribe, getSnapshot, UploadQueueItem } from '@/services/uploadQueueStore';

const EMPTY_SNAPSHOT: UploadQueueItem[] = [];
const getServerSnapshot = (): UploadQueueItem[] => EMPTY_SNAPSHOT;

/**
 * Assina a fila global de upload/análise (services/uploadQueueStore.ts).
 * Como o store é um módulo singleton fora do React, isso reflete o estado
 * da fila em qualquer página que use o hook, mesmo que ela tenha sido
 * montada depois de a fila já estar em andamento.
 */
export const useUploadQueue = (): UploadQueueItem[] =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
