import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private repo: Repository<User>,
  ) {}

  async findByUsername(username: string) {
    return this.repo.findOne({ where: { username } });
  }

  async findById(id: number) {
    return this.repo.findOne({ where: { id } });
  }

  async create(dto: CreateUserDto) {
    const hash = await bcrypt.hash(dto.password, 10);
    const user = this.repo.create({ ...dto, password: hash });
    return this.repo.save(user);
  }

  // se mantiene el seed inicial
  async seed() {
    const count = await this.repo.count();
    if (count === 0) {
      const users = [
        { username: 'admin', password: '1234', role: 'admin' },
        { username: 'vendedor', password: '1234', role: 'vendedor' },
        { username: 'comprador', password: '1234', role: 'comprador' },
        { username: 'consultor', password: '1234', role: 'consultor' },
      ];
      for (const u of users) {
        const hash = await bcrypt.hash(u.password, 10);
        await this.repo.save({ ...u, password: hash });
      }
    }
  }
}
