import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const buckets = await prisma.bucket.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: {
            folders: true,
            files: true,
          },
        },
        files: {
          select: {
            size: true,
          },
        },
      },
    });

    const formatted = buckets.map((b) => {
      const totalSize = b.files.reduce((acc, f) => acc + f.size, 0);
      return {
        id: b.id,
        name: b.name,
        description: b.description,
        createdAt: b.createdAt.toISOString(),
        folderCount: b._count.folders,
        fileCount: b._count.files,
        totalItems: b._count.folders + b._count.files,
        totalSize,
      };
    });

    const totalUsedBytes = formatted.reduce((acc, b) => acc + b.totalSize, 0);

    return NextResponse.json({
      buckets: formatted,
      totalUsedBytes,
      totalBuckets: formatted.length,
    });
  } catch (error) {
    console.error("GET /api/buckets error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar bucket dari database." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawName = (body.name || "").trim().toLowerCase();
    const description = (body.description || "").trim() || null;

    if (!rawName) {
      return NextResponse.json(
        { error: "Nama bucket wajib diisi." },
        { status: 400 }
      );
    }

    // Validasi penamaan bucket standar cloud storage (huruf kecil, angka, tanda hubung)
    const slugRegex = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
    if (!slugRegex.test(rawName)) {
      return NextResponse.json(
        {
          error:
            "Nama bucket harus 3-63 karakter, hanya huruf kecil, angka, dan tanda hubung (-). Contoh: bucket-akademik",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.bucket.findUnique({
      where: { name: rawName },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Bucket "${rawName}" sudah tersedia.` },
        { status: 409 }
      );
    }

    const bucket = await prisma.bucket.create({
      data: {
        name: rawName,
        description,
      },
    });

    return NextResponse.json(
      {
        bucket: {
          id: bucket.id,
          name: bucket.name,
          description: bucket.description,
          createdAt: bucket.createdAt.toISOString(),
          folderCount: 0,
          fileCount: 0,
          totalItems: 0,
          totalSize: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/buckets error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat membuat bucket." },
      { status: 500 }
    );
  }
}
