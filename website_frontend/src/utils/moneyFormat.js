// Money formatting. Money on uSync is always integer cents; this is the one place that turns
// cents into text ("$1,500.00") and form input into cents, with no float math on the way in.

// 123456 -> "$1,234.56", -600 -> "-$6.00". With { wholeDollars: true } amounts with no cents drop
// the ".00" ("$5 / player", "$500 guaranteed"); amounts with cents keep both digits ("$5.50").
export const formatMoney = (cents, { wholeDollars = false } = {}) => {
    const amount = cents ?? 0;
    const showCents = !wholeDollars || amount % 100 !== 0;
    const text = (Math.abs(amount) / 100).toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: showCents ? 2 : 0,
        maximumFractionDigits: showCents ? 2 : 0,
    });
    return amount < 0 ? `-${text}` : text;
};

// Form string -> cents, or null if it isn't a money amount. "$12.34" / "12.3" / "1,000" / " 5 " ->
// 1234 / 1230 / 100000 / 500. More than two decimals, a minus sign or blank -> null.
export const parseMoneyInput = (text) => {
    const clean = String(text ?? '').replace(/[$,\s]/g, '');
    if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
    const [whole, frac = ''] = clean.split('.');
    return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
};

// Cents -> form string, for loading saved money back into a form: 500 -> "5.00", null -> "". No "$"
// or thousands separators. With { wholeDollars: true } amounts with no cents drop the ".00"
// (10000 -> "100"), for fields entered in whole dollars like a guaranteed prize.
export const toMoneyInput = (cents, { wholeDollars = false } = {}) => {
    if (cents == null) return '';
    const whole = Math.floor(cents / 100), rest = cents % 100;
    return wholeDollars && rest === 0 ? String(whole) : `${whole}.${String(rest).padStart(2, '0')}`;
};
