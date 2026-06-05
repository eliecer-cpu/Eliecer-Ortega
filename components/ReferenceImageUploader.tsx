
import React, { useRef, useState, useCallback, useEffect } from 'react';
import { UploadIcon, CloseIcon } from './icons';

interface ReferenceImageUploaderProps {
  referenceImage: File | null;
  setReferenceImage: (file: File | null) => void;
  isLoading: boolean;
}

export const ReferenceImageUploader: React.FC<ReferenceImageUploaderProps> = ({ referenceImage, setReferenceImage, isLoading }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (referenceImage) {
      const url = URL.createObjectURL(referenceImage);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [referenceImage]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setReferenceImage(file);
    } else if (file) {
      alert('Por favor, selecciona un archivo de imagen válido (JPEG, PNG, WEBP).');
    }
    // Reset file input value to allow re-uploading the same file
    if(event.target) {
      event.target.value = '';
    }
  };

  const handleContainerClick = () => {
    if (!isLoading && !referenceImage) {
      fileInputRef.current?.click();
    }
  };

  const handleRemoveImage = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation(); // Prevent triggering the container click
    setReferenceImage(null);
  };
  
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
  }, []);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    if(isLoading) return;
    const file = event.dataTransfer.files?.[0];
    if (file && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setReferenceImage(file);
    } else if (file) {
      alert('Por favor, selecciona un archivo de imagen válido (JPEG, PNG, WEBP).');
    }
  }, [isLoading, setReferenceImage]);


  return (
    <div
      className={`relative bg-gray-800/50 p-4 rounded-xl border border-gray-700 shadow-lg aspect-square flex items-center justify-center transition-colors ${!isLoading && !referenceImage && 'cursor-pointer hover:border-purple-500'}`}
      onClick={handleContainerClick}
      onDragOver={onDragOver}
      onDrop={onDrop}
      role="button"
      aria-label="Cargador de imagen de referencia"
      tabIndex={isLoading || referenceImage ? -1 : 0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleContainerClick()}}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
        disabled={isLoading}
      />
      {previewUrl && referenceImage ? (
        <>
          <img src={previewUrl} alt="Vista previa de referencia" className="object-contain w-full h-full rounded-md" />
          <button
            onClick={handleRemoveImage}
            className="absolute top-2 right-2 p-1 bg-black/50 rounded-full text-white hover:bg-black/80 transition-colors"
            aria-label="Eliminar imagen de referencia"
            disabled={isLoading}
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </>
      ) : (
        <div className="text-center text-gray-400 pointer-events-none">
          <UploadIcon className="w-10 h-10 mx-auto mb-2" />
          <p className="font-semibold">Agregar imagen de Referencia</p>
          <p className="text-xs">Arrastra o haz clic para subir</p>
        </div>
      )}
    </div>
  );
};
