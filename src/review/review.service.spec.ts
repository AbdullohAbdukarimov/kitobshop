import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Book } from '../book/entities/book.entity.js';
import { Review } from './entities/review.entity.js';
import { ReviewService } from './review.service.js';

describe('ReviewService', () => {
  let service: ReviewService;
  const mockReviewRepo = {
    find: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    findOneBy: vi.fn(),
    delete: vi.fn(),
  };
  const mockBookRepo = {
    findOneBy: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReviewService,
        { provide: getRepositoryToken(Review), useValue: mockReviewRepo },
        { provide: getRepositoryToken(Book), useValue: mockBookRepo },
      ],
    }).compile();

    service = moduleRef.get(ReviewService);
  });

  it('findAll returns reviews with book relation', async () => {
    const expected = [{ id: 1, text: 'Great', rating: 5, book: { id: 1 } }];
    mockReviewRepo.find.mockResolvedValue(expected);

    const result = await service.findAll();

    expect(result).toEqual(expected);
    expect(mockReviewRepo.find).toHaveBeenCalledWith({
      relations: { book: true },
      order: { id: 'ASC' },
    });
  });

  it('create throws NotFoundException when book does not exist', async () => {
    mockBookRepo.findOneBy.mockResolvedValue(null);

    await expect(
      service.create({ text: 'Nice', rating: 4, bookId: 999 }),
    ).rejects.toThrow(NotFoundException);
    expect(mockReviewRepo.save).not.toHaveBeenCalled();
  });

  it('create saves and returns a review when book exists', async () => {
    const book = { id: 1, title: 'Book', author: 'Author' };
    const created = { text: 'Nice', rating: 4, book };
    const saved = { id: 10, ...created, createdAt: new Date() };
    mockBookRepo.findOneBy.mockResolvedValue(book);
    mockReviewRepo.create.mockReturnValue(created);
    mockReviewRepo.save.mockResolvedValue(saved);

    const result = await service.create({ text: 'Nice', rating: 4, bookId: 1 });

    expect(result).toEqual(saved);
    expect(mockReviewRepo.create).toHaveBeenCalledWith({
      text: 'Nice',
      rating: 4,
      book,
    });
  });

  it('remove throws NotFoundException when review does not exist', async () => {
    mockReviewRepo.findOneBy.mockResolvedValue(null);

    await expect(service.remove(404)).rejects.toThrow(NotFoundException);
    expect(mockReviewRepo.delete).not.toHaveBeenCalled();
  });

  it('remove deletes the review when it exists', async () => {
    mockReviewRepo.findOneBy.mockResolvedValue({ id: 3 });
    mockReviewRepo.delete.mockResolvedValue({ affected: 1 });

    const result = await service.remove(3);

    expect(mockReviewRepo.delete).toHaveBeenCalledWith(3);
    expect(result).toEqual({ message: 'Review deleted successfully', id: 3 });
  });
});
