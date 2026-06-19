import React, { useState } from 'react';
import { extractTextFromPDF } from '../../utils/pdfHelper';
import Dropzone from '../Dropzone';
import { 
  FileText, 
  Download, 
  AlertCircle, 
  CheckCircle2, 
  Copy, 
  Check 
} from 'lucide-react';

export default function TextExtractor() {
  const [file, setFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const handleFilesSelected = (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    setFile(selectedFiles[0]);
    setExtractedText('');
    setCopied(false);
    setMessage('');
  };

  const handleExtract = async () => {
    if (!file) return;

    setLoading(true);
    setProgress(0);
    setMessage('Scraping standard text records and sorting metadata maps dynamically...');

    try {
      const originalBuffer = await file.arrayBuffer();
      const text = await extractTextFromPDF(originalBuffer, (percent) => {
        setProgress(percent);
      });

      setExtractedText(text);
      setMessage('Text extraction complete!');
    } catch (error: any) {
      console.error(error);
      setMessage(`Extraction fail: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyToClipboard = async () => {
    if (!extractedText) return;
    try {
      await navigator.clipboard.writeText(extractedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  const handleDownloadText = () => {
    if (!extractedText || !file) return;
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${file.name.replace('.pdf', '')}_text_dump.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetAll = () => {
    setFile(null);
    setExtractedText('');
    setProgress(0);
    setMessage('');
    setCopied(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            PDF Text Extractor
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Extract plain Unicode strings from search-indexed PDFs and download as plain text (.TXT).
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
          id="text"
          onFilesSelected={handleFilesSelected}
          accept=".pdf"
          label="Drop search-indexed PDF document here"
          subLabel="Scans OCR layers if available, rendering plaintext layouts in milliseconds."
        />
      ) : (
        <div className="space-y-6">
          <div className="p-4 sm:p-5 bg-white border border-slate-200 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                <FileText className="h-6 w-6 stroke-[1.8]" />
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

            {!extractedText && !loading && (
              <button
                onClick={handleExtract}
                disabled={loading}
                className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-100 transition-all"
              >
                Start Crawling Text
              </button>
            )}
          </div>

          {/* Loader */}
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

          {!loading && message && !extractedText && (
            <div className="p-4 bg-amber-50 border border-amber-100 text-amber-800 rounded-2xl flex items-start gap-2 text-sm leading-relaxed">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {/* Finished layout with content */}
          {extractedText && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest px-1">
                  Extracted text output
                </span>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyToClipboard}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 text-slate-600 hover:text-slate-800 hover:bg-white bg-slate-50 rounded-lg text-xs font-bold transition-all"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Clipboard</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleDownloadText}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold shadow hover:bg-indigo-700 transition-all"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download plain .txt
                  </button>
                </div>
              </div>

              {/* Text Area inspection screen */}
              <div className="border border-slate-200 bg-slate-900 rounded-3xl p-5 shadow-inner">
                <pre className="text-xs text-green-400 font-mono overflow-auto max-h-[400px] leading-relaxed whitespace-pre-wrap select-text selection:bg-slate-700 selection:text-green-200">
                  {extractedText}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
