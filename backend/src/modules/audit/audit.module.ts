import { Module } from '@nestjs/common';
import { AuditController } from './audit.controller';
import { AuditLedgerService } from './services/audit-ledger.service';
import { AuditVerifierService } from './services/audit-verifier.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [AuditController],
  providers: [AuditLedgerService, AuditVerifierService],
  exports: [AuditLedgerService, AuditVerifierService],
})
export class AuditModule {}
