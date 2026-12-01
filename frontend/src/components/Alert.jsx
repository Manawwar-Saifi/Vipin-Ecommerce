import { HiCheckCircle, HiXCircle, HiInformationCircle, HiExclamation } from 'react-icons/hi';

const styles = {
  success: { bg: 'bg-[#e7f8f0]', border: 'border-[#a7e8cc]', text: 'text-[#0b7a4e]', Icon: HiCheckCircle },
  error:   { bg: 'bg-[#fdeced]', border: 'border-[#f8c9cd]', text: 'text-[#c01821]', Icon: HiXCircle },
  info:    { bg: 'bg-[#eaf3ff]', border: 'border-[#cfe4ff]', text: 'text-[#0b5fd1]', Icon: HiInformationCircle },
  warning: { bg: 'bg-[#fef3e0]', border: 'border-[#f5dfb5]', text: 'text-[#b45309]', Icon: HiExclamation },
};

export default function Alert({ type = 'info', message, className = '' }) {
  if (!message) return null;
  const { bg, border, text, Icon } = styles[type] || styles.info;

  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${bg} ${border} ${text} ${className}`}>
      <Icon className="h-5 w-5 shrink-0" />
      <p className="text-[13px] font-medium">{message}</p>
    </div>
  );
}
