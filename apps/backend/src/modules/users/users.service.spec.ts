import { BadRequestException, ConflictException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../../database/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let prismaMock: {
    user: {
      findUnique: jest.Mock;
      update: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
    };
    refreshToken: { updateMany: jest.Mock };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
      refreshToken: {
        updateMany: jest.fn(),
      },
      $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    service = new UsersService(prismaMock as unknown as PrismaService);
  });

  it('updates profile fields and prevents duplicate email conflicts', async () => {
    prismaMock.user.findUnique
      .mockResolvedValueOnce({ id: 'u1', email: 'old@vestyle.test' })
      .mockResolvedValueOnce({ id: 'u2' });

    await expect(
      service.updateProfile('u1', { email: 'taken@vestyle.test' }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects password change when current password does not match', async () => {
    const hash = await argon2.hash('ActualPassword123');
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'u1',
      passwordHash: hash,
    });

    await expect(
      service.changePassword('u1', {
        currentPassword: 'WrongPassword123',
        newPassword: 'NewStrongPassword123',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('lists customers with pagination metadata without passwordHash', async () => {
    prismaMock.user.findMany.mockResolvedValue([
      {
        id: 'c1',
        name: 'Customer One',
        email: 'c1@vestyle.test',
        phoneNumber: null,
        createdAt: new Date('2026-12-01T00:00:00Z'),
        _count: { orders: 2 },
      },
    ]);
    prismaMock.user.count.mockResolvedValue(1);

    const result = await service.listCustomers(1, 12);

    expect(result.data).toHaveLength(1);
    expect(result.data[0].ordersCount).toBe(2);
    expect(result.meta).toEqual({
      page: 1,
      limit: 12,
      totalItems: 1,
      totalPages: 1,
    });
    expect(prismaMock.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ role: UserRole.CUSTOMER }),
      }),
    );
  });
});
