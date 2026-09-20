var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Injectable, UnauthorizedException } from '@nestjs/common';
let DeviceKeyGuard = class DeviceKeyGuard {
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const key = request.headers['x-device-key'];
        if (!key || key !== (process.env.DEVICE_KEY || 'default-secret-key')) {
            throw new UnauthorizedException('Invalid device key');
        }
        return true;
    }
};
DeviceKeyGuard = __decorate([
    Injectable()
], DeviceKeyGuard);
export { DeviceKeyGuard };
//# sourceMappingURL=device-key.guard.js.map