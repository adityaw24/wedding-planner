import type { GiftRecipient } from "./constants";

type RundownTemplate = { startTime: string; endTime?: string; title: string };

/** A common order for a ceremony in the morning and a reception at noon. */
export const RUNDOWN_TEMPLATE: RundownTemplate[] = [
  { startTime: "04:30", endTime: "07:00", title: "Rias dan busana pengantin" },
  { startTime: "07:00", title: "Keluarga, panitia, dan vendor siap di lokasi" },
  { startTime: "07:30", title: "Rombongan mempelai pria tiba dan disambut" },
  { startTime: "08:00", endTime: "09:00", title: "Akad nikah atau pemberkatan" },
  { startTime: "09:00", endTime: "10:00", title: "Sungkeman dan foto keluarga" },
  { startTime: "10:00", endTime: "11:00", title: "Ganti busana dan istirahat" },
  { startTime: "11:00", title: "Kirab pengantin masuk ke pelaminan" },
  { startTime: "11:15", title: "Sambutan dan doa" },
  { startTime: "11:30", endTime: "13:00", title: "Ramah tamah dan makan siang" },
  { startTime: "13:00", title: "Foto bersama dan penutupan" },
  { startTime: "13:30", title: "Cek barang, kado, dan amplop" },
];

export const GIFT_TEMPLATE: { name: string; recipient: GiftRecipient }[] = [
  { name: "Perlengkapan ibadah", recipient: "bride" },
  { name: "Perhiasan", recipient: "bride" },
  { name: "Busana", recipient: "bride" },
  { name: "Tas dan sepatu", recipient: "bride" },
  { name: "Perawatan wajah dan tubuh", recipient: "bride" },
  { name: "Makeup dan parfum", recipient: "bride" },
  { name: "Perlengkapan mandi", recipient: "bride" },
  { name: "Kain atau batik", recipient: "bride" },
  { name: "Kue tradisional", recipient: "bride" },
  { name: "Buah-buahan", recipient: "bride" },
  { name: "Kemeja atau kain", recipient: "groom" },
  { name: "Sepatu atau jam tangan", recipient: "groom" },
];
