import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { removeFileObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bucketId = params.id;
    const { searchParams } = new URL(request.url);
    const folderId = searchParams.get("folderId");

    const bucket = await prisma.bucket.findUnique({
      where: { id: bucketId },
    });

    if (!bucket) {
      return NextResponse.json(
        { error: "Bucket tidak ditemukan." },
        { status: 404 }
      );
    }

    // Jika berada di root bucket, muat daftar folder
    const folders = !folderId
      ? await prisma.folder.findMany({
          where: { bucketId },
          orderBy: { name: "asc" },
          include: {
            files: {
              select: { size: true },
            },
          },
        })
      : [];

    // Muat daftar file pada level aktif (root bucket atau di dalam folder tertentu)
    const files = await prisma.fileItem.findMany({
      where: {
        bucketId,
        folderId: folderId || null,
      },
      orderBy: { createdAt: "desc" },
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

    const activeFolder = folderId
      ? await prisma.folder.findUnique({
          where: { id: folderId },
          select: { id: true, name: true },
        })
      : null;

    return NextResponse.json({
      bucket: {
        id: bucket.id,
        name: bucket.name,
        description: bucket.description,
      },
      activeFolder,
      folders: folders.map((f) => ({
        id: f.id,
        name: f.name,
        bucketId: f.bucketId,
        createdAt: f.createdAt.toISOString(),
        fileCount: f.files.length,
        totalSize: f.files.reduce((acc, item) => acc + item.size, 0),
      })),
      files: files.map((file) => ({
        ...file,
        createdAt: file.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/buckets/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil isi bucket." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bucketId = params.id;

    const bucket = await prisma.bucket.findUnique({
      where: { id: bucketId },
      include: {
        files: {
          select: {
            storageType: true,
            blobUrl: true,
          },
        },
      },
    });

    if (!bucket) {
      return NextResponse.json(
        { error: "Bucket tidak ditemukan." },
        { status: 404 }
      );
    }

    // Hapus file fisik jika memakai Vercel Blob
    for (const f of bucket.files) {
      await removeFileObject(f.storageType, f.blobUrl);
    }

    await prisma.bucket.delete({
      where: { id: bucketId },
    });

    return NextResponse.json({
      message: `Bucket "${bucket.name}" berhasil dihapus.`,
    });
  } catch (error) {
    console.error("DELETE /api/buckets/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus bucket." },
      { status: 500 }
    );
  }
}
