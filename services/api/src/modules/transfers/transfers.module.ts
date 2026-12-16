/**
 * TransfersModule · P0
 * Free transfer to a friend: new holder name, revision bump revokes the sender's copy.
 */
import { Module } from '@nestjs/common';
import { TransfersController } from './transfers.controller';
import { TransfersService } from './transfers.service';

@Module({ controllers: [TransfersController], providers: [TransfersService] })
export class TransfersModule {}
