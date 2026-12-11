'use client';

import React from 'react';
import { AlertTriangle, Layers } from 'lucide-react';

export interface FilePair {
  thermalFile: File;
  visualFile: File;
}

interface PairedFilesPreviewProps {
  pairs: FilePair[];
  countMismatch: boolean;
  thermalCount: number;
  visualCount: number;
}

/**
 * Barreira de conferência antes de enfileirar (equivalente, para N pares,
 * ao preview único do fluxo anterior): lista cada par IR+RGB e sinaliza
 * quando o mesmo arquivo foi selecionado nos dois canais por engano.
 */
const PairedFilesPreview: React.FC<PairedFilesPreviewProps> = ({ pairs, countMismatch, thermalCount, visualCount }) => {
  const pairsWithSameFile = pairs.filter(p => p.thermalFile.name === p.visualFile.name && p.thermalFile.size === p.visualFile.size);

  return (
    <>
      {pairs.length > 0 && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center">
            <Layers size={14} className="mr-2 text-indigo-500" /> {pairs.length} par(es) IR+RGB prontos para a fila
          </h3>
          <ul className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
            {pairs.map((pair, idx) => {
              const sameFile = pair.thermalFile.name === pair.visualFile.name && pair.thermalFile.size === pair.visualFile.size;
              return (
                <li key={idx} className={`py-2 text-xs flex items-center justify-between gap-4 ${sameFile ? 'text-amber-700' : 'text-slate-600'}`}>
                  <span className="truncate flex-1"><strong>#{idx + 1}</strong> {pair.thermalFile.name}</span>
                  <span className="truncate flex-1">{pair.visualFile.name}</span>
                  {sameFile && <AlertTriangle size={14} className="shrink-0" />}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {countMismatch && (
        <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl text-amber-700 text-sm font-bold text-center flex items-center justify-center gap-2 animate-in fade-in slide-in-from-top-2">
          <AlertTriangle size={16} /> Quantidade de arquivos térmicos ({thermalCount}) e visuais ({visualCount}) não bate — selecione a mesma quantidade nos dois canais.
        </div>
      )}

      {pairsWithSameFile.length > 0 && (
        <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl text-amber-700 text-sm font-bold text-center flex items-center justify-center gap-2 animate-in fade-in slide-in-from-top-2">
          <AlertTriangle size={16} /> {pairsWithSameFile.length} par(es) com o mesmo arquivo nos dois canais — confira se não trocou o canal térmico pelo visual.
        </div>
      )}
    </>
  );
};

export default PairedFilesPreview;
