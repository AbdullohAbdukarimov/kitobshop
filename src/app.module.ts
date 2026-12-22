import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { BookModule } from './book/book.module.js';
import { ReviewModule } from './review/review.module.js';
import { UsersModule } from './users/users.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'kitobshop',
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const dbType = configService.get<string>('DB_TYPE') ?? 'sqlite';
        const synchronize =
          configService.get<string>('DB_SYNCHRONIZE') !== 'false';

        if (dbType === 'postgres') {
          return {
            type: 'postgres',
            host: configService.get<string>('DB_HOST') ?? 'localhost',
            port: Number(configService.get<string>('DB_PORT') ?? 5432),
            username: configService.get<string>('DB_USER') ?? 'postgres',
            password: configService.get<string>('DB_PASSWORD') ?? 'postgres',
            database: configService.get<string>('DB_NAME') ?? 'kitobshop',
            autoLoadEntities: true,
            synchronize,
          };
        }

        const databaseFile =
          configService.get<string>('DATABASE_FILE') ?? 'data/kitobshop.db';
        if (databaseFile !== ':memory:') {
          mkdirSync(dirname(databaseFile), { recursive: true });
        }

        return {
          type: 'better-sqlite3',
          database: databaseFile,
          autoLoadEntities: true,
          synchronize,
        };
      },
      dataSourceFactory: async (options) => {
        const dataSource = await new DataSource(options!).initialize();
        if (options?.type === 'better-sqlite3') {
          await dataSource.query('PRAGMA foreign_keys = ON');
        }
        return dataSource;
      },
    }),
    UsersModule,
    AuthModule,
    BookModule,
    ReviewModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
