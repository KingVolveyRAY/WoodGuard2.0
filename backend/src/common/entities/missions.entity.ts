import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('missions')
export class Mission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'text' })
  state: string;

  @Column({ type: 'text' })
  trigger: string;

  @Column({ type: 'text', nullable: true })
  route_json: string;

  @Column({ type: 'int', default: 0 })
  stations_total: number;

  @Column({ type: 'int', default: 0 })
  stations_done: number;

  @Column({ type: 'datetime' })
  started_at: Date;

  @Column({ type: 'datetime', nullable: true })
  ended_at: Date | null;

  @Column({ type: 'text', nullable: true })
  result_note: string | null;
}

