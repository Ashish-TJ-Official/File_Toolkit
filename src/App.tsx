import React, { useState } from 'react';
import { Menu, ShieldCheck, Github, Heart } from 'lucide-react';
import Sidebar, { TOOLS } from './components/Sidebar';
import { ToolId } from './types';
import { motion, AnimatePresence } from 'motion/react';

// Tool Components
import OrganizePages from './components/tools/OrganizePages';
import MergePDFs from './components/tools/MergePDFs';
import SplitPDF from './components/tools/SplitPDF';
import ExtractRanges from './components/tools/ExtractRanges';
import CompressPDF from './components/tools/CompressPDF';
import WatermarkPDF from './components/tools/WatermarkPDF';
import TextExtractor from './components/tools/TextExtractor';
import ImageToPDF from './components/tools/ImageToPDF';
import PDFToImage from './components/tools/PDFToImage';
import ImageConverter from './components/tools/ImageConverter';

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId>('reorder-pages');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Render the currently active tool module
  const renderActiveToolComponent = () => {
    switch (activeTool) {
      case 'reorder-pages':
        return <OrganizePages />;
      case 'merge-pdfs':
        return <MergePDFs />;
      case 'split-pdf':
        return <SplitPDF />;
      case 'extract-ranges':
        return <ExtractRanges />;
      case 'compress-pdf':
        return <CompressPDF />;
      case 'watermark-pdf':
        return <WatermarkPDF />;
      case 'text-extractor':
        return <TextExtractor />;
      case 'image-to-pdf':
        return <ImageToPDF />;
      case 'pdf-to-image':
        return <PDFToImage />;
      case 'image-converter':
        return <ImageConverter />;
      default:
        return <OrganizePages />;
    }
  };

  const selectedToolMetadata = TOOLS.find((t) => t.id === activeTool);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Dynamic Top Privacy Header Banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-800 text-white px-4 py-2.5 flex items-center justify-between text-xs font-semibold gap-4 select-none relative z-50 shadow-sm">
        <div className="mx-auto flex items-center gap-2 text-center">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>
            <strong>Local Processing Enclosure:</strong> No file contents or metadata ever contact external networks. Everything executes in-browser.
          </span>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar Frame */}
        <Sidebar
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          mobileOpen={mobileSidebarOpen}
          setMobileOpen={setMobileSidebarOpen}
        />

        {/* Backdrop for mobile drawer toggle */}
        {mobileSidebarOpen && (
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-xs md:hidden"
          />
        )}

        {/* Core Main Display Screen Area */}
        <main className="flex-1 overflow-y-auto flex flex-col min-w-0">
          {/* Top Bar Navigation for Mobile */}
          <header className="md:hidden flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200 shrink-0">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="p-2 -ml-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl"
                aria-label="Open sidebar menu"
              >
                <Menu className="h-6 w-6" />
              </button>
              <h2 className="text-lg font-extrabold text-slate-950 truncate max-w-[200px]">
                {selectedToolMetadata?.title || 'File Toolkit'}
              </h2>
            </div>
            
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 font-mono bg-emerald-50 px-2 py-1 rounded">
              Local
            </span>
          </header>

          {/* Active Tool Board Wrapper */}
          <div className="flex-1 p-6 md:p-8 lg:p-10 max-w-7xl w-full mx-auto space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTool}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22, ease: 'easeInOut' }}
                className="bg-white border border-slate-200/70 p-6 md:p-8 rounded-3xl shadow-xs relative overflow-hidden"
              >
                {/* Background ambient light card visual accent */}
                <div className="absolute top-0 right-0 h-40 w-40 bg-indigo-50/20 rounded-full blur-3xl pointer-events-none select-none" />
                {renderActiveToolComponent()}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer of applet */}
          <footer className="py-6 px-8 border-t border-slate-200/60 text-slate-400 text-xs text-center flex flex-col sm:flex-row items-center justify-between gap-4 max-w-7xl w-full mx-auto">
            <div className="flex items-center gap-1.5 font-medium">
              <span>File Toolkit Suite</span>
              <span>•</span>
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                In-Memory Core Active
              </span>
            </div>
            
            <div className="flex items-center gap-1">
              <span>100% Client-Side Web App. Designed with</span>
              <Heart className="h-3 w-3 text-red-500 fill-red-500 mx-0.5" />
              <span>for total data privacy</span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
