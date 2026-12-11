import React from 'react';
import { Sparkles } from 'lucide-react';
import { AnomalyStatus } from '@/types/anomalies';

interface AIConfidenceBadgeProps {
  status: AnomalyStatus;
  confidence?: number; // 0 a 1
}

/**
 * Regra 12 (AGENTS.md): para anomalias ainda 'Pendente', indica visualmente
 * que aquela classificação é só uma sugestão da IA, ainda não confirmada
 * por um técnico — mostrando o valor de confidence para o técnico calibrar
 * o quanto confiar naquela sugestão antes de validar ou marcar Falso Positivo.
 */
const AIConfidenceBadge: React.FC<AIConfidenceBadgeProps> = ({ status, confidence }) => {
  if (status !== 'Pendente' || confidence === undefined) return null;

  const percentage = Math.round(confidence * 100);
  // Abaixo de 15% a IA está essencialmente "chutando" (Fase 0 — modelo
  // genérico, não treinado com as imagens reais da usina) — sinaliza mais forte.
  const isLowConfidence = confidence < 0.15;

  return (
    <span
      title={`Sugestão da IA ainda não validada por um técnico — ${percentage}% de confiança`}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-tighter ${
        isLowConfidence ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'
      }`}
    >
      <Sparkles size={9} />
      Sugestão da IA · {percentage}%
    </span>
  );
};

export default AIConfidenceBadge;
