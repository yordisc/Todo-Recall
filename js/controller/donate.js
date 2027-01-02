// controller/donate.js
const copyBtn = document.getElementById('copyBinanceIdBtn');
const statusEl = document.getElementById('copyStatus');
const binanceIdEl = document.getElementById('binancePayId');

if (copyBtn && binanceIdEl) {
    copyBtn.addEventListener('click', async () => {
        const value = binanceIdEl.textContent?.trim() || 'yordisc';
        try {
            await navigator.clipboard.writeText(value);
            if (statusEl) {
                statusEl.textContent = 'Copied / Copiado: ' + value;
            }
        } catch {
            if (statusEl) {
                statusEl.textContent = value;
            }
        }
    });
}
