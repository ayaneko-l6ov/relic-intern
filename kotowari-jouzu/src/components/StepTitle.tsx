import type { ReactNode } from 'react';

export function StepTitle({ title, lead }: { title: string; lead?: ReactNode }) {
  return (
    <div className="step-title">
      <h1 tabIndex={-1} data-step-heading>
        {title}
      </h1>
      {lead && <p className="step-lead">{lead}</p>}
    </div>
  );
}
