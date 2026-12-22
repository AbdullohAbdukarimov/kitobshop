import {
  ConflictException,
  Injectable,
  Logger,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Role } from '../common/enums/role.enum.js';
import { hashPassword } from '../common/utils/password.util.js';
import { User } from './entities/user.entity.js';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: Role;
}

export type PublicUser = Omit<User, 'passwordHash'>;

function isUniqueConstraintError(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = error.driverError as { code?: string; errno?: number } | undefined;
  return (
    driverError?.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
    driverError?.code === 'SQLITE_CONSTRAINT' ||
    driverError?.code === '23505'
  );
}

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedDefaultAdmin();
  }

  private async seedDefaultAdmin(): Promise<void> {
    const email = this.configService.get<string>('ADMIN_EMAIL');
    const password = this.configService.get<string>('ADMIN_PASSWORD');
    const name = this.configService.get<string>('ADMIN_NAME') ?? 'KitobShop Admin';

    if (!email || !password) return;

    const existing = await this.findByEmail(email);
    if (existing) return;

    const passwordHash = await hashPassword(password);
    try {
      await this.create({
        name,
        email,
        passwordHash,
        role: Role.ADMIN,
      });
      this.logger.log(`Seeded default ADMIN user: ${email}`);
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
    }
  }

  async create(input: CreateUserInput): Promise<PublicUser> {
    const user = this.usersRepository.create({
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role ?? Role.USER,
    });

    try {
      const saved = await this.usersRepository.save(user);
      return this.toPublicUser(saved);
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email: email.toLowerCase() },
    });
  }

  async findById(id: number): Promise<PublicUser | null> {
    const user = await this.usersRepository.findOne({ where: { id } });
    return user ? this.toPublicUser(user) : null;
  }

  toPublicUser(user: User): PublicUser {
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }
}
