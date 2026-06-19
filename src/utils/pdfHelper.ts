import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';

// Helper to reliably retrieve or dynamically load PDF.js from a robust CDN source
export async function getPdfJS(): Promise<any> {
  const globalWin = window as any;
  if (globalWin.pdfjsLib) {
    return globalWin.pdfjsLib;
  }

  return new Promise((resolve, reject) => {
    const id = 'pdfjs-script-cdn';
    let script = document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = id;
      script.src = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js';
      script.crossOrigin = 'anonymous';
      document.head.appendChild(script);
    }

    const interval = setInterval(() => {
      if (globalWin.pdfjsLib) {
        clearInterval(interval);
        const pdfjsLib = globalWin.pdfjsLib;
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        resolve(pdfjsLib);
      }
    }, 100);

    // Timeout after 12 seconds
    setTimeout(() => {
      clearInterval(interval);
      if (globalWin.pdfjsLib) {
        resolve(globalWin.pdfjsLib);
      } else {
        reject(new Error('Failed to load local PDF rendering engine. Please check your internet connection or reload.'));
      }
    }, 12000);
  });
}

// Helper to load and render PDF pages as thumbnails using CDN-loaded pdf.js
export async function generatePageThumbnails(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{
  id: string;
  originalIndex: number;
  currentIndex: number;
  rotation: number;
  thumbnailUrl: string;
  aspectRatio: number;
  deleted: boolean;
}[]> {
  const pdfjsLib = await getPdfJS();

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  
  if (onProgress) {
    loadingTask.onProgress = (progressData: { loaded: number; total: number }) => {
      if (progressData.total > 0) {
        onProgress(Math.round((progressData.loaded / progressData.total) * 40)); // up to 40% loading
      }
    };
  }

  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;
  const pageItems = [];

  for (let i = 1; i <= numPages; i++) {
    const page = await pdfDoc.getPage(i);
    
    // We want a standard width for thumbnail (e.g., 200px)
    const originalViewport = page.getViewport({ scale: 1.0 });
    const aspectRatio = originalViewport.width / originalViewport.height;
    
    // Standardize width to 200px or height to 280px depending on layout/aspect
    const scale = 200 / originalViewport.width;
    const viewport = page.getViewport({ scale });
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) continue;

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    await page.render(renderContext).promise;
    const thumbnailUrl = canvas.toDataURL('image/jpeg', 0.8);

    pageItems.push({
      id: `${file.name}-page-${i}-${Math.random().toString(36).substr(2, 9)}`,
      originalIndex: i - 1, // 0-based index
      currentIndex: i - 1,
      rotation: 0,
      thumbnailUrl,
      aspectRatio,
      deleted: false,
    });

    if (onProgress) {
      onProgress(40 + Math.round((i / numPages) * 60)); // 40% to 100% rendering page-by-page
    }
  }

  return pageItems;
}

// Reorders, deletes, and rotates pages in a PDF and returns the new PDF binary
export async function reorderAndRotatePDF(
  originalBuffer: ArrayBuffer,
  pages: { originalIndex: number; rotation: number; deleted: boolean }[]
): Promise<Uint8Array> {
  const srcPdfDoc = await PDFDocument.load(originalBuffer);
  const newPdfDoc = await PDFDocument.create();

  const activePages = pages.filter((p) => !p.deleted);
  
  if (activePages.length === 0) {
    throw new Error('You must include at least one page in the PDF.');
  }

  // Handle high numbers of page copies
  const indicesToCopy = activePages.map((p) => p.originalIndex);
  const copiedPages = await newPdfDoc.copyPages(srcPdfDoc, indicesToCopy);

  for (let i = 0; i < copiedPages.length; i++) {
    const copiedPage = copiedPages[i];
    const originalConfig = activePages[i];
    
    // Set custom rotation
    if (originalConfig.rotation % 360 !== 0) {
      copiedPage.setRotation(degrees(originalConfig.rotation));
    }
    
    newPdfDoc.addPage(copiedPage);
  }

  return await newPdfDoc.save();
}

