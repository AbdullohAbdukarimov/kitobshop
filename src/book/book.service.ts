import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateBookDto } from './dto/create-book.dto.js';
import { Book } from './entities/book.entity.js';

@Injectable()
export class BookService {
  constructor(
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,
  ) {}

  findAll(): Promise<Book[]> {
    return this.bookRepository.find({
      relations: { reviews: true },
      order: { id: 'ASC' },
    });
  }

  create(dto: CreateBookDto): Promise<Book> {
    const book = this.bookRepository.create({
      title: dto.title,
      author: dto.author,
    });
    return this.bookRepository.save(book);
  }
}
