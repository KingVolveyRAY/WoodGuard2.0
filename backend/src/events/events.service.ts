import { Injectable } from '@nestjs/common';
import { Subject, Observable } from 'rxjs';
import { MessageEvent } from '@nestjs/common';

@Injectable()
export class EventsService {
  private eventSubject = new Subject<MessageEvent>();

  getEventStream(): Observable<MessageEvent> {
    return this.eventSubject.asObservable();
  }

  emit(type: string, data: any) {
    this.eventSubject.next({ data: JSON.stringify(data), type });
  }
}
