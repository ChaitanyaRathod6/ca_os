import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const Input = ({ label, type = 'text', icon: Icon, placeholder, value, onChange, error, name, autoComplete }) => {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (show ? 'text' : 'password') : type;

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-sm font-medium text-text-secondary">{label}</label>
      )}
      <div
        className={`flex items-center gap-2.5 h-[52px] px-4 rounded-2xl bg-surface/80 border transition-all
          ${error ? 'border-intent-danger-border focus-within:border-intent-danger-text focus-within:ring-2 focus-within:ring-intent-danger-bg'
                  : 'border-surface-border focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100'}`}
      >
        {Icon && (
          typeof Icon === 'string'
            ? <img src={Icon} alt="" className="w-5 h-5 opacity-50 flex-shrink-0" />
            : <Icon className="w-5 h-5 text-text-muted flex-shrink-0" />
        )}
        <input
          name={name}
          type={inputType}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          className="flex-1 bg-transparent border-none outline-none text-text-primary placeholder:text-text-muted text-sm"
        />
        {isPassword && (
          <button type="button" onClick={() => setShow((s) => !s)}
            className="text-xs font-medium text-text-muted hover:text-brand-500 transition-colors">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-intent-danger-text">{error}</p>}
    </div>
  );
};

export default Input;