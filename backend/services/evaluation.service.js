import { evaluationRepository } from "../repositories/evaluation.repository.js";
import { AppError } from "../utils/app-error.js";

export const evaluationService = {
  async getBatchWeeks(batchId) {
    return evaluationRepository.getBatchWeeks(batchId);
  },

  async getBatchGroups(batchId) {
    return evaluationRepository.getBatchGroups(batchId);
  },

  async getEvaluationGrid(batchId, weekId) {
    const data = await evaluationRepository.getEvaluationData(batchId, weekId);

    // Calculate scores for each student
    const studentsWithScores = data.students.map((student) => {
      const userId = student.user_id;

      // Step 1: Watched Videos
      const lessonsCompleted = data.progress[userId] || 0;
      const step1 =
        data.stats.totalLessons === 0
          ? 0
          : Math.round((lessonsCompleted / data.stats.totalLessons) * 100);

      // Step 2: Attended Class
      const sessionsAttended = data.attendance[userId] || 0;
      const step2 =
        data.stats.totalSessions === 0
          ? 0
          : Math.round((sessionsAttended / data.stats.totalSessions) * 100);

      // Step 3: Completed Checklist
      const checksCompleted = data.checklist[userId] || 0;
      const step3 =
        data.stats.totalChecklistItems === 0
          ? 0
          : Math.round(
              (checksCompleted / data.stats.totalChecklistItems) * 100,
            );

      // Steps 4 & 5 (Placeholder logic for now)
      const step4 = null; // Exercises
      const step5 = null; // Group Attendance

      // Calculate Weekly Score (Average of available steps)
      const validScores = [step1, step2, step3, step4, step5].filter(
        (s) => s !== null,
      );
      const weeklyScore =
        validScores.length === 0
          ? 0
          : Math.round(
              validScores.reduce((a, b) => a + b, 0) / validScores.length,
            );

      return {
        ...student,
        scores: { step1, step2, step3, step4, step5, weekly: weeklyScore },
      };
    });

    return {
      students: studentsWithScore,
      groups: await evaluationRepository.getBatchGroups(batchId),
    };
  },
};
