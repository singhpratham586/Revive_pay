import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { AIPromptService } from './ai-prompt.service';
import { AIResponseParserService } from './ai-response-parser.service';
import { DiagnosisContext, StructuredAIDecision } from '../types/ai-decision.types';

@Injectable()
export class GeminiProviderService {
  private readonly logger = new Logger(GeminiProviderService.name);
  private client: GoogleGenAI | null = null;
  private readonly modelName = 'gemini-2.5-flash';
  private readonly timeoutMs = 8000; // 8 second strict timeout

  constructor(
    private readonly configService: ConfigService,
    private readonly promptService: AIPromptService,
    private readonly parserService: AIResponseParserService,
  ) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey && apiKey.trim().length > 0 && apiKey.trim() !== 'your_gemini_api_key_here') {
      try {
        this.client = new GoogleGenAI({ apiKey: apiKey.trim() });
      } catch (err: any) {
        this.logger.warn(`Failed to initialize GoogleGenAI client: ${err.message}`);
        this.client = null;
      }
    } else {
      this.logger.log('No GEMINI_API_KEY configured. System will use deterministic fallback.');
    }
  }

  /**
   * Diagnoses payment failure telemetry using Google Gemini 2.5 Flash with strict timeout
   */
  async generateDiagnosis(context: DiagnosisContext): Promise<StructuredAIDecision> {
    if (!this.client) {
      throw new Error('Gemini client not initialized (missing or empty GEMINI_API_KEY)');
    }

    const systemInstruction = this.promptService.getSystemInstruction();
    const userPrompt = this.promptService.buildUserPrompt(context);

    // Strict timeout promise race
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Gemini API request timed out after ${this.timeoutMs}ms`));
      }, this.timeoutMs);
    });

    const apiCallPromise = (async () => {
      const response = await this.client!.models.generateContent({
        model: this.modelName,
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.2, // Deterministic, low temperature for structured reasoning
        },
      });

      const text = response.text || '';
      return this.parserService.parseAndValidate(text);
    })();

    return Promise.race([apiCallPromise, timeoutPromise]);
  }
}
