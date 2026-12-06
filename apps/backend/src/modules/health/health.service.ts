import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

export interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  timestamp: string;
  database: 'up' | 'down';
  uptimeSeconds: number;
}

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async getHealth(): Promise<HealthStatus> {
    const dbHealthy = await this.prisma.isHealthy();

    const payload: HealthStatus = {
      status: dbHealthy ? 'ok' : 'degraded',
      service: 'vestyle-backend',
      timestamp: new Date().toISOString(),
      database: dbHealthy ? 'up' : 'down',
      uptimeSeconds: Math.floor(process.uptime()),
    };

    if (!dbHealthy) {
      throw new ServiceUnavailableException({
        message: 'Database connection is unavailable',
        data: payload,
      });
    }

    return payload;
  }
}
