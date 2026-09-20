import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class DeviceKeyGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    const key = request.headers['x-device-key'];
    
    // In production, this would be validated against process.env.DEVICE_KEY
    if (!key || key !== (process.env.DEVICE_KEY || 'default-secret-key')) {
      throw new UnauthorizedException('Invalid device key');
    }
    
    return true;
  }
}
