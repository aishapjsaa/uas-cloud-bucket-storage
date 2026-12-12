import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").trim();
    const bucketId = (searchParams.get("bucketId") || "").trim();

    if (!query) {
      return NextResponse.json({ files: [] });
    }

    const files = await prisma.fileItem.findMany({
      where: {
        ...(bucketId ? { bucketId } : {}),
        name: {
          contains: query,
          mode: "insensitive",
        },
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
        bucket: {
          select: {
            name: true,
          },
        },
        folder: {
          select: {
            name: true,
          },
        },
      },
    });

    return NextResponse.json({
      files: files.map((f) => ({
        id: f.id,
        name: f.name,
        originalName: f.originalName,
        mimeType: f.mimeType,
        extension: f.extension,
        size: f.size,
        storageType: f.storageType,
        blobUrl: f.blobUrl,
        bucketId: f.bucketId,
        bucketName: f.bucket.name,
        folderId: f.folderId,
        folderName: f.folder?.name || null,
        createdAt: f.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/search error:", error);
    return NextResponse.json(
      { error: "Gagal melakukan pencarian file." },
      { status: 500 }
    );
  }
}
