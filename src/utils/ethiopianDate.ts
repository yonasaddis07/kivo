// Accurate Gregorian -> Ethiopian (Ge'ez) calendar conversion.
// Reference: Ethiopian calendar epoch is Julian Day Number 1724220.5 (Aug 29, 8 CE Julian).

export interface EthiopianDate {
  year: number;
  month: number; // 1..13 (13 = Pagume)
  day: number; // 1..30 (or 1..5/6 in Pagume)
  monthName: string;
  monthNameAm: string;
}

const ETH_MONTHS = [
  { en: 'Meskerem', am: 'መስከረም' },
  { en: 'Tikimt', am: 'ጥቅምት' },
  { en: 'Hidar', am: 'ኅዳር' },
  { en: 'Tahsas', am: 'ታኅሣሥ' },
  { en: 'Tir', am: 'ጥር' },
  { en: 'Yekatit', am: 'የካቲት' },
  { en: 'Megabit', am: 'መጋቢት' },
  { en: 'Miazia', am: 'ሚያዝያ' },
  { en: 'Ginbot', am: 'ግንቦት' },
  { en: 'Sene', am: 'ሰኔ' },
  { en: 'Hamle', am: 'ሐምሌ' },
  { en: 'Nehase', am: 'ነሐሴ' },
  { en: 'Pagume', am: 'ጳጉሜ' },
];

function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function toEthiopianDate(date: Date): EthiopianDate {
  const jdn = gregorianToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const r = (jdn - 1723856) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);

  const year =
    4 * Math.floor((jdn - 1723856) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;
  const meta = ETH_MONTHS[month - 1] || ETH_MONTHS[0];

  return {
    year,
    month,
    day,
    monthName: meta.en,
    monthNameAm: meta.am,
  };
}

export function formatEthiopianDate(date: Date = new Date()): string {
  const eth = toEthiopianDate(date);
  return `${eth.monthName} ${eth.day}, ${eth.year}`;
}

export function formatEthiopianDateAm(date: Date = new Date()): string {
  const eth = toEthiopianDate(date);
  return `${eth.monthNameAm} ${eth.day}፣ ${eth.year}`;
}