// Merges multiple PDF ArrayBuffers together and returns a single PDF binary
export async function mergePDFs(buffers: ArrayBuffer[]): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();

  for (const buffer of buffers) {
    const pdfDoc = await PDFDocument.load(buffer);
    const pages = pdfDoc.getPages();
    const pageIndices = pages.map((_, i) => i);
    const copiedPages = await mergedPdf.copyPages(pdfDoc, pageIndices);
    
    for (const copiedPage of copiedPages) {
      mergedPdf.addPage(copiedPage);
    }
  }

  return await mergedPdf.save();
}

// Splits a PDF into separate byte files for each page
export async function splitPDF(
  originalBuffer: ArrayBuffer,
  onProgress?: (percent: number) => void
): Promise<{ filename: string; bytes: Uint8Array }[]> {
  const srcPdfDoc = await PDFDocument.load(originalBuffer);
  const numPages = srcPdfDoc.getPageCount();
  const splitResults = [];

  for (let i = 0; i < numPages; i++) {
    const singleDoc = await PDFDocument.create();
    const [copiedPage] = await singleDoc.copyPages(srcPdfDoc, [i]);
    singleDoc.addPage(copiedPage);
    
    const bytes = await singleDoc.save();
    splitResults.push({
      filename: `Page-${i + 1}.pdf`,
      bytes,
    });

    if (onProgress) {
      onProgress(Math.round(((i + 1) / numPages) * 100));
    }
  }

  return splitResults;
}

// Extracts ranges of pages (e.g. "1-3, 5, 8-10") from a PDF
export async function extractRanges(
  originalBuffer: ArrayBuffer,
  rangeString: string
): Promise<Uint8Array> {
  const srcPdfDoc = await PDFDocument.load(originalBuffer);
  const numPages = srcPdfDoc.getPageCount();
  const selectedIndices: number[] = [];

  // Parse ranges, e.g., "1-3, 5, 8-10" => index 0, 1, 2, 4, 7, 8, 9
  const blocks = rangeString.split(',');
  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    if (trimmed.includes('-')) {
      const [startStr, endStr] = trimmed.split('-');
      const start = parseInt(startStr.trim(), 10);
      const end = parseInt(endStr.trim(), 10);
      
      if (isNaN(start) || isNaN(end)) {
        throw new Error(`Invalid range format: "${trimmed}"`);
      }

      const left = Math.min(start, end);
      const right = Math.max(start, end);

      for (let p = left; p <= right; p++) {
        if (p >= 1 && p <= numPages) {
          selectedIndices.push(p - 1);
        }
      }
    } else {
      const pageIndexNum = parseInt(trimmed, 10);
      if (isNaN(pageIndexNum)) {
        throw new Error(`Invalid page format: "${trimmed}"`);
      }
      if (pageIndexNum >= 1 && pageIndexNum <= numPages) {
        selectedIndices.push(pageIndexNum - 1);
      }
    }
  }

  // Dedup indices
  const uniqueIndices = Array.from(new Set(selectedIndices)).sort((a, b) => a - b);

  if (uniqueIndices.length === 0) {
    throw new Error('Please specify valid page ranges within the page count of the document.');
  }

  const newPdfDoc = await PDFDocument.create();
  const copiedPages = await newPdfDoc.copyPages(srcPdfDoc, uniqueIndices);
  
  for (const page of copiedPages) {
    newPdfDoc.addPage(page);
  }

  return await newPdfDoc.save();
}

// Compress a PDF by canvas-downscaling the pages into compressed JPEGs and recreating the PDF
// This is exceptionally effective for heavy scanned PDFs and graphics-filled files!
export async function compressPDF(
  originalBuffer: ArrayBuffer,
  scale: number, // downscale ratio (e.g. 0.7 for 70% size dims)
  quality: number, // JPEG quality (e.g. 0.6)
  onProgress?: (percent: number) => void
): Promise<Uint8Array> {
  const pdfjsLib = await getPdfJS();

  const loadingTask = pdfjsLib.getDocument({ data: originalBuffer });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  const newPdfDoc = await PDFDocument.create();

  for (let i = 1; i <= numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale: scale * 2.0 }); // Use proper high res * scale
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) continue;

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    await page.render(renderContext).promise;
    
    // Compress as JPEG
    const compressedJpegUrl = canvas.toDataURL('image/jpeg', quality);
    const imageBytes = await fetch(compressedJpegUrl).then(res => res.arrayBuffer());

    // Embed in new PDF
    const embeddedImage = await newPdfDoc.embedJpg(imageBytes);
    const imagePage = newPdfDoc.addPage([viewport.width, viewport.height]);
    imagePage.drawImage(embeddedImage, {
      x: 0,
      y: 0,
      width: viewport.width,
      height: viewport.height,
    });

    if (onProgress) {
      onProgress(Math.round((i / numPages) * 100));
    }
  }

  return await newPdfDoc.save();
}

