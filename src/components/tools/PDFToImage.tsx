import React, { useState } from 'react';
import JSZip from 'jszip';
import Dropzone from '../Dropzone';
import { getPdfJS } from '../../utils/pdfHelper';
import { 
  Images, 
  Download, 
  AlertCircle, 
  CheckCircle2, 
  FileArchive, 
  Sliders 
} from 'lucide-react';

export default function PDFToImage() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [scale, setScale] = useState(1.5); // default 1.5x resolution multiplier
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [pagesCount, setPagesCount] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [zipBlobUrl, setZipBlobUrl] = useState<string | null>(null);

  const handleFilesSelected = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    const selected = selectedFiles[0];
    setFile(selected);
    setIsCompleted(false);
    setZipBlobUrl(null);
    setMessage('');

    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = await selected.arrayBuffer();
      const pdfDoc = await PDFDocument.load(bytes);
      setPagesCount(pdfDoc.getPageCount());
    } catch (e) {
      console.error(e);
      setPagesCount(0);
    }
  };

  const handleConvert = async () => {
    if (!file) return;

    setLoading(true);
    setProgress(0);
    setMessage('Accessing PDF engine and initializing page layers...');

    try {
      const pdfjsLib = await getPdfJS();

      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdfDoc = await loadingTask.promise;
      const numPages = pdfDoc.numPages;

      const zip = new JSZip();
      const extension = format === 'image/jpeg' ? 'jpg' : 'png';

      for (let i = 1; i <= numPages; i++) {
        setMessage(`Rendering page ${i} of ${numPages} as high-res canvas...`);
        const page = await pdfDoc.getPage(i);
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) continue;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        // If JPEG, fill white background to avoid transparent grids blacking out
        if (format === 'image/jpeg') {
          context.fillStyle = '#FFFFFF';
          context.fillRect(0, 0, canvas.width, canvas.height);
        }

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        await page.render(renderContext).promise;

        // Exposing data URL
        const dataUrl = canvas.toDataURL(format, format === 'image/jpeg' ? 0.88 : undefined);
        const imageBytes = await fetch(dataUrl).then((r) => r.arrayBuffer());

        zip.file(`Page_${i}.${extension}`, imageBytes);
        setProgress(Math.round((i / numPages) * 80)); // up to 80% rendering
      }

      setMessage('Compressing rendered raster sequences into ZIP file...');
      const completedZip = await zip.generateAsync({ type: 'blob' }, (metadata) => {
        setProgress(Math.round(80 + metadata.percent * 0.2)); // scales 80% to 100%
      });

      const url = URL.createObjectURL(completedZip);
      setZipBlobUrl(url);
      setIsCompleted(true);
      setProgress(100);

      const link = document.createElement('a');
      link.href = url;
      link.download = `${file.name.replace('.pdf', '')}_images_pack.zip`;
      link.click();

      setMessage('All pages converted and downloaded in ZIP collection!');
    } catch (error: any) {
      console.error(error);
      setMessage(`Operation failed: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setPagesCount(0);
    setProgress(0);
    setMessage('');
    setIsCompleted(false);
    if (zipBlobUrl) {
      URL.revokeObjectURL(zipBlobUrl);
      setZipBlobUrl(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            PDF to Image (JPEG / PNG) Pack
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Convert any PDF document pages into high-resolution standalone image files compiled in a ZIP archive.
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
          id="pdf2img"
          onFilesSelected={handleFilesSelected}
          accept=".pdf"
          label="Upload PDF document to convert to images"
          subLabel="DPI scaling and rendering are computed strictly locally on your graphic device."
        />
      ) : (
        <div className="space-y-6">
          <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <Images className="h-6 w-6 stroke-[1.8]" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 truncate max-w-sm sm:max-w-md">
                  {file.name}
                </p>
                <p className="text-xs text-slate-400 mt-1 font-semibold flex items-center gap-2">
                  <span>{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
                  <span>•</span>
                  <span>{pagesCount} total pages available</span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Control Panel */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-3xl p-6 space-y-6 shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-2">
                <Sliders className="h-4.5 w-4.5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Rasterization Options</h3>
              </div>

              {/* Format selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest leading-none">Output Format</label>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    onClick={() => setFormat('image/jpeg')}
                    disabled={loading || isCompleted}
                    className={`py-3.5 px-4 font-bold text-sm rounded-xl border text-center transition-all ${
                      format === 'image/jpeg'
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    JPEG (.jpg)
                    <span className="block text-[10px] font-medium text-slate-400 mt-0.5">Slightly compressed, small size</span>
                  </button>
                  <button
                    onClick={() => setFormat('image/png')}
                    disabled={loading || isCompleted}
                    className={`py-3.5 px-4 font-bold text-sm rounded-xl border text-center transition-all ${
                      format === 'image/png'
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    PNG (.png)
                    <span className="block text-[10px] font-medium text-slate-400 mt-0.5">Lossless format, ideal for diagrams</span>
                  </button>
                </div>
              </div>

              {/* Resolution selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest leading-none">DPI Scale (Dimension Multiplier)</label>
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {[
                    { val: 1.0, name: 'Normal', note: 'Standard monitor size' },
                    { val: 1.5, name: 'High', note: 'HD retina clear' },
                    { val: 2.0, name: 'Ultra HD', note: 'Crisp print ready' }
                  ].map((item) => (
                    <button
                      key={item.val}
                      onClick={() => setScale(item.val)}
                      disabled={loading || isCompleted}
                      className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center justify-between min-h-[75px] ${
                        scale === item.val
                          ? 'border-indigo-600 bg-indigo-50/50 text-indigo-800 font-bold'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="text-xs font-extrabold">{item.name} ({item.val}x)</span>
                      <span className="text-[9px] text-slate-400 leading-tight mt-1">{item.note}</span>
                    </button>
                  ))}
                </div>
              </div>

              {!isCompleted && (
                <button
                  onClick={handleConvert}
                  disabled={loading}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Render & Package ZIP
                </button>
              )}
            </div>

            {/* Results output */}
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

              {isCompleted && zipBlobUrl && (
                <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-3xl space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="p-1 text-emerald-600">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-emerald-950">Pages Flattened successfully!</h3>
                      <p className="text-sm text-emerald-700 mt-1">
                        We loaded and rendered {pagesCount} PDF pages, then packed them inside your downloaded .ZIP.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <a
                      href={zipBlobUrl}
                      download={`${file.name.replace('.pdf', '')}_rendered_images.zip`}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-100/50 flex items-center gap-2 transition-all"
                    >
                      <FileArchive className="h-4 w-4" />
                      Download ZIP Archive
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
