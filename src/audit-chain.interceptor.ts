import {
    CallHandler,
    ExecutionContext,
    Injectable,
    NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Blockchain } from '@sorokchat-messenger/blockchain';
import { Sha256Hashing } from '@sorokchat-messenger/cryptography-node';

interface RequestLike {
    readonly method?: string;
    readonly url?: string;
    readonly ip?: string;
    readonly user?: { readonly id?: string };
}

interface ResponseLike {
    readonly statusCode?: number;
}

export interface HttpAuditRecord {
    readonly method: string;
    readonly url: string;
    readonly statusCode: number;
    readonly actorId: string;
    readonly ip: string;
    readonly timestamp: string;
}

@Injectable()
export class AuditChainInterceptor implements NestInterceptor {
    private readonly _chain: Blockchain<HttpAuditRecord>;

    public constructor() {
        this._chain = new Blockchain<HttpAuditRecord>(new Sha256Hashing());
    }

    public intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
        if (context.getType() !== 'http') {
            return next.handle();
        }

        const http = context.switchToHttp();
        const request = http.getRequest<RequestLike>();
        const response = http.getResponse<ResponseLike>();

        const method = request.method ?? 'UNKNOWN';
        const url = request.url ?? '/';
        const actorId = request.user?.id ?? 'anonymous';
        const ip = request.ip ?? 'unknown';

        return next.handle().pipe(
            tap({
                next: () => {
                    const record: HttpAuditRecord = {
                        method,
                        url,
                        statusCode: response.statusCode ?? 200,
                        actorId,
                        ip,
                        timestamp: new Date().toISOString(),
                    };

                    this._chain.add(record)
                },
            }),
        );
    }
}