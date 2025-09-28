import { Injectable, NotFoundException, ForbiddenException, PreconditionFailedException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { TransitionOrderDto } from './dto/transition-order.dto';
import * as crypto from 'crypto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private repo: Repository<Order>,
  ) {}

  private generateEtag(order: Order) {
    return crypto.createHash('sha1').update(JSON.stringify(order)).digest('hex');
  }

  async findAll(query: any) {
    const { page = 1, limit = 10, status, buyer_id, seller_id, sort } = query;

    const where: any = {};
    if (status) where.status = status;
    if (buyer_id) where.buyerId = +buyer_id;
    if (seller_id) where.sellerId = +seller_id;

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
    const order = await this.repo.findOne({ where: { id } });
    if (!order) throw new NotFoundException(`Pedido ${id} no encontrado`);
    order.etag = this.generateEtag(order);
    return order;
  }

  async create(dto: CreateOrderDto, buyerId: number, idemKey?: string) {
    if (!idemKey) throw new ConflictException('Falta Idempotency-Key');

    const exists = await this.repo.findOne({ where: { buyerId, address: dto.address, items: dto.items } });
    if (exists) return exists;

    const order = this.repo.create({ ...dto, buyerId, status: 'inicio' });
    const saved = await this.repo.save(order);
    saved.etag = this.generateEtag(saved);
    return this.repo.save(saved);
  }

  async update(id: number, dto: Partial<CreateOrderDto>, ifMatch?: string) {
    const order = await this.findOne(id);
    const currentEtag = this.generateEtag(order);

    if (ifMatch && ifMatch !== currentEtag) {
      throw new PreconditionFailedException('ETag inválido');
    }

    Object.assign(order, dto);
    const updated = await this.repo.save(order);
    updated.etag = this.generateEtag(updated);
    return this.repo.save(updated);
  }

  async transition(id: number, dto: TransitionOrderDto, user: any) {
    const order = await this.findOne(id);

    const validTransitions = {
      inicio: ['validar', 'cancelar'],
      validacion: ['confirmar'],
      confirmacion: ['llegada'],
      llegada: [],
    };

    if (!validTransitions[order.status].includes(dto.action)) {
      throw new ConflictException(`Transición no permitida desde ${order.status}`);
    }

    // RBAC simplificado
    if (user.role === 'comprador' && dto.action !== 'cancelar') {
      throw new ForbiddenException('El comprador solo puede cancelar en inicio');
    }
    if (user.role === 'consultor') {
      throw new ForbiddenException('El consultor no puede mutar pedidos');
    }

    if (dto.action === 'validar') order.status = 'validacion';
    if (dto.action === 'confirmar') order.status = 'confirmacion';
    if (dto.action === 'llegada') order.status = 'llegada';
    if (dto.action === 'cancelar') order.status = 'cancelado';

    const updated = await this.repo.save(order);
    updated.etag = this.generateEtag(updated);
    return this.repo.save(updated);
  }
}
