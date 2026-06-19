import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { mergePDFs } from '../../utils/pdfHelper';
import Dropzone from '../Dropzone';
import { 
  FileUp, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Layers, 
  Download, 
  FileText,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface QueuedPDF {
  id: string;
  file: File;
  name: string;
  size: number;
  pagesCount: number;
}

export default function MergePDFs() {
  const [queue, setQueue] = useState<QueuedPDF[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);

  const handleFilesSelected = async (selectedFiles: File[]) => {
    setLoading(true);
    setProgress(10);
    setMessage('Evaluating file layouts...');

    try {
      const parsedFiles: QueuedPDF[] = [];
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const bytes = await file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pagesCount = pdfDoc.getPageCount();

        parsedFiles.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          file,
          name: file.name,
          size: file.size,
          pagesCount,
        });

        setProgress(10 + Math.round(((i + 1) / selectedFiles.length) * 90));
      }

      setQueue((prev) => [...prev, ...parsedFiles]);
      setMessage('');
    } catch (error: any) {
      console.error(error);
      setMessage(`Failed to parse one or more files: ${error.message || error}`);
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= queue.length) return;

    const updated = [...queue];
    const [movedItem] = updated.splice(index, 1);
    updated.splice(targetIdx, 0, movedItem);
    setQueue(updated);
  };

  const handleRemove = (index: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMerge = async () => {
    if (queue.length < 2) {
      setMessage('Please queue at least 2 PDF documents to merge.');
      return;
    }

    setLoading(true);
    setProgress(30);
    setMessage('Blending document nodes into a unified schema locally...');

    try {
      const buffers = [];
      for (const item of queue) {
        buffers.push(await item.file.arrayBuffer());
      }

      const mergedBytes = await mergePDFs(buffers);
      setProgress(100);

      // Trigger standard browser download
      const blob = new Blob([mergedBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Merged_FileBundle_${Date.now().toString().slice(-6)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);

      setMessage('Documents merged and merged bundle downloaded successfully!');
    } catch (error: any) {
      console.error(error);
      setMessage(`Merge failure: ${error.message || error}`);
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  const clearQueue = () => {
    setQueue([]);
    setProgress(0);
    setMessage('');
  };

  const totalPages = queue.reduce((sum, item) => sum + item.pagesCount, 0);
  const totalSizeBytes = queue.reduce((sum, item) => sum + item.size, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Merge PDF Documents
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Sequence several PDFs and fuse them into a single local compiled document instantly.
          </p>
        </div>
        {queue.length > 0 && (
          <button
            onClick={clearQueue}
            className="px-4 py-2 border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-xl text-sm font-semibold transition-all"
          >
            Clear All
          </button>
        )}
      </div>

      <Dropzone
        id="merger"
        onFilesSelected={handleFilesSelected}
        accept=".pdf"
        multiple={true}
        label="Drag and drop multiple PDF files or single PDF files here"
        subLabel="Files are kept encrypted, localized, and converted dynamically inside RAM allocation."
      />

      {loading && progress > 0 && (
        <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-700">{message}</span>
            <span className="font-mono text-indigo-600 font-bold">{progress}%</span>
          </div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {!loading && message && (
        <div className="p-4 bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl flex items-start gap-2 text-sm leading-relaxed">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {queue.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-widest px-1">
            <span>Documents Queued ({queue.length})</span>
            <span>Rearrange Order before Merging</span>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden divide-y divide-slate-100 shadow-sm">
            <AnimatePresence initial={false}>
              {queue.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.2 }}
                  className="p-4 sm:p-5 flex items-center justify-between gap-4 bg-white hover:bg-slate-50/50 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="p-3 bg-red-50 text-red-600 rounded-xl flex items-center justify-center shrink-0">
                      <FileText className="h-6 w-6 stroke-[1.8]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate pr-4">{item.name}</p>
                      <p className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{(item.size / 1024).toFixed(0)} KB</span>
                        <span className="text-slate-200">•</span>
                        <span className="font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full text-[10px]">
                          {item.pagesCount} pages
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Ordering operations */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      disabled={index === 0}
                      onClick={() => handleMove(index, 'up')}
                      className="p-2 hover:bg-slate-100 hover:text-slate-800 text-slate-400 rounded-lg transition-colors disabled:opacity-20 disabled:hover:bg-transparent"
                      title="Move up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      disabled={index === queue.length - 1}
                      onClick={() => handleMove(index, 'down')}
                      className="p-2 hover:bg-slate-100 hover:text-slate-800 text-slate-400 rounded-lg transition-colors disabled:opacity-20 disabled:hover:bg-transparent"
                      title="Move down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <div className="w-px h-6 bg-slate-200 mx-1" />
                    <button
                      onClick={() => handleRemove(index)}
                      className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                      title="Remove from queue"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Merge execution board */}
          <div className="p-5 bg-indigo-50/50 border border-indigo-100 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <div>
              <p className="text-sm font-bold text-slate-800">Ready to synthesize pages</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                Combining {queue.length} files into {(totalSizeBytes / (1024 * 1024)).toFixed(2)} MB PDF with {totalPages} combined content pages.
              </p>
            </div>

            <button
              onClick={handleMerge}
              disabled={loading || queue.length < 2}
              className="w-full md:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-sm shadow-xl shadow-indigo-100 hover:shadow-indigo-200 transition-all flex items-center justify-center gap-2"
            >
              <Download className="h-4.5 w-4.5" />
              Merge & Download Bundle
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
