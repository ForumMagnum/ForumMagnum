async function load(path) {
  const response=await fetch(path);
  if(!response.ok) throw new Error('Library request failed: '+response.status);
  return response.json();
}
export const requestCatalog=year=>load('/api/catalog?year='+encodeURIComponent(year));
export const requestBook=id=>load('/api/book?id='+encodeURIComponent(id));
