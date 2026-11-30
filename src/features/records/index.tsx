import { useEffect, useId, useRef } from "react";
import { useForm } from "react-hook-form";
import type { RecordDraft } from "@/api/records/model";
import { mealLabels, recordLabels, RecordKind } from "./data";
import type { RecordEditorProps } from "./model";
import styles from "./RecordEditor.module.scss";

const trimText = (value: string) => value.trim();

export const RecordEditor = ({ kind, currentWeight, onSave, onClose }: RecordEditorProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { register, handleSubmit, setError, clearErrors, getFieldState, formState } = useForm<RecordDraft>({
    defaultValues: { kind },
  });
  const { errors, isSubmitting } = formState;
  const error = errors.root?.message
    ?? getFieldState("exercise", formState).error?.message
    ?? getFieldState("description", formState).error?.message;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const submitForm = handleSubmit(async (draft) => {
    try {
      await onSave(draft);
      onClose();
    } catch {
      setError("root", { message: "保存记录失败，请重试。" });
    }
  });

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!isSubmitting) onClose();
      }}
    >
      <div className={styles.header}>
        <h2 id={titleId}>记录{recordLabels[kind]}</h2>
        <button className={styles.cancelButton} type="button" disabled={isSubmitting} onClick={onClose}>取消</button>
      </div>
      <form className={styles.form} onSubmit={submitForm} onInput={() => clearErrors()}>
        {kind === RecordKind.Weight && (
          <label className={styles.field}>
            体重（kg）
            <input
              {...register("kilograms", { valueAsNumber: true })}
              type="number"
              inputMode="decimal"
              min="1"
              max="500"
              step="0.1"
              defaultValue={currentWeight}
              required
            />
          </label>
        )}

        {kind === RecordKind.Training && (
          <>
            <label className={styles.field}>
              动作名称
              <input
                {...register("exercise", { required: "请输入训练动作。", setValueAs: trimText })}
                type="text"
                placeholder="例如卧推"
                maxLength={60}
                required
              />
            </label>
            <div className={styles.row}>
              <label className={styles.field}>
                组数
                <input
                  {...register("sets", { valueAsNumber: true })}
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="100"
                  required
                />
              </label>
              <label className={styles.field}>
                每组次数
                <input
                  {...register("reps", { valueAsNumber: true })}
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="200"
                  required
                />
              </label>
            </div>
            <label className={styles.field}>
              负重（kg，选填）
              <input
                {...register("load", { setValueAs: (value: string) => value === "" ? undefined : Number(value) })}
                type="number"
                inputMode="decimal"
                min="0"
                max="1000"
                step="0.1"
              />
            </label>
          </>
        )}

        {kind === RecordKind.Nutrition && (
          <>
            <label className={styles.field}>
              餐次
              <select {...register("meal", { setValueAs: Number })} defaultValue="" required>
                <option value="" disabled>选择餐次</option>
                {Object.entries(mealLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              饮食内容
              <textarea
                {...register("description", { required: "请输入饮食内容。", setValueAs: trimText })}
                rows={3}
                maxLength={500}
                required
              />
            </label>
          </>
        )}

        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.saveButton} type="submit" disabled={isSubmitting}>
          {isSubmitting ? "保存中…" : "保存记录"}
        </button>
      </form>
    </dialog>
  );
};
