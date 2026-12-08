import {
  AssessmentRecord,
  ClassItem,
  Student,
  Teacher
} from '../types';

export type ClassProgressStatus = 'Tuntas' | 'Dalam Proses' | 'Belum Mulai' | 'Kosong';

export interface ClassProgressSummary {
  classId: string;
  className: string;
  level: number;
  phase?: string;
  homeroomTeacherName: string;
  totalStudents: number;
  finalCount: number;
  draftCount: number;
  unassessedCount: number;
  completionPercentage: number;
  statusLabel: ClassProgressStatus;
}

export interface ComputeClassProgressInput {
  classes: ClassItem[];
  students: Student[];
  teachers: Teacher[];
  assessments: AssessmentRecord[];
  academicYear: string;
  semester: '1' | '2';
}

export function computeClassProgressSummaries({
  classes,
  students,
  teachers,
  assessments,
  academicYear,
  semester
}: ComputeClassProgressInput): ClassProgressSummary[] {
  const activeAssessmentsByNis = new Map<string, AssessmentRecord>();
  for (const record of assessments) {
    if (record.academicYear === academicYear && record.semester === semester) {
      activeAssessmentsByNis.set(record.studentNis, record);
    }
  }

  const sortedClasses = [...classes].sort((a, b) => {
    if (a.level !== b.level) return a.level - b.level;
    return a.name.localeCompare(b.name, 'id');
  });

  return sortedClasses.map(cls => {
    const classStudents = students.filter(s => s.className === cls.name);
    const totalStudents = classStudents.length;

    let finalCount = 0;
    let draftCount = 0;
    let unassessedCount = 0;

    for (const student of classStudents) {
      const record = activeAssessmentsByNis.get(student.nis);
      if (record?.status === 'final') {
        finalCount++;
      } else if (record?.status === 'draft') {
        draftCount++;
      } else {
        unassessedCount++;
      }
    }

    const homeroomTeacher =
      (cls.homeroomTeacherId
        ? teachers.find(t => t.id === cls.homeroomTeacherId)
        : undefined) ||
      teachers.find(t => t.role === 'Wali Kelas' && t.assignedClass === cls.name);

    const completionPercentage =
      totalStudents > 0 ? Math.round((finalCount / totalStudents) * 100) : 0;

    let statusLabel: ClassProgressStatus = 'Belum Mulai';
    if (totalStudents === 0) {
      statusLabel = 'Kosong';
    } else if (finalCount === totalStudents) {
      statusLabel = 'Tuntas';
    } else if (finalCount > 0 || draftCount > 0) {
      statusLabel = 'Dalam Proses';
    }

    return {
      classId: cls.id,
      className: cls.name,
      level: cls.level,
      phase: cls.phase,
      homeroomTeacherName: homeroomTeacher?.name || 'Belum Ditentukan',
      totalStudents,
      finalCount,
      draftCount,
      unassessedCount,
      completionPercentage,
      statusLabel
    };
  });
}
