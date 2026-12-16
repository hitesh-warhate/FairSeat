import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AdminOnly, AuthGuard } from '../../common/auth';
import { validate } from '../../common/validate';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(AuthGuard)
@AdminOnly()
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('overview')
  overview() {
    return this.admin.overview();
  }

  @Get('fraud')
  fraud() {
    return this.admin.fraud();
  }

  @Get('payments')
  payments() {
    return this.admin.payments();
  }

  @Get('brand-abuse')
  brandAbuse() {
    return this.admin.brandAbuse();
  }

  @Patch('brand-abuse/:id')
  updateBrandAbuse(@Param('id') id: string, @Body() body: unknown) {
    const b = validate(z.object({ status: z.enum(['OPEN', 'TAKEDOWN_REQUESTED', 'TAKEN_DOWN', 'DISMISSED']) }), body);
    return this.admin.updateBrandAbuse(id, b.status);
  }

  @Get('organizers')
  organizers() {
    return this.admin.organizers();
  }

  @Get('compliance')
  compliance() {
    return this.admin.compliance();
  }
}
