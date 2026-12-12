import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { storeFileObject } from "@/lib/storage";
import { getFileExtension, isAllowedFile } from "@/lib/utils";

const MAX_FILE_SIZE = 4.5 * 1024 * 1024; // 4.5 MB (batas aman serverless Vercel)

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const bucketId = (formData.get("bucketId") as string | null)?.trim();
    const folderId = (formData.get("folderId") as string | null)?.trim() || null;

    if (!file || !bucketId) {
      return NextResponse.json(
        { error: "File dan target bucket wajib disertakan." },
        { status: 400 }
      );
    }

    if (!isAllowedFile(file.name)) {
      return NextResponse.json(
        {
          error: `Format file "${file.name}" tidak didukung. Gunakan format PDF, DOCX, XLSX, atau JPG sesuai ketentuan.`,
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: `Ukuran file "${file.name}" melebihi batas maksimal 4.5 MB.`,
        },
        { status: 400 }
      );
    }

    const bucket = await prisma.bucket.findUnique({
      where: { id: bucketId },
    });

    if (!bucket) {
      return NextResponse.json(
        { error: "Bucket tujuan tidak ditemukan." },
        { status: 404 }
      );
    }

    let folderName: string | null = null;
    if (folderId) {
      const folder = await prisma.folder.findUnique({
        where: { id: folderId },
      });
      if (!folder || folder.bucketId !== bucketId) {
        return NextResponse.json(
          { error: "Folder tujuan tidak valid." },
          { status: 404 }
        );
      }
      folderName = folder.name;
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const extension = getFileExtension(file.name);
    const mimeType = file.type || "application/octet-stream";

    const storagePath = folderName
      ? `${bucket.name}/${folderName}/${file.name}`
      : `${bucket.name}/${file.name}`;

    const stored = await storeFileObject(storagePath, buffer, mimeType);

    const created = await prisma.fileItem.create({
      data: {
        name: file.name,
        originalName: file.name,
        mimeType,
        extension: extension === "JPEG" ? "JPG" : extension,
        size: file.size,
        storageType: stored.storageType,
        blobUrl: stored.blobUrl,
        fileData: stored.fileData,
        bucketId: bucket.id,
        folderId: folderId || null,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        mimeType: true,
        extension: true,
        size: true,
        storageType: true,
        blobUrl: true,
        bucketId: true,
        folderId: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        file: {
          ...created,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/files/upload error:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah file ke server cloud." },
      { status: 500 }
    );
  }
}
