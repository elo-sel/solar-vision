'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Anomaly, AnomalyStatus } from '@/types/anomalies';
import SeverityBadge from '@/components/diagnostics/SeverityBadge';
import AIConfidenceBadge from '@/components/diagnostics/AIConfidenceBadge';
import {
  ChevronRight,
  ArrowLeft,
  MapPin,
  Thermometer,
  Box,
  Clock
} from 'lucide-react';
import Link from 'next/link';

import AnomalyVisualizer from '@/components/diagnostics/AnomalyVisualizer';
import AnomalyActions from '@/components/diagnostics/AnomalyActions';
import { anomalyService } from '@/services/anomalyService';
import { anomalyDisplayCode } from '@/utils/formatters';

function AnomalyDetailContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const inspectionId = searchParams.get('inspectionId');
  const router = useRouter();

  const missingParams = !inspectionId || !id;

  const [anomaly, setAnomaly] = useState<Anomaly | null>(null);
  const [loading, setLoading] = useState(!missingParams);
  const [error, setError] = useState('');

  useEffect(() => {
    if (missingParams) return;

    anomalyService.getById(inspectionId!, id)
      .then(setAnomaly)
      .catch(err => setError(err instanceof Error ? err.message : 'Falha ao carregar a anomalia.'))
      .finally(() => setLoading(false));
  }, [missingParams, inspectionId, id]);

  const handleSave = async (status: AnomalyStatus) => {
    if (!inspectionId || !id) return;
    const updated = await anomalyService.updateStatus(inspectionId, id, status);
    setAnomaly(updated);

    // Volta para o Diagnóstico Técnico mantendo a usina que estava sendo trabalhada
    const plantId = updated.projectId;
    const query = plantId ? `?plantId=${plantId}` : '';
    router.push(`/dashboard/diagnostico${query}`);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-slate-400 font-bold animate-pulse">
        Carregando anomalia...
      </div>
    );
  }

  if (missingParams || error || !anomaly) {
    const message = missingParams
      ? 'Link inválido: faltam dados para localizar esta anomalia (volte pelo Diagnóstico Técnico).'
      : (error || 'Anomalia não encontrada.');

    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4 text-center">
        <p className="text-slate-600 font-bold">{message}</p>
        <Link href="/dashboard/diagnostico" className="text-amber-600 font-bold text-sm hover:underline">
          Voltar para o Diagnóstico Técnico
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-in slide-in-from-bottom-4 duration-500 flex flex-col h-full space-y-6">

      {/* NAVEGAÇÃO E BREADCRUMBS */}
      <div className="flex flex-col space-y-4">
        <nav className="flex items-center space-x-2 text-xs font-medium text-slate-400">
          <Link href="/dashboard" className="hover:text-amber-600 transition-colors">Projetos</Link>
          <ChevronRight size={12} />
          <Link href="/dashboard/diagnostico" className="hover:text-amber-600 transition-colors">Diagnóstico</Link>
          <ChevronRight size={12} />
          <span className="text-slate-800 font-bold">Detalhe {anomalyDisplayCode(anomaly)}</span>
        </nav>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => router.back()}
              className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-800 tracking-tight">Anomalia {anomalyDisplayCode(anomaly)}</h1>
              <p className="text-sm text-slate-500 font-medium">{anomaly.type}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <AIConfidenceBadge status={anomaly.status} confidence={anomaly.confidence} />
            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ring-1 ring-inset ${anomaly.status === 'Resolvido' ? 'bg-green-50 text-green-700 ring-green-600/20' :
                anomaly.status === 'Falso Positivo' ? 'bg-amber-50 text-amber-700 ring-amber-600/20' :
                  'bg-blue-50 text-blue-700 ring-blue-600/20'
              }`}>
              Status: {anomaly.status}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">

        {/* LADO ESQUERDO: Visualizador Digital Twin (Regra 5) */}
        <div className="lg:col-span-8 space-y-6 flex flex-col">
          <div className="flex-1 min-h-[500px]">
            <AnomalyVisualizer anomaly={anomaly} />
          </div>

          {/* Card de Detalhes Adicionais */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Detectado em</p>
              <div className="flex items-center text-slate-700 font-semibold text-sm">
                <Clock size={14} className="mr-2 text-slate-400" /> {anomaly.createdAt}
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Atualizado em</p>
              <p className="text-slate-700 font-semibold text-sm">{anomaly.updatedAt}</p>
            </div>
          </div>
        </div>

        {/* LADO DIREITO: Informações Técnicas e Localização */}
        <div className="lg:col-span-4 space-y-6">

          {/* PAINEL DE AÇÕES DO OPERADOR (Regra 3 / Ciclo 6) */}
          <AnomalyActions
            status={anomaly.status}
            onStatusChange={(status) => setAnomaly(a => a ? { ...a, status } : a)}
            onSave={handleSave}
          />

          {/* Card de Severidade */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center">
              <Thermometer size={14} className="mr-2 text-amber-500" /> Diagnóstico de Temperatura
            </h3>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Delta de Temperatura</p>
                <p className="text-2xl font-black text-slate-800">+{anomaly.deltaT.toFixed(1)}°C</p>
              </div>
              <SeverityBadge severity={anomaly.severity} />
            </div>

            {anomaly.type === 'Sombreamento' && anomaly.affectedArea && (
              <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100 flex items-center space-x-3">
                <Box size={24} className="text-blue-500" />
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Área Afetada (Regra 8)</p>
                  <p className="text-sm font-black text-blue-800">{anomaly.affectedArea}% do módulo</p>
                </div>
              </div>
            )}
          </div>

          {/* Card de Localização Hierárquica (Regra 9) */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center">
              <MapPin size={14} className="mr-2 text-blue-500" /> Localização do Ativo
            </h3>

            {anomaly.location ? (
              <div className="divide-y divide-slate-100 italic-titles">
                <div className="py-3 flex justify-between items-center">
                  <span className="text-xs text-slate-500 font-medium italic">Rota (Cluster)</span>
                  <span className="text-sm font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded text-mono">{anomaly.location.route}</span>
                </div>
                <div className="py-3 flex justify-between items-center">
                  <span className="text-xs text-slate-500 font-medium italic">String</span>
                  <span className="text-sm font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded text-mono">{anomaly.location.string}</span>
                </div>
                <div className="py-3 flex justify-between items-center">
                  <span className="text-xs text-slate-500 font-medium italic">Posição do Módulo</span>
                  <span className={`text-[10px] font-black uppercase px-2 py-1 rounded ${anomaly.location.position === 'superior' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                    {anomaly.location.position}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic py-2">Localização hierárquica ainda não registrada para esta anomalia.</p>
            )}

            {anomaly.coordinates && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Coordenadas Reais (GPS)</p>
                <div className="p-3 bg-slate-50 rounded-lg text-[11px] font-mono text-slate-500 flex items-center justify-center border border-slate-100">
                  LAT: {anomaly.coordinates.lat.toFixed(6)} | LNG: {anomaly.coordinates.lng.toFixed(6)}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

export default function AnomalyDetailPage() {
  return (
    <DashboardLayout>
      <React.Suspense fallback={
        <div className="flex-1 flex items-center justify-center p-8 text-slate-400 font-bold animate-pulse">
          Carregando anomalia...
        </div>
      }>
        <AnomalyDetailContent />
      </React.Suspense>
    </DashboardLayout>
  );
}
