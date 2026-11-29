import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Blockchain } from '@sorokchat-messenger/blockchain';
import type { IHashing } from '@sorokchat-messenger/cryptography-abstractions';
import { Sha256Hashing } from '@sorokchat-messenger/cryptography-node';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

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
    private readonly hashingService: IHashing = new Sha256Hashing();
    private blockchain: Blockchain<HttpAuditRecord> = new Blockchain<HttpAuditRecord>(this.hashingService);
    private readonly filePath: string = resolve(process.cwd(), "data/audit.json");

    public async onModuleInit(): Promise<void> {
        await this.load();
    }

    public async onModuleDestroy(): Promise<void> {
        await this.save();
    }

    public async add(record: HttpAuditRecord): Promise<void> {
        await this.blockchain.add(record);
        await this.save();
    }

    private async load(): Promise<void> {
        try {
            const raw = await readFile(this.filePath, 'utf-8');
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                throw new Error("Audit JSON root must be an array");
            }
            this.blockchain = Blockchain.deserialize(this.hashingService, parsed);
            const isValid = await this.blockchain.isValid();
            if (!isValid) {
                throw new Error("Audit log not valid");
            }
        } catch (error: unknown) {
            if (typeof error === 'object' && error !== null && "code" in error && (error as { code?: unknown }).code === 'ENOENT') {
                this.blockchain = new Blockchain<HttpAuditRecord>(this.hashingService);
                return;
            }
            throw error;
        }
    }

    private async save(): Promise<void> {
        await mkdir(dirname(this.filePath), { recursive: true });
        const content = JSON.stringify(this.blockchain.serialize(), null, 2);
        await writeFile(this.filePath, content, 'utf8');
    }
}