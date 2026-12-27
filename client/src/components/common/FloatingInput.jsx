import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const FloatingInput = ({ label, type = "text", id, ...props }) => {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";
  const inputType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div className="relative group w-full mb-5">
      <input
        type={inputType}
        id={id}
        className={`w-full min-h-[60px] bg-[#FFF9EF] dark:bg-white/5 border ${isFocused ? 'border-[#500908] dark:border-[#DDBFA5] shadow-[0_0_0_3px_rgba(80,9,8,0.12)]' : 'border-[#AC8870]/35 dark:border-[#DDBFA5]/25'} rounded-[16px] px-4 pt-6 pb-2 ${isPassword ? 'pr-14' : ''} text-[#0E0605] dark:text-[#FCF3E6] outline-none transition-all duration-300 peer placeholder-transparent`}
        placeholder={label}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        {...props}
      />
      <label 
        htmlFor={id} 
        className="absolute left-4 top-1.5 text-xs font-medium text-[#5C5B5A] dark:text-[#D8C7B4] transition-all duration-300 pointer-events-none peer-placeholder-shown:top-[18px] peer-placeholder-shown:text-base peer-focus:top-1.5 peer-focus:text-xs peer-focus:text-[#500908] dark:peer-focus:text-[#DDBFA5]"
      >
        {label}
      </label>
      {isPassword && (
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="absolute right-1 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full text-[#5C5B5A] dark:text-[#D8C7B4] hover:text-[#500908] dark:hover:text-[#DDBFA5] transition-colors"
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      )}
    </div>
  );
};

export default FloatingInput;
