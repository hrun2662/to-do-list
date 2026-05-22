/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Trash2,
  Search,
  Calendar,
  Flame,
  CheckCircle2,
  Circle,
  Inbox,
  Sparkles,
  RefreshCw,
  FolderOpen
} from "lucide-react";
import { Todo, TodoCategory, TodoFilter } from "./types";

export default function App() {
  // ==========================================
  // STATE DEFINITIONS & LOCAL STORAGE LOADERS
  // ==========================================

  // state untuk menampung seluruh daftar tugas (todo list)
  const [todos, setTodos] = useState<Todo[]>(() => {
    // [READ LOGIC - localStorage]
    // Mengambil data stringified JSON dari browser local storage di awal mount.
    // Jika tidak ada data awal, kita mengembalikan array kosong.
    try {
      const savedTodos = localStorage.getItem("ais-todos");
      if (savedTodos) {
        return JSON.parse(savedTodos);
      }
    } catch (error) {
      console.error("Gagal memuat data dari localStorage:", error);
    }
    return [];
  });

  // State untuk menangani formulir input tugas baru
  const [inputText, setInputText] = useState("");
  // State untuk menangani pemilihan kategori dari tugas baru
  const [selectedCategory, setSelectedCategory] = useState<TodoCategory>("Kerja");

  // State untuk interaktivitas filter & pencarian
  const [activeFilter, setActiveFilter] = useState<TodoFilter>("semua");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<TodoCategory | "Semua">("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  // State untuk menangani validasi error saat input kosong
  const [inputError, setInputError] = useState<string | null>(null);

  // State untuk efek pemanis tanggal hari ini
  const [formattedDate, setFormattedDate] = useState("");

  // Input ref untuk auto-focus setelah selesai menambah tugas
  const inputRef = useRef<HTMLInputElement>(null);

  // ==========================================
  // EFFECT HOOKS (localStorage Synchronization)
  // ==========================================

  // [SYNC/WRITE LOGIC - localStorage]
  // Setiap kali state 'todos' berubah (baik ditambah, diubah statusnya, atau dihapus),
  // jalankan effect ini untuk merubah array objek menjadi teks JSON string,
  // lalu menyimpannya secara otomatis ke dalam localStorage browser dengan key 'ais-todos'.
  useEffect(() => {
    try {
      localStorage.setItem("ais-todos", JSON.stringify(todos));
    } catch (error) {
      console.error("Gagal menyimpan data ke localStorage:", error);
    }
  }, [todos]);

  // Efek pengubah waktu lokal di header secara dinamis
  useEffect(() => {
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    try {
      setFormattedDate(new Date().toLocaleDateString("id-ID", options));
    } catch {
      setFormattedDate(new Date().toLocaleDateString("en-US", options));
    }
  }, []);

  // ==========================================
  // CRUD OPERATIONS (CREATE, READ, UPDATE, DELETE)
  // ==========================================

  /**
   * [CREATE] - Fungsi untuk menambah tugas baru ke dalam daftar
   */
  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();

    // Validasi sederhana: Cek apabila teks kosong atau hanya berisi spasi
    if (!inputText.trim()) {
      setInputError("Aduh! Tuliskan deskripsi tugas terlebih dahulu.");
      return;
    }

    // Buat objek tugas baru dengan struktur data Todo interface
    const newTodo: Todo = {
      id: Date.now().toString(), // Menggunakan timestamp unik sebagai ID (sama seperti Vanilla JS `new Date().getTime().toString()`)
      text: inputText.trim(),
      completed: false, // Setiap tugas baru selalu diatur belum selesai (completed: false)
      category: selectedCategory,
      createdAt: Date.now(),
    };

    // Immutability State React: Gabungkan todo baru di depan array todos sebelumnya
    setTodos((prevTodos) => [newTodo, ...prevTodos]);

    // Reset input teks dan hilangkan pesan error yang mungkin muncul sebelumnya
    setInputText("");
    setInputError(null);

    // Kembalikan fokus ke kotak input utama
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  /**
   * [UPDATE] - Fungsi menduplikasi state dan membalikkan (toggle) status 'completed'
   * @param id ID tugas yang ingin diubah statusnya
   */
  const handleToggleTodo = (id: string) => {
    setTodos((prevTodos) =>
      prevTodos.map((todo) => {
        if (todo.id === id) {
          // Ganti status selesai (true <-> false) tanpa mengubah data lainnya
          return { ...todo, completed: !todo.completed };
        }
        return todo;
      })
    );
  };

  /**
   * [DELETE] - Fungsi menyaring dan menghapus tugas terpilih
   * @param id ID tugas yang ingin dibuang dari array
   */
  const handleDeleteTodo = (id: string) => {
    // Menyaring list todos dengan menyertakan yang ID-nya TIDAK sama dengan ID target
    setTodos((prevTodos) => prevTodos.filter((todo) => todo.id !== id));
  };

  // State untuk mengontrol penayangan modal konfirmasi kustom
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  /**
   * [DELETE COMPLETED] - Fungsi tambahan untuk menghapus semua tugas yang telah diselesaikan sekaligus
   */
  const handleClearCompleted = () => {
    setTodos((prevTodos) => prevTodos.filter((todo) => !todo.completed));
    setShowClearConfirm(false);
  };



  // ==========================================
  // COMPUTE STATES (SEARCH, FILTERS, METRICS)
  // ==========================================

  // Filter & Search Logic: Gabungan penyaringan dinamis menggunakan React useMemo untuk performa maksimal
  const filteredTodos = useMemo(() => {
    return todos.filter((todo) => {
      // 1. Pencocokan filter status (Semua / Aktif / Selesai)
      const matchesStatus =
        activeFilter === "semua" ||
        (activeFilter === "aktif" && !todo.completed) ||
        (activeFilter === "selesai" && todo.completed);

      // 2. Pencocokan filter kategori (Semua / Kerja / Belanja dsb.)
      const matchesCategory =
        activeCategoryFilter === "Semua" || todo.category === activeCategoryFilter;

      // 3. Pencocokan input pencarian teks (Case insensitive)
      const matchesSearch = todo.text
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

      return matchesStatus && matchesCategory && matchesSearch;
    });
  }, [todos, activeFilter, activeCategoryFilter, searchQuery]);

  // Statistik interaktif: Digunakan untuk visualisasi bar kemajuan dan taksonomi info detail
  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    const active = total - completed;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, active, percentage };
  }, [todos]);

  // Fungsi utilitas untuk memetakan warna visual berdasarkan kategori tugas
  const getCategoryBadgeClass = (category: TodoCategory) => {
    switch (category) {
      case "Kerja":
        return "bg-indigo-50 text-indigo-700 ring-indigo-600/10 border-indigo-200";
      case "Pribadi":
        return "bg-emerald-50 text-emerald-700 ring-emerald-600/10 border-emerald-200";
      case "Belanja":
        return "bg-amber-50 text-amber-700 ring-amber-600/10 border-amber-200";
      case "Kesehatan":
        return "bg-rose-50 text-rose-700 ring-rose-600/10 border-rose-200";
      case "Belajar":
        return "bg-sky-50 text-sky-700 ring-sky-600/10 border-sky-200";
      case "Rumah":
        return "bg-teal-50 text-teal-700 ring-teal-600/10 border-teal-200";
      case "Keuangan":
        return "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-600/10 border-fuchsia-200";
      default:
        return "bg-slate-100 text-slate-700 ring-slate-600/10 border-slate-200";
    }
  };

  // List kategori yang bisa dipilih oleh pengguna
  const categories: TodoCategory[] = ["Kerja", "Pribadi", "Belanja", "Kesehatan", "Belajar", "Rumah", "Keuangan", "Lainnya"];

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 font-sans transition-colors duration-300">
      <div className="max-w-2xl mx-auto">
        
        {/* ==========================================
            HEADER PORTION (Judul, Tanggal, & Menu Kontrol)
            ========================================== */}
        <header id="app-header" className="mb-8 text-center sm:text-left relative">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            
            <div>
              <div className="flex items-center justify-center sm:justify-start gap-2.5 mb-1.5">
                <span className="p-2 bg-gradient-to-tr from-indigo-500 to-violet-600 rounded-xl text-white shadow-md shadow-indigo-200">
                  <Flame className="w-6 h-6 animate-pulse-subtle" />
                </span>
                <h1 className="text-3xl font-bold font-display tracking-tight bg-gradient-to-r from-slate-900 to-indigo-950 bg-clip-text text-transparent">
                  AgendaKu
                </h1>
              </div>
              
              <p className="text-sm text-slate-500 flex items-center justify-center sm:justify-start gap-1.5 mt-1">
                <Calendar className="w-4 h-4 text-slate-400" />
                {formattedDate || "Memuat Hari..."}
              </p>
            </div>

          </div>

          {/* ==========================================
              DYNAMIC PROGRESS TRACKER (Gamifikasi Tugas)
              ========================================== */}
          <div id="progress-card" className="mt-6 p-4 sm:p-5 bg-white border border-slate-100 rounded-2xl shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none">
              <Sparkles className="w-16 h-16 text-indigo-600" />
            </div>
            
            <div className="flex justify-between items-center mb-2.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-800">
                  Kemajuan Prioritas
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {stats.total === 0 
                    ? "Belum ada agenda terdaftar hari ini" 
                    : stats.completed === stats.total 
                      ? "Hebat! Semua tugas telah terselesaikan 🎉" 
                      : `${stats.completed} dari ${stats.total} tugas selesai (${stats.percentage}%)`}
                </p>
              </div>
              <span className="text-xl font-bold font-display text-indigo-600">
                {stats.percentage}%
              </span>
            </div>

            {/* Progress Bar Container */}
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${stats.percentage}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 rounded-full"
              />
            </div>
          </div>
        </header>

        {/* ==========================================
            MAIN CONTENT AREA
            ========================================== */}
        <main className="space-y-6">
          
          {/* ==========================================
              1. INPUT FORM PORTION (TAMBAH TUGAS)
              ========================================== */}
          <section id="add-todo-section">
            <form onSubmit={handleAddTodo} className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm space-y-4">
              <div>
                <label htmlFor="todo-input" className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Tugas Baru Apa yang Ingin Anda Selesaikan?
                </label>
                
                <div className="relative">
                  <input
                    id="todo-input"
                    ref={inputRef}
                    type="text"
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      if (inputError) setInputError(null); // hilangkan pesan error saat user mulai mengetik kembali
                    }}
                    placeholder="Contoh: Belajar pemrograman web dasar sampai mahir..."
                    className={`w-full pl-4 pr-12 py-3 bg-slate-50 hover:bg-slate-100 focus:bg-white text-slate-800 placeholder:text-slate-400 border ${
                      inputError ? "border-red-400 focus:ring-red-500 focus:border-red-500" : "border-slate-200 focus:ring-indigo-500 focus:border-indigo-500"
                    } rounded-xl focus:outline-none focus:ring-2 transition-all text-sm`}
                  />
                  
                  {/* Tombol Tambah di kanan kotak input */}
                  <button
                    id="btn-submit-todo"
                    type="submit"
                    title="Tambahkan Tugas ke Daftar"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm hover:shadow transition-all cursor-pointer flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Tampilan Pesan Error Validasi */}
                <AnimatePresence>
                  {inputError && (
                    <motion.p
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="text-xs text-red-500 mt-2 flex items-center gap-1 font-medium"
                    >
                      ⚠️ {inputError}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Pemilihan / Tagging Kategori Tugas */}
              <div className="pt-2 border-t border-slate-50">
                <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                  Label Kategori Tugas:
                </span>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:border-slate-300"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </section>

          {/* ==========================================
              2. LIST CONTROLS & FILTER BAR
              ========================================== */}
          <section id="filter-controls-section" className="space-y-4">
            
            {/* Box Search & Filter Tab */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              
              {/* Tab Filter Status */}
              <div className="flex bg-slate-200/60 p-1 rounded-xl self-start">
                {(["semua", "aktif", "selesai"] as TodoFilter[]).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-lg capitalize transition-all cursor-pointer ${
                      activeFilter === filter
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              {/* Bilah Pencarian Cepat */}
              <div className="relative flex-1 max-w-sm sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari tugas..."
                  className="w-full pl-9 pr-4 py-1.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs text-slate-800 placeholder:text-slate-400 font-medium transition-all"
                />
              </div>

            </div>

            {/* Filter Chip Berdasarkan Kategori */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-xs font-semibold text-slate-400 flex items-center gap-1 shrink-0">
                <FolderOpen className="w-3.5 h-3.5" /> Filter Label:
              </span>
              <button
                onClick={() => setActiveCategoryFilter("Semua")}
                className={`px-3 py-1 text-xs shrink-0 rounded-full font-medium transition-all cursor-pointer ${
                  activeCategoryFilter === "Semua"
                    ? "bg-slate-800 text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                Semua
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategoryFilter(cat)}
                  className={`px-3 py-1 text-xs shrink-0 rounded-full font-medium transition-all cursor-pointer border ${
                    activeCategoryFilter === cat
                      ? "bg-indigo-50 text-indigo-700 border-indigo-300"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

          </section>

          {/* ==========================================
              3. LIST OF TODOS DISPLAY (DAFTAR TUGAS)
              ========================================== */}
          <section id="todos-list-section">
            <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden p-2">
              <ul className="divide-y divide-slate-100">
                
                <AnimatePresence mode="popLayout">
                  {filteredTodos.map((todo) => {
                    // Penanda detail waktu pembuatan yang representatif
                    const itemTime = new Date(todo.createdAt).toLocaleTimeString("id", {
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                    return (
                      <motion.li
                        key={todo.id}
                        layout
                        initial={{ opacity: 0, y: 12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -50, scale: 0.95 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                        className={`group flex items-start gap-3.5 p-4 transition-all duration-200 hover:bg-slate-50/70 ${
                          todo.completed ? "bg-slate-50/30" : ""
                        }`}
                      >
                        {/* [UPDATE INTERACTION] - Checkbox Indicator */}
                        <button
                          type="button"
                          onClick={() => handleToggleTodo(todo.id)}
                          title={todo.completed ? "Tandai Belum Selesai" : "Tandai Selesai"}
                          className="mt-0.5 text-slate-300 hover:text-indigo-600 transition-colors shrink-0 cursor-pointer"
                        >
                          {todo.completed ? (
                            <CheckCircle2 className="w-5.5 h-5.5 text-emerald-500 fill-emerald-50" />
                          ) : (
                            <Circle className="w-5.5 h-5.5 text-slate-300 group-hover:text-indigo-400 group-hover:bg-indigo-50/50 rounded-full transition-all" />
                          )}
                        </button>

                        {/* Konten Utama Tugas (Teks, badge dan jam pembuatan) */}
                        <div className="flex-1 min-w-0">
                          
                          <p
                            className={`text-sm font-medium transition-all duration-300 whitespace-normal break-words leading-relaxed ${
                              todo.completed
                                ? "text-slate-400 line-through decoration-slate-400 decoration-1.5"
                                : "text-slate-800"
                            }`}
                          >
                            {todo.text}
                          </p>

                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            {/* Kategori Badge */}
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${getCategoryBadgeClass(todo.category)}`}>
                              {todo.category}
                            </span>
                            
                            {/* Created at Timestamp */}
                            <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                              🕒 {itemTime}
                            </span>
                          </div>

                        </div>

                        {/* [DELETE INTERACTION] - Delete button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteTodo(todo.id)}
                          title="Hapus Tugas Dari Daftar"
                          className="text-slate-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                      </motion.li>
                    );
                  })}
                </AnimatePresence>

                {/* ==========================================
                    EMPTY STATES - KEADAAN KOSONG
                    ========================================== */}
                {filteredTodos.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    className="py-12 px-4 text-center"
                  >
                    <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4 border border-dashed border-slate-200">
                      <Inbox className="w-8 h-8" />
                    </div>
                    
                    <h3 className="text-sm font-semibold text-slate-700">
                      Tidak ada tugas ditemukan
                    </h3>
                    
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      {searchQuery 
                        ? `Tidak ada hasil untuk pencarian "${searchQuery}". Coba masukkan kata kunci lain.` 
                        : "Seluruh tugas pada bagian ini telah diselesaikan atau belum dibuat sama sekali! Klik panel di atas untuk menambah kegiatan baru."}
                    </p>

                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery("")}
                        className="mt-4 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                      >
                        Bersihkan Pencarian
                      </button>
                    )}
                  </motion.div>
                )}

              </ul>
            </div>
          </section>

          {/* ==========================================
              4. FOOTER STATS & GENERAL RESET KEYS
              ========================================== */}
          {todos.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400 px-1 pt-1">
              <p>
                Total: <span className="font-semibold text-slate-600">{todos.length}</span> agenda terdaftar | Belum selesai: <span className="font-semibold text-slate-600">{stats.active}</span>
              </p>
              
              {/* Tombol Mass Action */}
              {todos.some((t) => t.completed) && (
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(true)}
                  className="text-red-500 hover:text-red-700 hover:underline cursor-pointer font-semibold transition-colors flex items-center gap-1 border-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Bersihkan Tugas Selesai
                </button>
              )}
            </div>
          )}

        </main>

        <footer className="mt-16 text-center text-xs text-slate-400 pb-8">
          <p>
            AgendaKu &copy; 2026 • Dibuat dengan cinta untuk meningkatkan produktivitas harian Anda.
          </p>
          <p className="mt-1 font-mono text-[10px]">
            Data disimpan di Local Storage browser klien secara mandiri.
          </p>
        </footer>

      </div>

      {/* ==========================================
          MODAL KONFIRMASI KUSTOM (MODERN DIALOG)
          ========================================== */}
      <AnimatePresence>
        {showClearConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Overlay Latar Belakang Gelap Transparan */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowClearConfirm(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            />

            {/* Kotak Konten Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-100 p-6 text-center z-10"
            >
              <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
                <Trash2 className="w-6 h-6" />
              </div>

              <h3 className="text-base font-semibold text-slate-800 font-display">
                Bersihkan Tugas Selesai?
              </h3>
              
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Tindakan ini akan menghapus semua tugas yang telah Anda tandai selesai secara permanen dari penyimpanan. Apakah Anda ingin melanjutkan?
              </p>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleClearCompleted}
                  className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 rounded-xl transition-colors shadow-sm shadow-red-100 cursor-pointer"
                >
                  Ya, Bersihkan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
