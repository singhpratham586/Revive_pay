import { Module } from '@nestjs/common';
import { AIDecisionController } from './ai-decision.controller';
import { AIDecisionService } from './ai-decision.service';
import { GeminiProviderService } from './services/gemini-provider.service';
import { DeterministicFallbackService } from './services/deterministic-fallback.service';
import { AIPromptService } from './services/ai-prompt.service';
import { AIResponseParserService } from './services/ai-response-parser.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [AIDecisionController],
  providers: [
    AIDecisionService,
    GeminiProviderService,
    DeterministicFallbackService,
    AIPromptService,
    AIResponseParserService,
  ],
  exports: [
    AIDecisionService,
    DeterministicFallbackService,
  ],
})
export class AIDecisionModule {}
