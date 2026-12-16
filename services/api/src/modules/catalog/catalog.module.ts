/**
 * CatalogModule · P0
 * Events, movies, categories, search and event pages (prices come from the pricing module).
 */
import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller';
import { CitiesController } from './cities.controller';
import { CatalogService } from './catalog.service';

@Module({ controllers: [CatalogController, CitiesController], providers: [CatalogService], exports: [CatalogService] })
export class CatalogModule {}
