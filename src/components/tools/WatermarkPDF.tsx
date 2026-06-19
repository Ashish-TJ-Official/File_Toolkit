import React, { useState } from 'react';
import { addWatermarkAndNumbers } from '../../utils/pdfHelper';
import Dropzone from '../Dropzone';
import { 
  FileEdit, 
  Download, 
  AlertCircle, 
  CheckCircle2, 
  Type, 
  Hash 
} from 'lucide-react';

export default function WatermarkPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [pageNumbers, setPageNumbers] = useState(true);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [opacity, setOpacity] = useState(0.15);
  const [fontSize, setFontSize] = useState(48);
  const [position, setPosition] = useState<'bottom-center' | 'bottom-right' | 'top-right' | 'center-overlay'>('center-overlay');
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  const [downloadBlobUrl, setDownloadBlobUrl] = useState<string | null>(null);

  const handleFilesSelected = (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    setFile(selectedFiles[0]);
    setIsCompleted(false);
    setDownloadBlobUrl(null);
    setMessage('');
  };

  const handleApply = async () => {
    if (!file) return;

    setLoading(true);
    setMessage('Applying font embeddings and drawing text arrays safely in-memory...');

    try {
      const originalBuffer = await file.arrayBuffer();
      const outputBytes = await addWatermarkAndNumbers(originalBuffer, {
        pageNumbers,
        watermarkText,
        watermarkOpacity: opacity,
        watermarkFontSize: fontSize,
        position,
      });

      const blob = new Blob([outputBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setDownloadBlobUrl(url);
      setIsCompleted(true);

      const link = document.createElement('a');
      link.href = url;
      link.download = `${file.name.replace('.pdf', '')}_watermarked.pdf`;
      link.click();

      setMessage('Watermark and numbers embedded successfully!');
    } catch (error: any) {
      console.error(error);
      setMessage(`Processing failed: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setIsCompleted(false);
    setMessage('');
    if (downloadBlobUrl) {
      URL.revokeObjectURL(downloadBlobUrl);
      setDownloadBlobUrl(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Watermark & Page Numbers
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Draw copyright stamps or dynamic page-indexing counts directly onto PDF slide files locally.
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
          id="watermark"
          onFilesSelected={handleFilesSelected}
          accept=".pdf"
          label="Upload PDF to add annotations"
          subLabel="Secure canvas overlay stamping is executed entirely in-browser."
        />
      ) : (
        <div className="space-y-6">
          <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <FileEdit className="h-6 w-6 stroke-[1.8]" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 truncate max-w-sm sm:max-w-md">
                  {file.name}
                </p>
                <p className="text-xs text-slate-400 mt-1 font-semibold">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB • PDF Document
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Options configuration block */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2">Annotation Configuration</h3>

              {/* Watermark Section */}
              <div className="space-y-4 p-4 bg-slate-50 rounded-2xl border border-slate-200/50">
                <div className="flex items-center gap-2">
                  <Type className="h-4.5 w-4.5 text-indigo-600" />
                  <span className="text-sm font-bold text-slate-800">Watermark Text</span>
                </div>
                
                <input
                  type="text"
                  placeholder="e.g. DRAFT or CONFIDENTIAL"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  disabled={loading || isCompleted}
                  className="w-full px-3 py-2.5 border border-slate-200 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                />

                {watermarkText.trim() && (
                  <>
                    {/* Opacity slider */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-xs text-slate-500 font-semibold">
                        <span>Watermark Opacity</span>
                        <span className="font-mono bg-indigo-100 text-indigo-600 px-1.5 rounded font-bold">{Math.round(opacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.05"
                        max="0.8"
                        step="0.05"
                        value={opacity}
                        onChange={(e) => setOpacity(parseFloat(e.target.value))}
                        disabled={loading || isCompleted}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                      />
                    </div>

                    {/* Font size slider */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-xs text-slate-500 font-semibold">
                        <span>Watermark Font Size</span>
                        <span className="font-mono bg-indigo-100 text-indigo-600 px-1.5 rounded font-bold">{fontSize} px</span>
                      </div>
                      <input
                        type="range"
                        min="16"
                        max="96"
                        step="2"
                        value={fontSize}
                        onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                        disabled={loading || isCompleted}
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Page Numbers Selector */}
              <div className="space-y-4 p-4 bg-slate-50 rounded-2xl border border-slate-200/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Hash className="h-4.5 w-4.5 text-indigo-600" />
                    <span className="text-sm font-bold text-slate-800">Page Number Footers</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={pageNumbers}
                    onChange={(e) => setPageNumbers(e.target.checked)}
                    disabled={loading || isCompleted}
                    className="h-4.5 w-4.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Placement config */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest leading-none">Layout Alignment</label>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as any)}
                  disabled={loading || isCompleted}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="center-overlay">Centered Diagonal Overlay (Watermark-friendly)</option>
                  <option value="bottom-center">Bottom-Center (Page Counter standard)</option>
                  <option value="bottom-right">Bottom-Right (Pitch Desks layout)</option>
                  <option value="top-right">Top-Right (Letterheads reference)</option>
                </select>
              </div>

              {!isCompleted && (
                <button
                  onClick={handleApply}
                  disabled={loading || (!watermarkText.trim() && !pageNumbers)}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <FileEdit className="h-4 w-4" />
                  Apply & Download PDF
                </button>
              )}
            </div>

            {/* Completion or active feedback screen */}
            <div className="lg:col-span-6 space-y-6">
              {loading && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-2 text-sm text-slate-700">
                  <div className="animate-spin border-2 border-indigo-600 border-t-transparent rounded-full h-4 w-4 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              {isCompleted && downloadBlobUrl && (
                <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-3xl space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-1 text-emerald-600">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-emerald-950">Annotations Flattened!</h3>
                      <p className="text-sm text-emerald-700 mt-1">
                        Your custom layout has been superimposed and downloaded to your workstation.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <a
                      href={downloadBlobUrl}
                      download={`${file.name.replace('.pdf', '')}_annotated.pdf`}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-100/50 flex items-center gap-2 transition-all"
                    >
                      <Download className="h-4 w-4" />
                      Download PDF again
                    </a>
                    <button
                      onClick={resetAll}
                      className="px-4 py-2.5 border border-emerald-200 text-emerald-800 hover:bg-emerald-100/30 rounded-xl text-sm font-semibold transition-all"
                    >
                      Process another PDF
                    </button>
                  </div>
                </div>
              )}

              {!loading && message && !isCompleted && (
                <div className="p-4 bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl flex items-start gap-2 text-sm leading-relaxed">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span>{message}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
