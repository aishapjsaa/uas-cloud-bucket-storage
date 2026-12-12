import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const file = await prisma.fileItem.findUnique({
      where: { id: params.id },
    });

    if (!file) {
      return NextResponse.json(
        { error: "File tidak ditemukan." },
        { status: 404 }
      );
    }

    // Jika file disimpan di Vercel Blob, arahkan langsung ke URL publik Blob
    if (file.storageType === "vercel-blob" && file.blobUrl) {
      return NextResponse.redirect(file.blobUrl);
    }

    if (!file.fileData) {
      return NextResponse.json(
        { error: "Konten file tidak tersedia." },
        { status: 404 }
      );
    }

    const isPreviewable =
      file.extension === "PDF" ||
      file.extension === "JPG" ||
      file.mimeType.startsWith("image/") ||
      file.mimeType === "application/pdf";

    const dispositionType = isPreviewable ? "inline" : "attachment";

    return new NextResponse(new Uint8Array(file.fileData), {
      status: 200,
      headers: {
        "Content-Type": file.mimeType || "application/octet-stream",
        "Content-Disposition": `${dispositionType}; filename="${encodeURIComponent(
          file.originalName
        )}"`,
        "Content-Length": String(file.size),
      },
    });
  } catch (error) {
    console.error("GET /api/files/[id]/download error:", error);
    return NextResponse.json(
      { error: "Gagal mengunduh file." },
      { status: 500 }
    );
  }
}
