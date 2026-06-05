
import { GoogleGenAI, Modality } from "@google/genai";

// Ensure the API key is available from environment variables
if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert a File object to a base64 generative part
const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: {
      data: await base64EncodedDataPromise,
      mimeType: file.type,
    },
  };
};

// Helper to convert a base64 string to a generative part
const base64ToGenerativePart = (base64: string, mimeType: string) => {
    return {
      inlineData: {
        data: base64,
        mimeType,
      },
    };
};

const generateImage = async (userPrompt: string, referenceImage: File | null): Promise<string> => {
  if (referenceImage) {
    // Edit image using reference
    const imagePart = await fileToGenerativePart(referenceImage);
    const textPart = {
      text: `Usando la imagen proporcionada como referencia, transfórmala en una ilustración vibrante estilo caricatura basada en la siguiente descripción: "${userPrompt}". El estilo debe tener rasgos exagerados, contornos audaces, colores vibrantes, como un cómic humorístico con una composición dinámica. Mantén la esencia del sujeto en la imagen de referencia.`
    };
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image-preview',
      contents: {
        parts: [imagePart, textPart],
      },
      config: {
          responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    const imageOutputPart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
    if (!imageOutputPart || !imageOutputPart.inlineData) {
      throw new Error("La edición de la imagen falló o no devolvió ninguna imagen.");
    }
    return imageOutputPart.inlineData.data;

  } else {
    // Generate image from scratch
    const fullPrompt = `Una ilustración vibrante estilo caricatura de: ${userPrompt}. Estilo: rasgos exagerados, contornos audaces, colores vibrantes, arte de cómic, humorístico, composición dinámica.`;

    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: fullPrompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/png',
        aspectRatio: '1:1',
      },
    });

    if (!response.generatedImages || response.generatedImages.length === 0 || !response.generatedImages[0].image.imageBytes) {
      throw new Error("La generación de imágenes falló o no devolvió imágenes.");
    }
    
    return response.generatedImages[0].image.imageBytes;
  }
};

const generateCaption = async (userPrompt: string, imageBase64: string): Promise<string> => {
  const textPart = { 
    text: `Analiza la solicitud del usuario y la imagen de la caricatura proporcionada.
Solicitud del usuario: "${userPrompt}"
Basado en ambos, genera un único pie de foto corto, ingenioso y 'picante' o sarcástico para una burbuja de diálogo.
El tono debe ser humorístico, irónico y atrevidamente inteligente.
La respuesta DEBE ser en español.
No agregues comillas, asteriscos ni ningún preámbulo como "Pie de foto:". Simplemente devuelve el texto del pie de foto sin formato.`
  };
  
  const imagePart = base64ToGenerativePart(imageBase64, 'image/png');

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [textPart, imagePart] },
  });

  return response.text.trim();
};

export const geminiService = {
  generateImage,
  generateCaption,
};
