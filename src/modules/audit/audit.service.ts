import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Blockchain } from '@sorokchat-messenger/blockchain';
import type { IHashing } from '@sorokchat-messenger/cryptography-abstractions';
import { Sha256Hashing } from '@sorokchat-messenger/cryptography-node';

export interface HttpAuditRecord {
    readonly method: string;
    readonly url: string;
    readonly statusCode: number;
    readonly actorId: string;
    readonly ip: string;
    readonly timestamp: string;
}

@Injectable()
export class AuditService implements OnModuleInit, OnModuleDestroy {
    private readonly _hashingService: IHashing = new Sha256Hashing();
    private readonly _filePath: string;
    private readonly _records: HttpAuditRecord[] = [];
    private _chain: Blockchain<HttpAuditRecord>;
    private _writeQueue: Promise<void> = Promise.resolve();

    public constructor() {
        this._filePath = './data/audit-records.json';
        this._chain = new Blockchain<HttpAuditRecord>(this._hashingService);
    }

    public async onModuleInit(): Promise<void> {
        await this.load();
    }

    public async onModuleDestroy(): Promise<void> {
        await this.enqueueSave();
    }

    public async append(record: HttpAuditRecord): Promise<void> {
        this._records.push(record);
        await this._chain.add(record);
        await this.enqueueSave();
    }

    public async verify(): Promise<boolean> {
        return await this._chain.isValid();
    }

    private async load(): Promise<void> {
        this._chain = new Blockchain<HttpAuditRecord>(this._hashingService);
        this._records.length = 0;

        try {
            const raw = await readFile(this._filePath, 'utf8');
            const parsed: unknown = JSON.parse(raw);

            if (!Array.isArray(parsed)) {
                throw new Error('Audit JSON root must be an array');
            }

            for (const item of parsed as readonly HttpAuditRecord[]) {
                this._records.push(item);
                await this._chain.add(item);
            }
        } catch (error: unknown) {
            if (
                typeof error === 'object' &&
                error !== null &&
                'code' in error &&
                (error as { code?: unknown }).code === 'ENOENT'
            ) {
                return;
            }
            throw error;
        }
    }

    private enqueueSave(): Promise<void> {
        const task = this._writeQueue.then(() => this.save());
        this._writeQueue = task.catch(() => undefined);
        return task;
    }

    private async save(): Promise<void> {
        await mkdir(dirname(this._filePath), { recursive: true });
        const tempPath = `${this._filePath}.${process.pid}.${Date.now()}.tmp`;
        const content = JSON.stringify(this._records, null, 2);
        await writeFile(tempPath, content, 'utf8');
        await rename(tempPath, this._filePath);
    }
}