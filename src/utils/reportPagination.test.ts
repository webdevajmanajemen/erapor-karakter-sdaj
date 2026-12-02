import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { paginateReportBlocks } from './reportPagination';

describe('reportPagination - Penomoran dan pembagian halaman dinamis sesuai isi tabel', () => {
  it('Menyatukan semua tabel (Islam, Alam, Sains) dan tanda tangan dalam 1 halaman jika isian ringkas', () => {
    // 240 + 3 * (14 + 60 + 105) + 180 = 957 <= 960
    const pages = paginateReportBlocks({
      usablePageHeightPx: 960,
      headerHeightPx: 240,
      categories: [
        { category: 'ISLAM', sectionTopGapPx: 14, headerAndTheadPx: 60, rowHeightsPx: [35, 35, 35] },
        { category: 'ALAM', sectionTopGapPx: 14, headerAndTheadPx: 60, rowHeightsPx: [35, 35, 35] },
        { category: 'SAINS', sectionTopGapPx: 14, headerAndTheadPx: 60, rowHeightsPx: [35, 35, 35] }
      ],
      signatureHeightPx: 180
    });

    assert.equal(pages.length, 1);
    assert.equal(pages[0].showReportHeader, true);
    assert.equal(pages[0].showSignature, true);
    assert.deepEqual(
      pages[0].categories.map(c => c.category),
      ['ISLAM', 'ALAM', 'SAINS']
    );
  });

  it('Memindahkan Karakter Sains dan tanda tangan ke halaman 2 bila halaman 1 hanya cukup untuk Islam dan Alam', () => {
    const pages = paginateReportBlocks({
      usablePageHeightPx: 960,
      headerHeightPx: 250,
      categories: [
        { category: 'ISLAM', sectionTopGapPx: 16, headerAndTheadPx: 64, rowHeightsPx: [90, 90, 90] },
        { category: 'ALAM', sectionTopGapPx: 16, headerAndTheadPx: 64, rowHeightsPx: [90, 90, 90] },
        { category: 'SAINS', sectionTopGapPx: 16, headerAndTheadPx: 64, rowHeightsPx: [90, 90, 90] }
      ],
      signatureHeightPx: 240
    });

    // Page 1: 250 + (16+64+270) = 600. Alam needs 350 => 950 <= 960 (fits!). Sains moves to Page 2.
    assert.equal(pages.length, 2);
    assert.deepEqual(
      pages[0].categories.map(c => ({ cat: c.category, start: c.startRowIndex, end: c.endRowIndex })),
      [
        { cat: 'ISLAM', start: 0, end: 3 },
        { cat: 'ALAM', start: 0, end: 3 }
      ]
    );
    assert.equal(pages[0].showSignature, false);
    assert.deepEqual(
      pages[1].categories.map(c => ({ cat: c.category, start: c.startRowIndex, end: c.endRowIndex })),
      [{ cat: 'SAINS', start: 0, end: 3 }]
    );
    assert.equal(pages[1].showSignature, true);
  });

  it('Memecah baris tabel secara rapi dengan isContinuation=true ketika deskripsi Islam & Alam sangat panjang', () => {
    const pages = paginateReportBlocks({
      usablePageHeightPx: 960,
      headerHeightPx: 250,
      categories: [
        { category: 'ISLAM', sectionTopGapPx: 16, headerAndTheadPx: 64, rowHeightsPx: [180, 180, 180] },
        { category: 'ALAM', sectionTopGapPx: 16, headerAndTheadPx: 64, rowHeightsPx: [200, 200, 200] },
        { category: 'SAINS', sectionTopGapPx: 16, headerAndTheadPx: 64, rowHeightsPx: [120, 120, 120] }
      ],
      signatureHeightPx: 240
    });

    // Page 1: Header (250) + Islam (16+64+540=620) => 870 <= 960.
    // Page 2: Alam (64+600=664) + Sains row 0 (16+64+120=200) => 864 <= 960.
    // Page 3: Sains rows 1..2 (64+240=304) + Signature (240) => 544 <= 960.
    assert.equal(pages.length, 3);
    assert.deepEqual(pages[0].categories.map(c => c.category), ['ISLAM']);
    assert.equal(pages[1].categories[0].category, 'ALAM');
    assert.equal(pages[1].categories[1].category, 'SAINS');
    assert.equal(pages[1].categories[1].startRowIndex, 0);
    assert.equal(pages[1].categories[1].endRowIndex, 1);
    assert.equal(pages[1].categories[1].isContinuation, false);

    assert.equal(pages[2].categories[0].category, 'SAINS');
    assert.equal(pages[2].categories[0].startRowIndex, 1);
    assert.equal(pages[2].categories[0].endRowIndex, 3);
    assert.equal(pages[2].categories[0].isContinuation, true);
    assert.equal(pages[2].showSignature, true);
  });

  it('Tidak menyebabkan loop tak terbatas jika satu baris lebih tinggi dari halaman', () => {
    const pages = paginateReportBlocks({
      usablePageHeightPx: 500,
      headerHeightPx: 200,
      categories: [
        { category: 'ISLAM', sectionTopGapPx: 16, headerAndTheadPx: 60, rowHeightsPx: [600] },
        { category: 'ALAM', sectionTopGapPx: 16, headerAndTheadPx: 60, rowHeightsPx: [100] },
        { category: 'SAINS', sectionTopGapPx: 16, headerAndTheadPx: 60, rowHeightsPx: [100] }
      ],
      signatureHeightPx: 200
    });

    assert.ok(pages.length >= 2);
    assert.equal(pages[pages.length - 1].showSignature, true);
  });
});
