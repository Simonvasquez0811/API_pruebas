import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  buyerId: number; // Comprador que crea el pedido

  @Column({ nullable: true })
  sellerId: number; // Vendedor asignado

  @Column({ type: 'json' })
  items: any[]; // Lista de productos { productId, quantity }

  @Column()
  address: string;

  @Column({ default: 'inicio' })
  status: string; // inicio, validacion, confirmacion, llegada

  @Column({ nullable: true })
  etag: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
