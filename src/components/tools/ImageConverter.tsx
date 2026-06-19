import React, { useState, useEffect } from 'react';
import { convertImageFormat } from '../../utils/imageHelper';
import Dropzone from '../Dropzone';
import { 
  RefreshCw, 
  Download, 
  AlertCircle, 
  CheckCircle2, 
  Image as ImageIcon 
} from 'lucide-react';

export default function ImageConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [scale, setScale] = useState(1.0); // 100% scale
  const [quality, setQuality] = useState(0.85); // 85% quality
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  
  const [originalDims, setOriginalDims] = useState<{ w: number; h: number } | null>(null);
  const [previewData, setPreviewData] = useState<{ dataUrl: string; filename: string; blob: Blob } | null>(null);

  // Load selected image file
  const handleFilesSelected = (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    const selected = selectedFiles[0];
    setFile(selected);
    setPreviewData(null);
    setMessage('');
    
    // Read dimensions
    const img = new Image();
    img.onload = () => {
      setOriginalDims({ w: img.width, h: img.height });
    };
    img.src = URL.createObjectURL(selected);
  };

  // Run dynamic preview generation on slider/format updates
  useEffect(() => {
    if (!file) return;

    const generatePreview = async () => {
      try {
        const result = await convertImageFormat(file, format, scale, quality);
        setPreviewData(result);
        setMessage('');
      } catch (err: any) {
        console.error(err);
        setMessage(`Failed to generate live preview canvas: ${err.message || err}`);
      }
    };

    const timer = setTimeout(() => {
      generatePreview();
    }, 250); // Debounce preview canvas generations for performance

    return () => clearTimeout(timer);
  }, [file, format, scale, quality]);

  const handleDownload = () => {
    if (!previewData) return;
    
    const link = document.createElement('a');
    link.href = previewData.dataUrl;
    link.download = previewData.filename;
    link.click();
  };

  const resetAll = () => {
    setFile(null);
    setOriginalDims(null);
    setPreviewData(null);
    setMessage('');
    setScale(1.0);
    setQuality(0.85);
  };

  const formatSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / 1024).toFixed(0)} KB`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Image Converter & Resizer
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Reformat images (JPEG, PNG, WebP) and adjust dimensions or quality ratios locally.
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
          id="imgconvert"
          onFilesSelected={handleFilesSelected}
          accept="image/*"
          label="Upload image file to scale or convert"
          subLabel="Your images never leave your browser. Perfect for resizing high-resolution photos."
        />
      ) : (
        <div className="space-y-6">
          <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <ImageIcon className="h-6 w-6 stroke-[1.8]" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 truncate max-w-sm sm:max-w-md">
                  {file.name}
                </p>
                <p className="text-xs text-slate-400 mt-1 font-semibold flex items-center gap-2">
                  <span>Size: {formatSize(file.size)}</span>
                  {originalDims && (
                    <>
                      <span>•</span>
                      <span>Dims: {originalDims.w} x {originalDims.h}px</span>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Setting controller */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2">Converter Configuration</h3>

              {/* Target Format */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest leading-none">Target Format</label>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[
                    { id: 'image/jpeg', name: 'JPEG', ext: '.jpg' },
                    { id: 'image/png', name: 'PNG', ext: '.png' },
                    { id: 'image/webp', name: 'WebP', ext: '.webp' }
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setFormat(item.id as any)}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        format === item.id
                          ? 'border-indigo-600 bg-indigo-50/50 text-indigo-800 font-bold'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="text-xs">{item.name}</span>
                      <span className="block text-[9px] text-slate-400 font-medium font-mono mt-0.5">{item.ext}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Resize Scale */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs text-slate-500 font-semibold">
                  <span className="font-bold text-slate-700">Resize Dimension Sizing</span>
                  <span className="font-mono bg-indigo-50 text-indigo-600 px-2 rounded font-extrabold">{Math.round(scale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={scale}
                  onChange={(e) => setScale(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                {originalDims && scale < 1 && (
                  <p className="text-[10px] text-indigo-600 font-mono mt-0.5 leading-none">
                    Target Dimensions: {Math.round(originalDims.w * scale)} x {Math.round(originalDims.h * scale)} px
                  </p>
                )}
              </div>

              {/* Quality control (only if not lossless PNG) */}
              {format !== 'image/png' && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs text-slate-500 font-semibold">
                    <span className="font-bold text-slate-700">Compression Quality</span>
                    <span className="font-mono bg-indigo-50 text-indigo-600 px-2 rounded font-extrabold">{Math.round(quality * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.10"
                    max="1.0"
                    step="0.05"
                    value={quality}
                    onChange={(e) => setQuality(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <p className="text-[10px] text-slate-400 leading-normal">
                    Reduces raster space density. WebP yields spectacular results around 70%.
                  </p>
                </div>
              )}

              {previewData && (
                <button
                  onClick={handleDownload}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Download Converted Image
                </button>
              )}
            </div>

            {/* Preview & stats segment */}
            <div className="lg:col-span-6 space-y-6">
              {message && (
                <div className="p-4 bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl flex items-start gap-2 text-sm leading-relaxed">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              {previewData && (
                <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-5 shadow-sm">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest block leading-none select-none">Live Conversion Preview</span>
                  
                  {/* Container for image */}
                  <div className="flex items-center justify-center p-3 rounded-2xl bg-slate-50 border min-h-[170px] max-h-[300px] overflow-hidden">
                    <img
                      src={previewData.dataUrl}
                      alt="Live converter layout preview"
                      referrerPolicy="no-referrer"
                      className="max-h-[250px] object-contain shadow rounded"
                    />
                  </div>

                  {/* Comparisons Panel */}
                  <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl">
                    <p className="text-xs font-bold text-indigo-950 flex items-center gap-1.5 leading-none">
                      <CheckCircle2 className="h-4.5 w-4.5 text-indigo-600" />
                      Ready to Download
                    </p>
                    
                    <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-indigo-100/45 text-xs text-slate-600">
                      <div>
                        <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wide">Original Spacing</p>
                        <p className="font-extrabold text-slate-700 mt-1">{formatSize(file.size)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400 font-bold uppercase text-[9px] tracking-wide">Output Spacing</p>
                        <p className="font-extrabold text-indigo-600 mt-1">{formatSize(previewData.blob.size)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
