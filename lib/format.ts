export const formatRupiah = (n: number) =>
  `Rp ${new Intl.NumberFormat("id-ID").format(n)}`;

export const formatRupiahDot = (n: number) =>
  `Rp. ${new Intl.NumberFormat("id-ID").format(n)}`;

export const formatShortRupiah = (n: number) => {
  if (n >= 1000 && n % 1000 === 0) {
    return `${n / 1000}K`;
  }
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1).replace(".", ",")}K`;
  }
  return formatRupiah(n);
};

export const formatTime = (iso: string) =>
  `${new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  })} WIB`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
