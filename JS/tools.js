/**
 * Funkcje pomocnicze.
 */
window.tools = window.tools || {

    /** Zamienia znaki specjalne HTML na encje. */
    escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    /** Sprawdza, czy wartość jest pusta. */
    isEmpty(value) {
        return value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
    },

    /** Zwraca separator dziesiętny użytkownika. */
    decimalSeparator() {
        return (window.$JRUSER && window.$JRUSER.decimalSeparator) || ',';
    },

    /** Zamienia tekst na liczbę (null - pusta, NaN - błędna). */
    parseNumber(value) {
        if (value === null || value === undefined) return null;
        if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
        const text = String(value).replace(/\s/g, '').replace(',', '.');
        if (text === '' || text === '-') return null;
        if (!/^-?\d*\.?\d*$/.test(text) || text === '.' || text === '-.') return NaN;
        return parseFloat(text);
    },

    /** Zaokrągla liczbę do podanej liczby miejsc. */
    round(value, decimals) {
        if (decimals === null || decimals === undefined) return value;
        const factor = Math.pow(10, decimals);
        return Math.round((value + Number.EPSILON) * factor) / factor;
    },

    /** Formatuje liczbę z separatorem użytkownika. */
    formatNumber(value, decimals) {
        const num = typeof value === 'number' ? value : this.parseNumber(value);
        if (num === null || Number.isNaN(num)) return '';
        const text = (decimals === null || decimals === undefined) ? String(num) : num.toFixed(decimals);
        return text.replace('.', this.decimalSeparator());
    },

    /** Zwraca datę YYYY-MM-DD. */
    toIsoDate(value) {
        if (this.isEmpty(value)) return '';
        if (value instanceof Date) {
            if (Number.isNaN(value.getTime())) return '';
            const m = String(value.getMonth() + 1).padStart(2, '0');
            const d = String(value.getDate()).padStart(2, '0');
            return `${value.getFullYear()}-${m}-${d}`;
        }
        const text = String(value).trim();
        let match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (match) return `${match[1]}-${match[2]}-${match[3]}`;
        match = text.match(/^(\d{2})\.(\d{2})\.(\d{4})/);
        if (match) return `${match[3]}-${match[2]}-${match[1]}`;
        return '';
    },

    /** Wywołuje funkcję lub zwraca wartość. */
    callIfFunction(value, ...args) {
        return typeof value === 'function' ? value(...args) : value;
    },

    /** Ujednolica opcje listy do postaci { value, label }. */
    normalizeOptions(options) {
        if (!Array.isArray(options)) return [];
        return options.map((option) => (option !== null && typeof option === 'object')
            ? { value: String(option.value), label: String(option.label ?? option.value) }
            : { value: String(option), label: String(option) });
    },

    /** Ustawia kursor na końcu elementu. */
    placeCaretAtEnd(element) {
        const range = document.createRange();
        const selection = window.getSelection();
        range.selectNodeContents(element);
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
    },

    /** Zwraca długość zaznaczonego tekstu. */
    selectedTextLength() {
        const selection = window.getSelection();
        return selection ? String(selection).length : 0;
    },

    /** Wyświetla komunikat JobRouter. */
    notify(level, message, seconds = 5) {
        const fn = window[`jr_notify_${level}`];
        if (typeof fn === 'function') fn(message, seconds);
        else console.log(`[eDataTables] ${level}: ${message}`);
    },

    /** Wyświetla okno potwierdzenia. */
    confirm(id, title, message, onConfirm) {
        if (window.ePopUp && typeof window.ePopUp.confirm === 'function') {
            window.ePopUp.confirm(id, title, message, () => { onConfirm(); return true; });
        } else if (window.confirm(String(message).replace(/<[^>]*>/g, ''))) {
            onConfirm();
        }
    },

    /** Zamienia szerokość na wartość CSS. */
    cssSize(width) {
        if (width === null || width === undefined || width === '') return null;
        return typeof width === 'number' ? `${width}px` : String(width);
    },

    /** Zwraca liczbę wierszy z poprawną odmianą. */
    pluralRows(count) {
        if (count === 1) return '1 wiersz';
        const lastDigit = count % 10;
        const lastTwo = count % 100;
        const few = lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14);
        return `${count} ${few ? 'wiersze' : 'wierszy'}`;
    }
};
