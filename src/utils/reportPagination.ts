import { CharacterCategory } from '../types';

export interface CategoryMeasurement {
  category: CharacterCategory;
  sectionTopGapPx: number;
  headerAndTheadPx: number;
  rowHeightsPx: number[];
}

export interface PaginationInput {
  usablePageHeightPx: number;
  headerHeightPx: number;
  categories: CategoryMeasurement[];
  signatureHeightPx: number;
}

export interface CategorySlice {
  category: CharacterCategory;
  isContinuation: boolean;
  startRowIndex: number;
  endRowIndex: number;
}

export interface ReportPagePlan {
  pageNumber: number;
  showReportHeader: boolean;
  categories: CategorySlice[];
  showSignature: boolean;
}

export function paginateReportBlocks(input: PaginationInput): ReportPagePlan[] {
  const maxHeight = Math.max(input.usablePageHeightPx, 100);
  const pages: ReportPagePlan[] = [];

  let currentPage: ReportPagePlan = {
    pageNumber: 1,
    showReportHeader: true,
    categories: [],
    showSignature: false
  };
  let usedHeight = Math.max(0, input.headerHeightPx);

  const pushCurrentPage = () => {
    pages.push(currentPage);
    currentPage = {
      pageNumber: pages.length + 1,
      showReportHeader: false,
      categories: [],
      showSignature: false
    };
    usedHeight = 0;
  };

  for (const cat of input.categories) {
    const totalRows = cat.rowHeightsPx.length;
    if (totalRows === 0) continue;

    let rowIdx = 0;
    let isContinuation = false;

    while (rowIdx < totalRows) {
      const pageHasContent = currentPage.showReportHeader || currentPage.categories.length > 0;
      const gap = pageHasContent ? Math.max(0, cat.sectionTopGapPx) : 0;
      const firstRowHeight = Math.max(0, cat.rowHeightsPx[rowIdx] || 0);
      const minStartHeight = gap + Math.max(0, cat.headerAndTheadPx) + firstRowHeight;

      if (pageHasContent && usedHeight + minStartHeight > maxHeight) {
        // Move cleanly to next page so we never leave an orphan section header
        pushCurrentPage();
        continue;
      }

      // Place at least rowIdx on currentPage, then greedily add remaining rows that fit
      let sliceHeight = minStartHeight;
      let endIdx = rowIdx + 1;

      while (endIdx < totalRows) {
        const nextRowHeight = Math.max(0, cat.rowHeightsPx[endIdx] || 0);
        if (usedHeight + sliceHeight + nextRowHeight <= maxHeight) {
          sliceHeight += nextRowHeight;
          endIdx++;
        } else {
          break;
        }
      }

      currentPage.categories.push({
        category: cat.category,
        isContinuation,
        startRowIndex: rowIdx,
        endRowIndex: endIdx
      });
      usedHeight += sliceHeight;
      rowIdx = endIdx;
      isContinuation = true;
    }
  }

  // Place signature block on current page if it fits, otherwise add a final page
  const sigHeight = Math.max(0, input.signatureHeightPx);
  const pageHasContent = currentPage.showReportHeader || currentPage.categories.length > 0;

  if (!pageHasContent || usedHeight + sigHeight <= maxHeight) {
    currentPage.showSignature = true;
    pages.push(currentPage);
  } else {
    pages.push(currentPage);
    pages.push({
      pageNumber: pages.length + 1,
      showReportHeader: false,
      categories: [],
      showSignature: true
    });
  }

  return pages.map((p, idx) => ({
    ...p,
    pageNumber: idx + 1
  }));
}
