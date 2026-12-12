import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { removeFileObject } from "@/lib/storage";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const file = await prisma.fileItem.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        storageType: true,
        blobUrl: true,
      },
    });

    if (!file) {
      return NextResponse.json(
        { error: "File tidak ditemukan." },
        { status: 404 }
      );
    }

    await removeFileObject(file.storageType, file.blobUrl);

    await prisma.fileItem.delete({
      where: { id: params.id },
    });

    return NextResponse.json({
      message: `File "${file.name}" berhasil dihapus.`,
    });
  } catch (error) {
    console.error("DELETE /api/files/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus file." },
      { status: 500 }
    );
  }
}
