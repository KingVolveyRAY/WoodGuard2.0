import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Plant } from './plants.entity.js';

@Entity('events')
export class Event {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'text' })
  type: string;

  @Column({ type: 'text' })
  message: string;

  @ManyToOne(() => Plant, { nullable: true })
  @JoinColumn({ name: 'plant_id' })
  plant: Plant | null;

  @Column({ type: 'datetime' })
  created_at: Date;
}

