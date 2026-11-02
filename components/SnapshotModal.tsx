import React, { useState, useEffect } from 'react';
import { X, Trash2, RotateCcw, Clock } from 'lucide-react';
import * as snapshotStore from '../services/snapshotStore';

interface SnapshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestore: (id: string) => void;
  lang: string;
}

export const SnapshotModal: React.FC<SnapshotModalProps> = ({ isOpen, onClose, onRestore, lang }) => {
  const [snapshots, setSnapshots] = useState<any[]>([]);

  useEffect(() => {
    if (isOpen) {
      snapshotStore.listSnapshots().then(setSnapshots);
    }
  }, [isOpen]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await snapshotStore.deleteSnapshot(id);
    setSnapshots(await snapshotStore.listSnapshots());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-4 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold">{lang === 'ar' ? 'استرجاع نسخة' : 'Restore Snapshot'}</h3>
          <button onClick={onClose}><X /></button>
        </div>
        <div className="space-y-2 max-h-[60vh] overflow-y-auto">
          {snapshots.map(s => (
            <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
              <div className="text-xs">
                <p className="font-bold">{s.label}</p>
                <p className="text-[10px] opacity-70">{new Date(s.timestamp).toLocaleString()}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => onRestore(s.id)} className="p-2 text-emerald-600"><RotateCcw size={16} /></button>
                <button onClick={(e) => handleDelete(s.id, e)} className="p-2 text-rose-600"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
