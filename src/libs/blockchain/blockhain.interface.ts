export interface SerializedBlock<T> {
    readonly data: T;
    readonly hash: string;
    readonly previousHash: string | null;
}

export interface AuditChainStoragePort<T> {
    loadBlocks(): Promise<readonly SerializedBlock<T>[]>;
    saveBlocks(blocks: readonly SerializedBlock<T>[]): Promise<void>;
}