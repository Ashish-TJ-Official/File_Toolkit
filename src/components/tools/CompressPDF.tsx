import React, { useState } from 'react';
import { compressPDF } from '../../utils/pdfHelper';
import Dropzone from '../Dropzone';
import { 
  Compass, 
  Download, 
  AlertCircle, 
  Activity, 
  CheckCircle2, 
  TrendingDown 
} from 'lucide-react';

export default function CompressPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [scale, setScale] = useState(0.75); // default downscale 75%
  const [quality, setQuality] = useState(0.70); // default quality 70%
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [resultSize, setResultSize] = useState<number | null>(null);
  const [downloadBlobUrl, setDownloadBlobUrl] = useState<string | null>(null);

  const handleFilesSelected = (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    setFile(selectedFiles[0]);
    setResultSize(null);
    setDownloadBlobUrl(null);
    setMessage('');
  };

  const handleCompress = async () => {
    if (!file) return;

    setLoading(true);
    setProgress(0);
    setMessage('Accessing local PDF and initiating page-by-page compression core...');

    try {
      const originalBuffer = await file.arrayBuffer();
      const outputBytes = await compressPDF(originalBuffer, scale, quality, (p) => {
        setProgress(p);
      });

      const compressedSize = outputBytes.byteLength;
      setResultSize(compressedSize);

      const blob = new Blob([outputBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setDownloadBlobUrl(url);

      const link = document.createElement('a');
      link.href = url;
      link.download = `${file.name.replace('.pdf', '')}_compressed.pdf`;
      link.click();

      setMessage('Document compressed successfully!');
    } catch (error: any) {
      console.error(error);
      setMessage(`Compression failed: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setResultSize(null);
    setProgress(0);
    setMessage('');
    if (downloadBlobUrl) {
      URL.revokeObjectURL(downloadBlobUrl);
      setDownloadBlobUrl(null);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / 1024).toFixed(0)} KB`;
  };

  const getPercentageReduction = () => {
    if (!file || !resultSize) return 0;
    const reduced = file.size - resultSize;
    const pct = (reduced / file.size) * 100;
    return pct > 0 ? Math.round(pct) : 0;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Compress PDF Sizing
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Reduce bloated PDFs, scanned portfolios, and images by re-sampling embedded content.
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
          id="compress"
          onFilesSelected={handleFilesSelected}
          accept=".pdf"
          label="Select PDF file to compress"
          subLabel="Ideal for heavy documents containing digital photos, scanned assets, or vector blocks."
        />
      ) : (
        <div className="space-y-6">
          <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <Compass className="h-6 w-6 stroke-[1.8]" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 truncate max-w-sm sm:max-w-md">
                  {file.name}
                </p>
                <p className="text-xs text-slate-400 mt-1 font-semibold flex items-center gap-2">
                  <span>Original: {formatSize(file.size)}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Options card */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Compression Parameters</h3>
              
              {/* Scale Slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
                  <span className="font-bold text-slate-700">Page Scale Ratio (Dimension)</span>
                  <span className="font-mono bg-indigo-50 text-indigo-600 px-20 py-0.5 rounded font-extrabold">{Math.round(scale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="1.0"
                  step="0.05"
                  value={scale}
                  onChange={(e) => setScale(parseFloat(e.target.value))}
                  disabled={loading || resultSize !== null}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <p className="text-[10px] text-slate-400 leading-normal">
                  Reduces internal rendering bounds. 70%-80% maintains razor-sharp text clarity on standard monitors.
                </p>
              </div>

              {/* Quality Slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
                  <span className="font-bold text-slate-700">JPEG Compression Quality</span>
                  <span className="font-mono bg-indigo-50 text-indigo-600 px-20 py-0.5 rounded font-extrabold">{Math.round(quality * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={quality}
                  onChange={(e) => setQuality(parseFloat(e.target.value))}
                  disabled={loading || resultSize !== null}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <p className="text-[10px] text-slate-400 leading-normal">
                  Sets JPEG quality inside canvas-flattened pages. 60%-70% delivers exceptional sizing drops with minor noise.
                </p>
              </div>

              {resultSize === null && !loading && (
                <button
                  onClick={handleCompress}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2"
                >
                  <Activity className="h-4 w-4" />
                  Compress PDF Locally
                </button>
              )}
            </div>

            {/* Live stats and outputs */}
            <div className="lg:col-span-6 space-y-6">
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

              {resultSize !== null && downloadBlobUrl && (
                <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-3xl space-y-5">
                  <div className="flex items-start gap-3">
                    <div className="p-1 text-emerald-600">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-emerald-950">Compression Successful!</h3>
                      <p className="text-sm text-emerald-700 mt-1">
                        Your file has been downscaled, compressed, and downloaded safely to your downloads folder.
                      </p>
                    </div>
                  </div>

                  {/* Sizing comparisons dashboard */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/70 border border-emerald-100 p-4 rounded-2xl">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Before</p>
                      <p className="text-lg font-extrabold text-slate-700 mt-2">{formatSize(file.size)}</p>
                    </div>
                    <div className="bg-white/70 border border-emerald-100 p-4 rounded-2xl relative overflow-hidden">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">After</p>
                      <p className="text-lg font-extrabold text-indigo-600 mt-2">{formatSize(resultSize)}</p>
                      
                      {getPercentageReduction() > 0 && (
                        <div className="absolute top-2 right-2 flex items-center gap-0.5 bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded text-[9px] font-black leading-none uppercase">
                          <TrendingDown className="h-2.5 w-2.5" />
                          -{getPercentageReduction()}%
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <a
                      href={downloadBlobUrl}
                      download={`${file.name.replace('.pdf', '')}_compressed.pdf`}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-100/50 flex items-center gap-2 transition-all"
                    >
                      <Download className="h-4 w-4" />
                      Download PDF again
                    </a>
                    <button
                      onClick={resetAll}
                      className="px-4 py-2.5 border border-emerald-200 text-emerald-800 hover:bg-emerald-100/30 rounded-xl text-sm font-semibold transition-all"
                    >
                      Compress another
                    </button>
                  </div>
                </div>
              )}

              {!loading && message && !resultSize && (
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
