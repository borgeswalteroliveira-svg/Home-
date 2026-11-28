/** Filtros locais apenas de apresentação. A autorização acontece nas regras do Firestore. */
export function filterRows(rows, filters = [], ordering = null, maximum = Infinity) {
  const result = rows.filter(row => filters.every(({field,op,value}) => {
    if(op==="eq")return row[field]===value;
    if(op==="gte")return row[field]>=value;
    if(op==="lt")return row[field]<value;
    return false;
  }));
  if(ordering)result.sort((a,b)=>{
    const aa=a[ordering.field]??"",bb=b[ordering.field]??"";
    return (aa<bb?-1:aa>bb?1:0)*(ordering.ascending?1:-1);
  });
  return result.slice(0,maximum);
}
export function budgetDocumentId(month,category) {
  if(!/^\d{4}-\d{2}-01$/.test(month)||!category||category.includes("/"))throw Error("Mês ou categoria inválido.");
  return month+"__"+encodeURIComponent(category);
}
