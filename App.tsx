
import React, { useState, useCallback } from 'react';
import { PromptForm } from './components/PromptForm';
import { CartoonDisplay } from './components/CartoonDisplay';
import { Header } from './components/Header';
import { geminiService } from './services/geminiService';
import type { AppState } from './types';
import { LoadingState } from './types';
import { ReferenceImageUploader } from './components/ReferenceImageUploader';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>({
    prompt: '',
    originalPrompt: '',
    imageBase64: null,
    caption: null,
    loading: LoadingState.IDLE,
    error: null,
    referenceImage: null,
  });

  const handleGenerate = useCallback(async () => {
    if (!appState.prompt.trim()) {
      setAppState(s => ({ ...s, error: 'Por favor, introduce una descripción para la caricatura.' }));
      return;
    }

    setAppState(s => ({
      ...s,
      loading: LoadingState.GENERATING_IMAGE,
      error: null,
      imageBase64: null,
      caption: null,
      originalPrompt: s.prompt,
    }));

    try {
      const image = await geminiService.generateImage(appState.prompt, appState.referenceImage);
      setAppState(s => ({ ...s, imageBase64: image, loading: LoadingState.GENERATING_CAPTION }));

      const caption = await geminiService.generateCaption(appState.prompt, image);
      setAppState(s => ({ ...s, caption, loading: LoadingState.IDLE }));

    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : '¡Ups! Algo salió mal.';
      setAppState(s => ({
        ...s,
        loading: LoadingState.IDLE,
        error: `${errorMessage} Puede que la IA esté en su descanso para el café. Por favor, inténtalo de nuevo.`,
      }));
    }
  }, [appState.prompt, appState.referenceImage]);

  const handleTryAnotherJoke = useCallback(async () => {
    if (!appState.imageBase64 || !appState.originalPrompt) return;

    setAppState(s => ({ ...s, loading: LoadingState.GENERATING_CAPTION, error: null, caption: null }));

    try {
      const newCaption = await geminiService.generateCaption(appState.originalPrompt, appState.imageBase64);
      setAppState(s => ({ ...s, caption: newCaption, loading: LoadingState.IDLE }));
    } catch (err) {
      console.error(err);
      setAppState(s => ({
        ...s,
        loading: LoadingState.IDLE,
        error: 'El bloqueo del escritor de la IA es real. No se pudo pensar en otro chiste. Por favor, inténtalo de nuevo.',
      }));
    }
  }, [appState.imageBase64, appState.originalPrompt]);
  
  const setPrompt = (newPrompt: string) => {
    setAppState(s => ({...s, prompt: newPrompt}));
  }

  const setReferenceImage = (file: File | null) => {
    setAppState(s => ({...s, referenceImage: file}));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-indigo-900 text-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <Header />
        <main className="mt-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <PromptForm
              className="h-full"
              prompt={appState.prompt}
              setPrompt={setPrompt}
              onSubmit={handleGenerate}
              isLoading={appState.loading !== LoadingState.IDLE}
            />
            <ReferenceImageUploader 
              referenceImage={appState.referenceImage}
              setReferenceImage={setReferenceImage}
              isLoading={appState.loading !== LoadingState.IDLE}
            />
          </div>
          {appState.error && (
            <div className="mt-6 text-center bg-red-800/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg" role="alert">
              <p>{appState.error}</p>
            </div>
          )}
          <CartoonDisplay
            state={appState}
            onTryAnotherJoke={handleTryAnotherJoke}
          />
        </main>
        <footer className="text-center text-xs text-gray-500 mt-12 pb-4">
          <p>Creado por una IA que se cree graciosa. Todos los derechos reservados... probablemente.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
