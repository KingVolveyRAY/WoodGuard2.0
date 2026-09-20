import { Module } from '@nestjs/common';

import { CameraController } from './camera.controller.js';

@Module({
  controllers: [CameraController],
})
export class CameraModule {}
