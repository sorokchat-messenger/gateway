import { MiddlewareConsumer, Module, NestModule, RequestMethod } from "@nestjs/common";
import { AuditService } from "./audit.service.js";
import { AuditMiddleware } from "./audit.middleware.js";

@Module({
    providers: [AuditService],
    exports: [AuditService]
})
export class AuditModule implements NestModule {
    public configure(consumer: MiddlewareConsumer): void {
        consumer.apply(AuditMiddleware).forRoutes({ path: "*", method: RequestMethod.ALL });
    }
}