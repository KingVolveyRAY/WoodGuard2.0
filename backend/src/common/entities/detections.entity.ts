import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Plant } from './plants.entity.js';
import { Mission } from './missions.entity.js';

@Entity('detections')
export class Detection {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Plant, { nullable: true })
  @JoinColumn({ name: 'plant_id' })
  plant: Plant | null;

  @ManyToOne(() => Mission, { nullable: true })
  @JoinColumn({ name: 'mission_id' })
  mission: Mission | null;

  @Column({ type: 'int' })
  detected: number;

  @Column({ type: 'text', nullable: true })
  label: string | null;

  @Column({ type: 'real' })
  confidence: number;

  @Column({ type: 'text' })
  boxes_json: string;

  @Column({ type: 'text', nullable: true })
  image_path: string | null;

  @Column({ type: 'text' })
  source: string;

  @Column({ type: 'datetime' })
  created_at: Date;
}

