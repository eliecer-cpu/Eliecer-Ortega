
export enum LoadingState {
  IDLE = 'IDLE',
  GENERATING_IMAGE = 'GENERATING_IMAGE',
  GENERATING_CAPTION = 'GENERATING_CAPTION',
}

export interface AppState {
  prompt: string;
  originalPrompt: string;
  imageBase64: string | null;
  caption: string | null;
  loading: LoadingState;
  error: string | null;
  referenceImage: File | null;
}
