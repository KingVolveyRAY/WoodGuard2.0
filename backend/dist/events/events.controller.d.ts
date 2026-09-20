import { EventsService } from './events.service.js';
import { Observable } from 'rxjs';
import { MessageEvent } from '@nestjs/common';
export declare class EventsController {
    private readonly eventsService;
    constructor(eventsService: EventsService);
    streamEvents(): Observable<MessageEvent>;
}
