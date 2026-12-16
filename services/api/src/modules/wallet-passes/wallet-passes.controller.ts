import { Controller } from '@nestjs/common';
import { WalletPassesService } from './wallet-passes.service';

/** HTTP routes for wallet-passes. Request/response shapes come from @fairseat/contracts. */
@Controller('wallet-passes')
export class WalletPassesController {
  constructor(private readonly service: WalletPassesService) {}
}
