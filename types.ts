
export interface StoryPage {
  text: string;
  imagePrompt: string;
  imageUrl?: string;
  audioData?: string;
}

export interface Story {
  title: string;
  pages: StoryPage[];
}

export enum AppState {
  HOME = 'HOME',
  CREATING = 'CREATING',
  READING = 'READING',
  CHAT = 'CHAT',
  LIVE = 'LIVE'
}

export type ImageSize = '1K' | '2K' | '4K';

// Define the AIStudio interface to match the existing global declaration
export interface AIStudio {
  hasSelectedApiKey: () => Promise<boolean>;
  openSelectKey: () => Promise<void>;
}

declare global {
  interface Window {
    // Ensure the modifier and type match the environment's existing definition
    readonly aistudio: AIStudio;
    webkitAudioContext: typeof AudioContext;
  }
}
