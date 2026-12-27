export const kasa=new Map();export const getItemAsync=async k=>kasa.get(k)??null;export const setItemAsync=async(k,v)=>{kasa.set(k,v)};export const deleteItemAsync=async k=>{kasa.delete(k)}
