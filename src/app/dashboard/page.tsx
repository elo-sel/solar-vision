'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import DashboardStats from '@/components/dashboard/DashboardStats';
import { Anomaly } from '@/types/anomalies';
import { anomalyService } from '@/services/anomalyService';
import { projectService } from '@/services/projectService';
import { Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        // 1. Busca os projetos para saber qual anomalia carregar
        const projects = await projectService.listProjects();
        
        if (projects.length > 0) {
          // Por enquanto, carrega as anomalias do primeiro projeto da lista
          // No futuro, podemos ter um seletor de projeto global
          const data = await anomalyService.getAnomaliesByProject(projects[0].id);
          setAnomalies(data);
        }
      } catch (error) {
        console.error('Erro ao carregar dados do dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl mx-auto w-full">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">Painel de Operações</h1>
            <p className="text-slate-500 font-medium">Visão executiva e status da frota de inspeções termográficas.</p>
          </div>
          {loading && <Loader2 className="animate-spin text-primary mb-2" size={24} />}
        </div>

        {/* Integração dos Gráficos em Recharts consumindo os dados REAIS */}
        <DashboardStats anomalies={anomalies} totalModules={12000} />
      </div>
    </DashboardLayout>
  );
}
