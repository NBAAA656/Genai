
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Story, ImageSize } from "../types";
import { decode, decodeAudioData } from "../utils";

export class GeminiService {
  // Always use the direct named parameter for API key initialization
  private static getAI() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  static async generateStory(prompt: string): Promise<Story> {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a 4-page story for kids about: ${prompt}. Each page should have about 2-3 sentences. Return it as JSON with a 'title' and an array 'pages' where each page has 'text' and 'imagePrompt' (a descriptive prompt for an illustration).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            pages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING },
                },
                required: ["text", "imagePrompt"]
              }
            }
          },
          required: ["title", "pages"]
        }
      }
    });

    // Use response.text property directly as per guidelines
    return JSON.parse(response.text || '{}');
  }

  static async generateIllustration(prompt: string, size: ImageSize = '1K'): Promise<string> {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [{ text: `A whimsical, high-quality, kid-friendly storybook illustration of: ${prompt}. Vibrant colors, safe for children.` }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: size
        }
      }
    });

    // Iterate through parts to find image data as prescribed
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data received");
  }

  static async speak(text: string): Promise<string> {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this story page with expression: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio returned");
    return base64Audio;
  }

  static async chat(message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]) {
    const ai = this.getAI();
    const chat = ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: "You are a friendly magic dragon named Sparky who loves talking to kids. Be encouraging, imaginative, and safe. Keep responses short and sweet.",
      }
    });

    const response = await chat.sendMessage({ message });
    return response.text;
  }
}
