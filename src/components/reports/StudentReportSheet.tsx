import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CharacterCategory,
  SchoolProfile,
  Student,
  Teacher
} from '../../types';
import { ReportTableRow } from '../../utils/reportHelpers';
import {
  CategoryMeasurement,
  CategorySlice,
  paginateReportBlocks,
  ReportPagePlan
} from '../../utils/reportPagination';
import { SchoolLogo } from '../ui/SchoolLogo';

interface StudentReportSheetProps {
  student: Student;
  studentHomeroom?: Teacher;
  schoolProfile: SchoolProfile;
  academicYear: string;
  semester: '1' | '2';
  paperSize: 'A4' | 'F4';
  titiMangsaText: string;
  islamRows: ReportTableRow[];
  alamRows: ReportTableRow[];
  sainsRows: ReportTableRow[];
}

interface CategoryVisualConfig {
  id: CharacterCategory;
  letter: string;
  title: string;
  headerBorder: string;
  badgeBg: string;
  headingText: string;
  theadBg: string;
  subText: string;
  gradeText: string;
}

const CATEGORY_CONFIGS: Record<CharacterCategory, CategoryVisualConfig> = {
  ISLAM: {
    id: 'ISLAM',
    letter: 'A',
    title: 'KARAKTER ISLAM',
    headerBorder: 'border-blue-900',
    badgeBg: 'bg-blue-900 text-white',
    headingText: 'text-blue-950',
    theadBg: 'bg-blue-100/90 text-blue-950',
    subText: 'text-blue-900',
    gradeText: 'text-blue-900'
  },
  ALAM: {
    id: 'ALAM',
    letter: 'B',
    title: 'KARAKTER ALAM',
    headerBorder: 'border-emerald-800',
    badgeBg: 'bg-emerald-800 text-white',
    headingText: 'text-emerald-950',
    theadBg: 'bg-emerald-100/90 text-emerald-950',
    subText: 'text-emerald-800',
    gradeText: 'text-emerald-800'
  },
  SAINS: {
    id: 'SAINS',
    letter: 'C',
    title: 'KARAKTER SAINS',
    headerBorder: 'border-amber-500',
    badgeBg: 'bg-amber-500 text-slate-950',
    headingText: 'text-amber-950',
    theadBg: 'bg-amber-100/90 text-amber-950',
    subText: 'text-amber-900',
    gradeText: 'text-amber-800'
  }
};

const FALLBACK_PAGE_PLAN: ReportPagePlan[] = [
  {
    pageNumber: 1,
    showReportHeader: true,
    categories: [
      { category: 'ISLAM', isContinuation: false, startRowIndex: 0, endRowIndex: 999 },
      { category: 'ALAM', isContinuation: false, startRowIndex: 0, endRowIndex: 999 }
    ],
    showSignature: false
  },
  {
    pageNumber: 2,
    showReportHeader: false,
    categories: [
      { category: 'SAINS', isContinuation: false, startRowIndex: 0, endRowIndex: 999 }
    ],
    showSignature: true
  }
];

