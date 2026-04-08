import { motion } from "framer-motion";

export function ChipToken({ value, active, disabled, onClick }: {
  value: number; active?: boolean; disabled?: boolean; onClick?: () => void;
}) {
  const palette = value >= 100 ? "chip--black" : value >= 50 ? "chip--green" : "chip--red";
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      whileHover={disabled ? undefined : { y: -2 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={`Ставка ${value}`}
      className={`chip-token ${palette} ${active ? "chip--active" : ""}`}
    >
      <span className="chip-inner">{value}</span>
    </motion.button>
  );
}
