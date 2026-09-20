import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Plant } from './plants.entity.js';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'text' })
  type: string;

  @ManyToOne(() => Plant, { nullable: true })
  @JoinColumn({ name: 'plant_id' })
  plant: Plant | null;

  @Column({ type: 'text' })
  channel: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'text' })
  status: string;

  @Column({ type: 'text', nullable: true })
  error: string | null;

  @Column({ type: 'datetime' })
  created_at: Date;
}

