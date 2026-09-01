import { Module } from '@nestjs/common';
import { RecoveryController } from './recovery.controller';
import { RecoveryService } from './recovery.service';
import { RecoveryStateMachine } from './state-machine/recovery-state-machine.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [RecoveryController],
  providers: [RecoveryService, RecoveryStateMachine],
  exports: [RecoveryService, RecoveryStateMachine],
})
export class RecoveryModule {}
