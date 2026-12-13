"use client";

interface NominalInputProps {
  id?: string;
  value: number;
  onChange: (nextValue: number) => void;
  readOnly?: boolean;
  className?: string;
  label?: string;
}

export function NominalInput({
  id = "nominal-pembayaran",
  value,
  onChange,
  readOnly = false,
  className = "",
  label = "Nominal pembayaran",
}: NominalInputProps) {
  const formatted =
    value > 0 ? new Intl.NumberFormat("id-ID").format(value) : "0";

  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      onChange(0);
      return;
    }
    const parsed = Number.parseInt(digits, 10);
    onChange(Number.isFinite(parsed) ? parsed : 0);
  };

  return (
    <div
      className={`flex items-baseline justify-end gap-3 text-[#0B43E6] ${className}`.trim()}
    >
      <label
        htmlFor={id}
        className="text-[40px] sm:text-[44px] leading-none font-extrabold tracking-tight select-none"
      >
        Rp
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        value={formatted}
        readOnly={readOnly}
        onChange={(e) => {
          if (!readOnly) handleChange(e.target.value);
        }}
        style={{ width: `${Math.max(formatted.length, 1)}ch` }}
        className="min-w-[1ch] max-w-[9ch] bg-transparent text-right text-[40px] sm:text-[44px] leading-none font-extrabold tracking-tight text-[#0B43E6] focus:outline-none focus:underline decoration-[#0B43E6]/35 underline-offset-4"
      />
    </div>
  );
}