export function StudentReportSheet({
  student,
  studentHomeroom,
  schoolProfile,
  academicYear,
  semester,
  paperSize,
  titiMangsaText,
  islamRows,
  alamRows,
  sainsRows
}: StudentReportSheetProps) {
  const measureRef = useRef<HTMLDivElement>(null);
  const lastPlanJsonRef = useRef<string>('');
  const [pagePlan, setPagePlan] = useState<ReportPagePlan[]>(FALLBACK_PAGE_PLAN);

  const rowsByCategory: Record<CharacterCategory, ReportTableRow[]> = useMemo(
    () => ({
      ISLAM: islamRows,
      ALAM: alamRows,
      SAINS: sainsRows
    }),
    [islamRows, alamRows, sainsRows]
  );

  const isF4 = paperSize === 'F4';

  useLayoutEffect(() => {
    let cancelled = false;

    const recalculatePages = () => {
      const container = measureRef.current;
      if (!container || cancelled) return;

      const usableBox = container.querySelector<HTMLElement>('[data-measure-usable]');
      const headerEl = container.querySelector<HTMLElement>('[data-measure-header]');
      const sigEl = container.querySelector<HTMLElement>('[data-measure-signature]');
      const footerEl = container.querySelector<HTMLElement>('[data-measure-footer]');

      if (!usableBox || !headerEl || !sigEl || !footerEl) return;

      const usableBoxHeight = usableBox.getBoundingClientRect().height;
      const footerHeight = footerEl.getBoundingClientRect().height;
      const usablePageHeightPx = Math.max(usableBoxHeight - footerHeight - 20, 200);
      const headerHeightPx = headerEl.getBoundingClientRect().height;
      const signatureHeightPx = sigEl.getBoundingClientRect().height;

      const catOrder: CharacterCategory[] = ['ISLAM', 'ALAM', 'SAINS'];
      const categories: CategoryMeasurement[] = catOrder.map(cat => {
        const catEl = container.querySelector<HTMLElement>(`[data-measure-cat="${cat}"]`);
        if (!catEl) {
          return {
            category: cat,
            sectionTopGapPx: 16,
            headerAndTheadPx: 64,
            rowHeightsPx: []
          };
        }
        const titleEl = catEl.querySelector<HTMLElement>('[data-measure-cat-title]');
        const theadEl = catEl.querySelector<HTMLElement>('thead');
        const trEls = Array.from(catEl.querySelectorAll<HTMLElement>('tbody tr'));

        const titleH = titleEl ? titleEl.getBoundingClientRect().height : 28;
        const theadH = theadEl ? theadEl.getBoundingClientRect().height : 32;

        return {
          category: cat,
          sectionTopGapPx: 16,
          headerAndTheadPx: titleH + theadH + 10,
          rowHeightsPx: trEls.map(tr => tr.getBoundingClientRect().height)
        };
      });

      const computedPlan = paginateReportBlocks({
        usablePageHeightPx,
        headerHeightPx,
        categories,
        signatureHeightPx
      });

      const nextJson = JSON.stringify(computedPlan);
      if (nextJson !== lastPlanJsonRef.current) {
        lastPlanJsonRef.current = nextJson;
        setPagePlan(computedPlan);
      }
    };

    recalculatePages();

    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (!cancelled) recalculatePages();
      });
    }

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && measureRef.current) {
      observer = new ResizeObserver(() => {
        recalculatePages();
      });
      observer.observe(measureRef.current);
    }

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [
    student.id,
    student.name,
    student.className,
    student.nis,
    student.nisn,
    studentHomeroom?.name,
    academicYear,
    semester,
    paperSize,
    titiMangsaText,
    schoolProfile,
    rowsByCategory
  ]);

  const pageStyle: React.CSSProperties = {
    padding: '20mm 10mm 10mm 10mm',
    width: isF4 ? '215mm' : '210mm',
    minHeight: isF4 ? '330mm' : '297mm',
    boxSizing: 'border-box'
  };

  const renderReportHeader = () => (
    <div className="space-y-4">
      {/* KOP RAPOR RESMI DENGAN LOGO BESAR & TEKS TEGAS */}
      <div className="flex items-center gap-5 pb-3 border-b-2 border-slate-900">
        <div className="shrink-0">
          <SchoolLogo size="xl" logoUrl={schoolProfile.logoUrl} className="w-28 h-28 object-contain" />
        </div>
        <div className="text-center flex-1 pr-6">
          <h1 className="text-xl sm:text-2xl font-black tracking-wider text-slate-950 uppercase font-serif">
            RAPOR PERKEMBANGAN KARAKTER
          </h1>
          <h2 className="text-base sm:text-lg font-extrabold text-blue-900 uppercase tracking-wide mt-1">
            {schoolProfile.name}
          </h2>
          <p className="text-xs text-slate-700 font-medium mt-1.5 leading-relaxed">
            {schoolProfile.address}, {schoolProfile.village}, {schoolProfile.district}, {schoolProfile.city}, {schoolProfile.province}
          </p>
        </div>
      </div>

      {/* SUB HEADER SEMESTER & TAHUN AJARAN */}
      <div className="text-center py-1.5 bg-slate-100 rounded-lg border border-slate-300 print:bg-slate-100">
        <p className="text-xs sm:text-[13px] font-black uppercase tracking-widest text-slate-900">
          SEMESTER {semester === '1' ? '1 (GANJIL)' : '2 (GENAP)'} — TAHUN AJARAN {academicYear}
        </p>
      </div>

      {/* IDENTITAS SISWA (SIMETRIS 2x2, FONT NAMA SISWA & NISN/NIS SEJAJAR + BOLD) */}
      <div className="grid grid-cols-2 gap-y-2.5 gap-x-8 text-xs font-medium pb-3 border-b-2 border-slate-300">
        <div className="flex items-baseline">
          <span className="w-28 text-slate-600 font-bold shrink-0">Nama Siswa</span>
          <span className="font-bold text-slate-900 text-xs sm:text-sm">: {student.name}</span>
        </div>
        <div className="flex items-baseline">
          <span className="w-28 text-slate-600 font-bold shrink-0">Kelas</span>
          <span className="font-bold text-slate-900 text-xs sm:text-sm">: {student.className}</span>
        </div>

        <div className="flex items-baseline">
          <span className="w-28 text-slate-600 font-bold shrink-0">NISN / NIS</span>
          <span className="font-bold text-slate-900 text-xs sm:text-sm tabular-nums">
            : {student.nisn ? `${student.nisn} / ${student.nis}` : `- / ${student.nis}`}
          </span>
        </div>
        <div className="flex items-baseline">
          <span className="w-28 text-slate-600 font-bold shrink-0">Wali Kelas</span>
          <span className="font-bold text-slate-900 text-xs sm:text-sm">: {studentHomeroom?.name || '-'}</span>
        </div>
      </div>
    </div>
  );

  const renderCategorySection = (slice: CategorySlice, isMeasure = false) => {
    const cfg = CATEGORY_CONFIGS[slice.category];
    const allRows = rowsByCategory[slice.category];
    const visibleRows = allRows.slice(slice.startRowIndex, slice.endRowIndex);

    return (
      <div
        key={`${slice.category}-${slice.startRowIndex}`}
        data-measure-cat={isMeasure ? slice.category : undefined}
        className="space-y-1.5"
      >
        <div
          data-measure-cat-title={isMeasure ? 'true' : undefined}
          className={`flex items-center gap-2 pb-1 border-b-2 ${cfg.headerBorder}`}
        >
          <span className={`w-5 h-5 rounded font-black text-xs flex items-center justify-center ${cfg.badgeBg}`}>
            {cfg.letter}
          </span>
          <h3 className={`text-sm font-black uppercase tracking-wider ${cfg.headingText}`}>
            {cfg.title}
            {slice.isContinuation && (
              <>
                {' '}
                <span className="text-[11px] font-bold opacity-75 normal-case ml-1">(Lanjutan)</span>
              </>
            )}
          </h3>
        </div>

        <table className="w-full text-xs text-left border-collapse border border-slate-400">
          <thead>
            <tr className={`${cfg.theadBg} font-extrabold uppercase text-xs`}>
              <th className="border border-slate-400 py-2 px-2 text-center w-10">No</th>
              <th className="border border-slate-400 py-2 px-3 text-center w-[34%]">Indikator Karakter</th>
              <th className="border border-slate-400 py-2 px-2 text-center w-14">Nilai</th>
              <th className="border border-slate-400 py-2 px-3 text-center">Deskripsi Nilai</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, idx) => (
              <tr key={row.key} className="align-top">
                <td className="border border-slate-400 py-2 px-2 text-center font-bold text-slate-700">
                  {slice.startRowIndex + idx + 1}
                </td>
                <td className="border border-slate-400 py-2 px-3 text-justify">
                  {row.isUnconfigured ? (
                    <div className="font-bold text-slate-950 leading-snug">-</div>
                  ) : (
                    <>
                      <div className={`text-[11px] font-black uppercase tracking-wide mb-0.5 ${cfg.subText}`}>
                        {row.subName}
                      </div>
                      <div className="font-bold text-slate-950 leading-snug">
                        {row.indicatorName}
                      </div>
                    </>
                  )}
                </td>
                <td className="border border-slate-400 py-2 px-2 text-center">
                  <span className={`font-black text-lg ${cfg.gradeText}`}>
                    {row.grade}
                  </span>
                </td>
                <td className="border border-slate-400 py-2 px-3 text-justify leading-relaxed text-slate-900 font-medium whitespace-pre-line">
                  {row.notes}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderSignatureBlock = (topSpacingClass = 'pt-6') => (
    <div className={`avoid-break ${topSpacingClass}`}>
      {/* Baris Atas: Orang Tua (Kiri) & Wali Kelas (Kanan dengan Titi Mangsa) */}
      <div className="flex justify-between items-start text-xs sm:text-sm text-slate-900">
        <div className="w-64 text-center">
          <p className="invisible select-none font-semibold text-slate-700">{titiMangsaText}</p>
          <p className="font-bold text-slate-950 mt-1">Orang Tua / Wali Siswa</p>
          <div className="h-24 flex flex-col justify-end items-center">
            <p className="font-bold border-b-2 border-slate-800 pb-1 min-w-[170px] text-xs sm:text-sm">
              ( ........................................... )
            </p>
          </div>
        </div>

        <div className="w-64 text-center">
          <p className="font-semibold text-slate-700">{titiMangsaText}</p>
          <p className="font-bold text-slate-950 mt-1">Wali Kelas</p>
          <div className="h-24 flex flex-col justify-end items-center">
            <p className="font-bold border-b-2 border-slate-800 pb-1 min-w-[170px] text-xs sm:text-sm">
              {studentHomeroom?.name || '( ........................................... )'}
            </p>
          </div>
        </div>
      </div>

      {/* Tengah Bawah: Kepala Sekolah */}
      <div className="mt-8 text-center text-xs sm:text-sm text-slate-900">
        <p className="font-semibold text-slate-600">Mengetahui,</p>
        <p className="font-bold text-slate-950 mt-1">
          {schoolProfile.name.trim().toUpperCase() === 'SD ISLAM ALAM & SAINS AL-JANNAH'
            ? 'Kepala SD Islam Alam & Sains Al-Jannah'
            : `Kepala ${schoolProfile.name}`}
        </p>
        <div className="h-24 flex flex-col justify-end items-center">
          <p className="font-bold border-b-2 border-slate-800 pb-1 min-w-[200px] text-xs sm:text-sm">
            {schoolProfile.headmasterName || '( ........................................... )'}
          </p>
        </div>
      </div>
    </div>
  );

  const renderFooter = (pageNum: number, totalPages: number) => (
    <div className="pt-4 border-t border-slate-300 flex justify-between items-center text-xs text-slate-600 font-semibold">
      <span>Rapor Karakter SD Islam Alam &amp; Sains Al-Jannah — {student.name}</span>
      <span className="font-extrabold text-slate-900">
        Halaman {pageNum} dari {totalPages}
      </span>
    </div>
  );

  const totalPages = pagePlan.length;

  return (
    <div className="report-student-wrapper space-y-10 print:space-y-0">
      {/* Hidden measurement layer matching exact page inner width */}
      <div
        ref={measureRef}
        aria-hidden="true"
        className="no-print fixed -left-[99999px] top-0 pointer-events-none opacity-0"
        style={{
          width: isF4 ? '215mm' : '210mm',
          padding: '0 10mm',
          boxSizing: 'border-box'
        }}
      >
        <div
          data-measure-usable
          style={{ height: isF4 ? '300mm' : '267mm', position: 'absolute', width: '1px' }}
        />
        <div data-measure-header>{renderReportHeader()}</div>
        {(['ISLAM', 'ALAM', 'SAINS'] as CharacterCategory[]).map(cat =>
          renderCategorySection(
            {
              category: cat,
              isContinuation: false,
              startRowIndex: 0,
              endRowIndex: rowsByCategory[cat].length
            },
            true
          )
        )}
        <div data-measure-signature>{renderSignatureBlock('pt-6')}</div>
        <div data-measure-footer>{renderFooter(1, 1)}</div>
      </div>

      {/* Rendered Paginated Print Sheets */}
      {pagePlan.map(page => {
        const hasCategories = page.categories.length > 0;
        const signatureTopPadding = page.showReportHeader || hasCategories ? 'pt-6' : 'pt-2';

        return (
          <div
            key={`${student.id}-page-${page.pageNumber}`}
            style={pageStyle}
            className={`print-page ${isF4 ? 'page-f4' : 'page-a4'} bg-white mx-auto text-slate-900 border border-slate-200/80 shadow-xl rounded-none flex flex-col justify-between print:border-none print:shadow-none print:m-0`}
          >
            <div className="space-y-4">
              {page.showReportHeader && renderReportHeader()}
              {page.categories.map(slice => renderCategorySection(slice, false))}
              {page.showSignature && renderSignatureBlock(signatureTopPadding)}
            </div>

            {renderFooter(page.pageNumber, totalPages)}
          </div>
        );
      })}
    </div>
  );
}
