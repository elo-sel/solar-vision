'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, Loader2, CheckCircle2, XCircle, RotateCcw, Trash2, ListChecks, ArrowRight } from 'lucide-react';
import { useUploadQueue } from '@/hooks/useUploadQueue';
import { retry, removePending, clearFinished } from '@/services/uploadQueueStore';
import { UploadQueueItemStatus } from '@/services/uploadQueueStore';

const statusConfig: Record<UploadQueueItemStatus, { label: string; icon: React.ElementType; className: string }> = {
  pending: { label: 'Pendente', icon: Clock, className: 'bg-slate-50 text-slate-500 ring-slate-200' },
  processando: { label: 'Processando IA', icon: Loader2, className: 'bg-blue-50 text-blue-600 ring-blue-200' },
  concluido: { label: 'Concluído', icon: CheckCircle2, className: 'bg-green-50 text-green-700 ring-green-200' },
  erro: { label: 'Erro', icon: XCircle, className: 'bg-red-50 text-red-700 ring-red-200' },
};

/**
 * Painel da fila de upload/análise (Melhoria 3). A fila em si roda em
 * segundo plano (services/uploadQueueStore.ts) independente desta tela
 * estar montada — este componente só reflete o estado atual e permite
 * ações pontuais (reenviar, remover, ir validar).
 */
const UploadQueuePanel: React.FC = () => {
  const queue = useUploadQueue();

  if (queue.length === 0) return null;

  const hasFinished = queue.some(item => item.status === 'concluido' || item.status === 'erro');

  return (
    <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
            <ListChecks size={24} />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest leading-none">Fila de Processamento</h3>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
              Continua rodando mesmo se você sair desta tela
            </p>
          </div>
        </div>

        {hasFinished && (
          <button
            onClick={clearFinished}
            className="flex items-center px-3 py-2 text-slate-400 hover:text-slate-600 text-[10px] font-black uppercase tracking-widest transition-colors"
          >
            <Trash2 size={14} className="mr-1" /> Limpar concluídos
          </button>
        )}
      </div>

      <ul className="divide-y divide-slate-100">
        {queue.map(item => {
          const config = statusConfig[item.status];
          return (
            <li key={item.id} className="py-3 flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-slate-700 truncate">{item.inspectionLabel}</p>
                <p className="text-[10px] text-slate-400 font-medium truncate">
                  {item.thermalFileName} + {item.visualFileName}
                </p>
                {item.status === 'erro' && item.error && (
                  <p className="text-[10px] text-red-600 font-bold mt-1">{item.error}</p>
                )}
                {item.status === 'concluido' && typeof item.anomaliesCount === 'number' && (
                  <p className="text-[10px] text-green-700 font-bold mt-1">
                    {item.anomaliesCount} anomalia(s) detectada(s)
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className={`flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase ring-1 ring-inset ${config.className}`}>
                  <config.icon size={12} className={`mr-1 ${item.status === 'processando' ? 'animate-spin' : ''}`} />
                  {config.label}
                </span>

                {item.status === 'erro' && (
                  <button
                    onClick={() => retry(item.id)}
                    title="Tentar novamente"
                    className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                  >
                    <RotateCcw size={14} />
                  </button>
                )}

                {item.status === 'pending' && (
                  <button
                    onClick={() => removePending(item.id)}
                    title="Remover da fila"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                )}

                {item.status === 'concluido' && item.projectId && (
                  <Link
                    href={`/dashboard/diagnostico?plantId=${item.projectId}`}
                    title="Validar no Diagnóstico Técnico"
                    className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                  >
                    <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default UploadQueuePanel;
