import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from '../book/entities/book.entity.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { Review } from './entities/review.entity.js';

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,
  ) {}

  findAll(): Promise<Review[]> {
    return this.reviewRepository.find({
      relations: { book: true },
      order: { id: 'ASC' },
    });
  }

  async create(dto: CreateReviewDto): Promise<Review> {
    const book = await this.bookRepository.findOneBy({ id: dto.bookId });
    if (!book) {
      throw new NotFoundException(`Book with id ${dto.bookId} not found`);
    }

    const review = this.reviewRepository.create({
      text: dto.text,
      rating: dto.rating,
      book,
    });

    return this.reviewRepository.save(review);
  }

  async remove(id: number): Promise<{ message: string; id: number }> {
    const review = await this.reviewRepository.findOneBy({ id });
    if (!review) {
      throw new NotFoundException(`Review with id ${id} not found`);
    }

    await this.reviewRepository.delete(id);
    return { message: 'Review deleted successfully', id };
  }
}
