import { cn } from '../utils/cn';

const BASE_CLASS = 'inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold rounded-full border leading-none min-w-[56px] justify-center';

const VARIANT_CLASSES = {
  manager: 'bg-blue-100 text-blue-700 border-blue-200',
  staff: 'bg-slate-100 text-slate-600 border-slate-200',
};

const LABEL_MAP = {
  manager: 'Manager',
  staff: 'Staff',
};

export const RoleBadge = ({ role, className }) => {
  const variant = VARIANT_CLASSES[role] || VARIANT_CLASSES.staff;
  const label = LABEL_MAP[role] || role;

  return (
    <span className={cn(BASE_CLASS, variant, className)}>
      {label}
    </span>
  );
};
