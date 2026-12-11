'use client';

import React, { useRef, useState } from 'react';
import { UploadCloud, Loader2, Plus } from 'lucide-react';
import { projectService } from '@/services/projectService';
import { LayoutExtractionResult } from '@/types/backend';

interface LayoutUploadDropzoneProps {
  projectId: string | null;
  onExtracted: (result: LayoutExtractionResult, fileName: string) => void;
}

/**
 * Substitui o antigo botão "Simular Envio de Layout" (mock puro) — agora
 * sobe o PDF de verdade e tenta extrair os dados da UFV automaticamente
 * (docs/layout_extraction.md no back). A extração é só um atalho: se
 * falhar ou não estiver configurada, o formulário abaixo continua
 * editável normalmente, com os campos em branco pro operador preencher.
 */
const LayoutUploadDropzone: React.FC<LayoutUploadDropzoneProps> = ({ projectId, onExtracted }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file: File) => {
    if (!projectId) return;
    setIsExtracting(true);
    setError('');
    try {
      const result = await projectService.extractLayout(projectId, file);
      onExtracted(result, file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao enviar o PDF de layout.');
    } finally {
      setIsExtracting(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="border-2 border-dashed border-slate-300 rounded-3xl p-10 flex flex-col items-center justify-center bg-slate-50 relative group transition-colors hover:border-indigo-400 hover:bg-indigo-50/30">
      <input
        type="file"
        ref={inputRef}
        className="hidden"
        accept="application/pdf"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      <UploadCloud size={40} className="text-slate-400 mb-4 group-hover:text-indigo-500 transition-colors" />
      <p className="text-slate-600 font-bold mb-1">Upload do PDF de Layout</p>
      <p className="text-xs text-slate-400 mb-6 text-center max-w-sm">
        Enviamos o PDF da &quot;Planta de Distribuição de Strings&quot; e tentamos extrair automaticamente nome, potência, módulos, strings e inversor — revise os campos antes de avançar.
      </p>
      <button
        type="button"
        disabled={!projectId || isExtracting}
        onClick={() => inputRef.current?.click()}
        className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl text-sm shadow-md hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
      >
        {isExtracting ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
        {isExtracting ? 'Extraindo dados...' : 'Enviar PDF de Layout'}
      </button>
      {error && <p className="text-red-500 text-xs font-bold mt-3">{error}</p>}
      {!projectId && <p className="text-amber-600 text-xs font-bold mt-3">Salve o nome do projeto na etapa anterior antes de enviar o layout.</p>}
    </div>
  );
};

export default LayoutUploadDropzone;
