import { Injectable, NotFoundException, ConflictException, PreconditionFailedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import * as crypto from 'crypto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private repo: Repository<Product>,
  ) {}

  private generateEtag(product: Product) {
    return crypto.createHash('sha1').update(JSON.stringify(product)).digest('hex');
  }

  async findAll(query: any) {
    const { page = 1, limit = 10, q, category, price_min, price_max, is_active, sort } = query;

    const where: any = {};
    if (q) where.name = Like(`%${q}%`);
    if (category) where.category = category;
    if (is_active !== undefined) where.isActive = is_active === 'true';
    if (price_min || price_max) {
      where.price = {};
      if (price_min) where.price['$gte'] = price_min;
      if (price_max) where.price['$lte'] = price_max;
    }

    const [items, total] = await this.repo.findAndCount({
      where,
      take: Math.min(+limit, 100),
      skip: (+page - 1) * +limit,
      order: sort
        ? Object.fromEntries(
            sort.split(',').map((s) => {
              const [field, dir] = s.split(':');
              return [field, dir.toUpperCase()];
            }),
          )
        : { createdAt: 'DESC' },
    });

    return {
      data: items,
      meta: {
        page: +page,
        limit: +limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const product = await this.repo.findOne({ where: { id } });
    if (!product) throw new NotFoundException(`Producto ${id} no encontrado`);
    product.etag = this.generateEtag(product);
    return product;
  }

  async create(dto: CreateProductDto) {
    const product = this.repo.create(dto);
    const saved = await this.repo.save(product);
    saved.etag = this.generateEtag(saved);
    return this.repo.save(saved);
  }

  async update(id: number, dto: UpdateProductDto, ifMatch?: string) {
    const product = await this.findOne(id);
    const currentEtag = this.generateEtag(product);

    if (ifMatch && ifMatch !== currentEtag) {
      throw new PreconditionFailedException('ETag inválido');
    }

    Object.assign(product, dto);
    const updated = await this.repo.save(product);
    updated.etag = this.generateEtag(updated);
    return this.repo.save(updated);
  }

  async remove(id: number) {
    const product = await this.findOne(id);
    product.isActive = false;
    return this.repo.save(product);
  }
}
