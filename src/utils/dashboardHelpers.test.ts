import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeClassProgressSummaries } from './dashboardHelpers';
import { AssessmentRecord, ClassItem, Student, Teacher } from '../types';

const mockClasses: ClassItem[] = [
  { id: 'c2', name: '2 AKAR', level: 2, phase: 'Fase A', homeroomTeacherId: 't2' },
  { id: 'c1', name: '1 AIR', level: 1, phase: 'Fase A', homeroomTeacherId: 't1' },
  { id: 'c3', name: '3 ASTEROID', level: 3, phase: 'Fase B' }
];

const mockTeachers: Teacher[] = [
  { id: 't1', code: 'G01', name: 'Bu Robiah', gender: 'P', role: 'Wali Kelas', assignedClass: '1 AIR' },
  { id: 't2', code: 'G02', name: 'Pak Budi', gender: 'L', role: 'Guru Bidang', assignedClass: '' }
];

const mockStudents: Student[] = [
  { id: 's1', nis: '101', name: 'Siswa 1', gender: 'L', className: '1 AIR', parentName: 'Wali 1', status: 'Reguler' },
  { id: 's2', nis: '102', name: 'Siswa 2', gender: 'P', className: '1 AIR', parentName: 'Wali 2', status: 'Reguler' },
  { id: 's3', nis: '201', name: 'Siswa 3', gender: 'L', className: '2 AKAR', parentName: 'Wali 3', status: 'Reguler' },
  { id: 's4', nis: '202', name: 'Siswa 4', gender: 'P', className: '2 AKAR', parentName: 'Wali 4', status: 'Inklusi' }
];

const mockAssessments: AssessmentRecord[] = [
  {
    id: 'a1',
    studentId: 's1',
    studentNis: '101',
    academicYear: '2026/2027',
    semester: '1',
    className: '1 AIR',
    status: 'final',
    items: {},
    generalNotes: '',
    updatedAt: '2026-12-01T00:00:00Z',
    updatedBy: 'Admin'
  },
  {
    id: 'a2',
    studentId: 's2',
    studentNis: '102',
    academicYear: '2026/2027',
    semester: '1',
    className: '1 AIR',
    status: 'final',
    items: {},
    generalNotes: '',
    updatedAt: '2026-12-01T00:00:00Z',
    updatedBy: 'Admin'
  },
  {
    id: 'a3',
    studentId: 's3',
    studentNis: '201',
    academicYear: '2026/2027',
    semester: '1',
    className: '2 AKAR',
    status: 'draft',
    items: {},
    generalNotes: '',
    updatedAt: '2026-12-01T00:00:00Z',
    updatedBy: 'Admin'
  },
  // Different semester should be ignored
  {
    id: 'a4',
    studentId: 's4',
    studentNis: '202',
    academicYear: '2026/2027',
    semester: '2',
    className: '2 AKAR',
    status: 'final',
    items: {},
    generalNotes: '',
    updatedAt: '2026-12-01T00:00:00Z',
    updatedBy: 'Admin'
  }
];

describe('dashboardHelpers - Monitoring Progress Pengerjaan Rapor Per Kelas', () => {
  it('Mengurutkan kelas berdasarkan level lalu nama kelas secara rapi', () => {
    const summaries = computeClassProgressSummaries({
      classes: mockClasses,
      students: mockStudents,
      teachers: mockTeachers,
      assessments: mockAssessments,
      academicYear: '2026/2027',
      semester: '1'
    });

    assert.deepEqual(
      summaries.map(s => s.className),
      ['1 AIR', '2 AKAR', '3 ASTEROID']
    );
  });

  it('Menghitung jumlah Final, Draft, Belum Dinilai, persentase, dan status per kelas dengan akurat', () => {
    const summaries = computeClassProgressSummaries({
      classes: mockClasses,
      students: mockStudents,
      teachers: mockTeachers,
      assessments: mockAssessments,
      academicYear: '2026/2027',
      semester: '1'
    });

    const kelas1 = summaries[0];
    assert.equal(kelas1.homeroomTeacherName, 'Bu Robiah');
    assert.equal(kelas1.totalStudents, 2);
    assert.equal(kelas1.finalCount, 2);
    assert.equal(kelas1.draftCount, 0);
    assert.equal(kelas1.unassessedCount, 0);
    assert.equal(kelas1.completionPercentage, 100);
    assert.equal(kelas1.statusLabel, 'Tuntas');

    const kelas2 = summaries[1];
    assert.equal(kelas2.homeroomTeacherName, 'Pak Budi');
    assert.equal(kelas2.totalStudents, 2);
    assert.equal(kelas2.finalCount, 0);
    assert.equal(kelas2.draftCount, 1);
    assert.equal(kelas2.unassessedCount, 1);
    assert.equal(kelas2.completionPercentage, 0);
    assert.equal(kelas2.statusLabel, 'Dalam Proses');

    const kelas3 = summaries[2];
    assert.equal(kelas3.homeroomTeacherName, 'Belum Ditentukan');
    assert.equal(kelas3.totalStudents, 0);
    assert.equal(kelas3.statusLabel, 'Kosong');
  });

  it('Memisahkan progress antar semester tanpa tercampur', () => {
    const sem2Summaries = computeClassProgressSummaries({
      classes: mockClasses,
      students: mockStudents,
      teachers: mockTeachers,
      assessments: mockAssessments,
      academicYear: '2026/2027',
      semester: '2'
    });

    const kelas1Sem2 = sem2Summaries[0];
    assert.equal(kelas1Sem2.finalCount, 0);
    assert.equal(kelas1Sem2.unassessedCount, 2);
    assert.equal(kelas1Sem2.statusLabel, 'Belum Mulai');

    const kelas2Sem2 = sem2Summaries[1];
    assert.equal(kelas2Sem2.finalCount, 1);
    assert.equal(kelas2Sem2.unassessedCount, 1);
    assert.equal(kelas2Sem2.completionPercentage, 50);
  });
});
