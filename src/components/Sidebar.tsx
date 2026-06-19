import React from 'react';
import {
  FileText,
  Merge,
  Scissors,
  Layers,
  FileDown,
  Compass,
  FileEdit,
  Image as ImageIcon,
  Images,
  RefreshCw,
  Sparkles,
  ShieldAlert,
  Menu,
  X
} from 'lucide-react';
import { ToolId, ToolInfo } from '../types';

interface SidebarProps {
  activeTool: ToolId;
  setActiveTool: (tool: ToolId) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const TOOLS: ToolInfo[] = [
  {
    id: 'reorder-pages',
    title: 'Organize & Rotate Pages',
    category: 'pdf',
    description: 'Reorder, rotate, or delete specific pages visually.',
    icon: 'Layers'
  },
  {
    id: 'merge-pdfs',
    title: 'Merge Multiple PDFs',
    category: 'pdf',
    description: 'Combine multiple PDF documents into one single file.',
    icon: 'Merge'
  },
  {
    id: 'split-pdf',
    title: 'Split PDF into Pages',
    category: 'pdf',
    description: 'Split each page into individual PDFs packed in a ZIP.',
    icon: 'Scissors'
  },
  {
    id: 'extract-ranges',
    title: 'Extract Page Ranges',
    category: 'pdf',
    description: 'Extract specific pages like "1-3, 5" into a new PDF.',
    icon: 'FileDown'
  },
  {
    id: 'compress-pdf',
    title: 'Compress PDF File',
    category: 'pdf',
    description: 'Reduce file size using canvas high-efficiency downsampling.',
    icon: 'Compass'
  },
  {
    id: 'watermark-pdf',
    title: 'Page Numbers & Watermark',
    category: 'pdf',
    description: 'Add translucent watermarks and footer page counters.',
    icon: 'FileEdit'
  },
  {
    id: 'text-extractor',
    title: 'PDF Text Extractor',
    category: 'pdf',
    description: 'Extract and download searchable plain text directly.',
    icon: 'FileText'
  },
  {
    id: 'image-to-pdf',
    title: 'JPEG/PNG to PDF',
    category: 'image',
    description: 'Convert and merge multi-type images into a single PDF.',
    icon: 'ImageIcon'
  },
  {
    id: 'pdf-to-image',
    title: 'PDF Pages to JPEG/PNG',
    category: 'image',
    description: 'Extract pages of a PDF into high-res downloadable images.',
    icon: 'Images'
  },
  {
    id: 'image-converter',
    title: 'Image Converter & Compressor',
    category: 'image',
    description: 'Reformat (PNG/JPEG/WebP) and compress dimension/quality.',
    icon: 'RefreshCw'
  }
];

const IconMap: Record<string, React.ComponentType<any>> = {
  FileText,
  Merge,
  Scissors,
  Layers,
  FileDown,
  Compass,
  FileEdit,
  ImageIcon,
  Images,
  RefreshCw
};

export default function Sidebar({
  activeTool,
  setActiveTool,
  mobileOpen,
  setMobileOpen
}: SidebarProps) {
  const pdfTools = TOOLS.filter((t) => t.category === 'pdf');
  const imageTools = TOOLS.filter((t) => t.category === 'image');

  const renderToolButton = (tool: ToolInfo) => {
    const IconComponent = IconMap[tool.icon] || FileText;
    const isActive = activeTool === tool.id;

    return (
      <button
        key={tool.id}
        id={`btn-tool-${tool.id}`}
        onClick={() => {
          setActiveTool(tool.id);
          setMobileOpen(false); // Close mobile drawer on selection
        }}
        className={`w-full flex items-start gap-3 p-3 rounded-xl transition-all duration-200 text-left group ${
          isActive
            ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100 dark:shadow-none'
            : 'hover:bg-slate-100 text-slate-700 hover:text-slate-950 font-normal'
        }`}
      >
        <span
          className={`p-2 rounded-lg transition-colors ${
            isActive ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200 group-hover:text-indigo-600'
          }`}
        >
          <IconComponent className="h-5 w-5" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">{tool.title}</p>
          <p
            className={`text-xs mt-0.5 leading-snug truncate ${
              isActive ? 'text-indigo-200' : 'text-slate-400 group-hover:text-slate-500'
            }`}
          >
            {tool.description}
          </p>
        </div>
      </button>
    );
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-80 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-300 md:translate-x-0 md:static ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Sidebar Header */}
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
            <Sparkles className="h-6 w-6 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
              File Toolkit
            </h1>
            <span className="text-[10px] uppercase tracking-wider text-indigo-600 font-extrabold font-mono bg-indigo-50 px-1.5 py-0.5 rounded">
              v1.0 • Client-side
            </span>
          </div>
        </div>

        {/* Close button on mobile */}
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Sidebar Navigation */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* PDF Group */}
        <div>
          <span className="px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400 block mb-3 font-mono">
            PDF Utilities
          </span>
          <div className="space-y-1">{pdfTools.map(renderToolButton)}</div>
        </div>

        {/* Imaging Group */}
        <div>
          <span className="px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400 block mb-3 font-mono">
            Image Utilities
          </span>
          <div className="space-y-1">{imageTools.map(renderToolButton)}</div>
        </div>
      </div>

      {/* Info Panel: Files will never leave */}
      <div className="p-4 m-4 bg-emerald-50 rounded-2xl border border-emerald-100">
        <div className="flex gap-3">
          <div className="p-1 text-emerald-600 shrink-0">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-emerald-800 leading-tight">
              100% Secure & Private
            </p>
            <p className="text-[11px] text-emerald-600 leading-relaxed mt-1">
              Your files are processed strictly inside your browser. No data is uploaded to any server.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
