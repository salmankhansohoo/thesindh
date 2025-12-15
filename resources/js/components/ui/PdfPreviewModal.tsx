import React, { useEffect, useRef, useState } from 'react';
import Modal from '@/components/ui/Modal';
import { Button } from '@/components/ui/button';
import { Download, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Loader2 } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
// @ts-expect-error: No types for worker entry
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.entry';
import 'pdfjs-dist/web/pdf_viewer.css';

// Set workerSrc for PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface PdfPreviewModalProps {
  url: string;
  isOpen: boolean;
  onClose: () => void;
  fileName?: string;
}

const ZOOM_STEP = 0.2;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 3.0;

const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({ url, isOpen, onClose, fileName }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1.0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load PDF document
  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setError(null);
    setPdfDoc(null);
    setPageNum(1);
    setNumPages(0);
    setZoom(1.0);
    pdfjsLib.getDocument(url).promise
      .then((pdf: any) => {
        setPdfDoc(pdf);
        setNumPages(pdf.numPages);
        setLoading(false);
      })
      .catch((err: any) => {
        setError('Failed to load PDF.');
        setLoading(false);
      });
  }, [url, isOpen]);

  // Render current page
  useEffect(() => {
    if (!pdfDoc || !isOpen) return;
    setLoading(true);
    setError(null);
    pdfDoc.getPage(pageNum).then((page: any) => {
      const viewport = page.getViewport({ scale: zoom });
      const canvas = canvasRef.current;
      if (!canvas) return;
      const context = canvas.getContext('2d');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const renderContext = {
        canvasContext: context,
        viewport,
      };
      page.render(renderContext).promise.then(() => {
        setLoading(false);
      });
    }).catch(() => {
      setError('Failed to render page.');
      setLoading(false);
    });
  }, [pdfDoc, pageNum, zoom, isOpen]);

  // Download handler
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'document.pdf';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Navigation handlers
  const goToPrevPage = () => setPageNum((p) => Math.max(1, p - 1));
  const goToNextPage = () => setPageNum((p) => Math.min(numPages, p + 1));
  const handlePageInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = parseInt(e.target.value, 10);
    if (isNaN(val)) val = 1;
    setPageNum(Math.max(1, Math.min(numPages, val)));
  };
  const handleZoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP));
  const handleZoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP));

  return (
    <Modal show={isOpen} onClose={onClose} title={fileName ? `PDF Preview: ${fileName}` : 'PDF Preview'} maxWidth="4xl">
      <div className="flex flex-col h-[80vh] w-full">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-2 mb-2 px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-t-lg border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={goToPrevPage} disabled={pageNum <= 1} title="Previous Page">
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <input
              type="number"
              min={1}
              max={numPages}
              value={pageNum}
              onChange={handlePageInput}
              className="w-14 px-2 py-1 rounded border border-gray-300 dark:bg-gray-900 dark:border-gray-700 text-center text-sm"
              style={{ width: 48 }}
              disabled={numPages === 0}
            />
            <span className="text-sm text-gray-600 dark:text-gray-300">/ {numPages || '--'}</span>
            <Button variant="ghost" size="icon" onClick={goToNextPage} disabled={pageNum >= numPages} title="Next Page">
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={handleZoomOut} disabled={zoom <= MIN_ZOOM} title="Zoom Out">
              <ZoomOut className="h-5 w-5" />
            </Button>
            <span className="text-xs text-gray-600 dark:text-gray-300">{Math.round(zoom * 100)}%</span>
            <Button variant="ghost" size="icon" onClick={handleZoomIn} disabled={zoom >= MAX_ZOOM} title="Zoom In">
              <ZoomIn className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleDownload} title="Download PDF">
              <Download className="h-5 w-5" />
            </Button>
          </div>
        </div>
        {/* PDF Canvas Area */}
        <div className="flex-1 flex items-center justify-center bg-white dark:bg-gray-900 rounded-b-lg overflow-auto relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <Loader2 className="animate-spin h-8 w-8 text-blue-500" />
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <span className="text-red-600 dark:text-red-400 font-semibold">{error}</span>
            </div>
          )}
          <canvas ref={canvasRef} className="max-w-full max-h-full rounded shadow border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900" style={{ display: loading || error ? 'none' : 'block' }} />
        </div>
      </div>
    </Modal>
  );
};

export default PdfPreviewModal; 