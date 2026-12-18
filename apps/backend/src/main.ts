import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { existsSync } from 'fs';
import { join } from 'path';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { API_PREFIX, DEFAULT_PORT } from './common/constants/app.constants';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  configureApp(app);

  const uploadDir = configService.get<string>('UPLOAD_DIR') || 'uploads';
  app.useStaticAssets(join(process.cwd(), uploadDir), {
    prefix: '/uploads/',
  });

  // Fallback to tracked frontend catalog images in cloud monorepo deploys where uploads/* is gitignored
  const fallbackCatalogDir = join(
    process.cwd(),
    '..',
    'frontend',
    'public',
    'images',
    'catalog',
  );
  if (existsSync(fallbackCatalogDir)) {
    app.useStaticAssets(fallbackCatalogDir, {
      prefix: '/uploads/catalog/',
    });
  }

  const port = configService.get<number>('PORT') || DEFAULT_PORT;
  await app.listen(port);

  logger.log(`VESTYLE API listening on http://localhost:${port}/${API_PREFIX}`);
}

void bootstrap();
