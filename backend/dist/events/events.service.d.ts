import { Observable } from 'rxjs';
import { MessageEvent } from '@nestjs/common';
export declare class EventsService {
    private eventSubject;
    getEventStream(): Observable<MessageEvent>;
    emit(type: string, data: any): void;
}
