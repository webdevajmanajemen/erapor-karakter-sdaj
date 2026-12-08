import React, { useMemo, useState } from 'react';
import {
  Users,
  GraduationCap,
  Layers,
  ClipboardCheck,
  CheckCircle2,
  Clock,
  ArrowRight,
  Printer,
  BookOpen,
  Sparkles,
  TrendingUp,
  Filter
} from 'lucide-react';
import {
  SchoolProfile,
  Student,
  Teacher,
  ClassItem,
  AssessmentRecord,
  UserAccount
} from '../../types';
import { NavTab } from '../layout/Sidebar';
import {
  ClassProgressStatus,
  computeClassProgressSummaries
} from '../../utils/dashboardHelpers';

interface DashboardViewProps {
  schoolProfile: SchoolProfile;
  students: Student[];
  teachers: Teacher[];
  classes: ClassItem[];
  assessments: AssessmentRecord[];
  activityLogs?: any[];
  activeUser: UserAccount;
  isAdminLoggedIn?: boolean;
  onNavigate: (tab: NavTab) => void;
  onSelectAssessmentStudent?: (studentId: string) => void;
  onNavigateToAssessments?: (className: string) => void;
  onNavigateToReports?: (className: string) => void;
}

export function DashboardView({
  schoolProfile,
  students,
  teachers,
  classes,
  assessments,
  isAdminLoggedIn = false,
  onNavigate,
  onNavigateToAssessments,
  onNavigateToReports
}: DashboardViewProps) {
  const [filterLevel, setFilterLevel] = useState<'all' | number>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | ClassProgressStatus>('all');
  // Current active year and semester assessments
  const currentAssessments = assessments.filter(
    a =>
      a.academicYear === schoolProfile.activeAcademicYear &&
      a.semester === schoolProfile.activeSemester
  );

  const completedCount = currentAssessments.filter(a => a.status === 'final').length;
  const draftCount = currentAssessments.filter(a => a.status === 'draft').length;
  const totalStudents = students.length;
  const unassessedCount = Math.max(0, totalStudents - (completedCount + draftCount));
  const completionPercentage = totalStudents > 0 ? Math.round((completedCount / totalStudents) * 100) : 0;

  const classProgressList = useMemo(
    () =>
      computeClassProgressSummaries({
        classes,
        students,
        teachers,
        assessments,
        academicYear: schoolProfile.activeAcademicYear,
        semester: schoolProfile.activeSemester
      }),
    [classes, students, teachers, assessments, schoolProfile.activeAcademicYear, schoolProfile.activeSemester]
  );

  const availableLevels = useMemo(
    () => Array.from(new Set(classes.map(c => c.level))).sort((a, b) => a - b),
    [classes]
  );

  const filteredClassProgress = useMemo(() => {
    return classProgressList.filter(item => {
      if (filterLevel !== 'all' && item.level !== filterLevel) return false;
      if (filterStatus !== 'all' && item.statusLabel !== filterStatus) return false;
      return true;
    });
  }, [classProgressList, filterLevel, filterStatus]);

  const completedClassesCount = useMemo(
    () => classProgressList.filter(c => c.totalStudents > 0 && c.statusLabel === 'Tuntas').length,
    [classProgressList]
  );
  const activeClassesCount = useMemo(
    () => classProgressList.filter(c => c.totalStudents > 0).length,
    [classProgressList]
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#174676] via-[#21619b] to-[#1a5276] p-6 sm:p-8 text-white shadow-lg border border-amber-400/30">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-xs font-bold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Tahun Ajaran {schoolProfile.activeAcademicYear} • Semester {schoolProfile.activeSemester}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
            Assalamu’alaikum Warahmatullahi Wabarakatuh
          </h1>
          <p className="mt-2 text-sm sm:text-base text-blue-100 leading-relaxed font-normal">
            Selamat datang di <strong className="text-amber-300">Sistem Rapor Karakter {schoolProfile.name}</strong>.
            Platform integratif pemantauan dan asesmen perkembangan karakter <strong>Islam</strong>, <strong>Alam</strong>, dan <strong>Sains</strong> untuk Guru & Wali Kelas.
          </p>
        </div>


        {/* Decorative background shape */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />
        <div className="absolute right-10 top-1/2 -translate-y-1/2 hidden xl:block opacity-15 pointer-events-none">
          <BookOpen className="w-64 h-64 text-white" />
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Siswa */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Siswa
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-3">{totalStudents}</p>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
            <span>Reguler: {students.filter(s => s.status === 'Reguler').length}</span>
            <span>Inklusi: {students.filter(s => s.status === 'Inklusi').length}</span>
          </div>
        </div>

        {/* Guru */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Guru
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-3">{teachers.length}</p>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
            <span>Wali Kelas: {teachers.filter(t => t.role === 'Wali Kelas').length}</span>
            <span>Guru Lain: {teachers.filter(t => t.role !== 'Wali Kelas').length}</span>
          </div>
        </div>

        {/* Kelas */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Rombongan Kelas
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-3">{classes.length}</p>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
            <span>Tingkat 1 - 6</span>
            <span>Fase A, B, C</span>
          </div>
        </div>

        {/* Penilaian */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Penilaian Selesai
            </span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-3">{completedCount}</p>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
            <span>Draft: {draftCount}</span>
            <span className="font-semibold text-purple-700">{completionPercentage}% Tuntas</span>
          </div>
        </div>
      </div>

      {/* Progress Card & Quick Actions (Clean layout without logs or class table) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Progress Card */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs h-full flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                    Status Kelengkapan Penilaian Rapor Sekolah
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Semester {schoolProfile.activeSemester} Tahun Ajaran {schoolProfile.activeAcademicYear} — Seluruh Peserta Didik
                  </p>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-blue-900">
                    {completionPercentage}%
                  </span>
                  <span className="text-xs font-bold text-slate-400">Tuntas</span>
                </div>
              </div>

              {/* Main Progress Bar */}
              <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex shadow-inner my-4">
                <div
                  className="bg-emerald-500 transition-all duration-500"
                  style={{ width: `${(completedCount / (totalStudents || 1)) * 100}%` }}
                  title={`Final: ${completedCount} siswa`}
                />
                <div
                  className="bg-amber-400 transition-all duration-500"
                  style={{ width: `${(draftCount / (totalStudents || 1)) * 100}%` }}
                  title={`Draft: ${draftCount} siswa`}
                />
              </div>
            </div>

            {/* Badges Info */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-center">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100">
                <p className="text-xs text-emerald-800 font-bold uppercase tracking-wide">Sudah Selesai (Final)</p>
                <p className="text-2xl font-black text-emerald-900 mt-1">{completedCount} <span className="text-xs font-medium text-emerald-700">Siswa</span></p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-100">
                <p className="text-xs text-amber-800 font-bold uppercase tracking-wide">Dalam Proses (Draft)</p>
                <p className="text-2xl font-black text-amber-900 mt-1">{draftCount} <span className="text-xs font-medium text-amber-700">Siswa</span></p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200">
                <p className="text-xs text-slate-600 font-bold uppercase tracking-wide">Belum Dinilai</p>
                <p className="text-2xl font-black text-slate-800 mt-1">{unassessedCount} <span className="text-xs font-medium text-slate-600">Siswa</span></p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Quick Actions */}
        <div>
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs h-full space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider text-slate-600 mb-2">
              Aksi Cepat Pengajar
            </h3>

            <button
              type="button"
              onClick={() => onNavigate('assessments')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl border border-blue-200 bg-blue-50/60 hover:bg-blue-100/70 text-blue-900 font-semibold text-sm transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-xs text-slate-900">Penilaian Karakter</p>
                  <p className="text-[11px] text-blue-700">Input nilai & narasi observasi</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-blue-600" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="w-full flex items-center justify-between p-3.5 rounded-xl border border-amber-200 bg-amber-50/60 hover:bg-amber-100/70 text-amber-950 font-semibold text-sm transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 font-bold">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-xs text-slate-900">Cetak Dokumen Rapor</p>
                  <p className="text-[11px] text-amber-800">Cetak &amp; unduh PDF rapor per siswa/kelas</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-700" />
            </button>

            {isAdminLoggedIn && (
              <button
                type="button"
                onClick={() => onNavigate('students')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100 text-slate-800 font-semibold text-sm transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-700 text-white flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-xs text-slate-900">Data Siswa</p>
                    <p className="text-[11px] text-slate-500">Daftar buku induk peserta didik</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            )}

            {isAdminLoggedIn && (
              <button
                type="button"
                onClick={() => onNavigate('classes')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100 text-slate-800 font-semibold text-sm transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-700 text-white flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-xs text-slate-900">Data Kelas & Rombel</p>
                    <p className="text-[11px] text-slate-500">Pengaturan rombel & wali kelas</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Monitoring Progress Pengerjaan Rapor Per Kelas (Di bawah Status & Aksi Cepat) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                Monitoring Progress Pengerjaan Rapor Per Kelas
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {completedClassesCount} / {activeClassesCount} Kelas Tuntas
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Pantauan pengisian rapor karakter per rombongan belajar — Semester {schoolProfile.activeSemester} TA {schoolProfile.activeAcademicYear}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Filter:</span>
            </div>

            <select
              aria-label="Filter Tingkat Kelas"
              value={filterLevel}
              onChange={e =>
                setFilterLevel(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">Semua Tingkat</option>
              {availableLevels.map(lvl => (
                <option key={lvl} value={lvl}>
                  Tingkat / Level {lvl}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter Status Progress"
              value={filterStatus}
              onChange={e =>
                setFilterStatus(e.target.value as 'all' | ClassProgressStatus)
              }
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="all">Semua Status</option>
              <option value="Tuntas">Tuntas (100%)</option>
              <option value="Dalam Proses">Dalam Proses</option>
              <option value="Belum Mulai">Belum Mulai</option>
              <option value="Kosong">Belum Ada Siswa</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50/90 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-200/80">
              <tr>
                <th className="py-3 px-4 text-center w-12">No</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4">Wali Kelas</th>
                <th className="py-3 px-3 text-center">Siswa</th>
                <th className="py-3 px-3 text-center">Final</th>
                <th className="py-3 px-3 text-center">Draft</th>
                <th className="py-3 px-3 text-center">Belum</th>
                <th className="py-3 px-4 min-w-[180px]">Progress Pengisian</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClassProgress.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-400 text-xs sm:text-sm">
                    Tidak ada kelas yang sesuai dengan filter yang dipilih.
                  </td>
                </tr>
              ) : (
                filteredClassProgress.map((item, idx) => {
                  const finalPct =
                    item.totalStudents > 0
                      ? (item.finalCount / item.totalStudents) * 100
                      : 0;
                  const draftPct =
                    item.totalStudents > 0
                      ? (item.draftCount / item.totalStudents) * 100
                      : 0;

                  return (
                    <tr
                      key={item.classId}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 text-center text-xs font-bold text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-900 border border-blue-200/80 font-extrabold text-xs">
                            {item.className}
                          </span>
                          {item.phase && (
                            <span className="text-[11px] font-semibold text-slate-400 hidden xl:inline">
                              {item.phase}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-slate-700">
                        {item.homeroomTeacherName}
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-800 tabular-nums">
                        {item.totalStudents}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="inline-block min-w-[28px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold text-xs tabular-nums">
                          {item.finalCount}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="inline-block min-w-[28px] px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-bold text-xs tabular-nums">
                          {item.draftCount}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="inline-block min-w-[28px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-bold text-xs tabular-nums">
                          {item.unassessedCount}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                            <div
                              className="bg-emerald-500 transition-all duration-300"
                              style={{ width: `${finalPct}%` }}
                              title={`Final: ${item.finalCount} siswa`}
                            />
                            <div
                              className="bg-amber-400 transition-all duration-300"
                              style={{ width: `${draftPct}%` }}
                              title={`Draft: ${item.draftCount} siswa`}
                            />
                          </div>
                          <span className="text-xs font-extrabold text-slate-800 w-10 text-right tabular-nums">
                            {item.completionPercentage}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {item.statusLabel === 'Tuntas' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Tuntas
                          </span>
                        ) : item.statusLabel === 'Dalam Proses' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 whitespace-nowrap">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Dalam Proses
                          </span>
                        ) : item.statusLabel === 'Kosong' ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-400 whitespace-nowrap">
                            Belum Ada Siswa
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 whitespace-nowrap">
                            Belum Mulai
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateToAssessments
                                ? onNavigateToAssessments(item.className)
                                : onNavigate('assessments')
                            }
                            aria-label={`Nilai Kelas ${item.className}`}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            Nilai
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateToReports
                                ? onNavigateToReports(item.className)
                                : onNavigate('reports')
                            }
                            aria-label={`Rapor Kelas ${item.className}`}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            Rapor
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
