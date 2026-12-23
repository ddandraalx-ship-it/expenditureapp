import Image from "next/image";

const marks = {
  wallet: { file: "wallet.png", alt: "Ilustrasi dompet" },
  moneyBag: { file: "money-bag.png", alt: "Ilustrasi kantong uang" },
  piggyBank: { file: "piggy-bank.png", alt: "Ilustrasi celengan" },
  cashNote: { file: "cash-note.png", alt: "Ilustrasi uang kertas" },
  cashStack: { file: "cash-stack.png", alt: "Ilustrasi tumpukan uang" },
  spendingControl: { file: "spending-control.png", alt: "Ilustrasi kendali belanja" },
} as const;

type MarkName = keyof typeof marks;

export default function FinanceMarks({ items, size = "md" }: { items: readonly MarkName[]; size?: "sm" | "md" }) {
  const imageSize = size === "sm" ? "h-10 w-10" : "h-12 w-12 sm:h-16 sm:w-16";

  return (
    <div className="flex shrink-0 items-center gap-1" aria-label="Logo ilustrasi keuangan">
      {items.map((item) => (
        <Image
          key={item}
          src={`/images/finance-logos/${marks[item].file}`}
          alt={marks[item].alt}
          width={96}
          height={96}
          sizes={size === "sm" ? "40px" : "(max-width: 639px) 48px, 64px"}
          className={`${imageSize} object-contain`}
        />
      ))}
    </div>
  );
}
