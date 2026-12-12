import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const bucketId = (body.bucketId || "").trim();
    const name = (body.name || "").trim();

    if (!bucketId || !name) {
      return NextResponse.json(
        { error: "Bucket dan nama folder wajib diisi." },
        { status: 400 }
      );
    }

    if (name.includes("/") || name.includes("\\")) {
      return NextResponse.json(
        { error: "Nama folder tidak boleh mengandung karakter slash (/ atau \\)." },
        { status: 400 }
      );
    }

    const bucket = await prisma.bucket.findUnique({
      where: { id: bucketId },
    });

    if (!bucket) {
      return NextResponse.json(
        { error: "Bucket tidak ditemukan." },
        { status: 404 }
      );
    }

    const existing = await prisma.folder.findUnique({
      where: {
        bucketId_name: {
          bucketId,
          name,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Folder "${name}" sudah ada di dalam ${bucket.name}.` },
        { status: 409 }
      );
    }

    const folder = await prisma.folder.create({
      data: {
        name,
        bucketId,
      },
    });

    return NextResponse.json(
      {
        folder: {
          id: folder.id,
          name: folder.name,
          bucketId: folder.bucketId,
          createdAt: folder.createdAt.toISOString(),
          fileCount: 0,
          totalSize: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/folders error:", error);
    return NextResponse.json(
      { error: "Gagal membuat folder baru." },
      { status: 500 }
    );
  }
}
