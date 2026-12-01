import {useState,type ReactNode} from 'react';
import {Search,ChevronDown,ClipboardList,Plus} from 'lucide-react';
import type {Handover} from './api';
export const handoverSearch=(h:Handover)=>[h.content,h.handover_name,h.finisher_name||''].join(' ').toLocaleLowerCase();
type Props = {
 items: Handover[];
 teacherName: (id: string) => string;
 renderItem: (item: Handover) => ReactNode;
 onCreate: () => void;
 onHistory?: () => void;
};

export function HandoverList({items, teacherName, renderItem, onCreate, onHistory}: Props) {
 const [query, setQuery] = useState('');
 const [expanded, setExpanded] = useState(false);
 const term = query.trim().toLocaleLowerCase();
 const filtered = items.filter(item => {
  const name = item.teacher_id ? teacherName(item.teacher_id).toLocaleLowerCase() : '';
  return handoverSearch(item).includes(term) || name.includes(term);
 }).sort((a,b)=>b.created_at.localeCompare(a.created_at));
 const showAll = expanded || !!term;

 return <>
  <div className="panel-head handover-heading">
   <h2 id="handover-title"><ClipboardList size={19}/>交接事項 <span className="count">{items.length}</span></h2>
   <div className="handover-search search">
    <Search size={17}/>
    <input aria-label="搜尋待交接事項" placeholder="搜尋教師、交接人、內容" value={query} onChange={e=>setQuery(e.target.value)}/>
   </div>
   <div className="panel-head-actions" role="group" aria-label="交接事項操作">
    {onHistory && <button className="text-button" onClick={onHistory}>交接紀錄</button>}
    <button className="primary" onClick={onCreate}><Plus size={17}/>新增交接</button>
   </div>
  </div>
  <div className={'handover-pending' + (showAll ? ' expanded' : '')}>
   {filtered.slice(0,showAll ? filtered.length : 3).map(renderItem)}
   {!filtered.length && <div className="empty handover-empty">
    <p>{term ? '找不到符合條件的交接事項' : '目前沒有待交接事項'}</p>
    {term && <button type="button" className="text-button" onClick={()=>setQuery('')}>清除交接搜尋</button>}
   </div>}
  </div>
  {!term && filtered.length > 3 && <button className="text-button handover-expand" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
   <ChevronDown size={16}/>{expanded ? '收合交接事項' : `展開其餘 ${filtered.length-3} 筆交接事項`}
  </button>}
 </>;
}
