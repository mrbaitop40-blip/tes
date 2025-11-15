import { Modality } from "@google/genai";

export enum Mode {
  GENERAL = 'Umum',
  SALES = 'Jualan',
}

export interface Formula {
  id: string;
  label: string;
}

export type AspectRatio = '16:9' | '9:16' | '1:1';
export type ReferenceMode = 'kreatif' | 'pose-background';
export type GenderSelection = 'wanita' | 'pria' | 'pria & wanita';

export interface FormData {
  mode: Mode;
  topic: string;
  productName: string;
  productDescription: string;
  durationMinutes: string;
  durationSeconds: string;
  scriptCount: number;
  selectedFormulas: string[];
  tone: string;
  audience: string;
  seoFriendly: boolean;
  hardSelling: boolean;
  salesFormulaType: 'storytelling' | 'relate';
  generateImagePrompts: boolean;
  autoGenerateImages: boolean; // New toggle state
  // New fields for image generation
  aspectRatio: AspectRatio;
  gender: GenderSelection;
  useReferenceModel: boolean;
  referenceImage?: {
    data: string; // base64 string
    mimeType: string;
  };
  referenceMode: ReferenceMode;
  // New fields for manual script input
  scriptSource: 'ai' | 'manual';
  manualScript: string;
}

export interface ImagePrompt {
  source: string;
  prompt: string;
  manualPrompt?: string; // Field for user-edited prompt
  // New fields for image generation state
  base64?: string; // Stores the generated image data
  isLoading: boolean;
  error?: string;
  // Fields for image-to-video prompt generation
  videoPrompt?: string;
  isGeneratingVideoPrompt?: boolean;
  videoPromptError?: string;
  // Fields for text-to-video prompt generation
  textVideoPrompt?: string;
  isGeneratingTextVideoPrompt?: boolean;
  textVideoPromptError?: string;
  // Fields for Veo 3 video prompt generation
  veo3VideoPrompt?: string;
  isGeneratingVeo3VideoPrompt?: boolean;
  veo3VideoPromptError?: string;
}

export interface GeneratedScript {
  id: string;
  scriptContent: string;
  storytellingFormula: string;
  hookNumber: number;
  isFromGoogleSearch?: boolean;
  caption?: string;
  hashtags?: string[];
  imagePrompts?: ImagePrompt[];
  groundingChunks?: { web: { uri: string; title: string; } }[];
  // New field to store aspect ratio with the script
  aspectRatio: AspectRatio;
  useReferenceModel?: boolean;
  referenceMode?: ReferenceMode;
}