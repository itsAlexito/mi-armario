import React, { useState } from 'react';
import { pb } from '../lib/pocketbase';

const UploadModal = ({ onUploadSuccess }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Datos del formulario
  const [category, setCategory] = useState('camisetas');
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  // reduce/resample image to avoid huge uploads
  const resizeImage = (file, maxSize = 1200) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => {
        if (blob) resolve(new File([blob], file.name, { type: 'image/jpeg' }));
        else reject(new Error('No blob'));
      }, 'image/jpeg', 0.8);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });

  const handleSave = async () => {
    if (!files || files.length === 0) return alert("¡Te falta la foto!");

    setUploading(true);
    setProgress({ done: 0, total: files.length });
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        // resize/compress before upload
        let uploadFile = f;
        try { uploadFile = await resizeImage(f, 1200); } catch(e) { /* fall back to original */ }

        const formData = new FormData();
        formData.append('categoria', category);
        formData.append('img', uploadFile);

        await pb.collection('ropa').create(formData);
        setProgress(prev => ({ ...prev, done: prev.done + 1 }));
      }

      // limpiar y cerrar
      setFiles([]);
      setIsOpen(false);
      onUploadSuccess();

    } catch (error) {
      alert("Error subiendo: " + error.message);
    } finally {
      setUploading(false);
      setProgress({ done: 0, total: 0 });
    }
  };

  return (
    <>
      {/* BOTÓN FLOTANTE (+) */}
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gray-900 text-white rounded-full shadow-xl flex items-center justify-center text-3xl z-50 hover:scale-110 transition-transform active:scale-90"
      >
        +
      </button>

      {/* MODAL DE SUBIDA */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-xl p-6 relative">
            
            <h2 className="text-xl font-bold mb-4 text-gray-800">Nueva Prenda</h2>
            
            {/* Selector de Categoría */}
            <label className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
            <select 
              value={category} 
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-lg mb-4 bg-white"
            >
              {['abrigos', 'otros', 'camisetas', 'pantalones', 'zapatillas', 'sudaderas', 'calcetines'].map(cat => (
                <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
              ))}
            </select>

            {/* Input de Archivo (Cámara) - ahora soporta varios archivos */}
            <label className="block text-sm font-medium text-gray-700 mb-1">Foto</label>
            <input 
              type="file" 
              accept="image/*"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files))}
              className="w-full mb-6 text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />

            {files.length > 0 && (
              <div className="mb-4 text-sm text-gray-600">
                Seleccionados: {files.length}
              </div>
            )}

            {/* Botones */}
            <div className="flex gap-2">
              <button 
                onClick={() => setIsOpen(false)}
                className="flex-1 py-2 text-gray-600 font-bold bg-gray-100 rounded-lg"
              >
                Cancelar
              </button>
              <button 
                onClick={handleSave}
                disabled={uploading}
                className="flex-1 py-2 text-white font-bold bg-blue-600 rounded-lg disabled:opacity-50"
              >
                {uploading ? `Subiendo (${progress.done}/${progress.total})` : 'Guardar'}
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
};

export default UploadModal;