import type { Category } from "./constants";
import { addDays } from "./dates";

type Template = { daysBefore: number; title: string; category: Category };

export const CHECKLIST_TEMPLATE: Template[] = [
  { daysBefore: 365, title: "Sepakati anggaran dan jumlah tamu dengan keluarga", category: "Lainnya" },
  { daysBefore: 330, title: "Survei dan booking venue", category: "Venue" },
  { daysBefore: 300, title: "Pilih katering dan jadwalkan test food", category: "Katering" },
  { daysBefore: 270, title: "Booking fotografer dan videografer", category: "Foto & video" },
  { daysBefore: 240, title: "Pilih vendor dekorasi", category: "Dekorasi" },
  { daysBefore: 210, title: "Booking rias pengantin", category: "Busana & rias" },
  { daysBefore: 180, title: "Pesan atau sewa busana pengantin", category: "Busana & rias" },
  { daysBefore: 150, title: "Siapkan seragam keluarga", category: "Busana & rias" },
  { daysBefore: 120, title: "Booking MC dan hiburan", category: "Hiburan" },
  { daysBefore: 100, title: "Pesan cincin", category: "Seserahan & cincin" },
  { daysBefore: 90, title: "Cek syarat dokumen nikah di KUA atau catatan sipil", category: "Administrasi" },
  { daysBefore: 90, title: "Finalkan daftar tamu", category: "Undangan & suvenir" },
  { daysBefore: 75, title: "Pesan undangan dan suvenir", category: "Undangan & suvenir" },
  { daysBefore: 60, title: "Foto prewedding", category: "Foto & video" },
  { daysBefore: 45, title: "Daftarkan pernikahan secara resmi", category: "Administrasi" },
  { daysBefore: 45, title: "Lengkapi seserahan", category: "Seserahan & cincin" },
  { daysBefore: 30, title: "Kirim undangan", category: "Undangan & suvenir" },
  { daysBefore: 21, title: "Fitting terakhir busana", category: "Busana & rias" },
  { daysBefore: 14, title: "Technical meeting dengan semua vendor", category: "Venue" },
  { daysBefore: 14, title: "Atur transportasi dan penginapan keluarga", category: "Transportasi" },
  { daysBefore: 7, title: "Konfirmasi jumlah porsi ke katering", category: "Katering" },
  { daysBefore: 7, title: "Lunasi sisa pembayaran vendor", category: "Lainnya" },
  { daysBefore: 1, title: "Siapkan cincin, dokumen, dan busana", category: "Lainnya" },
];

/** Tasks counted back from the wedding date. Dates already past become today. */
export function buildChecklist(weddingDate: string, today: string) {
  return CHECKLIST_TEMPLATE.map(({ daysBefore, title, category }) => {
    const due = addDays(weddingDate, -daysBefore);
    return { title, category, dueDate: due < today ? today : due };
  });
}
