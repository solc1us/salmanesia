import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ChatService } from './chat/chat.service';
import { ChatController } from './chat/chat.controller';
import { ChatModule } from './chat/chat.module';
import { AttendanceService } from './attendance/attendance.service';
import { AttendanceController } from './attendance/attendance.controller';
import { AttendanceModule } from './attendance/attendance.module';
import { RegistrationsService } from './registrations/registrations.service';
import { RegistrationsController } from './registrations/registrations.controller';
import { RegistrationsModule } from './registrations/registrations.module';
import { EventsService } from './events/events.service';
import { EventsController } from './events/events.controller';
import { EventsModule } from './events/events.module';
import { AuthService } from './auth/auth.service';
import { AuthController } from './auth/auth.controller';
import { AuthModule } from './auth/auth.module';
import { PrismaService } from './prisma/prisma.service';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [ChatModule, AttendanceModule, RegistrationsModule, EventsModule, AuthModule, PrismaModule],
  controllers: [AppController, ChatController, AttendanceController, RegistrationsController, EventsController, AuthController],
  providers: [AppService, ChatService, AttendanceService, RegistrationsService, EventsService, AuthService, PrismaService],
})
export class AppModule {}
