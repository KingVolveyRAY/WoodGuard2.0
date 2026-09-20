import { Controller, Get, Res, Req } from '@nestjs/common';
import { Response, Request } from 'express';
import * as http from 'http';

@Controller('api/camera')
export class CameraController {
  @Get('stream')
  stream(@Req() req: Request, @Res() res: Response) {
    const camHost = process.env.CAM_HOST || '127.0.0.1'; // Can be set via settings/env
    const camPort = process.env.CAM_PORT || 81; // Simulator or real ESP32-CAM

    // In a real scenario, this would use a persistent connection or RTSP
    // For ESP32-CAM MJPEG, we simply proxy the HTTP stream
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
      console.error(`Camera proxy error: ${e.message}`);
      res.status(502).end();
    });

    req.on('close', () => {
      proxyReq.destroy();
    });

    proxyReq.end();
  }
}
