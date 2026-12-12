const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const DEFAULT_BUCKETS = [
  {
    name: "bucket-akademik",
    description: "Penyimpanan data mahasiswa",
    folders: ["Data_Mahasiswa", "Data Nilai", "Kartu_Rencana_Studi", "Transkrip_Nilai"],
  },
  {
    name: "bucket-dosen",
    description: "Penyimpanan data dosen",
    folders: ["Data Dosen", "RPS", "Materi_Pengajaran"],
  },
  {
    name: "bucket-materi",
    description: "Penyimpanan materi perkuliahan",
    folders: ["Slide_Perkuliahan", "Modul_Praktikum", "Referensi_Ebook"],
  },
  {
    name: "bucket-administrasi",
    description: "Dokumen administrasi",
    folders: ["Surat_Keputusan", "Jadwal_Ujian", "Berita_Acara"],
  },
  {
    name: "bucket-arsip",
    description: "Penyimpanan arsip akademik",
    folders: ["Arsip_Kurikulum", "Data_Alumni", "Dokumentasi_Akademik"],
  },
];

async function main() {
  console.log("Memulai seeding 5 bucket standar UAS Cloud Computing...");

  for (const item of DEFAULT_BUCKETS) {
    const bucket = await prisma.bucket.upsert({
      where: { name: item.name },
      update: { description: item.description },
      create: {
        name: item.name,
        description: item.description,
      },
    });

    for (const folderName of item.folders) {
      await prisma.folder.upsert({
        where: {
          bucketId_name: {
            bucketId: bucket.id,
            name: folderName,
          },
        },
        update: {},
        create: {
          name: folderName,
          bucketId: bucket.id,
        },
      });
    }
    console.log(`✓ Bucket siap: ${item.name} (${item.folders.length} folder)`);
  }

  console.log("Seeding selesai!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
