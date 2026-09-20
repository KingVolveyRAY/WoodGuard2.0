import { Controller, Sse } from '@nestjs/common';
import { EventsService } from './events.service.js';
import { Observable } from 'rxjs';
import { MessageEvent } from '@nestjs/common';

@Controller('api/stream')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Sse('events')
  streamEvents(): Observable<MessageEvent> {
    return this.eventsService.getEventStream();
  }
}