// Embed watermarks and/or page numbers
export async function addWatermarkAndNumbers(
  originalBuffer: ArrayBuffer,
  options: {
    pageNumbers: boolean;
    watermarkText: string;
    watermarkOpacity: number;
    watermarkFontSize: number;
    position: 'bottom-center' | 'bottom-right' | 'top-right' | 'center-overlay';
  }
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(originalBuffer);
  const pages = pdfDoc.getPages();
  const numPages = pages.length;

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  for (let i = 0; i < numPages; i++) {
    const page = pages[i];
    const { width, height } = page.getSize();

    // 1. Add Watermark Text
    if (options.watermarkText.trim()) {
      const fontSize = options.watermarkFontSize || 48;
      const opacity = options.watermarkOpacity;
      const text = options.watermarkText;

      // Draw watermark in designated position or center
      if (options.position === 'center-overlay') {
        const textWidth = boldFont.widthOfTextAtSize(text, fontSize);
        const textHeight = fontSize;
        
        // Draw diagonal rotated text in center of screen
        page.drawText(text, {
          x: width / 2 - textWidth / 2 + 50,
          y: height / 2 - textHeight / 2 - 50,
          size: fontSize,
          font: boldFont,
          color: rgb(0.6, 0.6, 0.6),
          opacity,
          rotate: degrees(45),
        });
      } else {
        const textWidth = font.widthOfTextAtSize(text, 14);
        // Put subtler watermark at top-right
        page.drawText(text, {
          x: width - textWidth - 25,
          y: height - 25,
          size: 14,
          font: font,
          color: rgb(0.5, 0.5, 0.5),
          opacity: Math.min(opacity * 1.5, 0.9), // make minor watermark slightly more visible
        });
      }
    }

    // 2. Add Page Numbers
    if (options.pageNumbers) {
      const pageText = `Page ${i + 1} of ${numPages}`;
      const sizeOfFont = 10;
      const pageNumWidth = font.widthOfTextAtSize(pageText, sizeOfFont);

      let x = width / 2 - pageNumWidth / 2; // Center default
      let y = 25;

      if (options.position === 'bottom-right') {
        x = width - pageNumWidth - 30;
      } else if (options.position === 'top-right') {
        x = width - pageNumWidth - 30;
        y = height - 25;
      }

      // Draw slight overlay rectangle at bottom to ensure readability if background is busy
      page.drawText(pageText, {
        x,
        y,
        size: sizeOfFont,
        font,
        color: rgb(0.2, 0.2, 0.3),
        opacity: 0.8,
      });
    }
  }

  return await pdfDoc.save();
}

// Extracts searchable text from loaded PDF pages
export async function extractTextFromPDF(
  originalBuffer: ArrayBuffer,
  onProgress?: (percent: number) => void
): Promise<string> {
  const pdfjsLib = await getPdfJS();

  const loadingTask = pdfjsLib.getDocument({ data: originalBuffer });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  let fullText = '';

  for (let i = 1; i <= numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ')
      // Clean up multiple consecutive spaces
      .replace(/\s+/g, ' ');

    fullText += `==================== PAGE ${i} ====================\n\n`;
    fullText += pageText.trim() ? pageText : '[Empty Page / Scanned Image Only]\n';
    fullText += '\n\n';

    if (onProgress) {
      onProgress(Math.round((i / numPages) * 100));
    }
  }

  return fullText.trim();
}
