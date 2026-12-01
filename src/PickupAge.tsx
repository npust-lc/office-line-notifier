import {taipeiDay} from './handover-history';

const overdueDays = 7;
const dayMilliseconds = 86_400_000;

export function PickupAge({createdAt, today}: {createdAt: string; today: string}) {
 const registeredDay = taipeiDay(new Date(createdAt));
 if (!registeredDay) return null;
 const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(registeredDay)) / dayMilliseconds));
 const overdue = days >= overdueDays;
 return <span className={overdue ? 'badge pickup-age orange' : 'badge pickup-age'}>
  {overdue ? '逾期 · ' : ''}{days === 0 ? '今日登記' : `已等 ${days} 天`}
 </span>;
}
