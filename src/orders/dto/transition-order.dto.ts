import { IsIn } from 'class-validator';

export class TransitionOrderDto {
  @IsIn(['validar', 'confirmar', 'llegada', 'cancelar'])
  action: string;
}
