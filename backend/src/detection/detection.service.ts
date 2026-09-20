import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { StatusService } from '../status/status.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import FormData from 'form-data';

@Injectable()
export class DetectionService implements OnModuleInit, OnModuleDestroy {
  private timer: NodeJS.Timeout;
  private consecutivePositives = 0;
  private consecutiveNegatives = 0;
  
  constructor(
    private readonly statusService: StatusService,
    private readonly notificationsService: NotificationsService
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => this.runDetectionLoop(), 2000); // PRD: detect_interval_s
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async runDetectionLoop() {
    try {
      const camHost = process.env.CAM_HOST || '127.0.0.1';
      const camPort = process.env.CAM_PORT || 80;
      
      // Fetch frame from ESP32-CAM /capture endpoint
      const response = await fetch(`http://${camHost}:${camPort}/capture`, { signal: AbortSignal.timeout(3000) }).catch(() => null);
      
      if (!response || !response.ok) {
        this.statusService.setCameraConnection('offline');
        return;
      }
      
      this.statusService.setCameraConnection('online');
      const imageBuffer = await response.arrayBuffer();

      // Send to FastAPI Detector
      const detectorUrl = process.env.DETECTOR_URL || 'http://127.0.0.1:8000/detect';
      
      const formData = new FormData();
      formData.append('file', Buffer.from(imageBuffer), { filename: 'capture.jpg', contentType: 'image/jpeg' });
      formData.append('pest_labels', 'hama,bird,cat,dog,mouse,bug'); // Configurable via DB usually

      const detResponse = await fetch(detectorUrl, {
        method: 'POST',
        body: formData as any,
        signal: AbortSignal.timeout(5000)
      }).catch(() => null);

      if (!detResponse || !detResponse.ok) {
        return;
      }

      const result = await detResponse.json();
      
      // Debouncing logic: 2 of 3 positive, or 5s (3 frames) negative
      if (result.detected) {
        this.consecutivePositives++;
        this.consecutiveNegatives = 0;
      } else {
        this.consecutiveNegatives++;
        this.consecutivePositives = 0;
      }

      const currentState = this.statusService.getOverview().pest_active;
      
      if (!currentState && this.consecutivePositives >= 2) {
        this.statusService.setPestActive(true);
        // Trigger notification
        this.notificationsService.sendNotification('pest', 'Hama terdeteksi!');
      } else if (currentState && this.consecutiveNegatives >= 3) {
        this.statusService.setPestActive(false);
      }

    } catch (e) {
      // Handle timeout or other errors silently in loop
    }
  }
}
