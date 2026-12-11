'use client';

import { useState, useRef, useEffect } from 'react';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { UploadCloud, ClipboardList, ChevronRight, Thermometer, Camera } from 'lucide-react';
import { inspectionService, Inspection } from '@/services/inspectionService';
import { enqueue } from '@/services/uploadQueueStore';
import UploadQueuePanel from '@/components/upload/UploadQueuePanel';
import ImageDropzone from '@/components/upload/ImageDropzone';
import PairedFilesPreview from '@/components/upload/PairedFilesPreview';
import OverviewPhotoPriorityCard from '@/components/upload/OverviewPhotoPriorityCard';
import Link from 'next/link';

const byName = (a: File, b: File): number => a.name.localeCompare(b.name);

export default function UploadPage() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [selectedId, setSelectedId] = useState('');

  const [thermalFiles, setThermalFiles] = useState<File[]>([]);
  const [visualFiles, setVisualFiles] = useState<File[]>([]);
  const [justQueued, setJustQueued] = useState(0);

  const thermalInputRef = useRef<HTMLInputElement>(null);
  const visualInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Carrega inspeções que aguardam upload do back-end real
    inspectionService.listInspections()
      .then(data => setInspections(data.filter(i => i.status === 'Aguardando Upload')))
      .catch(error => console.error('Erro ao carregar inspeções:', error));
  }, []);

  // Pareamento por ordem alfabética do nome do arquivo — determinístico e
  // não depende de convenção de nomenclatura de um drone/câmera específico.
  const pairCount = Math.min(thermalFiles.length, visualFiles.length);
  const countMismatch = thermalFiles.length > 0 && visualFiles.length > 0 && thermalFiles.length !== visualFiles.length;
  const pairs = Array.from({ length: pairCount }, (_, i) => ({ thermalFile: thermalFiles[i], visualFile: visualFiles[i] }));
  const pairsWithSameFile = pairs.filter(p => p.thermalFile.name === p.visualFile.name && p.thermalFile.size === p.visualFile.size);

  const canQueue = !!selectedId && pairCount > 0 && !countMismatch && pairsWithSameFile.length === 0;
  const selectedInspection = inspections.find(i => i.id === selectedId);

  const handleAddToQueue = () => {
    if (!canQueue || !selectedInspection) return;

    enqueue(
      selectedInspection.id,
      `${selectedInspection.unitName} - ${selectedInspection.date}`,
      selectedInspection.projectId || selectedInspection.unitId,
      pairs
    );

    setJustQueued(pairs.length);
    setThermalFiles([]);
    setVisualFiles([]);
    if (thermalInputRef.current) thermalInputRef.current.value = '';
    if (visualInputRef.current) visualInputRef.current.value = '';
    setTimeout(() => setJustQueued(0), 4000);
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto w-full space-y-8 animate-in fade-in duration-700 pb-20">

        {/* HEADER */}
        <div className="space-y-1">
          <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center">
            <UploadCloud className="mr-3 text-primary" size={32} />
            Upload de Dados de Inspeção
          </h1>
          <p className="text-slate-500 font-medium italic">Vincule as imagens capturadas em campo à inspeção registrada.</p>
        </div>

        {/* SELETOR DE INSPEÇÃO */}
        <div className="bg-white p-8 rounded-[32px] border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center space-x-4 mb-2">
            <div className="p-3 bg-amber-50 rounded-2xl text-amber-600">
              <ClipboardList size={24} />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest leading-none">Vincular Demanda</h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Selecione uma inspeção registrada que aguarda dados</p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6 items-end">
            <div className="flex-1 w-full space-y-2">
              <label htmlFor="inspection-select" className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Inspeções Pendentes</label>
              <select
                id="inspection-select"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-700 font-black focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all cursor-pointer outline-none appearance-none"
                aria-label="Selecionar inspeção"
              >
                <option value="">Selecione uma inspeção...</option>
                {inspections.length > 0 ? (
                  inspections.map(i => (
                    <option key={i.id} value={i.id}>{i.unitName} - {i.date} ({i.inspector})</option>
                  ))
                ) : (
                  <option disabled>Nenhuma inspeção aguardando upload</option>
                )}
              </select>
            </div>

            {inspections.length === 0 && (
              <Link href="/dashboard/nova-inspecao" className="px-6 py-4 bg-amber-50 text-amber-700 text-xs font-black uppercase tracking-widest rounded-2xl border border-amber-100 hover:bg-amber-100 transition-all flex items-center">
                Registrar Nova <ChevronRight size={16} className="ml-2" />
              </Link>
            )}
          </div>
        </div>

        {/* FOTO DE REFERÊNCIA DA USINA (prioridade — Visão Geral no Diagnóstico Técnico) */}
        {(selectedInspection?.projectId || selectedInspection?.unitId) && (
          <OverviewPhotoPriorityCard projectId={(selectedInspection.projectId || selectedInspection.unitId)!} />
        )}

        {/* DUAL UPLOAD AREA (N arquivos por canal — Melhoria 3) */}
        <div className={`grid grid-cols-1 md:grid-cols-2 gap-8 transition-all ${!selectedId ? 'opacity-40 pointer-events-none grayscale' : ''}`}>
          <ImageDropzone
            label="Termográficas (IR)"
            icon={Thermometer}
            iconColorClass="text-red-500"
            activeColorClass="border-red-500 bg-red-50/30"
            helperText="Confira: deve ser o mapa de calor (falso-cor), não a foto comum."
            files={thermalFiles}
            emptyStateText="Selecionar N ficheiros R-JPEG"
            filledStateText={(count) => `${count} arquivo(s) R-JPEG selecionado(s)`}
            inputRef={thermalInputRef}
            onFilesSelected={(files) => setThermalFiles([...files].sort(byName))}
          />
          <ImageDropzone
            label="Visuais (RGB)"
            icon={Camera}
            iconColorClass="text-blue-500"
            activeColorClass="border-blue-500 bg-blue-50/30"
            helperText="Só para comparação visual — esta imagem nunca é enviada à IA."
            files={visualFiles}
            emptyStateText="Selecionar N ficheiros JPG"
            filledStateText={(count) => `${count} arquivo(s) JPG selecionado(s)`}
            inputRef={visualInputRef}
            onFilesSelected={(files) => setVisualFiles([...files].sort(byName))}
          />
        </div>

        <PairedFilesPreview
          pairs={pairs}
          countMismatch={countMismatch}
          thermalCount={thermalFiles.length}
          visualCount={visualFiles.length}
        />

        {justQueued > 0 && (
          <div className="bg-green-50 border border-green-100 p-4 rounded-2xl text-green-700 text-sm font-bold text-center animate-in fade-in slide-in-from-top-2">
            {justQueued} par(es) adicionado(s) à fila. Você já pode navegar para outras telas — o processamento continua em segundo plano.
          </div>
        )}

        {/* ACTIONS */}
        <div className="flex justify-center pt-4">
          <button
            disabled={!canQueue}
            onClick={handleAddToQueue}
            className="px-12 py-5 bg-primary text-white font-black uppercase tracking-[0.2em] rounded-2xl shadow-2xl shadow-primary/30 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-30 disabled:grayscale disabled:scale-100 flex items-center space-x-3"
          >
            <span>Adicionar {pairCount > 0 ? `${pairCount} par(es)` : ''} à Fila</span>
            <ChevronRight size={20} />
          </button>
        </div>

        <UploadQueuePanel />

      </div>
    </DashboardLayout>
  );
}
