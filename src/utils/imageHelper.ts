import { PDFDocument } from 'pdf-lib';

// Converts any image File into another format, with optional scale rendering and quality adjustment
export async function convertImageFormat(
  file: File,
  format: 'image/jpeg' | 'image/png' | 'image/webp',
  scale: number = 1.0,
  quality: number = 0.9
): Promise<{ dataUrl: string; filename: string; blob: Blob }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context is not available.'));
          return;
        }

        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        canvas.width = targetWidth;
        canvas.height = targetHeight;

        // If converting to JPEG, draw white background as JPEGs are opaque
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Blob creation failed.'));
              return;
            }

            const dataUrl = canvas.toDataURL(format, quality);
            
            // Generate friendly new filename
            let ext = 'jpg';
            if (format === 'image/png') ext = 'png';
            if (format === 'image/webp') ext = 'webp';

            // Strip current extension
            const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
            const filename = `${baseName}_converted.${ext}`;

            resolve({ dataUrl, filename, blob });
          },
          format,
          format === 'image/png' ? undefined : quality
        );
      };
      img.onerror = () => reject(new Error('Failed to load image layout.'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('FileReader failed to process image.'));
    reader.readAsDataURL(file);
  });
}

// Converts multiple images to a PDF file using pdf-lib
export async function convertImagesToPDF(
  images: File[],
  scale: number = 1.0,
  quality: number = 0.85,
  onProgress?: (percent: number) => void
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const totalCount = images.length;

  for (let i = 0; i < totalCount; i++) {
    const imageFile = images[i];
    
    // First, convert the image to plain JPEG byte arrays via canvas to normalize WebP, HEIC, PNG sizes
    const conversionResult = await convertImageFormat(imageFile, 'image/jpeg', scale, quality);
    const arrayBuffer = await conversionResult.blob.arrayBuffer();
    
    // Embed JPG
    const embeddedImage = await pdfDoc.embedJpg(arrayBuffer);
    const imgWidth = embeddedImage.width;
    const imgHeight = embeddedImage.height;

    // Add page with same dimension as image to prevent clipping or unnecessary stretching
    const page = pdfDoc.addPage([imgWidth, imgHeight]);
    page.drawImage(embeddedImage, {
      x: 0,
      y: 0,
      width: imgWidth,
      height: imgHeight,
    });

    if (onProgress) {
      onProgress(Math.round(((i + 1) / totalCount) * 100));
    }
  }

  return await pdfDoc.save();
}
