import { useEffect, useState } from "react";
import { assessmentService } from "../../services/assessment.service.js";
import "../programs/ProgramModal.css";
import "./Assessments.css";

const TYPES = [
  { value: "single_choice", label: "Single choice" },
  { value: "multiple_choice", label: "Multiple choice" },
  { value: "true_false", label: "True / False" },
  { value: "short_answer", label: "Short answer" },
  { value: "essay", label: "Essay" },
  { value: "code", label: "Code" },
];

const OPTION_TYPES = ["single_choice", "multiple_choice", "true_false"];

function emptyOptions(type) {
  if (type === "true_false") {
    return [
      { option_text: "True", is_correct: false },
      { option_text: "False", is_correct: false },
    ];
  }
  if (type === "single_choice" || type === "multiple_choice") {
    return [
      { option_text: "", is_correct: false },
      { option_text: "", is_correct: false },
    ];
  }
  return [];
}

export default function QuestionEditorModal({
  assessmentId,
  question,
  onClose,
  onSaved,
}) {
  const editing = !!question;
  const [form, setForm] = useState({
    question_text: "",
    question_type: "single_choice",
    marks: 10,
    explanation: "",
    options: emptyOptions("single_choice"),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (question) {
      setForm({
        question_text: question.question_text,
        question_type: question.question_type,
        marks: Number(question.marks),
        explanation: question.explanation ?? "",
        options: question.options?.length
          ? question.options.map((o) => ({
              option_text: o.option_text,
              is_correct: o.is_correct,
            }))
          : emptyOptions(question.question_type),
      });
    }
  }, [question]);

  function changeType(newType) {
    setForm((f) => ({
      ...f,
      question_type: newType,
      options: emptyOptions(newType),
    }));
  }

  function updateOption(idx, field, value) {
    setForm((f) => ({
      ...f,
      options: f.options.map((o, i) => {
        if (i !== idx) {
          // For single_choice / true_false: only one correct allowed
          if (
            field === "is_correct" &&
            value === true &&
            ["single_choice", "true_false"].includes(f.question_type)
          ) {
            return { ...o, is_correct: false };
          }
          return o;
        }
        return { ...o, [field]: value };
      }),
    }));
  }

  function addOption() {
    setForm((f) => ({
      ...f,
      options: [...f.options, { option_text: "", is_correct: false }],
    }));
  }

  function removeOption(idx) {
    setForm((f) => ({
      ...f,
      options: f.options.filter((_, i) => i !== idx),
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const useOptions = OPTION_TYPES.includes(form.question_type);
      const payload = {
        question_text: form.question_text.trim(),
        question_type: form.question_type,
        marks: Number(form.marks),
        explanation: form.explanation.trim() || null,
        options: useOptions
          ? form.options.map((o) => ({
              option_text: o.option_text.trim(),
              is_correct: !!o.is_correct,
            }))
          : undefined,
      };

      if (useOptions && payload.options.some((o) => !o.option_text)) {
        throw new Error("All options must have text");
      }
      if (
        ["single_choice", "true_false"].includes(form.question_type) &&
        !payload.options.some((o) => o.is_correct)
      ) {
        throw new Error("Mark exactly one option as correct");
      }
      if (
        form.question_type === "multiple_choice" &&
        !payload.options.some((o) => o.is_correct)
      ) {
        throw new Error("Mark at least one option as correct");
      }

      if (editing) {
        await assessmentService.updateQuestion(
          assessmentId,
          question.id,
          payload,
        );
      } else {
        await assessmentService.addQuestion(assessmentId, payload);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const useOptions = OPTION_TYPES.includes(form.question_type);
  const isSingleCorrect = ["single_choice", "true_false"].includes(
    form.question_type,
  );

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pmodal-header">
          <h2 className="pmodal-title">
            {editing ? "Edit question" : "Add question"}
          </h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}

            <div className="qe-field">
              <label className="form-label">Question type</label>
              <select
                className="form-input"
                value={form.question_type}
                onChange={(e) => changeType(e.target.value)}
                disabled={saving}
              >
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="qe-field">
              <label className="form-label">Question text *</label>
              <textarea
                className="form-input"
                rows={3}
                value={form.question_text}
                onChange={(e) =>
                  setForm((f) => ({ ...f, question_text: e.target.value }))
                }
                required
                disabled={saving}
              />
            </div>

            <div className="qe-row">
              <div className="qe-field">
                <label className="form-label">Marks *</label>
                <input
                  className="form-input"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={form.marks}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, marks: e.target.value }))
                  }
                  required
                  disabled={saving}
                />
              </div>
              <div />
            </div>

            {useOptions && (
              <div className="qe-field">
                <label className="form-label">
                  Options{" "}
                  {isSingleCorrect
                    ? "(mark exactly one correct)"
                    : "(mark all correct answers)"}
                </label>
                <div className="qe-options">
                  {form.options.map((opt, idx) => (
                    <div key={idx} className="qe-option">
                      <input
                        type={isSingleCorrect ? "radio" : "checkbox"}
                        name="correct-option"
                        checked={opt.is_correct}
                        onChange={(e) =>
                          updateOption(idx, "is_correct", e.target.checked)
                        }
                        disabled={saving || form.question_type === "true_false"}
                        title="Correct answer?"
                      />
                      <input
                        type="text"
                        value={opt.option_text}
                        onChange={(e) =>
                          updateOption(idx, "option_text", e.target.value)
                        }
                        placeholder={`Option ${idx + 1}`}
                        disabled={saving || form.question_type === "true_false"}
                      />
                      {form.question_type !== "true_false" && (
                        <button
                          type="button"
                          className="qe-option-delete"
                          onClick={() => removeOption(idx)}
                          disabled={saving || form.options.length <= 2}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {form.question_type !== "true_false" && (
                  <div style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="ae-btn"
                      onClick={addOption}
                      disabled={saving}
                    >
                      + Add option
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="qe-field">
              <label className="form-label">
                Explanation (optional — shown after grading)
              </label>
              <textarea
                className="form-input"
                rows={2}
                value={form.explanation}
                onChange={(e) =>
                  setForm((f) => ({ ...f, explanation: e.target.value }))
                }
                disabled={saving}
              />
            </div>
          </div>

          <div className="pmodal-footer">
            <button
              type="button"
              className="pmodal-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="pmodal-btn pmodal-btn--primary"
              disabled={saving}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Add question"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
