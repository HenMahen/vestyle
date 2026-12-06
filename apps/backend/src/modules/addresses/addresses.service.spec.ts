import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AddressesService } from './addresses.service';

describe('AddressesService', () => {
  let service: AddressesService;
  let prismaMock: {
    address: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
      delete: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prismaMock = {
      address: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb(prismaMock),
      ),
    };
    service = new AddressesService(prismaMock as unknown as PrismaService);
  });

  it('automatically sets the first customer address as default', async () => {
    prismaMock.address.count.mockResolvedValue(0);
    prismaMock.address.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.address.create.mockImplementation(async ({ data }) => ({
      id: 'addr-1',
      ...data,
    }));

    const created = await service.createAddress('user-a', {
      label: 'Home',
      recipientName: 'Ayu',
      phoneNumber: '081234567890',
      addressLine: 'Jl. Merdeka 10',
      city: 'Surabaya',
      province: 'East Java',
      postalCode: '60111',
      isDefault: false,
    });

    expect(created.isDefault).toBe(true);
  });

  it('rejects accessing an address owned by another customer with ForbiddenException', async () => {
    prismaMock.address.findUnique.mockResolvedValue({
      id: 'addr-1',
      userId: 'user-a',
    });

    await expect(service.getAddressById('user-b', 'addr-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('throws NotFoundException when address does not exist', async () => {
    prismaMock.address.findUnique.mockResolvedValue(null);

    await expect(service.deleteAddress('user-a', 'missing')).rejects.toThrow(
      NotFoundException,
    );
  });
});
