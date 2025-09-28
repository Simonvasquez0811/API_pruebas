import { IsNotEmpty, IsArray, IsString } from 'class-validator';

export class CreateOrderDto {
  @IsArray()
  @IsNotEmpty()
  items: { productId: number; quantity: number }[];

  @IsString()
  @IsNotEmpty()
  address: string;
}
