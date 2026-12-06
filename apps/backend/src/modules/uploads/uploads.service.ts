import {
  BadRequestException,
  Injectable,
  Logger,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { basename, join, resolve } from 'path';
import { MAX_IMAGE_FILE_SIZE_BYTES } from '../../common/constants/app.constants';

export interface StoredFileResult {
  fileName: string;
  filePath: string;
  publicUrl: string;
}

type DetectedImageType = {
  ext: 'jpg' | 'png' | 'webp';
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
};

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);
  private readonly uploadRoot: string;
  private readonly maxFileSizeBytes: number;

  constructor(private readonly configService: ConfigService) {
    const uploadDir = this.configService.get<string>('UPLOAD_DIR') || 'uploads';
    this.uploadRoot = resolve(process.cwd(), uploadDir);
    this.maxFileSizeBytes =
      Number(this.configService.get<number>('MAX_FILE_SIZE')) ||
      MAX_IMAGE_FILE_SIZE_BYTES;
  }

  validateImageFile(file: Express.Multer.File): DetectedImageType {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Uploaded image file is empty');
    }

    if (file.size > this.maxFileSizeBytes || file.buffer.length > this.maxFileSizeBytes) {
      throw new PayloadTooLargeException(
        `File exceeds maximum allowed size of ${Math.floor(this.maxFileSizeBytes / (1024 * 1024))} MB`,
      );
    }

    const detected = this.detectImageMagicBytes(file.buffer);
    if (!detected) {
      throw new BadRequestException(
        'Only valid JPEG, PNG, and WebP images are allowed',
      );
    }

    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (file.mimetype && !allowedMimes.includes(file.mimetype.toLowerCase())) {
      throw new BadRequestException(
        'Unsupported image MIME type. Allowed formats: JPEG, PNG, WebP',
      );
    }

    return detected;
  }

  async saveImage(
    file: Express.Multer.File,
    subdir: 'products' | 'outfits',
  ): Promise<StoredFileResult> {
    const detected = this.validateImageFile(file);
    const targetDir = resolve(this.uploadRoot, subdir);
    this.assertInsideUploadRoot(targetDir);

    await mkdir(targetDir, { recursive: true });

    const fileName = `${randomUUID()}.${detected.ext}`;
    const absoluteTargetPath = resolve(targetDir, basename(fileName));
    this.assertInsideUploadRoot(absoluteTargetPath);

    await writeFile(absoluteTargetPath, file.buffer);

    const relativePath = `${subdir}/${fileName}`;
    return {
      fileName,
      filePath: relativePath,
      publicUrl: `/uploads/${relativePath}`,
    };
  }

  async deleteFile(relativePath: string): Promise<void> {
    if (!relativePath) {
      return;
    }

    const normalized = relativePath.replace(/^\/+uploads\/+/i, '').replace(/\\/g, '/');
    const absolutePath = resolve(this.uploadRoot, normalized);

    if (!absolutePath.startsWith(this.uploadRoot)) {
      this.logger.warn(`Blocked unsafe file delete attempt: ${relativePath}`);
      return;
    }

    try {
      await unlink(absolutePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.logger.warn(
          `Unable to remove local file ${join(relativePath)}: ${error instanceof Error ? error.message : 'unknown error'}`,
        );
      }
    }
  }

  private assertInsideUploadRoot(targetPath: string): void {
    if (
      targetPath !== this.uploadRoot &&
      !targetPath.startsWith(this.uploadRoot + '\\') &&
      !targetPath.startsWith(this.uploadRoot + '/')
    ) {
      throw new BadRequestException('Invalid upload path');
    }
  }

  private detectImageMagicBytes(buffer: Buffer): DetectedImageType | null {
    if (buffer.length < 12) {
      return null;
    }

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { ext: 'jpg', mime: 'image/jpeg' };
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return { ext: 'png', mime: 'image/png' };
    }

    // WebP: RIFF....WEBP
    if (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return { ext: 'webp', mime: 'image/webp' };
    }

    return null;
  }
}
