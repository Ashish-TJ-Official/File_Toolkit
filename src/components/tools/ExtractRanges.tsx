import React, { useState } from 'react';
import { extractRanges } from '../../utils/pdfHelper';
import Dropzone from '../Dropzone';
import { 
  FileDown, 
  Download, 
  AlertCircle, 
  Layers, 
  CheckCircle2, 
  HelpCircle 
} from 'lucide-react';

export default function ExtractRanges() {
  const [file, setFile] = useState<File | null>(null);
  const [rangeInput, setRangeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [pagesCount, setPagesCount] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [downloadBlobUrl, setDownloadBlobUrl] = useState<string | null>(null);

  const handleFilesSelected = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    const selected = selectedFiles[0];
    setFile(selected);
    setIsCompleted(false);
    setDownloadBlobUrl(null);
    setMessage('');
    setRangeInput('');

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

  const handleExtract = async () => {
    if (!file) return;
    if (!rangeInput.trim()) {
      setMessage('Please enter a page range string (e.g. "1-3, 5").');
      return;
    }

    setLoading(true);
    setMessage('Extracting selected vector nodes from document scope...');

    try {
      const originalBuffer = await file.arrayBuffer();
      const extractedBytes = await extractRanges(originalBuffer, rangeInput);

      const blob = new Blob([extractedBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setDownloadBlobUrl(url);
      setIsCompleted(true);

      const link = document.createElement('a');
      link.href = url;
      link.download = `${file.name.replace('.pdf', '')}_extracted.pdf`;
      link.click();

      setMessage('Pages extracted successfully!');
    } catch (error: any) {
      console.error(error);
      setMessage(`Extraction failed: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setPagesCount(0);
    setRangeInput('');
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
            Extract Page Ranges
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Specify page coordinates to export selected slices into a fresh, standalone PDF document.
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
          id="ranger"
          onFilesSelected={handleFilesSelected}
          accept=".pdf"
          label="Drop PDF file here to extract ranges"
          subLabel="Your page ranges are parsed inside memory buffers securely."
        />
      ) : (
        <div className="space-y-6">
          <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl font-bold text-xs">
                Range
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 truncate max-w-sm sm:max-w-md">
                  {file.name}
                </p>
                <p className="text-xs text-slate-500 mt-1 font-medium flex items-center gap-2">
                  <span>{(file.size / (1024 * 1024)).toFixed(2)} MB</span>
                  <span>•</span>
                  <span className="font-semibold text-slate-600 bg-slate-100 px-2.0 py-0.5 rounded">
                    {pagesCount} total pages
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="max-w-xl space-y-4">
            {/* Input card for coordinates */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4 shadow-sm">
              <div>
                <label 
                  htmlFor="range-input" 
                  className="block text-sm font-bold text-slate-800 mb-1"
                >
                  Page Range Specification
                </label>
                <input
                  id="range-input"
                  type="text"
                  placeholder="e.g. 1-3, 5, 8-10"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  disabled={loading || isCompleted}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono"
                />
              </div>

              {/* Range instruction tips */}
              <div className="p-3.5 bg-slate-50 rounded-2xl flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
                <HelpCircle className="h-4.5 w-4.5 text-indigo-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-slate-700">How to define range sequences:</p>
                  <p>• Use numbers separated by commas for single pages: <code className="font-mono bg-white border px-1 rounded">1, 4, 7</code></p>
                  <p>• Use hyphens for continuous page bands: <code className="font-mono bg-white border px-1 rounded">2-5</code> (includes 2, 3, 4, and 5)</p>
                  <p>• Mix schemas dynamically: <code className="font-mono bg-white border px-1 rounded">1, 3-5, 8, 10-12</code></p>
                </div>
              </div>

              {!isCompleted && (
                <button
                  onClick={handleExtract}
                  disabled={loading || !rangeInput.trim()}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2"
                >
                  <FileDown className="h-4 w-4" />
                  Extract & Download PDF
                </button>
              )}
            </div>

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
                    <h3 className="text-base font-bold text-emerald-950">Extraction Complete!</h3>
                    <p className="text-sm text-emerald-700 mt-1">
                      The range <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-100">{rangeInput}</code> has been extracted into your new PDF file.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <a
                    href={downloadBlobUrl}
                    download={`${file.name.replace('.pdf', '')}_extracted_pages.pdf`}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-100/50 flex items-center gap-2 transition-all"
                  >
                    <Download className="h-4 w-4" />
                    Download Extracted PDF
                  </a>
                  <button
                    onClick={resetAll}
                    className="px-4 py-2.5 border border-emerald-200 text-emerald-800 hover:bg-emerald-100/30 rounded-xl text-sm font-semibold transition-all"
                  >
                    Extract another range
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
      )}
    </div>
  );
}
