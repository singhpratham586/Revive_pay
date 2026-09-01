import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentResponseDto } from './dto/payment-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/auth.types';

@ApiTags('Payments')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.ADMIN, UserRole.OPERATOR)
  @ApiOperation({
    summary: 'Process / Simulate Payment',
    description:
      'Creates and processes a subscription payment via the configured PaymentProvider (Sandbox simulator). (ADMIN, OPERATOR only)',
  })
  @ApiResponse({
    status: 201,
    description: 'Payment processed and recorded successfully',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid payment parameters or negative/zero amount' })
  @ApiResponse({ status: 401, description: 'Unauthorized: Missing or invalid JWT' })
  @ApiResponse({ status: 403, description: 'Forbidden: Insufficient RBAC role' })
  @ApiResponse({ status: 404, description: 'Subscription not found in your organization' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() createPaymentDto: CreatePaymentDto,
  ): Promise<PaymentResponseDto> {
    return this.paymentsService.createPayment(
      user.organizationId,
      createPaymentDto,
    );
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get Payment Details',
    description:
      'Retrieves payment record details and semantic failure classification scoped strictly to the authenticated tenant organization.',
  })
  @ApiParam({ name: 'id', description: 'Unique payment identifier' })
  @ApiResponse({ status: 200, type: PaymentResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Payment not found in your organization' })
  async findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<PaymentResponseDto> {
    return this.paymentsService.findById(id, user.organizationId);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.OPERATOR, UserRole.AUDITOR, UserRole.VIEWER)
  @ApiOperation({
    summary: 'List Organization Payments',
    description:
      'Returns all payments belonging exclusively to the authenticated tenant organization in reverse chronological order.',
  })
  @ApiResponse({ status: 200, type: [PaymentResponseDto] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PaymentResponseDto[]> {
    return this.paymentsService.findAllByOrg(user.organizationId);
  }
}
