import React from 'react';
import type { AppState } from '../types';
import { LoadingState } from '../types';
import { DownloadIcon, RefreshIcon } from './icons';

interface CartoonDisplayProps {
  state: AppState;
  onTryAnotherJoke: () => void;
}

const LoadingIndicator: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex flex-col items-center justify-center text-center p-8 bg-gray-800/50 rounded-xl border border-gray-700 shadow-lg">
    <svg className="animate-spin h-10 w-10 text-purple-400 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    <p className="text-lg font-semibold text-indigo-300">{text}</p>
  </div>
);

// Helper to wrap text for canvas
const wrapText = (context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = words[0] || '';

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = context.measureText(currentLine + " " + word).width;
    if (width < maxWidth) {
      currentLine += " " + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
};

// Helper to draw a speech bubble with a downward tail
const drawSpeechBubble = (
  ctx: CanvasRenderingContext2D, 
  x: number, y: number, 
  width: number, height: number, 
  radius: number
) => {
  // Asymmetric radii for a more organic feel
  const radii = {
    tl: radius * 1.25,
    tr: radius * 1.1,
    br: radius * 1.3,
    bl: radius * 1.15,
  };

  // Soft shadow for depth, matching the CSS version
  ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 12;

  ctx.fillStyle = 'white';
  ctx.strokeStyle = 'black';
  ctx.lineWidth = Math.max(3, width * 0.01);
  
  const tailHeight = height * 0.18;
  const tailBaseCenter = x + width / 2;
  const tailWidth = width * 0.1;

  // Draw the shape path
  ctx.beginPath();
  ctx.moveTo(x + radii.tl, y);
  ctx.lineTo(x + width - radii.tr, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radii.tr);
  ctx.lineTo(x + width, y + height - radii.br);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radii.br, y + height);
  ctx.lineTo(tailBaseCenter + tailWidth, y + height);
  // A gentle curve for a more organic tail
  ctx.quadraticCurveTo(tailBaseCenter, y + height + tailHeight, tailBaseCenter - tailWidth, y + height);
  ctx.lineTo(x + radii.bl, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radii.bl);
  ctx.lineTo(x, y + radii.tl);
  ctx.quadraticCurveTo(x, y, x + radii.tl, y);
  ctx.closePath();
  
  // Fill with shadow
  ctx.fill();
  
  // Disable shadow for the stroke to keep it crisp
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();
};

export const CartoonDisplay: React.FC<CartoonDisplayProps> = ({ state, onTryAnotherJoke }) => {
  const { loading, imageBase64, caption, originalPrompt } = state;

  if (loading === LoadingState.GENERATING_IMAGE) {
    return (
      <div className="mt-8">
        <LoadingIndicator text="Dibujando tu obra maestra... ¡esto podría tardar un momento!" />
      </div>
    );
  }

  if (!imageBase64) {
    return (
       <div className="mt-8 text-center text-gray-500 py-10 border-2 border-dashed border-gray-700 rounded-xl">
          <p>Tu divertida caricatura aparecerá aquí.</p>
       </div>
    );
  }

  const handleDownload = () => {
    if (!imageBase64 || !caption) return;

    const img = new Image();
    img.src = `data:image/png;base64,${imageBase64}`;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = img.width;
      canvas.width = size;
      canvas.height = size;

      // 1. Draw original image
      ctx.drawImage(img, 0, 0);

      // 2. Setup text properties
      const bubblePadding = size * 0.04;
      const maxTextWidth = size * 0.8;
      const fontSize = Math.max(24, size * 0.045);
      const lineHeight = fontSize * 1.2;
      ctx.font = `bold ${fontSize}px 'Comic Sans MS', 'Trebuchet MS', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 3. Wrap text and measure to get bubble dimensions
      const lines = wrapText(ctx, caption, maxTextWidth);
      const textHeight = lines.length * lineHeight;
      const measuredTextWidth = Math.max(...lines.map(l => ctx.measureText(l).width));
      
      // 4. Calculate bubble dimensions and position
      const bubbleWidth = measuredTextWidth + bubblePadding * 2;
      const bubbleHeight = textHeight + bubblePadding;
      const bubbleX = (size - bubbleWidth) / 2;
      const bubbleY = size * 0.05; // Position at the top

      // 5. Draw the bubble and then text
      drawSpeechBubble(ctx, bubbleX, bubbleY, bubbleWidth, bubbleHeight, size * 0.03);
      ctx.fillStyle = '#000000';
      const textX = bubbleX + bubbleWidth / 2;
      let currentY = bubbleY + (bubbleHeight / 2) - (textHeight / 2) + (lineHeight / 2) - (bubblePadding/4);
      
      for (const line of lines) {
        ctx.fillText(line.trim(), textX, currentY);
        currentY += lineHeight;
      }
      
      // 6. Trigger download
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      const safeFilename = originalPrompt.substring(0, 30).replace(/[^a-z0-9]/gi, '_').toLowerCase();
      link.download = `cartooninator_${safeFilename || 'imagen'}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
    img.onerror = (err) => {
      console.error("Failed to load image for canvas operations", err);
      alert("No se pudo preparar la imagen para la descarga. Por favor, inténtalo de nuevo.");
    }
  };
  
  return (
    <div className="mt-8">
      <div className="relative aspect-square w-full max-w-2xl mx-auto bg-gray-800 rounded-xl border border-gray-700 shadow-lg overflow-hidden">
        <img
          src={`data:image/png;base64,${imageBase64}`}
          alt={originalPrompt}
          className="w-full h-full object-contain"
        />
        
        {(loading === LoadingState.GENERATING_CAPTION || caption) && (
          <div className="absolute top-5 left-1/2 -translate-x-1/2 w-[90%] pointer-events-none">
            <div className="w-full min-h-[5rem] flex items-center justify-center p-4 bg-white text-gray-900 speech-bubble">
              {loading === LoadingState.GENERATING_CAPTION ? (
                <div className="text-center">
                   <svg className="animate-spin h-8 w-8 text-purple-600 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="mt-2 text-sm font-semibold">Inventando un chiste ingenioso...</p>
                </div>
              ) : (
                <p className="text-xl font-bold text-center">"{caption}"</p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 w-full max-w-md mx-auto flex flex-col sm:flex-row gap-4">
        <button
          onClick={onTryAnotherJoke}
          disabled={loading !== LoadingState.IDLE}
          className="w-full flex items-center justify-center px-4 py-3 font-semibold text-white bg-indigo-600 rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-300"
        >
          <RefreshIcon className="w-5 h-5 mr-2" />
          Probar Otro Chiste
        </button>
        <button
          onClick={handleDownload}
          disabled={!caption || loading !== LoadingState.IDLE}
          className="w-full flex items-center justify-center px-4 py-3 font-semibold text-gray-900 bg-green-400 rounded-lg shadow-md hover:bg-green-500 transition-all duration-300 disabled:bg-green-800/50 disabled:text-gray-400 disabled:cursor-not-allowed"
        >
          <DownloadIcon className="w-5 h-5 mr-2" />
          Descargar
        </button>
      </div>
    </div>
  );
};