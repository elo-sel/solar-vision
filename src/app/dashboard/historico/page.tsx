'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { useBrand } from '@/contexts/BrandContext';
import { History, Search, Activity, AlertTriangle, ShieldAlert, BadgeCheck, FileText, Cpu } from 'lucide-react';
import Link from 'next/link';
import { inspectionService, Inspection } from '@/services/inspectionService';
import { anomalyService } from '@/services/anomalyService';

interface InspectionAnomalyStats {
  total: number;
  critical: number;
  pending: number;
}

export default function HistoricoPage() {
  const { brand } = useBrand();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Todas');

  const [records, setRecords] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [anomalyStats, setAnomalyStats] = useState<Record<string, InspectionAnomalyStats>>({});

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await inspectionService.listInspections();
        setRecords(data);
      } catch (error) {
        console.error('Erro ao carregar histórico:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  // O back-end nunca marca uma inspeção como 'Concluída' automaticamente
  // (só existe um único PATCH manual de status) e não expõe contagem de
  // anomalias por inspeção — por isso calculamos aqui, a partir das
  // anomalias reais de cada projeto, se a inspeção já foi 100% validada
  // pelo técnico (nenhuma anomalia com status 'Pendente').
  useEffect(() => {
    const projectIds = Array.from(new Set(
      records.map(r => r.projectId || r.unitId).filter((v): v is string => !!v)
    ));
    if (projectIds.length === 0) return;

    Promise.all(projectIds.map(pid => anomalyService.getAnomaliesByProject(pid)))
      .then(results => {
        const stats: Record<string, InspectionAnomalyStats> = {};
        results.flat().forEach(anomaly => {
          if (!anomaly.inspectionId) return;
          const current = stats[anomaly.inspectionId] || { total: 0, critical: 0, pending: 0 };
          current.total += 1;
          if (anomaly.severity === 'Crítico') current.critical += 1;
          if (anomaly.status === 'Pendente') current.pending += 1;
          stats[anomaly.inspectionId] = current;
        });
        setAnomalyStats(stats);
      })
      .catch(error => console.error('Erro ao carregar estatísticas de anomalias:', error));
  }, [records]);

  // Lógica Reativa de Filtragem Combinada
  const filteredRecords = records.filter(record => {
    const matchSearch = record.unitName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'Todas' || record.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <DashboardLayout>
      <div className="flex flex-col h-full space-y-8 animate-in fade-in duration-700 max-w-5xl mx-auto">

        {/* HEADER DA PÁGINA */}
        <div className="flex flex-col md:flex-row md:items-end justify-between space-y-4 md:space-y-0">
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center">
              <History className="mr-3 text-primary" size={32} />
              Histórico de Inspeções
            </h1>
            <p className="text-slate-500 font-medium italic">Rasterabilidade contínua de todo o portfólio da usina.</p>
          </div>
        </div>

        {/* BARRA DE FILTRAGEM COMPOSITA */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4">

          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search size={18} className="text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Buscar por unidade (ex: UFV Alpha)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium"
            />
          </div>

          <div className="w-full md:w-64">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-medium appearance-none cursor-pointer"
            >
              <option value="Todas">Status: Todas</option>
              <option value="Concluída">Status: Concluídas</option>
              <option value="Em Processamento">Status: Em Processamento</option>
              <option value="Aguardando Upload">Status: Aguardando Upload</option>
            </select>
          </div>

        </div>

        {/* COMPONENTE MAKER DA TIMELINE */}
        <div className="pt-8">

          {filteredRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-100 border-dashed text-center animate-in zoom-in-95 duration-500">
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4 text-slate-400">
                <Search size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-700">Sem resultados!</h3>
              <p className="text-slate-500 mt-2">Nenhuma inspeção encontrada para este termo em &apos;{statusFilter}&apos;.</p>
              <button
                onClick={() => { setSearchTerm(''); setStatusFilter('Todas'); }}
                className="mt-6 px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors text-sm uppercase tracking-wider"
              >
                Limpar Filtros
              </button>
            </div>
          ) : (
            <div className="relative pl-8 md:pl-12 space-y-8 pb-12 before:absolute before:inset-0 before:ml-[5px] md:before:ml-[21px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-1 before:bg-gradient-to-b before:from-slate-200 before:to-transparent">

              {filteredRecords.map((record, index) => {
                // O back-end nunca seta 'Concluída' sozinho e não tem conceito de
                // "Aguardando Análise" — derivamos os dois a partir das anomalias
                // reais já detectadas para essa inspeção (ver useEffect acima).
                const stats = anomalyStats[record.id];
                const projectId = record.projectId || record.unitId;
                const isFullyValidated = record.status === 'Em Processamento' && !!stats && stats.total > 0 && stats.pending === 0;
                const isAwaitingAnalysis = record.status === 'Em Processamento' && !!stats && stats.total > 0 && stats.pending > 0;
                const isConcluded = record.status === 'Concluída' || isFullyValidated;
                const isStillProcessing = record.status === 'Em Processamento' && !isAwaitingAnalysis && !isFullyValidated;
                const displayStatusLabel = isConcluded ? 'Concluída' : isAwaitingAnalysis ? 'Aguardando Análise Técnica' : record.status;

                return (
                <div key={record.id} className="relative flex items-center justify-center animate-in fade-in slide-in-from-bottom-8 duration-700" style={{ animationDelay: `${index * 150}ms`, animationFillMode: 'both' }}>

                  {/* ANCORA DA TIMELINE (DOT CIRCULAR) */}
                  <div className={`absolute left-[-31px] md:left-[-47px] mt-1.5 w-4 h-4 rounded-full border-4 border-white shadow-sm ring-2 ring-slate-200 ${isConcluded ? 'bg-indigo-500' : 'bg-amber-500 animate-pulse'}`}
                    style={{ backgroundColor: isConcluded ? brand.primaryColor : '#f59e0b', borderColor: '#fff' }}
                  />
                  {/* CARD DA INSPEÇÃO */}
                  <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm w-full hover:shadow-lg transition-all hover:-translate-y-1 group">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">

                      <div className="space-y-4 flex-1">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">{record.date}</p>
                          <h3 className="text-2xl font-black text-slate-800 flex items-center tracking-tight">
                            {record.unitName}
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 ${isConcluded ? 'bg-indigo-50 text-indigo-700' : (isAwaitingAnalysis || isStillProcessing) ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                            {isConcluded ? <BadgeCheck size={14} /> : <Activity size={14} className={(isAwaitingAnalysis || isStillProcessing) ? 'animate-pulse' : ''} />}
                            {displayStatusLabel}
                          </span>

                          {isConcluded && (
                            <span className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 ${(stats?.critical || 0) > 0 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                              {(stats?.critical || 0) > 0 ? <AlertTriangle size={14} /> : <ShieldAlert size={14} className="text-emerald-500" rotate={180} />}
                              {(stats?.critical || 0) > 0 ? `${stats?.critical} Falhas Críticas` : 'Nenhuma Falha Crítica, Zero Risco'}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* AREA DO SCORE E AÇÃO EXECUTIVA */}
                      <div className="flex flex-row md:flex-col items-center justify-between md:items-end gap-4 min-w-[160px] border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-6">

                        {isConcluded ? (
                          <div className="text-center md:text-right">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Validação Técnica</p>
                            <div className="flex items-baseline justify-center md:justify-end gap-1">
                              <span className="text-3xl font-black tracking-tighter text-emerald-500">100</span>
                              <span className="text-sm font-bold text-slate-400">%</span>
                            </div>
                            <p className="text-xs font-medium text-slate-500 mt-1">{(stats?.total || 0)} Anomalias Totais</p>
                          </div>
                        ) : isAwaitingAnalysis ? (
                          <div className="text-center md:text-right">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">IA Já Analisou</p>
                            <p className="text-xs font-medium text-slate-500">{stats?.total} anomalia(s) detectada(s)</p>
                          </div>
                        ) : (
                          <div className="text-center md:text-right">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Processando Base</p>
                            <p className="text-xs font-medium italic text-slate-500">Métricas Indisponíveis</p>
                          </div>
                        )}

                        {isConcluded && (
                          <Link href={`/dashboard/historico/${record.id}`} className="w-full justify-center md:w-auto px-4 py-2 border-2 border-slate-200 hover:border-primary text-slate-600 hover:text-primary transition-colors rounded-xl text-xs font-bold uppercase tracking-widest flex items-center">
                            <FileText size={14} className="mr-2" />
                            Resumo
                          </Link>
                        )}

                        {isAwaitingAnalysis && projectId && (
                          <Link href={`/dashboard/diagnostico?plantId=${projectId}`} className="w-full justify-center md:w-auto px-4 py-2 bg-indigo-600 text-white shadow-lg hover:bg-indigo-700 transition-colors rounded-xl text-xs font-bold uppercase tracking-widest flex items-center animate-in zoom-in">
                            <Cpu size={14} className="mr-2" />
                            Iniciar Análise
                          </Link>
                        )}

                        {isStillProcessing && (
                          <div className="w-full justify-center md:w-auto px-4 py-2 bg-amber-50 text-amber-600 border border-amber-200 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center cursor-not-allowed opacity-80">
                             <Activity size={14} className="mr-2 animate-spin" />
                             Em Processamento
                          </div>
                        )}

                      </div>

                    </div>
                  </div>

                </div>
                );
              })}
            </div>
          )}

        </div>

      </div>
    </DashboardLayout>
  );
}
