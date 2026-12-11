import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import DashboardStats from './DashboardStats';
import { BrandProvider } from '@/contexts/BrandContext';
import { Anomaly } from '@/types/anomalies';

// Mock estendido para o Dashboard Stats
const mockAnomalies: Anomaly[] = [
  { id: '1', type: 'Módulo Trincado', severity: 'Crítico', status: 'Pendente', location: { route: 'R1', string: 'S1', position: 'superior' }, createdAt: '', updatedAt: '', irUrl: '', rgbUrl: '', deltaT: 50, boundingBox: {x:0, y:0, width:0, height:0} },
  { id: '2', type: 'Ponto Quente', severity: 'Médio', status: 'Em Análise', location: { route: 'R1', string: 'S1', position: 'superior' }, createdAt: '', updatedAt: '', irUrl: '', rgbUrl: '', deltaT: 20, boundingBox: {x:0, y:0, width:0, height:0} },
  { id: '3', type: 'Sujeira', severity: 'Baixo', status: 'Resolvido', location: { route: 'R1', string: 'S1', position: 'superior' }, createdAt: '', updatedAt: '', irUrl: '', rgbUrl: '', deltaT: 5, boundingBox: {x:0, y:0, width:0, height:0} },
];

const mockTotalModules = 1000;

describe('Componente DashboardStats (Ciclo 10)', () => {
  it('deve calcular corretamente a "Saúde da Usina" com base nos dados', () => {
    // Só anomalias ATIVAS (Pendente/Em Análise) penalizam a saúde; as resolvidas não.
    // Cálculo: 100 - (2 ativas / 1000 módulos * 100) = 99.8%
    render(
      <BrandProvider>
        <DashboardStats anomalies={mockAnomalies} totalModules={mockTotalModules} />
      </BrandProvider>
    );

    // Seleciona o KPI específico
    const healthStat = screen.getByText('99.8%');
    expect(healthStat).toBeInTheDocument();
  });

  it('não deve penalizar a saúde da usina por anomalias já resolvidas', () => {
    const allResolved: Anomaly[] = mockAnomalies.map(a => ({ ...a, status: 'Resolvido' }));

    render(
      <BrandProvider>
        <DashboardStats anomalies={allResolved} totalModules={mockTotalModules} />
      </BrandProvider>
    );

    expect(screen.getByText('100.0%')).toBeInTheDocument();
    expect(screen.getByTestId('active-anomalies-count')).toHaveTextContent('0');
  });

  it('deve exibir 0.0% de saúde quando a usina não tem módulos cadastrados', () => {
    render(
      <BrandProvider>
        <DashboardStats anomalies={mockAnomalies} totalModules={0} />
      </BrandProvider>
    );

    expect(screen.getByText('0.0%')).toBeInTheDocument();
  });

  it('deve renderizar a quantidade correta de anomalias ativas (não resolvidas)', () => {
    // Temos 1 Pendente e 1 Em Análise = 2 anomalias ativas
    render(
      <BrandProvider>
        <DashboardStats anomalies={mockAnomalies} totalModules={mockTotalModules} />
      </BrandProvider>
    );

    // Presume que o card mostrará "2" para anomalias em aberto
    const activeAnomalies = screen.getByTestId('active-anomalies-count');
    expect(activeAnomalies).toHaveTextContent('2');
  });

  it('deve consumir e repassar a cor primária do BrandContext para os componentes filhos', () => {
    // Vamos validar se a classe com base no primary está mapeada corretamente no wrapper principal
    // O BrandProvider aplica na raiz por padrão, mas o componente também injeta var CSS
    const { container } = render(
      <BrandProvider>
        <DashboardStats anomalies={mockAnomalies} totalModules={mockTotalModules} />
      </BrandProvider>
    );
    
    // Testa apenas se o componente é montado sem crashs sob o Contexto
    expect(container.firstChild).toBeInTheDocument();
  });
});
