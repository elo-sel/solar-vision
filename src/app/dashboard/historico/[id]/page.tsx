'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';
import ReportSummaryCards from '@/components/reports/ReportSummaryCards';
import ValidatedAnomaliesTable from '@/components/reports/ValidatedAnomaliesTable';
import { Anomaly } from '@/types/anomalies';
import { BackendInspection } from '@/types/backend';
import { apiClient } from '@/services/api';
import { anomalyService } from '@/services/anomalyService';
import { projectService } from '@/services/projectService';
import { SolarPlant } from '@/types/plants';
import { ArrowLeft, FileBarChart, ShieldCheck, ShieldAlert, FileText } from 'lucide-react';

/**
 * Resumo somente-leitura de uma inspeção concluída (acessado pelo botão
 * "Resumo" no Histórico). Não substitui o Painel de Relatórios (PDF/PPT) —
 * é mais leve, sem o editor de template, com um atalho para lá quando o
 * operador quiser exportar de verdade.
 */
function ResumoContent() {
  const { id } = useParams<{ id: string }>();

  const [inspection, setInspection] = useState<BackendInspection | null>(null);
  const [plant, setPlant] = useState<SolarPlant | null>(null);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;

    apiClient<BackendInspection>(`/inspections/${id}`)
      .then(async (insp) => {
        setInspection(insp);
        const projectId = insp.projectId || insp.unitId;
        if (!projectId) return;

        const [projectData, allAnomalies] = await Promise.all([
          projectService.getProjectById(projectId),
          anomalyService.getAnomaliesByProject(projectId),
        ]);

        setPlant(projectData);
        setAnomalies(allAnomalies.filter(a => a.inspectionId === id));
      })
      .catch((err) => {
        console.error('Erro ao carregar resumo da inspeção:', err);
        setError('Não foi possível carregar o resumo desta inspeção.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-slate-400 font-bold animate-pulse">
        Carregando resumo da inspeção...
      </div>
    );
  }

  if (error || !inspection) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4 text-center">
        <p className="text-slate-600 font-bold">{error || 'Inspeção não encontrada.'}</p>
        <Link href="/dashboard/historico" className="text-amber-600 font-bold text-sm hover:underline">
          Voltar para o Histórico
        </Link>
      </div>
    );
  }

  const pendingCount = anomalies.filter(a => a.status === 'Pendente').length;
  const validatedCount = anomalies.length - pendingCount;
  const validatedPercentage = anomalies.length > 0 ? Math.round((validatedCount / anomalies.length) * 100) : 100;
  const projectId = inspection.projectId || inspection.unitId;

  return (
    <div className="max-w-5xl mx-auto w-full space-y-8 animate-in fade-in duration-700 pb-20">

      {/* HEADER */}
      <div className="flex flex-col space-y-4">
        <Link href="/dashboard/historico" className="flex items-center text-xs font-bold text-slate-400 hover:text-amber-600 transition-colors w-fit">
          <ArrowLeft size={14} className="mr-1" /> Voltar para o Histórico
        </Link>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center">
              <FileBarChart className="mr-3 text-indigo-600" size={32} />
              {plant?.name || 'Resumo da Inspeção'}
            </h1>
            <p className="text-slate-500 font-medium italic">
              Inspetor: {inspection.inspector || 'Não informado'} · {inspection.timestamps?.processedAt || inspection.timestamps?.createdAt || ''}
            </p>
          </div>

          <Link
            href={`/dashboard/relatorios?id=${id}`}
            className="flex items-center px-6 py-3 bg-slate-900 text-white text-sm font-black uppercase tracking-widest rounded-2xl shadow-lg hover:bg-slate-800 transition-all shrink-0"
          >
            <FileText size={16} className="mr-2" /> Ir para Relatórios (PDF/PPT)
          </Link>
        </div>
      </div>

      {pendingCount > 0 ? (
        <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl text-amber-700 text-sm font-bold flex items-center justify-between gap-4">
          <span className="flex items-center"><ShieldAlert size={16} className="mr-2 shrink-0" /> {pendingCount} anomalia(s) ainda pendente(s) de validação técnica.</span>
          {projectId && (
            <Link href={`/dashboard/diagnostico?plantId=${projectId}`} className="text-amber-800 underline underline-offset-2 shrink-0">
              Continuar validação
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-green-50 border border-green-100 p-4 rounded-2xl text-green-700 text-sm font-bold flex items-center">
          <ShieldCheck size={16} className="mr-2" /> {validatedPercentage}% das anomalias detectadas já foram validadas por um técnico.
        </div>
      )}

      <ReportSummaryCards anomalies={anomalies} />
      <ValidatedAnomaliesTable anomalies={anomalies} />
    </div>
  );
}

export default function ResumoInspecaoPage() {
  return (
    <DashboardLayout>
      <React.Suspense fallback={
        <div className="flex-1 flex items-center justify-center p-8 text-slate-400 font-bold animate-pulse">
          Carregando...
        </div>
      }>
        <ResumoContent />
      </React.Suspense>
    </DashboardLayout>
  );
}
