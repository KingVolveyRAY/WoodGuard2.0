import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { Plant } from './plants.entity.js';
import { Mission } from './missions.entity.js';

@Entity('readings')
@Index(['plant', 'created_at'])
export class Reading {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Plant, { nullable: true })
  @JoinColumn({ name: 'plant_id' })
  plant: Plant | null;

  @Column({ type: 'text' })
  device_id: string;

  @ManyToOne(() => Mission, { nullable: true })
  @JoinColumn({ name: 'mission_id' })
  mission: Mission | null;

  @Column({ type: 'text' })
  nav_state: string;

  @Column({ type: 'int' })
  station_index: number;

  @Column({ type: 'int' })
  moving: number;

  @Column({ type: 'int' })
  soil_valid: number;

  @Column({ type: 'real', nullable: true })
  temp_c: number | null;

  @Column({ type: 'real', nullable: true })
  air_humidity_pct: number | null;

  @Column({ type: 'int' })
  soil_raw: number;

  @Column({ type: 'real' })
  soil_pct: number;

  @Column({ type: 'int' })
  pump_on: number;

  @Column({ type: 'int' })
  buzzer_on: number;

  @Column({ type: 'real', nullable: true })
  obstacle_cm: number | null;

  @Column({ type: 'int', nullable: true })
  rssi: number | null;

  @Column({ type: 'datetime' })
  created_at: Date;
}

