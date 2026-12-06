import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import {
  CreateReviewDto,
  QueryReviewsDto,
  ReviewReplyDto,
  UpdateReviewDto,
} from './dto/review.dto';

const REVIEW_INCLUDE = {
  user: {
    select: {
      id: true,
      name: true,
    },
  },
  orderItem: {
    select: {
      id: true,
      productId: true,
      productName: true,
      size: true,
      color: true,
      order: {
        select: {
          id: true,
          orderNumber: true,
        },
      },
    },
  },
  reply: {
    include: {
      admin: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
} satisfies Prisma.ReviewInclude;

type ReviewWithRelations = Prisma.ReviewGetPayload<{
  include: typeof REVIEW_INCLUDE;
}>;

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listProductReviews(productId: string, query: QueryReviewsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const where: Prisma.ReviewWhereInput = {
      orderItem: { productId },
      ...(query.rating ? { rating: query.rating } : {}),
    };

    const orderBy: Prisma.ReviewOrderByWithRelationInput =
      query.sortBy === 'highest'
        ? { rating: 'desc' }
        : query.sortBy === 'lowest'
          ? { rating: 'asc' }
          : { createdAt: 'desc' };

    const [reviews, totalItems, allProductReviews] =
      await this.prisma.$transaction([
        this.prisma.review.findMany({
          where,
          include: REVIEW_INCLUDE,
          orderBy,
          skip: (page - 1) * limit,
          take: limit,
        }),
        this.prisma.review.count({ where }),
        this.prisma.review.findMany({
          where: { orderItem: { productId } },
          select: { rating: true },
        }),
      ]);

    const totalReviews = allProductReviews.length;
    const averageRating =
      totalReviews > 0
        ? Number(
            (
              allProductReviews.reduce((sum, r) => sum + r.rating, 0) /
              totalReviews
            ).toFixed(1),
          )
        : 0;

    return {
      data: reviews.map((review) => this.serializeReview(review)),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
        averageRating,
        totalReviews,
      },
    };
  }

  async listAdminReviews(query: QueryReviewsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;

    const where: Prisma.ReviewWhereInput = {
      ...(query.rating ? { rating: query.rating } : {}),
      ...(query.unrepliedOnly ? { reply: null } : {}),
      ...(query.search
        ? {
            OR: [
              { comment: { contains: query.search, mode: 'insensitive' } },
              {
                user: { name: { contains: query.search, mode: 'insensitive' } },
              },
              {
                orderItem: {
                  productName: { contains: query.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [reviews, totalItems] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where,
        include: REVIEW_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data: reviews.map((review) => this.serializeReview(review)),
      meta: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async createReview(userId: string, dto: CreateReviewDto) {
    const orderItem = await this.prisma.orderItem.findUnique({
      where: { id: dto.orderItemId },
      include: {
        order: {
          select: {
            id: true,
            userId: true,
            status: true,
          },
        },
        review: {
          select: { id: true },
        },
      },
    });

    if (!orderItem) {
      throw new NotFoundException('Order item not found');
    }

    if (orderItem.order.userId !== userId) {
      throw new ForbiddenException(
        'You can only review items from your own orders',
      );
    }

    if (orderItem.order.status !== OrderStatus.DELIVERED) {
      throw new ConflictException(
        'Only delivered order items can be reviewed',
      );
    }

    if (orderItem.review) {
      throw new ConflictException(
        'You have already reviewed this purchased item',
      );
    }

    const created = await this.prisma.review.create({
      data: {
        userId,
        orderItemId: dto.orderItemId,
        rating: dto.rating,
        comment: dto.comment,
      },
      include: REVIEW_INCLUDE,
    });

    return this.serializeReview(created);
  }

  async updateReview(userId: string, reviewId: string, dto: UpdateReviewDto) {
    const existing = await this.prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new NotFoundException('Review not found');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenException('You can only edit your own reviews');
    }

    const updated = await this.prisma.review.update({
      where: { id: reviewId },
      data: {
        ...(dto.rating !== undefined ? { rating: dto.rating } : {}),
        ...(dto.comment !== undefined ? { comment: dto.comment } : {}),
      },
      include: REVIEW_INCLUDE,
    });

    return this.serializeReview(updated);
  }

  async deleteReview(
    reviewId: string,
    requester: { id: string; role: UserRole },
  ) {
    const existing = await this.prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true, userId: true },
    });

    if (!existing) {
      throw new NotFoundException('Review not found');
    }

    if (requester.role !== UserRole.ADMIN && existing.userId !== requester.id) {
      throw new ForbiddenException('You cannot delete another customer review');
    }

    await this.prisma.review.delete({
      where: { id: reviewId },
    });

    return { id: reviewId, deleted: true };
  }

  async createReply(adminId: string, reviewId: string, dto: ReviewReplyDto) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      include: { reply: true },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    if (review.reply) {
      throw new ConflictException(
        'An admin reply already exists for this review',
      );
    }

    const reply = await this.prisma.reviewReply.create({
      data: {
        reviewId,
        adminId,
        reply: dto.comment,
      },
      include: {
        admin: { select: { id: true, name: true } },
      },
    });

    return {
      id: reply.id,
      reviewId: reply.reviewId,
      comment: reply.reply,
      adminName: reply.admin.name,
      createdAt: reply.createdAt,
      updatedAt: reply.updatedAt,
    };
  }

  async updateReply(adminId: string, reviewId: string, dto: ReviewReplyDto) {
    const existing = await this.prisma.reviewReply.findUnique({
      where: { reviewId },
    });

    if (!existing) {
      throw new NotFoundException('Admin reply not found for this review');
    }

    const updated = await this.prisma.reviewReply.update({
      where: { reviewId },
      data: {
        adminId,
        reply: dto.comment,
      },
      include: {
        admin: { select: { id: true, name: true } },
      },
    });

    return {
      id: updated.id,
      reviewId: updated.reviewId,
      comment: updated.reply,
      adminName: updated.admin.name,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  async deleteReply(reviewId: string) {
    const existing = await this.prisma.reviewReply.findUnique({
      where: { reviewId },
    });

    if (!existing) {
      throw new NotFoundException('Admin reply not found for this review');
    }

    await this.prisma.reviewReply.delete({
      where: { reviewId },
    });

    return { reviewId, deleted: true };
  }

  private serializeReview(review: ReviewWithRelations) {
    return {
      id: review.id,
      orderItemId: review.orderItemId,
      productId: review.orderItem.productId,
      productName: review.orderItem.productName,
      variantSummary: [review.orderItem.color, review.orderItem.size]
        .filter(Boolean)
        .join(' · '),
      orderNumber: review.orderItem.order.orderNumber,
      customer: {
        id: review.user.id,
        name: review.user.name,
      },
      rating: review.rating,
      comment: review.comment,
      adminReply: review.reply
        ? {
            id: review.reply.id,
            comment: review.reply.reply,
            adminName: review.reply.admin.name,
            createdAt: review.reply.createdAt,
            updatedAt: review.reply.updatedAt,
          }
        : null,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
    };
  }
}
