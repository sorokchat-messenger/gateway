import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction } from 'express';
import { AuditService, type HttpAuditRecord } from './audit.service.js';

export interface HttpReq {
    readonly method?: string;
    readonly originalUrl?: string;
    readonly url?: string;
    readonly ip?: string;
    readonly user?: { readonly id?: string };
}

export interface HttpRes {
    readonly statusCode?: number;
    on(event: 'finish', listener: () => void): void;
}

@Injectable()
export class AuditMiddleware implements NestMiddleware {
    public constructor(private readonly auditService: AuditService) { }

    public use(request: HttpReq, response: HttpRes, next: NextFunction): void {
        response.on('finish', () => {
            const record: HttpAuditRecord = {
                method: request.method ?? 'UNKNOWN',
                url: request.originalUrl ?? request.url ?? '/',
                statusCode: response.statusCode ?? 200,
                actorId: request.user?.id ?? 'anonymous',
                ip: request.ip ?? 'unknown',
                timestamp: new Date().toISOString(),
            };

            void this.auditService.add(record);
        });

        next();
    }
}