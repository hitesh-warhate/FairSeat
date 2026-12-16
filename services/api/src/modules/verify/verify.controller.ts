import { Body, Controller, Post } from '@nestjs/common';
import { ReportFakeSite, VerifyTicket } from '@fairseat/contracts';
import { ClientIp } from '../../common/auth';
import { validate } from '../../common/validate';
import { VerifyService } from './verify.service';

/** Public endpoints — no sign-in needed. */
@Controller('verify')
export class VerifyController {
  constructor(private readonly verify: VerifyService) {}

  @Post()
  check(@Body() body: unknown, @ClientIp() ip: string) {
    return this.verify.verify(validate(VerifyTicket, body).code, ip);
  }

  @Post('report-fake-site')
  report(@Body() body: unknown) {
    const b = validate(ReportFakeSite, body);
    return this.verify.reportFakeSite(b.url, b.note);
  }
}
