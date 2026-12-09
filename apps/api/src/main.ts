import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import 'dotenv/config';
import { AppConfig } from './common/interfaces/config-service.interface';
import { BOARD_IMAGES_DIR, BOARD_IMAGES_ROUTE } from './boards/board-images';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService: ConfigService<AppConfig> = app.get(ConfigService);
  const isDev: boolean =
    configService.get<string>('NODE_ENV') === 'development';

  // Derrière le proxy de l'hébergeur, toutes les requêtes arrivent de son IP :
  // le throttle (login 5/min) serait partagé par tous les utilisateurs. Un
  // seul saut de confiance : l'IP du client est la dernière ajoutée à
  // X-Forwarded-For par le proxy, les précédentes sont falsifiables.
  if (!isDev) {
    app.set('trust proxy', 1);
  }

  app.enableCors({
    origin: isDev ? '*' : process.env.ALLOWED_ORIGIN, // En dev on accepte tout
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Images des sets de prises (`db:import-board-images`). Un fichier ne change
  // jamais sous un même nom : le client peut le garder en cache.
  app.useStaticAssets(BOARD_IMAGES_DIR, {
    prefix: `${BOARD_IMAGES_ROUTE}/`,
    maxAge: '30d',
    immutable: true,
  });

  app.useGlobalFilters(new PrismaExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      enableDebugMessages: isDev,
    }),
  );

  const config: Omit<OpenAPIObject, 'paths'> = new DocumentBuilder()
    .setTitle('Kilterboard API')
    .setDescription('API for the Kilterboard climbing app')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document: OpenAPIObject = SwaggerModule.createDocument(app, config);
  if (isDev) {
    SwaggerModule.setup('api', app, document);
  }

  await app.listen(configService.get<number>('PORT') ?? 3000);
}
void bootstrap();
