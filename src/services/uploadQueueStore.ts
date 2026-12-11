import { aiService } from './aiService';
import { inspectionService } from './inspectionService';

/**
 * Fila de upload/análise de pares IR+RGB (Melhoria 3). Vive fora da árvore
 * React de propósito: como cada página do dashboard monta seu próprio
 * <DashboardLayout> (não há um layout.tsx compartilhado em src/app/dashboard),
 * qualquer estado guardado em Context é destruído ao navegar entre rotas.
 * Um módulo singleton, por outro lado, permanece vivo enquanto o bundle
 * client-side estiver carregado — a fila continua processando em segundo
 * plano mesmo que o operador saia da tela de Upload.
 */

export type UploadQueueItemStatus = 'pending' | 'processando' | 'concluido' | 'erro';

export interface UploadQueueItem {
  id: string;
  inspectionId: string;
  inspectionLabel: string;
  projectId?: string;
  thermalFileName: string;
  visualFileName: string;
  status: UploadQueueItemStatus;
  error?: string;
  anomaliesCount?: number;
}

interface QueueEntry extends UploadQueueItem {
  thermalFile: File;
  visualFile: File;
}

let items: QueueEntry[] = [];
let snapshot: UploadQueueItem[] = [];
const listeners = new Set<() => void>();
let isProcessing = false;
// Evita chamar updateStatus mais de uma vez para a mesma inspeção dentro da mesma sessão de fila.
const inspectionsMarkedProcessing = new Set<string>();

const toPublicItem = (entry: QueueEntry): UploadQueueItem => {
  const { id, inspectionId, inspectionLabel, projectId, thermalFileName, visualFileName, status, error, anomaliesCount } = entry;
  return { id, inspectionId, inspectionLabel, projectId, thermalFileName, visualFileName, status, error, anomaliesCount };
};

const recomputeSnapshot = (): void => {
  snapshot = items.map(toPublicItem);
};

const emitChange = (): void => {
  recomputeSnapshot();
  listeners.forEach(listener => listener());
};

export const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getSnapshot = (): UploadQueueItem[] => snapshot;

const processQueue = async (): Promise<void> => {
  if (isProcessing) return;
  isProcessing = true;

  // Processamento sequencial (um par por vez) — mesma cadência do fluxo
  // original de par único, evitando sobrecarregar o provedor de IA/Cloudinary.
  let next = items.find(item => item.status === 'pending');
  while (next) {
    next.status = 'processando';
    emitChange();

    if (!inspectionsMarkedProcessing.has(next.inspectionId)) {
      inspectionsMarkedProcessing.add(next.inspectionId);
      inspectionService.updateStatus(next.inspectionId, 'Em Processamento').catch(error => {
        console.error('Erro ao atualizar status da inspeção:', error);
      });
    }

    try {
      const result = await aiService.invokeAI(next.inspectionId, next.thermalFile, next.visualFile);
      next.status = 'concluido';
      next.anomaliesCount = result.count;
    } catch (error) {
      next.status = 'erro';
      next.error = error instanceof Error ? error.message : 'Falha ao processar o par de imagens.';
    }

    emitChange();
    next = items.find(item => item.status === 'pending');
  }

  isProcessing = false;
};

/**
 * Adiciona N pares IR+RGB à fila para uma inspeção e inicia (ou continua)
 * o processamento sequencial em segundo plano.
 */
export const enqueue = (
  inspectionId: string,
  inspectionLabel: string,
  projectId: string | undefined,
  pairs: { thermalFile: File; visualFile: File }[]
): void => {
  const newEntries: QueueEntry[] = pairs.map((pair, index) => ({
    id: `${inspectionId}-${Date.now()}-${index}`,
    inspectionId,
    inspectionLabel,
    projectId,
    thermalFileName: pair.thermalFile.name,
    visualFileName: pair.visualFile.name,
    status: 'pending',
    thermalFile: pair.thermalFile,
    visualFile: pair.visualFile,
  }));

  items = [...items, ...newEntries];
  emitChange();
  void processQueue();
};

/** Reenvia um item que falhou. */
export const retry = (id: string): void => {
  const item = items.find(i => i.id === id);
  if (!item || item.status !== 'erro') return;
  item.status = 'pending';
  item.error = undefined;
  emitChange();
  void processQueue();
};

/** Remove um item que ainda não começou a ser processado. */
export const removePending = (id: string): void => {
  const item = items.find(i => i.id === id);
  if (!item || item.status !== 'pending') return;
  items = items.filter(i => i.id !== id);
  emitChange();
};

/** Limpa os itens já concluídos/com erro, mantendo o que ainda está em andamento. */
export const clearFinished = (): void => {
  items = items.filter(item => item.status === 'pending' || item.status === 'processando');
  emitChange();
};
