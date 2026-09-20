export declare class Mission {
    id: number;
    state: string;
    trigger: string;
    route_json: string;
    stations_total: number;
    stations_done: number;
    started_at: Date;
    ended_at: Date | null;
    result_note: string | null;
}
