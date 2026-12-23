type WalletOpeningAnimationProps = {
  onComplete: () => void;
};

export default function WalletOpeningAnimation({ onComplete }: WalletOpeningAnimationProps) {
  return (
    <div
      className="wallet-opening-overlay"
      role="status"
      aria-label="Membuka dompet"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onComplete();
      }}
    >
      <div className="wallet-opening-content text-center">
        <div className="wallet-opening-scene" aria-hidden="true">
          <div className="wallet-opening-wallet">
            <span className="wallet-opening-cash" />
            <span className="wallet-opening-body" />
            <span className="wallet-opening-flap" />
            <span className="wallet-opening-clasp" />
          </div>
        </div>
        <p className="mt-4 text-sm font-semibold text-muted">Dompetmu siap dibuka…</p>
      </div>
    </div>
  );
}
