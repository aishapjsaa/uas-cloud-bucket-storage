import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { removeFileObject } from "@/lib/storage";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const folder = await prisma.folder.findUnique({
      where: { id: params.id },
      include: {
        files: {
          select: {
            storageType: true,
            blobUrl: true,
          },
        },
      },
    });

    if (!folder) {
      return NextResponse.json(
        { error: "Folder tidak ditemukan." },
        { status: 404 }
      );
    }

    for (const f of folder.files) {
      await removeFileObject(f.storageType, f.blobUrl);
    }

    await prisma.folder.delete({
      where: { id: params.id },
    });

    return NextResponse.json({
      message: `Folder "${folder.name}" berhasil dihapus.`,
    });
  } catch (error) {
    console.error("DELETE /api/folders/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus folder." },
      { status: 500 }
    );
  }
}
