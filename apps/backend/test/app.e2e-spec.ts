import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/database/prisma.service';

describe('Health Endpoint (e2e)', () => {
  let app: INestApplication;
  let prismaHealthy = true;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        isHealthy: jest.fn(async () => prismaHealthy),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health returns 200 with standard response envelope when database is up', async () => {
    prismaHealthy = true;

    const response = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        success: true,
        message: 'Service is healthy',
        data: expect.objectContaining({
          status: 'ok',
          service: 'vestyle-backend',
          database: 'up',
        }),
      }),
    );
  });

  it('GET /api/v1/health returns 503 with standard error envelope when database is down', async () => {
    prismaHealthy = false;

    const response = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(503);

    expect(response.body).toEqual(
      expect.objectContaining({
        success: false,
        statusCode: 503,
        message: 'Database connection is unavailable',
        data: expect.objectContaining({
          status: 'degraded',
          database: 'down',
        }),
      }),
    );
  });

  it('GET /api/v1/unknown-route returns 404 with standard error envelope', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/unknown-route')
      .expect(404);

    expect(response.body).toEqual(
      expect.objectContaining({
        success: false,
        statusCode: 404,
      }),
    );
  });
});
