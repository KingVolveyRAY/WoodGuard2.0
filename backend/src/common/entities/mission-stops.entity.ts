import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Mission } from './missions.entity.js';
import { Plant } from './plants.entity.js';

@Entity('mission_stops')
export class MissionStop {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Mission)
  @JoinColumn({ name: 'mission_id' })
  mission: Mission;

  @ManyToOne(() => Plant)
  @JoinColumn({ name: 'plant_id' })
  plant: Plant;

  @Column({ type: 'datetime' })
  arrived_at: Date;

  @Column({ type: 'datetime', nullable: true })
  left_at: Date | null;

  @Column({ type: 'real', nullable: true })
  temp_c: number | null;

  @Column({ type: 'real', nullable: true })
  soil_pct: number | null;

  @Column({ type: 'int', nullable: true })
  pest_detected: number | null;

  @Column({ type: 'int', default: 0 })
  pump_ran: number;

  @Column({ type: 'int', default: 0 })
  complete: number;

  @Column({ type: 'text', nullable: true })
  status: string | null;
}

