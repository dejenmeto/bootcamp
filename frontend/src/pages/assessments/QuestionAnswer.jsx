import "./Assessments.css";

const TYPE_LABELS = {
  single_choice: "Single choice",
  multiple_choice: "Multiple choice",
  true_false: "True / False",
  short_answer: "Short answer",
  essay: "Essay",
  code: "Code",
};

/**
 * Render a single question with editable answer state (for taking assessments).
 *
 * Props:
 *   question   — { id, question_text, question_type, marks, options[] }
 *   answer     — { selected_option_ids: [], answer_text: '' }
 *   onChange   — (newAnswer) => void
 *   readOnly   — bool (for results view)
 */
export default function QuestionAnswer({
  question,
  answer,
  onChange,
  readOnly,
}) {
  const selectedIds = answer?.selected_option_ids ?? [];
  const text = answer?.answer_text ?? "";

  function toggleOption(optionId, checked) {
    if (readOnly) return;
    let next;
    if (question.question_type === "multiple_choice") {
      next = checked
        ? [...selectedIds, optionId]
        : selectedIds.filter((id) => id !== optionId);
    } else {
      // single_choice / true_false — exactly one
      next = [optionId];
    }
    onChange({ ...answer, selected_option_ids: next });
  }

  return (
    <div className="ta-question">
      <div className="ta-question-header">
        <span className="ta-question-number">Question</span>
        <span className="ta-question-marks">
          {question.marks} marks ·{" "}
          {TYPE_LABELS[question.question_type] ?? question.question_type}
        </span>
      </div>
      <div className="ta-question-text">{question.question_text}</div>

      {["single_choice", "multiple_choice", "true_false"].includes(
        question.question_type,
      ) && (
        <div className="ta-options">
          {question.options.map((opt, idx) => {
            const selected = selectedIds.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`ta-option${selected ? " ta-option--selected" : ""}`}
              >
                <input
                  type={
                    question.question_type === "multiple_choice"
                      ? "checkbox"
                      : "radio"
                  }
                  name={`q-${question.id}`}
                  checked={selected}
                  onChange={(e) => toggleOption(opt.id, e.target.checked)}
                  disabled={readOnly}
                />
                <span className="ta-option-text">
                  <strong>{String.fromCharCode(65 + idx)}.</strong>{" "}
                  {opt.option_text}
                </span>
              </label>
            );
          })}
        </div>
      )}

      {["short_answer", "essay", "code"].includes(question.question_type) && (
        <textarea
          className={`ta-textarea${question.question_type === "code" ? " ta-textarea--code" : ""}`}
          rows={question.question_type === "short_answer" ? 3 : 8}
          value={text}
          onChange={(e) => onChange({ ...answer, answer_text: e.target.value })}
          placeholder={
            question.question_type === "code"
              ? "Paste or write your code here…"
              : "Write your answer here…"
          }
          disabled={readOnly}
        />
      )}
    </div>
  );
}
