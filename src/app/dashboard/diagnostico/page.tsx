'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import DashboardLayout from '@/components/layout/DashboardLayout';
import AnomalyTable from '@/components/diagnostics/AnomalyTable';
import DiagnosticToolbar from '@/components/diagnostics/DiagnosticToolbar';
import AnomalyVisualizer from '@/components/diagnostics/AnomalyVisualizer';
import PlantMosaicView from '@/components/diagnostics/PlantMosaicView';
import { Anomaly, Severity, AnomalyStatus } from '@/types/anomalies';
import { SolarPlant } from '@/types/plants';
import { useUI } from '@/hooks/useUI';
import { FileText, Copy, BarChart3, CheckCircle2, XCircle, Loader2, ChevronDown, ScanEye, LayoutGrid } from 'lucide-react';

// Dados reais serão carregados do Back-end via useEffect

import { anomalyService } from '@/services/anomalyService';
import { projectService } from '@/services/projectService';

function DiagnosticoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { viewMode } = useUI();

  // Parâmetros da URL
  const plantId = searchParams.get('plantId');
  const query = searchParams.get('q') || '';
  const severityFilter = searchParams.getAll('severity') as Severity[];
  const statusFilter = searchParams.get('status') ? [searchParams.get('status') as AnomalyStatus] : [];

  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(true);

  // Seletor de usina — necessário porque o menu lateral não sabe qual projeto
  // o operador quer inspecionar (não vem plantId por padrão na URL).
  const [projects, setProjects] = useState<SolarPlant[]>([]);

  useEffect(() => {
    projectService.listProjects()
      .then(setProjects)
      .catch(error => console.error('Erro ao carregar usinas:', error));
  }, []);

  const handleSelectPlant = (id: string) => {
    router.push(`${pathname}?${createQueryString('plantId', id)}`);
  };

  // Carregar anomalias reais do back-end
  useEffect(() => {
    const fetchAnomalies = async () => {
      if (!plantId) {
        setAnomalies([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const data = await anomalyService.getAnomaliesByProject(plantId);
        setAnomalies(data);
      } catch (error) {
        console.error('Erro ao carregar anomalias:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnomalies();
  }, [plantId]);

  // Filtra a lista baseada nos parâmetros da URL
  const filteredAnomalies = useMemo(() => {
    return anomalies.filter(anomaly => {
      const matchesQuery = query === '' || 
        anomaly.id.toLowerCase().includes(query.toLowerCase()) ||
        anomaly.type.toLowerCase().includes(query.toLowerCase());
      
      const matchesSeverity = severityFilter.length === 0 || 
        severityFilter.includes(anomaly.severity);
      
      const matchesStatus = statusFilter.length === 0 || 
        statusFilter.includes(anomaly.status);

      return matchesQuery && matchesSeverity && matchesStatus;
    });
  }, [anomalies, query, severityFilter, statusFilter]);

  // Gerenciamento de Seleção
  const [selectedAnomaly, setSelectedAnomaly] = useState<Anomaly | null>(null);
  const [validatingStatus, setValidatingStatus] = useState<AnomalyStatus | null>(null);
  const [viewTab, setViewTab] = useState<'detalhe' | 'mosaico'>('detalhe');

  // Ao escolher uma imagem na Visão Geral, volta para o Detalhe já com a anomalia selecionada.
  const handleSelectFromMosaic = (anomaly: Anomaly) => {
    setSelectedAnomaly(anomaly);
    setViewTab('detalhe');
  };

  // Valida (ou marca como Falso Positivo) a anomalia selecionada — Regra 10:
  // só anomalias com status diferente de 'Pendente' entram no relatório executivo.
  const handleValidate = async (status: AnomalyStatus) => {
    if (!selectedAnomaly?.inspectionId) return;

    setValidatingStatus(status);
    try {
      const updated = await anomalyService.updateStatus(selectedAnomaly.inspectionId, selectedAnomaly.id, status);
      setAnomalies(prev => prev.map(a => a.id === updated.id ? updated : a));
      setSelectedAnomaly(updated);
    } catch (error) {
      console.error('Erro ao validar anomalia:', error);
    } finally {
      setValidatingStatus(null);
    }
  };

  // Sincroniza a seleção inicial e filtragem
  useEffect(() => {
    if (filteredAnomalies.length > 0) {
      if (!selectedAnomaly || !filteredAnomalies.some(a => a.id === selectedAnomaly.id)) {
        setSelectedAnomaly(filteredAnomalies[0]);
      }
    } else {
      setSelectedAnomaly(null);
    }
  }, [filteredAnomalies, selectedAnomaly]);

  // Handlers para os filtros (Atualização da URL)
  const createQueryString = useCallback(
    (name: string, value: string, operation: 'add' | 'remove' | 'set' = 'set') => {
      const params = new URLSearchParams(searchParams.toString());
      
      if (operation === 'add') {
        params.append(name, value);
      } else if (operation === 'remove') {
        const existing = params.getAll(name).filter(v => v !== value);
        params.delete(name);
        existing.forEach(v => params.append(name, v));
      } else if (operation === 'set') {
        if (value) params.set(name, value);
        else params.delete(name);
      }
      
      return params.toString();
    },
    [searchParams]
  );

  const handleSearch = (q: string) => {
    const qs = createQueryString('q', q);
    router.push(`${pathname}?${qs}`);
  };

  const handleFilterChange = (type: 'severity' | 'status', value: string) => {
    let qs = '';
    if (type === 'severity') {
      const currentSeverities = searchParams.getAll('severity');
      if (currentSeverities.includes(value)) {
        qs = createQueryString('severity', value, 'remove');
      } else {
        qs = createQueryString('severity', value, 'add');
      }
    } else {
      qs = createQueryString('status', value);
    }
    router.push(`${pathname}?${qs}`);
  };

  const handleClear = () => {
    router.push(pathname);
  };

  return (
    <div className="animate-in fade-in duration-500 flex flex-col h-full">
      {/* Cabeçalho da Página */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center">
            <BarChart3 className="mr-3 text-indigo-600" size={24} />
            Diagnóstico & Relatório Técnico
          </h1>
          {viewMode === 'operator' && (
            <p className="text-sm text-slate-500 mt-1">
              <span className="font-bold text-slate-800">{anomalies.length}</span> anomalias processadas pela IA. 
              {filteredAnomalies.length < anomalies.length && (
                <span className="ml-1 text-indigo-600 font-bold italic">({filteredAnomalies.length} filtradas)</span>
              )}
            </p>
          )}
        </div>
        
        <div className="flex space-x-3">
          <div className="relative">
            <select
              value={plantId || ''}
              onChange={(e) => handleSelectPlant(e.target.value)}
              className="appearance-none pl-4 pr-9 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 shadow-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all cursor-pointer"
              aria-label="Selecionar usina"
            >
              <option value="" disabled>Selecione uma usina...</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
          <button className="flex items-center px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-50 transition-colors">
            <Copy size={16} className="mr-2" /> Copiar Link
          </button>
          <button
            onClick={() => router.push(`/dashboard/relatorios${plantId ? `?plantId=${plantId}` : ''}`)}
            disabled={!plantId}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
          >
            <FileText size={16} className="mr-2" /> Gerar Relatório
          </button>
        </div>
      </div>

      {!plantId && (
        <div className="bg-amber-50 border border-amber-100 text-amber-700 text-sm font-bold px-4 py-3 rounded-xl mb-4">
          Selecione uma usina acima para carregar as anomalias processadas pela IA.
        </div>
      )}

      {/* TOOLBAR DE FILTROS (Ciclo 8) */}
      <DiagnosticToolbar 
        searchQuery={query}
        onSearch={handleSearch}
        activeFilters={{
          severity: severityFilter,
          status: statusFilter
        }}
        onFilterChange={handleFilterChange}
        onClear={handleClear}
      />

      {/* Layout Principal: Imagens + Tabela */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        
        {/* LADO ESQUERDO: Visualizador Digital Twin / Visão Geral da Usina */}
        <div className="lg:col-span-7 flex flex-col overflow-hidden min-h-[450px] gap-4">
           <div className="flex gap-2 shrink-0">
              <button
                onClick={() => setViewTab('detalhe')}
                className={`flex items-center px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-widest transition-colors ${viewTab === 'detalhe' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'}`}
              >
                <ScanEye size={13} className="mr-1.5" /> Detalhe da Anomalia
              </button>
              <button
                onClick={() => setViewTab('mosaico')}
                className={`flex items-center px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-widest transition-colors ${viewTab === 'mosaico' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-50'}`}
              >
                <LayoutGrid size={13} className="mr-1.5" /> Visão Geral da Usina
              </button>
           </div>
           <div className="flex-1 min-h-0">
              {viewTab === 'mosaico' && plantId ? (
                <PlantMosaicView projectId={plantId} anomalies={filteredAnomalies} onSelectAnomaly={handleSelectFromMosaic} />
              ) : selectedAnomaly ? (
                <AnomalyVisualizer anomaly={selectedAnomaly} />
              ) : (
                <div className="h-full flex items-center justify-center bg-slate-900 rounded-2xl border border-slate-800 text-slate-500 text-sm italic">
                  <p>Nenhuma anomalia selecionada.</p>
                </div>
              )}
           </div>

           {/* AÇÕES DE VALIDAÇÃO (Operador) — Regra 10: só sai do status 'Pendente' quem for revisado aqui */}
           {viewMode === 'operator' && viewTab === 'detalhe' && selectedAnomaly && (
             <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-3">
               <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                 Status atual: <span className="text-slate-800">{selectedAnomaly.status}</span>
               </div>
               <div className="flex gap-2">
                 <button
                   onClick={() => handleValidate('Resolvido')}
                   disabled={!!validatingStatus}
                   className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-black uppercase tracking-widest hover:bg-emerald-700 transition-colors disabled:opacity-50"
                 >
                   {validatingStatus === 'Resolvido' ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                   Validar
                 </button>
                 <button
                   onClick={() => handleValidate('Falso Positivo')}
                   disabled={!!validatingStatus}
                   className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-colors disabled:opacity-50"
                 >
                   {validatingStatus === 'Falso Positivo' ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                   Falso Positivo
                 </button>
               </div>
             </div>
           )}
        </div>

        {/* LADO DIREITO: Tabela de Anomalias */}
        <div className="lg:col-span-5 min-h-0">
          <AnomalyTable 
            anomalies={filteredAnomalies} 
            selectedId={selectedAnomaly?.id || ''}
            onSelect={setSelectedAnomaly}
          />
        </div>
      </div>
    </div>
  );
}

export default function DiagnosticoPage() {
  return (
    <DashboardLayout>
      <React.Suspense fallback={
        <div className="flex-1 flex items-center justify-center p-8 text-slate-400 font-bold animate-pulse">
          Carregando diagnósticos...
        </div>
      }>
        <DiagnosticoContent />
      </React.Suspense>
    </DashboardLayout>
  );
}
