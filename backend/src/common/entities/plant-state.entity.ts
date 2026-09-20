import { Entity, Column, PrimaryColumn, OneToOne, JoinColumn } from 'typeorm';
import { Plant } from './plants.entity.js';

@Entity('plant_state')
export class PlantState {
  @PrimaryColumn()
  plant_id: number;

  @OneToOne(() => Plant)
  @JoinColumn({ name: 'plant_id' })
  plant: Plant;

  @Column({ type: 'real', nullable: true })
  temp_c: number | null;

  @Column({ type: 'real', nullable: true })
  air_humidity_pct: number | null;

  @Column({ type: 'real', nullable: true })
  soil_pct: number | null;

  @Column({ type: 'int', default: 0 })
  soil_low: number;

  @Column({ type: 'datetime', nullable: true })
  last_reading_at: Date | null;

  @Column({ type: 'int', nullable: true })
  pest_detected: number | null;

  @Column({ type: 'text', nullable: true })
  pest_label: string | null;

  @Column({ type: 'real', nullable: true })
  pest_confidence: number | null;

  @Column({ type: 'datetime', nullable: true })
  pest_checked_at: Date | null;

  @Column({ type: 'int', default: 0 })
  incomplete: number;

  @Column({ type: 'text' })
  status: string;

  @Column({ type: 'text' })
  reasons_json: string;
}

