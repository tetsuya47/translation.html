
import { Injectable } from '@angular/core';
import { GoogleGenAI, GenerateContentResponse } from '@google/genai';

@Injectable({
  providedIn: 'root'
})
export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    // API Key is handled by the environment.
    // Ensure process.env.API_KEY is available.
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
    }
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async translateText(text: string, targetLanguage: string): Promise<string> {
    const prompt = `Translate the following text to ${targetLanguage}. Return only the translated text, without any additional explanation or introduction.\n\nText to translate:\n"""\n${text}\n"""`;
    
    try {
      const response: GenerateContentResponse = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return response.text.trim();
    } catch (error) {
      console.error('Gemini API text translation error:', error);
      throw new Error('Failed to translate text.');
    }
  }

  async translateImage(base64Image: string, mimeType: string, targetLanguage: string): Promise<string> {
    const imagePart = {
      inlineData: {
        mimeType: mimeType,
        data: base64Image,
      },
    };
    const textPart = {
      text: `Extract all text from this image and translate it into ${targetLanguage}. If there is no text in the image, respond with "Không tìm thấy văn bản trong hình ảnh.". Only return the translated text.`,
    };

    try {
      const response: GenerateContentResponse = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, textPart] },
      });
      return response.text.trim();
    } catch (error) {
      console.error('Gemini API image translation error:', error);
      throw new Error('Failed to translate image.');
    }
  }
}
