import {
  BadRequestException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync } from 'fs';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { UploadsService } from './uploads.service';

const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52,
]);

function makeMulterFile(
  buffer: Buffer,
  mimetype = 'image/png',
  size = buffer.length,
): Express.Multer.File {
  return {
    fieldname: 'files',
    originalname: 'sample.png',
    encoding: '7bit',
    mimetype,
    size,
    buffer,
    destination: '',
    filename: '',
    path: '',
    stream: null as never,
  };
}

describe('UploadsService', () => {
  let tempDir: string;
  let service: UploadsService;

  beforeAll(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'vestyle-upload-test-'));
    service = new UploadsService(
      new ConfigService({
        UPLOAD_DIR: tempDir,
        MAX_FILE_SIZE: 5 * 1024 * 1024,
      }),
    );
  });

  afterAll(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('saves and deletes a valid PNG image inside upload root', async () => {
    const stored = await service.saveImage(
      makeMulterFile(VALID_PNG_BUFFER, 'image/png'),
      'products',
    );

    expect(stored.fileName).toMatch(/\.png$/);
    expect(stored.publicUrl).toMatch(/^\/uploads\/products\/.+\.png$/);
    const fullPath = join(tempDir, stored.filePath);
    expect(existsSync(fullPath)).toBe(true);

    await service.deleteFile(stored.filePath);
    expect(existsSync(fullPath)).toBe(false);
  });

  it('rejects non-image content disguised with image MIME type', () => {
    const fakeBuffer = Buffer.from('<?php echo "evil"; ?>');
    expect(() =>
      service.validateImageFile(makeMulterFile(fakeBuffer, 'image/jpeg')),
    ).toThrow(BadRequestException);
  });

  it('rejects files larger than 5 MB with PayloadTooLargeException', () => {
    expect(() =>
      service.validateImageFile(
        makeMulterFile(VALID_PNG_BUFFER, 'image/png', 6 * 1024 * 1024),
      ),
    ).toThrow(PayloadTooLargeException);
  });
});
