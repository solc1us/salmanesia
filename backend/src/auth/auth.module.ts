import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import { AdminGuard } from './admin.guard.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtGuard } from './jwt.guard.js';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET')?.trim();
        if (!secret) {
          throw new Error('JWT_SECRET is required');
        }
        const expiresIn = config.get<string>('JWT_EXPIRES_IN')?.trim() || '2h';
        if (!/^[1-9]\d*[smhd]$/.test(expiresIn)) {
          throw new Error('JWT_EXPIRES_IN must be a duration such as 2h');
        }
        return {
          secret,
          signOptions: {
            algorithm: 'HS256',
            expiresIn: expiresIn as JwtSignOptions['expiresIn'],
          },
          verifyOptions: { algorithms: ['HS256'] },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtGuard, AdminGuard],
  exports: [AuthService, JwtGuard, AdminGuard, JwtModule],
})
export class AuthModule {}
