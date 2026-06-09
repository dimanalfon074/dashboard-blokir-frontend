import dayjs from 'dayjs';
import 'dayjs/locale/id';
dayjs.locale('id');

export function formatDate(date) {
    if (!date) return '-';
    return dayjs(date).format('D MMM YYYY, HH:mm');
}

export function formatDateShort(date) {
    if (!date) return '-';
    return dayjs(date).format('D MMM YYYY');
}

export function timeAgo(date) {
    if (!date) return '-';
    const now = dayjs();
    const d = dayjs(date);
    const diffDays = now.diff(d, 'day');
    if (diffDays === 0) return 'Hari ini';
    if (diffDays === 1) return 'Kemarin';
    return `${diffDays} hari lalu`;
}
