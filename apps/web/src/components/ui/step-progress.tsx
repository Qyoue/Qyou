/** "Step 2 of 3" as bars plus words, so progress never depends on colour. */
export function StepProgress({ step, labels }: { step: number; labels: readonly string[] }) {
  return (
    <div>
      <div aria-hidden="true" className="flex gap-1.5">
        {labels.map((label, i) => (
          <span
            key={label}
            className={`h-1.5 flex-1 rounded-full ${i < step ? 'bg-brand-600' : 'bg-line'}`}
          />
        ))}
      </div>
      <p className="mt-2 text-sm font-semibold text-ink-muted">
        Step {step} of {labels.length}: {labels[step - 1]}
      </p>
    </div>
  );
}
