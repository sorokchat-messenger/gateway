import { Module } from "@nestjs/common";
import { AuthorizationModule } from "./authorization/authorization.module.js";
import { ConfigModule } from "@nestjs/config";
import {
  getConfigOptions,
  MicroservicesModule,
} from "../infrastructure/index.js";
import { ChatsModule } from "./chats/index.js";
import {AuditModule} from "./audit/index.js";

@Module({
  imports: [
    ConfigModule.forRoot(getConfigOptions()),
    MicroservicesModule,
    AuthorizationModule,
    ChatsModule,
    AuditModule
  ],
})
export class AppModule { }
