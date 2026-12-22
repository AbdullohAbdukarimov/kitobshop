import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { BookService } from './book.service.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { Book } from './entities/book.entity.js';

@ApiTags('Book')
@Controller('book')
export class BookController {
  constructor(private readonly bookService: BookService) {}

  @Get()
  @ApiOperation({ summary: 'Get all books with their reviews' })
  @ApiOkResponse({ description: 'List of books', type: [Book] })
  findAll(): Promise<Book[]> {
    return this.bookService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new book' })
  @ApiCreatedResponse({ description: 'Book created', type: Book })
  create(@Body() dto: CreateBookDto): Promise<Book> {
    return this.bookService.create(dto);
  }
}
