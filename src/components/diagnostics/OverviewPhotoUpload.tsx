'use client';

import React, { useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { Project } from '@/types/backend';
import { projectService } from '@/services/projectService';

interface OverviewPhotoUploadProps {
  projectId: string;
  onUploaded: (project: Project) => void;
}

/**
 * Prompt de envio da foto aérea de referência da usina (operador). Só
 * aceita fotos com metadados de voo completos da DJI (GPS + altitude +
 * ângulo do gimbal) — sem isso não dá pra projetar as anomalias nela (ver
 * ProjectService.uploadOverviewPhoto no back), então o erro do back já
 * explica isso direto pro operador.
 */
const OverviewPhotoUpload: React.FC<OverviewPhotoUploadProps> = ({ projectId, onUploaded }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileSelected = async (file: File) => {
    setUploading(true);
    setError('');
    try {
      const updated = await projectService.uploadOverviewPhoto(projectId, file);
      onUploaded(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao enviar a foto de referência.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex flex-col items-center justify-center text-center gap-3 p-6">
      <input
        type="file"
        ref={inputRef}
        className="hidden"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelected(file);
        }}
      />
      <p className="text-slate-400 text-sm italic max-w-sm">
        Envie uma foto aérea da usina inteira (direto do drone, sem edição) para montar a Visão Geral com a posição real de cada anomalia.
      </p>
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="flex items-center px-4 py-2 bg-amber-500 text-slate-900 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-amber-400 transition-colors disabled:opacity-50"
      >
        {uploading ? <Loader2 size={14} className="mr-2 animate-spin" /> : <Camera size={14} className="mr-2" />}
        {uploading ? 'Enviando...' : 'Enviar Foto de Referência'}
      </button>
      {error && <p className="text-red-400 text-[11px] font-bold max-w-sm">{error}</p>}
    </div>
  );
};

export default OverviewPhotoUpload;
