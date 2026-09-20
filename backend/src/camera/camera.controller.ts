import { Controller, Get, Post, Res, Req, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response, Request } from 'express';
import * as http from 'http';
import { StatusService } from '../status/status.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import FormData from 'form-data';

@Controller('api/camera')
export class CameraController {
  private consecutivePositives = 0;
  private consecutiveNegatives = 0;

  constructor(
    private readonly statusService: StatusService,
    private readonly notificationsService: NotificationsService
  ) {}

  @Get('stream')
  stream(@Req() req: Request, @Res() res: Response) {
    const camHost = process.env.CAM_HOST || '127.0.0.1';
    const camPort = process.env.CAM_PORT || 81;

    const options = {
      hostname: camHost,
      port: camPort,
      path: '/stream',
      method: 'GET',
    };

    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 200, proxyRes.headers as any);
      proxyRes.pipe(res, { end: true });
    });

    proxyReq.on('error', (e) => {
      res.status(502).end();
    });

    req.on('close', () => {
      proxyReq.destroy();
    });

    proxyReq.end();
  }

  @Post('detect')
  @UseInterceptors(FileInterceptor('file'))
  async detect(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      return { success: false, message: 'No file uploaded' };
    }

    this.statusService.setCameraConnection('online');

    const detectorUrl = process.env.DETECTOR_URL || 'http://127.0.0.1:8000/detect';
    const formData = new FormData();
    formData.append('file', file.buffer, { filename: 'webcam.jpg', contentType: 'image/jpeg' });
    formData.append('pest_labels', 'hama,bird,cat,dog,mouse,bug,person'); // Added person for easy webcam testing

    try {
      const detResponse = await fetch(detectorUrl, {
        method: 'POST',
        body: formData as any,
        signal: AbortSignal.timeout(5000)
      }).catch(() => null);

      if (!detResponse || !detResponse.ok) {
        return { success: false, message: 'Detector failed' };
      }

      const result = await detResponse.json();

      // Debouncing logic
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
        this.notificationsService.sendNotification('pest', 'Hama terdeteksi dari Web Dashboard!', file.buffer);
      } else if (currentState && this.consecutiveNegatives >= 3) {
        this.statusService.setPestActive(false);
      }

      return {
        success: true,
        detected: result.detected,
        boxes: result.boxes,
        label: result.label
      };
    } catch (e: any) {
      return { success: false, message: e.message };
    }
  }
}
