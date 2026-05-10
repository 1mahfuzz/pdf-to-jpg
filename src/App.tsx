import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import './App.css';

function App() {
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setLoading(true);
    setError(null);
    setImages([]);

    try {
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

      const canvasImages: string[] = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d')!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
          canvasContext: context,
          viewport,
        }).promise;

        canvasImages.push(canvas.toDataURL('image/jpeg', 0.9));
      }

      setImages(canvasImages);
    } catch (err) {
      setError('Failed to convert PDF. Please try another file.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
  });

  const downloadImage = (dataUrl: string, index: number) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `page-${index + 1}.jpg`;
    link.click();
  };

  const downloadAll = () => {
    images.forEach((img, i) => downloadImage(img, i));
  };

  return (
    <div className="container">
      <h1>PDF to JPG Converter</h1>

      <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
        <input {...getInputProps()} />
        <p>Drag & drop a PDF file here, or click to select</p>
      </div>

      {loading && <div className="loading">Converting...</div>}

      {error && <div className="error">{error}</div>}

      {images.length > 0 && (
        <div className="results">
          <div className="results-header">
            <span>{images.length} page{images.length > 1 ? 's' : ''} converted</span>
            <button onClick={downloadAll} className="download-all-btn">
              Download All
            </button>
          </div>
          <div className="image-grid">
            {images.map((img, index) => (
              <div key={index} className="image-card">
                <img src={img} alt={`Page ${index + 1}`} />
                <div className="image-info">
                  <span>Page {index + 1}</span>
                  <button onClick={() => downloadImage(img, index)}>Download</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;