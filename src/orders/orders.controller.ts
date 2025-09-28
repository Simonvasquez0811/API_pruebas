import { Controller, Get, Post, Body, Param, Patch, Query, UseGuards, Headers, Req } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { TransitionOrderDto } from './dto/transition-order.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  findAll(@Query() query: any) {
    return this.ordersService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ordersService.findOne(+id);
  }

  @Post()
  @Roles('comprador')
  create(@Body() dto: CreateOrderDto, @Req() req, @Headers('idempotency-key') idemKey: string) {
    return this.ordersService.create(dto, req.user.id, idemKey);
  }

  @Patch(':id')
  @Roles('admin', 'comprador')
  update(@Param('id') id: string, @Body() dto: Partial<CreateOrderDto>, @Headers('if-match') ifMatch: string) {
    return this.ordersService.update(+id, dto, ifMatch);
  }

  @Post(':id/transitions')
  @Roles('admin', 'vendedor', 'comprador')
  transition(@Param('id') id: string, @Body() dto: TransitionOrderDto, @Req() req) {
    return this.ordersService.transition(+id, dto, req.user);
  }
}
