import React, { useState } from 'react';
import JSZip from 'jszip';
import { splitPDF } from '../../utils/pdfHelper';
import Dropzone from '../Dropzone';
import { 
  Scissors, 
  Download, 
  AlertCircle, 
  FileArchive, 
  CheckCircle2 
} from 'lucide-react';

export default function SplitPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  const [zipBlobUrl, setZipBlobUrl] = useState<string | null>(null);
  const [pagesCount, setPagesCount] = useState(0);

  const handleFilesSelected = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    const selected = selectedFiles[0];
    setFile(selected);
    setIsCompleted(false);
    setZipBlobUrl(null);
    setMessage('');
    
    // Quick load pages count using pdf-lib or load buffer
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

  const handleSplit = async () => {
    if (!file) return;

    setLoading(true);
    setProgress(10);
    setMessage('Splitting document structures into individual vectors...');

    try {
      const originalBuffer = await file.arrayBuffer();
      const splitResults = await splitPDF(originalBuffer, (percent) => {
        setProgress(Math.round(10 + percent * 0.7)); // up to 80% split
      });

      setMessage('Archiving multi-file packages into compressed JSZip folder...');
      const zip = new JSZip();

      for (let i = 0; i < splitResults.length; i++) {
        const item = splitResults[i];
        zip.file(item.filename, item.bytes);
      }

      setProgress(90);
      const outputZipBlob = await zip.generateAsync({ type: 'blob' }, (metadata) => {
        // dynamic compression progress mapping 80% to 100%
        setProgress(Math.round(80 + metadata.percent * 0.2));
      });

      const url = URL.createObjectURL(outputZipBlob);
      setZipBlobUrl(url);
      setIsCompleted(true);
      setProgress(100);

      // Programmatic trigger
      const link = document.createElement('a');
      link.href = url;
      link.download = `${file.name.replace('.pdf', '')}_individual_pages.zip`;
      link.click();

      setMessage('Pages extracted, compressed, and downloaded successfully!');
    } catch (error: any) {
      console.error(error);
      setMessage(`Extraction collapsed: ${error.message || error}`);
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
            Split PDF Pages
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Separate document pages into standalone single-page PDFs, wrapped inside a .ZIP archive.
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
          id="splitter"
          onFilesSelected={handleFilesSelected}
          accept=".pdf"
          label="Choose PDF document to split page-by-page"
          subLabel="Split pages occur perfectly locally. Your data is isolated in local device variables."
        />
      ) : (
        <div className="space-y-6">
          <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl font-bold font-mono text-sm uppercase">
                Split
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 truncate max-w-sm sm:max-w-md">
                  {file.name}
                </p>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB • {pagesCount > 0 ? `${pagesCount} pages waiting to split` : 'Evaluating size'}
                </p>
              </div>
            </div>

            {!isCompleted && (
              <button
                onClick={handleSplit}
                disabled={loading}
                className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 disabled:opacity-50"
              >
                <Scissors className="h-4 w-4" />
                Split PDF Now
              </button>
            )}
          </div>

          {/* Progress indicators */}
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
                  <h3 className="text-base font-bold text-emerald-950">Extraction Finished!</h3>
                  <p className="text-sm text-emerald-700 mt-1">
                    Your document has been sliced into {pagesCount} individual files and archived inside a local ZIP container.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <a
                  href={zipBlobUrl}
                  download={`${file.name.replace('.pdf', '')}_split_pages.zip`}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-100/50 flex items-center gap-2 transition-all"
                >
                  <FileArchive className="h-4 w-4" />
                  Download ZIP File again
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
      )}
    </div>
  );
}
