import { ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns ok status when PostgreSQL responds', async () => {
    const prismaMock = {
      isHealthy: jest.fn().mockResolvedValue(true),
    } as unknown as PrismaService;

    const service = new HealthService(prismaMock);
    const result = await service.getHealth();

    expect(result.status).toBe('ok');
    expect(result.database).toBe('up');
    expect(result.service).toBe('vestyle-backend');
    expect(typeof result.timestamp).toBe('string');
  });

  it('throws 503 ServiceUnavailableException when PostgreSQL is unreachable', async () => {
    const prismaMock = {
      isHealthy: jest.fn().mockResolvedValue(false),
    } as unknown as PrismaService;

    const service = new HealthService(prismaMock);

    await expect(service.getHealth()).rejects.toThrow(
      ServiceUnavailableException,
    );
  });
});
