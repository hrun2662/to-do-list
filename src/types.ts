/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Todo {
  id: string; // ID unik untuk setiap tugas (menggunakan timestamp / uuid)
  text: string; // Deskripsi text dari tugas
  completed: boolean; // Status tugas (selesai atau tidak)
  category: TodoCategory; // Kategori tugas (e.g., pekerjaan, pribadi, belanja)
  createdAt: number; // Waktu pembuatan tugas (timestamp)
}

export type TodoCategory = 'Semua' | 'Kerja' | 'Pribadi' | 'Belanja' | 'Kesehatan' | 'Belajar' | 'Rumah' | 'Keuangan' | 'Lainnya';
export type TodoFilter = 'semua' | 'aktif' | 'selesai';
