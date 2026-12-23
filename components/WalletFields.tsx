export default function WalletFields({ name = "", color = "#8A5A3B" }) {
  return (
    <div className="flex gap-2">
      <input name="name" defaultValue={name} required maxLength={40} placeholder="Bank Blu, GoPay, Tunai" aria-label="Nama wallet" className="field" />
      <input type="color" name="color" defaultValue={color} aria-label="Warna wallet" className="h-11 w-12 shrink-0 border border-line bg-transparent p-1" />
    </div>
  );
}
