'use client';

import React from 'react';
import { useReactToPrint } from 'react-to-print';
import { X, FileCheck2 } from 'lucide-react';
import EditorCanvas from '@/components/reports/editor/EditorCanvas';
import { mockProposalTemplate } from '@/services/mocks/templates';

export interface ProposalData {
  clientName: string;
  projectName: string;
  assetType: string;
  capacityLabel: string;
  proposalValue: string;
}

interface ProposalGeneratorProps {
  open: boolean;
  data: ProposalData;
  onClose: () => void;
  onGenerated: () => void;
}

/**
 * Gera a proposta comercial em PDF ao final da "Fase de Proposta" do wizard
 * de projetos. Reaproveita o mesmo EditorCanvas + react-to-print usado no
 * Painel de Relatórios (Regra 7 — mesma engine de exportação).
 */
export default function ProposalGenerator({ open, data, onClose, onGenerated }: ProposalGeneratorProps) {
  const componentRef = React.useRef<HTMLDivElement>(null);

  const dynamicMetadata: Record<string, string> = {
    '{{Cliente}}': data.clientName || 'Cliente a confirmar',
    '{{Nome_Usina}}': data.projectName,
    '{{Tipo_Ativo}}': data.assetType === 'COMPLEXO' ? 'Complexo Solar' : 'Planta Única (UFV)',
    '{{Capacidade_MWp}}': data.capacityLabel,
    '{{Data_Proposta}}': new Date().toLocaleDateString('pt-BR'),
    '{{Valor_Proposta}}': data.proposalValue || 'A definir',
  };

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: `Proposta_${data.projectName.replace(/\s+/g, '_')}`,
    suppressErrors: true,
  });

  const handleConfirm = () => {
    handlePrint();
    onGenerated();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-3xl h-[90vh] rounded-[32px] shadow-2xl flex flex-col overflow-hidden relative border border-white/20">
        <div className="p-6 bg-slate-900 flex justify-between items-center text-white">
          <div className="flex items-center space-x-3">
            <FileCheck2 className="text-indigo-400" />
            <div>
              <h2 className="font-black text-lg uppercase tracking-tight italic">Proposta Comercial</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Pré-visualização antes do envio ao cliente</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 bg-slate-800 hover:bg-red-500 transition-colors rounded-xl text-white"
            aria-label="Fechar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 bg-slate-200 overflow-y-auto p-8 flex flex-col items-center">
          <div className="bg-white shadow-2xl origin-top rounded-sm overflow-hidden min-h-[730px] w-full max-w-[550px]">
            <EditorCanvas
              template={mockProposalTemplate}
              currentPageIndex={0}
              setCurrentPageIndex={() => { }}
              zoom={65}
              setZoom={() => { }}
              selectedBlockId={null}
              setSelectedBlockId={() => { }}
              onUpdateBlockGeometry={() => { }}
              onAddPage={() => { }}
              isPreview={true}
              hideUI={true}
              anomalies={[]}
              dynamicMetadata={dynamicMetadata}
            />
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-slate-200 text-slate-600 font-black rounded-xl uppercase text-xs tracking-widest hover:bg-slate-300 transition-all"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            className="px-8 py-2 bg-indigo-600 text-white font-black rounded-xl uppercase text-xs tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-500/30 transition-all active:scale-95"
          >
            Confirmar e Gerar PDF
          </button>
        </div>

        {/* Componente off-screen usado pelo react-to-print */}
        <div className="opacity-0 pointer-events-none absolute -left-[9999px] print:static print:opacity-100 overflow-visible h-auto">
          <div ref={componentRef}>
            <style type="text/css" media="print">
              {`@page { size: A4 portrait; margin: 0; } body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }`}
            </style>
            <EditorCanvas
              template={mockProposalTemplate}
              currentPageIndex={0}
              setCurrentPageIndex={() => { }}
              zoom={100}
              setZoom={() => { }}
              selectedBlockId={null}
              setSelectedBlockId={() => { }}
              onUpdateBlockGeometry={() => { }}
              onAddPage={() => { }}
              isPreview={true}
              hideUI={true}
              anomalies={[]}
              dynamicMetadata={dynamicMetadata}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
