import React, { useState, useMemo, useRef } from 'react';
import {
  Printer,
  Download
} from 'lucide-react';

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';
import {
  Student,
  Teacher,
  ClassItem,
  SchoolProfile,
  SubCharacter,
  CharacterIndicator,
  GradeOption,
  AssessmentRecord
} from '../../types';
import { useToast } from '../../context/ToastContext';
import { buildReportCategoryRows } from '../../utils/reportHelpers';
import { StudentReportSheet } from './StudentReportSheet';

interface ReportsViewProps {
  students: Student[];
  teachers: Teacher[];
  classes: ClassItem[];
  schoolProfile: SchoolProfile;
  subCharacters: SubCharacter[];
  indicators: CharacterIndicator[];
  gradeOptions: GradeOption[];
  assessments: AssessmentRecord[];
  initialSelectedClass?: string;
}

export function ReportsView({
  students,
  teachers,
  classes,
  schoolProfile,
  subCharacters,
  indicators,
  gradeOptions,
  assessments,
  initialSelectedClass
}: ReportsViewProps) {
  const { success, error, info } = useToast();
  const reportRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Paper Size: A4 (210x297mm) or F4/Legal (215x330mm)
  const [paperSize, setPaperSize] = useState<'A4' | 'F4'>('A4');

  // Filters
  const [academicYear, setAcademicYear] = useState(schoolProfile.activeAcademicYear);
  const [semester, setSemester] = useState<'1' | '2'>(schoolProfile.activeSemester);
  const [selectedClass, setSelectedClass] = useState<string>(() => initialSelectedClass || classes[0]?.name || '1A');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  React.useEffect(() => {
    if (initialSelectedClass) {
      setSelectedClass(initialSelectedClass);
    }
  }, [initialSelectedClass]);

  // Bulk mode
  const [isBulkMode, setIsBulkMode] = useState(false);

  // Filtered students for chosen class
  const classStudents = useMemo(() => {
    return students.filter(s => s.className === selectedClass);
  }, [students, selectedClass]);

  // Set initial selected student when class changes
  React.useEffect(() => {
    if (classStudents.length > 0 && (!selectedStudentId || !classStudents.some(s => s.id === selectedStudentId))) {
      setSelectedStudentId(classStudents[0].id);
    }
  }, [classStudents, selectedStudentId]);

  // Active student object
  const activeStudent = useMemo(() => {
    return students.find(s => s.id === selectedStudentId);
  }, [students, selectedStudentId]);

  // Active homeroom teacher
  const homeroomTeacher = useMemo(() => {
    if (!activeStudent) return undefined;
    const targetClass = classes.find(c => c.name === activeStudent.className);
    if (targetClass?.homeroomTeacherId) {
      return teachers.find(t => t.id === targetClass.homeroomTeacherId);
    }
    return teachers.find(t => t.role === 'Wali Kelas' && t.assignedClass === activeStudent.className);
  }, [activeStudent, classes, teachers]);

  // Titi Mangsa string
  const titiMangsaText = useMemo(() => {
    const tm = semester === '1' ? schoolProfile.titiMangsaSemester1 : schoolProfile.titiMangsaSemester2;
    return `${schoolProfile.city || 'Depok'}, ${tm.day} ${tm.month} ${tm.year}`;
  }, [semester, schoolProfile]);

  // Helper to find sub character name
  const getSubName = (subId: string) => {
    return subCharacters.find(s => s.id === subId)?.name || '';
  };

  // Unified Print & Download Action (Supports A4 & F4 Legal)
  const handlePrintOrDownload = async (action: 'download' | 'print' = 'download', studentToPrint = activeStudent) => {
    if (!studentToPrint) return;

    if (action === 'print') {
      window.focus();
      window.print();
      return;
    }

    if (!reportRef.current) return;

    setIsGeneratingPdf(true);
    info('Menyiapkan Dokumen PDF', 'Sedang memproses halaman rapor siswa...');

    try {
      const pageElements = reportRef.current.querySelectorAll<HTMLElement>('.print-page');
      if (pageElements.length === 0) {
        throw new Error('Elemen halaman rapor tidak ditemukan.');
      }

      const isF4 = paperSize === 'F4';
      const pdfFormat: [number, number] | 'a4' = isF4 ? [215, 330] : 'a4';
      const pageWidth = isF4 ? 215 : 210;
      const pageHeight = isF4 ? 330 : 297;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: pdfFormat
      });

      for (let i = 0; i < pageElements.length; i++) {
        const pageEl = pageElements[i];
        if (i > 0) {
          pdf.addPage(pdfFormat, 'portrait');
        }

        const canvas = await html2canvas(pageEl, {
          scale: 2.2,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, pageHeight);
      }

      const cleanName = studentToPrint.name.replace(/[^a-zA-Z0-9]/g, '_');
      const cleanYear = academicYear.replace('/', '-');
      const filename = `Rapor_${cleanName}_Kelas${studentToPrint.className}_Sem${semester}_${paperSize}_${cleanYear}.pdf`;

      pdf.save(filename);
      success('PDF Rapor Siap & Diunduh', `Rapor (${paperSize}, ${pageElements.length} Halaman) untuk ${studentToPrint.name} berhasil disimpan (${filename}).`);
    } catch (err: any) {
      error('Gagal Mengunduh PDF', err.message || 'Terjadi kesalahan perenderan PDF.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Bulk print all students in class
  const handleBulkPrintClass = () => {
    setIsBulkMode(true);
    setTimeout(() => {
      window.print();
      setIsBulkMode(false);
    }, 400);
  };

  // Reusable Single Report Renderer: Dynamically paginates Islam, Alam, Sains, and Signature
  const renderSingleReportContent = (student: Student) => {
    const studentAssessment = assessments.find(
      a =>
        a.studentNis === student.nis &&
        a.academicYear === academicYear &&
        a.semester === semester
    );

    const studentHomeroom = (() => {
      const targetClass = classes.find(c => c.name === student.className);
      if (targetClass?.homeroomTeacherId) {
        return teachers.find(t => t.id === targetClass.homeroomTeacherId);
      }
      return teachers.find(t => t.role === 'Wali Kelas' && t.assignedClass === student.className);
    })();

    const targetClassItem = classes.find(c => c.name === student.className);
    const studentClassLevel = targetClassItem?.level || parseInt(student.className[0]) || 1;

    // Build table rows per category strictly for student's class level (show "-" when unconfigured or unselected A/B/C)
    const islamRows = buildReportCategoryRows('ISLAM', studentClassLevel, subCharacters, indicators, studentAssessment);
    const alamRows = buildReportCategoryRows('ALAM', studentClassLevel, subCharacters, indicators, studentAssessment);
    const sainsRows = buildReportCategoryRows('SAINS', studentClassLevel, subCharacters, indicators, studentAssessment);

    return (
      <StudentReportSheet
        key={student.id}
        student={student}
        studentHomeroom={studentHomeroom}
        schoolProfile={schoolProfile}
        academicYear={academicYear}
        semester={semester}
        paperSize={paperSize}
        titiMangsaText={titiMangsaText}
        islamRows={islamRows}
        alamRows={alamRows}
        sainsRows={sainsRows}
      />
    );
  };


  return (
    <div className="space-y-6">
      {/* Top Filter and Action Bar (Hidden on print) */}
      <div className="no-print space-y-4">
        {/* Banner */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Printer className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Pencetakan Rapor Karakter Siswa
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {/* Pilihan Ukuran Kertas */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setPaperSize('A4')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  paperSize === 'A4'
                    ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A4 (210×297)
              </button>
              <button
                type="button"
                onClick={() => setPaperSize('F4')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  paperSize === 'F4'
                    ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                F4 Legal (215×330)
              </button>
            </div>

            {/* Tombol Cetak Rapor (Membuka Window Dialog Print) & Unduh PDF */}
            <button
              type="button"
              disabled={!activeStudent}
              onClick={() => handlePrintOrDownload('print')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-md bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition-all active:scale-98 cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4 text-slate-950" />
              <span>Cetak Rapor</span>
            </button>
            <button
              type="button"
              disabled={isGeneratingPdf || !activeStudent}
              onClick={() => handlePrintOrDownload('download')}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
              title="Unduh langsung sebagai berkas PDF"
            >
              <Download className="w-4 h-4 text-blue-600" />
              <span>{isGeneratingPdf ? 'Memproses PDF...' : 'Unduh PDF'}</span>
            </button>
          </div>
        </div>

        {/* Filter Bar (Hanya Semester, Kelas, dan Siswa) */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center gap-3">
          {/* Semester */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Semester
            </label>
            <select
              value={semester}
              onChange={e => setSemester(e.target.value as '1' | '2')}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="1">Semester 1 (Ganjil)</option>
              <option value="2">Semester 2 (Genap)</option>
            </select>
          </div>

          {/* Kelas */}

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Rombel Kelas
            </label>
            <select
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {classes.map(c => (
                <option key={c.id} value={c.name}>
                  Kelas {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Pilih Siswa */}
          <div className="flex-1 min-w-[220px]">
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Pilih Siswa
            </label>
            <select
              value={selectedStudentId}
              onChange={e => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {classStudents.length === 0 ? (
                <option value="">Tidak ada siswa di kelas ini</option>
              ) : (
                classStudents.map(s => {
                  const hasFinal = assessments.some(
                    a => a.studentNis === s.nis && a.academicYear === academicYear && a.semester === semester && a.status === 'final'
                  );
                  return (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.nis}) {hasFinal ? '✓ Final' : '• Draft/Belum'}
                    </option>
                  );
                })
              )}
            </select>
          </div>
        </div>

        {/* Student Quick Switcher Buttons */}
        {classStudents.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
              Pilih Cepat:
            </span>
            {classStudents.map(s => {
              const isSelected = s.id === selectedStudentId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStudentId(s.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white font-bold shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Rapor Preview Area */}
      {!activeStudent ? (
        <div className="bg-white rounded-2xl p-16 text-center border border-slate-200 text-slate-400">
          Pilih kelas dan siswa untuk melihat pratinjau rapor karakter.
        </div>
      ) : isBulkMode ? (
        /* Bulk rendering for all students in class (used for whole-class printing) */
        <div className="space-y-12">
          {classStudents.map(s => renderSingleReportContent(s))}
        </div>
      ) : (
        /* Single Student Interactive Preview */
        <div ref={reportRef} className="print-container space-y-8">
          {renderSingleReportContent(activeStudent)}
        </div>
      )}
    </div>
  );
}
