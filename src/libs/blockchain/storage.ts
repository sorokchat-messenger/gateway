import {AuditChainStoragePort, SerializedBlock} from "./blockhain.interface.js";
import {mkdir, readFile, rename, writeFile} from "node:fs/promises";
import {dirname} from "node:path";

export class JsonFileAuditChainStorage<T> implements AuditChainStoragePort<T> {
    public constructor(private readonly filePath: string) {}

    public async loadBlocks(): Promise<readonly SerializedBlock<T>[]> {
        try {
            const raw = await readFile(this.filePath, 'utf8');
            const parsed: unknown = JSON.parse(raw);

            if (!Array.isArray(parsed)) {
                throw new Error('Audit chain JSON root must be an array');
            }

            return parsed as SerializedBlock<T>[];
        } catch (error: unknown) {
            if (
                typeof error === 'object' &&
                error !== null &&
                'code' in error &&
                (error as { code?: unknown }).code === 'ENOENT'
            ) {
                return [];
            }
            throw error;
        }
    }

    public async saveBlocks(blocks: readonly SerializedBlock<T>[]): Promise<void> {
        await mkdir(dirname(this.filePath), { recursive: true });
        const tempPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
        const content = JSON.stringify(blocks, null, 2);

        await writeFile(tempPath, content, 'utf8');
        await rename(tempPath, this.filePath);
    }
}