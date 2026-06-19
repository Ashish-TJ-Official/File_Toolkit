import React, { useState } from 'react';
import { convertImagesToPDF } from '../../utils/imageHelper';
import Dropzone from '../Dropzone';
import { 
  Image as ImageIcon, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Download, 
  AlertCircle,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface QueuedImage {
  id: string;
  file: File;
  name: string;
  size: number;
  previewUrl: string;
}

export default function ImageToPDF() {
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [scale, setScale] = useState(0.85); // default downscaling
  const [quality, setQuality] = useState(0.80); // default JPEG quality
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');

  const handleFilesSelected = (selectedFiles: File[]) => {
    const parsedImages: QueuedImage[] = selectedFiles.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      file,
      name: file.name,
      size: file.size,
      previewUrl: URL.createObjectURL(file),
    }));

    setImages((prev) => [...prev, ...parsedImages]);
    setMessage('');
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= images.length) return;

    const updated = [...images];
    const [movedItem] = updated.splice(index, 1);
    updated.splice(targetIdx, 0, movedItem);
    setImages(updated);
  };

  const handleRemove = (index: number) => {
    const removedItem = images[index];
    if (removedItem.previewUrl) {
      URL.revokeObjectURL(removedItem.previewUrl);
    }
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCompile = async () => {
    if (images.length === 0) {
      setMessage('Please queue at least one photo or asset item.');
      return;
    }

    setLoading(true);
    setProgress(10);
    setMessage('Flattening pixels and compressing images into PDF structures...');

    try {
      const files = images.map((img) => img.file);
      const pdfBytes = await convertImagesToPDF(files, scale, quality, (p) => {
        setProgress(Math.round(10 + p * 0.9)); // scales 10% to 100%
      });

      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Images_Converted_${Date.now().toString().slice(-6)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);

      setMessage('PDF generated and downloaded successfully!');
    } catch (error: any) {
      console.error(error);
      setMessage(`Conversion collapsed: ${error.message || error}`);
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  const clearQueue = () => {
    images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    setImages([]);
    setProgress(0);
    setMessage('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            JPEG / PNG to PDF Converter
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Convert WebP, PNG, SVG, and JPEG graphics into individual pages of a structured PDF locally.
          </p>
        </div>
        {images.length > 0 && (
          <button
            onClick={clearQueue}
            className="px-4 py-2 border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-xl text-sm font-semibold transition-all"
          >
            Clear Queue
          </button>
        )}
      </div>

      <Dropzone
        id="image2pdf"
        onFilesSelected={handleFilesSelected}
        accept="image/*"
        multiple={true}
        label="Select single or multiple images to compile into PDF"
        subLabel="SVG, WebP, PNG, JPEG, and BMP formats. Converted completely in client storage."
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

      {images.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Images queue segment */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
              <span>Selected Images ({images.length})</span>
              <span>Sequence Order</span>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden divide-y divide-slate-100 shadow-sm">
              <AnimatePresence initial={false}>
                {images.map((img, index) => (
                  <motion.div
                    key={img.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    transition={{ duration: 0.2 }}
                    className="p-3 sm:p-4 flex items-center justify-between gap-4 bg-white hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="h-14 w-14 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                        <img 
                          src={img.previewUrl} 
                          alt="Thumbnail preview"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate pr-3">{img.name}</p>
                        <p className="text-xs text-slate-400 mt-1 font-semibold flex items-center gap-2">
                          <span>{(img.size / 1024).toFixed(0)} KB</span>
                          <span>•</span>
                          <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono">
                            Page {index + 1}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        disabled={index === 0}
                        onClick={() => handleMove(index, 'up')}
                        className="p-1.5 hover:bg-slate-100 hover:text-slate-800 text-slate-400 rounded-lg transition-colors disabled:opacity-25"
                        title="Move Page Up"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        disabled={index === images.length - 1}
                        onClick={() => handleMove(index, 'down')}
                        className="p-1.5 hover:bg-slate-100 hover:text-slate-800 text-slate-400 rounded-lg transition-colors disabled:opacity-25"
                        title="Move Page Down"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <div className="w-px h-6 bg-slate-200 mx-1" />
                      <button
                        onClick={() => handleRemove(index)}
                        className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                        title="Remove Image"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {/* Sizing & Compiling stage segment */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Output Parameters</h3>

            {/* Resize Slider */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-500 font-semibold">
                <span className="font-bold text-slate-700">Resolution Sizing Scale</span>
                <span className="font-mono bg-indigo-50 text-indigo-600 px-2 rounded font-extrabold">{Math.round(scale * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.4"
                max="1.0"
                step="0.05"
                value={scale}
                onChange={(e) => setScale(parseFloat(e.target.value))}
                disabled={loading}
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <p className="text-[10px] text-slate-400 leading-normal">
                Scales image dimension inside PDF pages. Downscaling reduces heavy photo storage requirements.
              </p>
            </div>

            {/* Quality Slider */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-500 font-semibold">
                <span className="font-bold text-slate-700">JPEG Compression Quality</span>
                <span className="font-mono bg-indigo-50 text-indigo-600 px-2 rounded font-extrabold">{Math.round(quality * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                disabled={loading}
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <p className="text-[10px] text-slate-400 leading-normal">
                High-efficiency JPEG quality limit applied. Rescales heavy RAW/PNG textures securely.
              </p>
            </div>

            <button
              onClick={handleCompile}
              disabled={loading || images.length === 0}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Compile PDF File
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
