export const SectionHeader = ({ title, subtitle, action }) => (
  <div className="flex items-center justify-between mb-3">
    <div>
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      {subtitle && <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{subtitle}</p>}
    </div>
    {action && <div>{action}</div>}
  </div>
);