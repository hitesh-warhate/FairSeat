/**
 * TicketsModule · P0
 * Named, device-bound tickets; Ed25519-signed credentials; revision bump revokes old copies.
 */
import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';

@Module({ controllers: [TicketsController], providers: [TicketsService], exports: [TicketsService] })
export class TicketsModule {}
