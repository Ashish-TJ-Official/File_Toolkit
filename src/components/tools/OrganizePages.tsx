import React, { useState } from 'react';
import { generatePageThumbnails, reorderAndRotatePDF } from '../../utils/pdfHelper';
import { PDFPageItem } from '../../types';
import Dropzone from '../Dropzone';
import { 
  RotateCw, 
  Trash2, 
  ArrowLeft, 
  ArrowRight, 
  RefreshCcw, 
  Download,
  AlertCircle,
  Undo
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function OrganizePages() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PDFPageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleFilesSelected = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    const targetFile = selectedFiles[0];
    setFile(targetFile);
    setLoading(true);
    setProgress(0);
    setMessage('Parsing PDF structure and rendering page previews...');

    try {
      const items = await generatePageThumbnails(targetFile, (p) => {
        setProgress(p);
      });
      setPages(items);
      setMessage('');
    } catch (error: any) {
      console.error(error);
      setMessage(`Error loading PDF: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  // Rotation clockwise
  const handleRotate = (index: number) => {
    setPages((prevPages) =>
      prevPages.map((page, i) =>
        i === index 
          ? { ...page, rotation: (page.rotation + 90) % 360 } 
          : page
      )
    );
  };

  // Toggle page active/deleted
  const handleToggleDelete = (index: number) => {
    setPages((prevPages) =>
      prevPages.map((page, i) =>
        i === index ? { ...page, deleted: !page.deleted } : page
      )
    );
  };

  // Move page manually (arrow keys)
  const handleMove = (fromIndex: number, direction: 'left' | 'right') => {
    const toIndex = direction === 'left' ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= pages.length) return;

    const updated = [...pages];
    const [movedItem] = updated.splice(fromIndex, 1);
    updated.splice(toIndex, 0, movedItem);

    // Re-index current positions
    setPages(updated.map((p, idx) => ({ ...p, currentIndex: idx })));
  };

  // HTML5 Drag and Drop events
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;

    const updated = [...pages];
    const [movedItem] = updated.splice(draggedIndex, 1);
    updated.splice(targetIndex, 0, movedItem);

    setPages(updated.map((p, idx) => ({ ...p, currentIndex: idx })));
    setDraggedIndex(null);
  };

  // Process and Download PDF
  const handleDownload = async () => {
    if (!file || pages.length === 0) return;
    setLoading(true);
    setProgress(30);
    setMessage('Generating your updated PDF sequence locally...');

    try {
      const originalBuffer = await file.arrayBuffer();
      const outputBytes = await reorderAndRotatePDF(originalBuffer, pages);
      setProgress(100);

      // Download trigger
      const blob = new Blob([outputBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${file.name.replace('.pdf', '')}_organized.pdf`;
      link.click();
      URL.revokeObjectURL(url);
      
      setMessage('Successfully organized and downloaded!');
    } catch (error: any) {
      console.error(error);
      setMessage(`Operation failed: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setPages([]);
    setProgress(0);
    setMessage('');
  };

  // Rotation CSS representation helper
  const getRotationClass = (rot: number) => {
    if (rot === 90) return 'rotate-90';
    if (rot === 180) return 'rotate-180';
    if (rot === 270) return 'rotate-270';
    return '';
  };

  const activePagesCount = pages.filter((p) => !p.deleted).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Organize & Rotate PDF Pages
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Rearrange pages inside your PDF, rotate landscape slides, or subtract specific pages.
          </p>
        </div>
        {file && (
          <button
            onClick={resetAll}
            className="px-4 py-2 border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-xl text-sm font-semibold transition-all"
          >
            Clear File
          </button>
        )}
      </div>

      {!file ? (
        <Dropzone
          id="organize"
          onFilesSelected={handleFilesSelected}
          accept=".pdf"
          label="Drag and drop your PDF file to start organizing"
          subLabel="Your PDF remains strictly client-side. We will load pages and generate local thumbnail frames."
        />
      ) : (
        <div className="space-y-6">
          {/* File statistics bar */}
          <div className="p-4 bg-slate-100 rounded-2xl flex flex-wrap items-center justify-between gap-4 border border-slate-200/60">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold font-mono">
                PDF
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 truncate max-w-md">{file.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB • {pages.length} total pages
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg">
                Kept: <strong className="text-indigo-600">{activePagesCount}</strong> / {pages.length} pages
              </span>

              <button
                onClick={handleDownload}
                disabled={loading || activePagesCount === 0}
                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-100"
              >
                <Download className="h-4 w-4" />
                Download PDF
              </button>
            </div>
          </div>

          {/* Loader or messages */}
          {loading && (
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

          {/* Core arrangement stage */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold tracking-wider uppercase px-1">
              <span>Pages Grid - Drag pages to reorder</span>
              <span>Use arrows on smaller widths</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              <AnimatePresence mode="popLayout">
                {pages.map((page, index) => (
                  <motion.div
                    key={page.id}
                    layout
                    id={`page-card-${index}`}
                    draggable={!loading}
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDrop={(e) => handleDrop(e, index)}
                    className={`relative bg-white border rounded-2xl p-3 flex flex-col justify-between transition-all duration-200 group ${
                      page.deleted 
                        ? 'border-red-200 bg-red-50/20 opacity-60' 
                        : draggedIndex === index
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 opacity-30 shadow-2xl scale-95'
                        : 'border-slate-200 hover:border-slate-300 hover:shadow-xl hover:-translate-y-1'
                    }`}
                  >
                    {/* Page header and controls */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-extrabold font-mono text-slate-400 bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-100">
                        P. {index + 1}
                      </span>
                      {page.deleted ? (
                        <button
                          onClick={() => handleToggleDelete(index)}
                          title="Restore page"
                          className="p-1 text-red-500 hover:text-red-700 hover:bg-red-100 rounded-lg transition-colors"
                        >
                          <Undo className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleDelete(index)}
                          title="Delete page"
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Thumbnail Wrapper */}
                    <div className="flex-1 flex items-center justify-center p-2 rounded-xl bg-slate-50 border border-slate-100 min-h-[170px] overflow-hidden relative select-none">
                      <img
                        src={page.thumbnailUrl}
                        alt={`Page ${index + 1} preview`}
                        referrerPolicy="no-referrer"
                        className={`max-h-[150px] object-contain shadow-md rounded border border-slate-200 transition-transform duration-300 ${getRotationClass(
                          page.rotation
                        )}`}
                      />

                      {page.deleted && (
                        <div className="absolute inset-0 bg-red-500/10 backdrop-blur-[1px] flex flex-col items-center justify-center">
                          <span className="px-2.5 py-1 bg-red-600 text-white font-black text-[10px] tracking-wider uppercase rounded shadow-lg">
                            Excluded
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Action buttons footer */}
                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-50 gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      <div className="flex gap-1">
                        <button
                          disabled={index === 0 || page.deleted}
                          onClick={() => handleMove(index, 'left')}
                          className="p-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-500 rounded-lg disabled:opacity-30 disabled:hover:bg-slate-100 disabled:hover:text-slate-500 transition-colors"
                          title="Move left"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          disabled={index === pages.length - 1 || page.deleted}
                          onClick={() => handleMove(index, 'right')}
                          className="p-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-500 rounded-lg disabled:opacity-30 disabled:hover:bg-slate-100 disabled:hover:text-slate-500 transition-colors"
                          title="Move right"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={() => handleRotate(index)}
                        disabled={page.deleted}
                        className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition-colors flex items-center gap-1 text-[10px] font-bold"
                        title="Rotate 90 degrees"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        {page.rotation > 0 ? `${page.rotation}°` : ''}
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
