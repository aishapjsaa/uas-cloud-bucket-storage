export interface BucketSummary {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  folderCount: number;
  fileCount: number;
  totalItems: number;
  totalSize: number;
}

export interface FolderItem {
  id: string;
  name: string;
  bucketId: string;
  createdAt: string;
  fileCount: number;
  totalSize: number;
}

export interface StoredFile {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  extension: string;
  size: number;
  storageType: string;
  blobUrl: string | null;
  bucketId: string;
  bucketName?: string;
  folderId: string | null;
  folderName?: string | null;
  createdAt: string;
}
