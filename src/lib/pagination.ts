type Page<T> = { data: T[] | null; error: { message: string } | null };

// Continue until empty even if the database imposes a smaller response limit.
export async function readPages<T>(fetchPage: (from:number,to:number)=>PromiseLike<Page<T>>, size=1000):Promise<T[]> {
 const rows:T[]=[];
 for (;;) {
  const page=await fetchPage(rows.length,rows.length+size-1);
  if(page.error) throw Error(page.error.message);
  if(!page.data?.length) return rows;
  rows.push(...page.data);
 }
}
